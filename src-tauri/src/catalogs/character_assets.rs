use super::{catalog_asset_ids_result, normalize_label, resolve_media_path};
use serde::Serialize;
use std::{
    collections::{BTreeMap, HashMap, HashSet},
    path::{Path, PathBuf},
    sync::OnceLock,
};

const ROSTER_JSON: &str = include_str!("../../resources/character_rosters.json");
const ALIASES_JSON: &str = include_str!("../../resources/character_aliases.json");

pub(super) fn aliases() -> &'static HashMap<String, HashMap<String, String>> {
    static ALIASES: OnceLock<HashMap<String, HashMap<String, String>>> = OnceLock::new();
    ALIASES.get_or_init(|| serde_json::from_str(ALIASES_JSON).expect("compiled character aliases must be valid"))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GameCharacterAsset {
    character: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    asset_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    portrait_asset_id: Option<String>,
    variants: Vec<GameCharacterAssetVariant>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GameCharacterAssetVariant {
    label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    asset_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    portrait_asset_id: Option<String>,
}

impl GameCharacterAsset {
    pub(crate) fn has_artwork(&self, id: &str) -> bool {
        self.asset_id.as_deref() == Some(id)
            || self.variants.iter().any(|variant| variant.asset_id.as_deref() == Some(id))
    }
}

pub(crate) fn selected_character_artwork(
    assets: &[GameCharacterAsset],
    player: &crate::state::Player,
) -> Option<String> {
    let lead = player.characters.first().or(player.character.as_ref())?;
    let asset = assets.iter().find(|asset| &asset.character == lead)?;
    let variant = player.character_asset_id.as_ref().and_then(|selected| {
        asset.variants.iter().find(|variant| {
            variant.asset_id.as_ref() == Some(selected)
        })
    });
    variant.and_then(|variant| variant.asset_id.clone()).or_else(|| asset.asset_id.clone())
}

pub(super) fn rosters() -> &'static HashMap<String, Vec<String>> {
    static ROSTERS: OnceLock<HashMap<String, Vec<String>>> = OnceLock::new();
    ROSTERS.get_or_init(|| {
        serde_json::from_str(ROSTER_JSON).expect("compiled character catalog must be valid")
    })
}

pub fn is_character_for_game(game_id: &str, character: &str) -> bool {
    rosters().get(game_id).is_some_and(|characters| {
        characters.iter().any(|candidate| candidate == character)
    })
}

/// Resolves external character metadata to the canonical JABS roster label.
pub fn canonical_character_for_catalog(
    root_directory: &Path,
    game_id: &str,
    character: &str,
) -> Option<String> {
    let normalized = normalize_character_label(character);
    if normalized.is_empty() {
        return None;
    }
    if let Some(characters) = rosters().get(game_id) {
        return characters
            .iter()
            .find(|candidate| normalize_character_label(candidate) == normalized)
            .cloned()
            .or_else(|| aliases().get(game_id)?.get(&normalized).cloned());
    }
    list_game_character_assets(root_directory, game_id)
        .ok()?
        .into_iter()
        .find(|candidate| normalize_character_label(&candidate.character) == normalized)
        .map(|candidate| candidate.character)
}

pub fn has_game_character_asset(
    root_directory: &Path,
    game_id: &str,
    character: &str,
) -> bool {
    list_game_character_assets(root_directory, game_id).is_ok_and(|assets| {
        assets.iter().any(|asset| asset.character == character
            && (asset.asset_id.is_some() || asset.portrait_asset_id.is_some()))
    })
}

pub fn list_game_character_assets(
    root_directory: &Path,
    game_id: &str,
) -> Result<Vec<GameCharacterAsset>, String> {
    if !valid_game_asset_catalog_slug(game_id) {
        return Err("Choose a valid game asset catalog before loading character artwork.".to_owned());
    }
    let directory = character_asset_directory(root_directory, game_id);
    let portrait_directory = character_portrait_directory(root_directory, game_id);
    std::fs::create_dir_all(&directory)
        .map_err(|_| "Unable to prepare the local game artwork catalog.".to_owned())?;
    let mut asset_ids = catalog_asset_ids_result(&directory)?;
    let mut portrait_asset_ids = if std::fs::symlink_metadata(&portrait_directory).is_ok_and(|entry| entry.is_dir()) {
        catalog_asset_ids_result(&portrait_directory).unwrap_or_default()
    } else {
        Vec::new()
    };
    asset_ids.sort_by_key(|asset_id| (asset_id.to_lowercase(), asset_id.clone()));
    portrait_asset_ids.sort_by_key(|asset_id| (asset_id.to_lowercase(), asset_id.clone()));
    let prepared_roster = super::character_setup::saved_roster(root_directory, game_id);
    let built_in_characters = rosters().get(game_id);
    let mut assets = if let Some(characters) = built_in_characters {
        characters
            .iter()
            .filter_map(|character| character_asset(character, &asset_ids, &portrait_asset_ids, aliases().get(game_id)))
            .collect::<Vec<_>>()
    } else if let Some(characters) = &prepared_roster {
        characters
            .iter()
            .map(|character| {
                character_asset(character, &asset_ids, &portrait_asset_ids, None)
                    .unwrap_or_else(|| GameCharacterAsset {
                        character: character.clone(),
                        asset_id: None,
                        portrait_asset_id: None,
                        variants: Vec::new(),
                    })
            })
            .collect()
    } else {
        dynamic_character_labels(&asset_ids, &portrait_asset_ids)
            .into_values()
            .filter_map(|character| character_asset(&character, &asset_ids, &portrait_asset_ids, None))
            .collect::<Vec<_>>()
    };
    if built_in_characters.is_none() && prepared_roster.is_some() {
        // Artwork added by the user can introduce characters outside the fetched roster.
        let mut claimed_ids = HashSet::new();
        for asset in &assets {
            for variant in &asset.variants {
                if let Some(id) = &variant.asset_id {
                    claimed_ids.insert(id);
                }
                if let Some(id) = &variant.portrait_asset_id {
                    claimed_ids.insert(id);
                }
            }
        }
        let unclaimed = |ids: &[String]| {
            ids.iter()
                .filter(|id| !claimed_ids.contains(id))
                .cloned()
                .collect::<Vec<_>>()
        };
        let extra_art = unclaimed(&asset_ids);
        let extra_portraits = unclaimed(&portrait_asset_ids);
        assets.extend(
            dynamic_character_labels(&extra_art, &extra_portraits)
                .into_values()
                .filter_map(|character| {
                    character_asset(&character, &extra_art, &extra_portraits, None)
                }),
        );
    }
    assets.sort_by(|left, right| left.character.to_lowercase().cmp(&right.character.to_lowercase()));
    assets.dedup_by(|left, right| normalize_label(&left.character) == normalize_label(&right.character));
    Ok(assets)
}

fn dynamic_character_labels(
    asset_ids: &[String],
    portrait_asset_ids: &[String],
) -> BTreeMap<String, String> {
    let mut labels = BTreeMap::new();
    for asset_id in asset_ids.iter().chain(portrait_asset_ids.iter()) {
        let (base, _) = split_variant_suffix(asset_stem(asset_id));
        let label = media_stem_label(base);
        let normalized = normalize_character_label(&label);
        if !normalized.is_empty() {
            labels.entry(normalized).or_insert(label);
        }
    }
    labels
}

pub fn resolve_game_character_asset(
    root_directory: &Path,
    game_id: &str,
    asset_id: &str,
) -> Option<(PathBuf, &'static str)> {
    let assets = list_game_character_assets(root_directory, game_id).ok()?;
    assets.iter().any(|asset| asset.variants.iter().any(|variant| {
        variant.asset_id.as_deref() == Some(asset_id)
    })).then(|| resolve_media_path(&character_asset_directory(root_directory, game_id), asset_id))?
}

pub fn resolve_game_character_portrait(
    root_directory: &Path,
    game_id: &str,
    asset_id: &str,
) -> Option<(PathBuf, &'static str)> {
    let assets = list_game_character_assets(root_directory, game_id).ok()?;
    assets.iter().any(|asset| asset.variants.iter().any(|variant| {
        variant.portrait_asset_id.as_deref() == Some(asset_id)
    })).then(|| resolve_media_path(&character_portrait_directory(root_directory, game_id), asset_id))?
}

pub(super) fn character_asset_directory(root_directory: &Path, game_id: &str) -> PathBuf {
    root_directory.join(game_id).join("characters")
}

pub(super) fn character_portrait_directory(root_directory: &Path, game_id: &str) -> PathBuf {
    root_directory.join(game_id).join("portraits")
}

pub fn valid_game_asset_catalog_slug(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 96
        && !value.starts_with('-')
        && !value.ends_with('-')
        && !value.contains("--")
        && value.chars().all(|character| character.is_ascii_lowercase()
            || character.is_ascii_digit()
            || character == '-')
}

fn media_stem_label(value: &str) -> String {
    value.replace(['-', '_'], " ")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn asset_stem(asset_id: &str) -> &str {
    asset_id.rsplit_once('.').map_or(asset_id, |(stem, _)| stem)
}

fn split_variant_suffix(stem: &str) -> (&str, Option<u32>) {
    let stem = stem.trim();
    for (opening, closing) in [('(', ')'), ('[', ']')] {
        if stem.ends_with(closing) {
            if let Some(index) = stem.rfind(opening) {
                let digits = &stem[index + opening.len_utf8()..stem.len() - closing.len_utf8()];
                if let Ok(number) = digits.trim().parse::<u32>() {
                    let base = stem[..index].trim_end_matches([' ', '-', '_']);
                    if number > 0 && !base.is_empty() {
                        return (base, Some(number));
                    }
                }
            }
        }
    }
    let digit_count = stem.chars().rev().take_while(char::is_ascii_digit).count();
    if digit_count == 0 {
        return (stem, None);
    }
    let digits_start = stem.len() - digit_count;
    let base = stem[..digits_start].trim_end_matches([' ', '-', '_']);
    let number = stem[digits_start..].parse::<u32>().ok().filter(|number| *number > 0);
    if base.is_empty() || number.is_none() { (stem, None) } else { (base, number) }
}

/// Resolve the same filename spellings that the roster uses to show outfit slots.
pub(crate) fn character_asset_slot(
    root: &Path, game_id: &str, asset_id: &str,
) -> Option<(String, u32)> {
    let stem = asset_stem(asset_id);
    if !rosters().contains_key(game_id) {
        let (base, variant) = split_variant_suffix(stem);
        let character = media_stem_label(base);
        return (!normalize_character_label(&character).is_empty())
            .then_some((character, variant.unwrap_or_default()));
    }
    if let Some(character) = canonical_character_for_catalog(root, game_id, stem) {
        return Some((character, 0));
    }
    let (base, number) = split_variant_suffix(stem);
    Some((canonical_character_for_catalog(root, game_id, base)?, number?))
}

pub(super) fn character_asset(
    character: &str,
    asset_ids: &[String],
    portrait_asset_ids: &[String],
    aliases: Option<&HashMap<String, String>>,
) -> Option<GameCharacterAsset> {
    let matches = |name: &str| character_names_match(character, name)
        || aliases.and_then(|lookup| lookup.get(&normalize_character_label(name)))
            .is_some_and(|canonical| canonical == character);
    let canonical_filename = |id: &str| {
        let stem = asset_stem(id);
        character_names_match(character, stem)
            || character_names_match(character, split_variant_suffix(stem).0)
    };
    let mut variants = BTreeMap::<Option<u32>, (Option<String>, Option<String>)>::new();
    for (asset_id, portrait) in asset_ids.iter().map(|id| (id, false))
        .chain(portrait_asset_ids.iter().map(|id| (id, true)))
    {
        let stem = asset_stem(asset_id);
        let variant = if matches(stem) {
            Some(None)
        } else {
            let (base, variant) = split_variant_suffix(stem);
            variant.filter(|_| matches(base)).map(Some)
        };
        let Some(variant) = variant else { continue };
        let entry = variants.entry(variant).or_default();
        let target = if portrait { &mut entry.1 } else { &mut entry.0 };
        if target.as_ref().is_none_or(|current| canonical_filename(asset_id) && !canonical_filename(current)) {
            *target = Some(asset_id.clone());
        }
    }
    if variants.is_empty() {
        return None;
    }
    let variants = variants.into_iter().map(
        |(number, (asset_id, portrait_asset_id))| GameCharacterAssetVariant {
            label: number.map_or_else(|| "Default".to_owned(), |number| number.to_string()),
            asset_id,
            portrait_asset_id,
        }
    ).collect::<Vec<_>>();
    Some(GameCharacterAsset {
        character: character.to_owned(),
        asset_id: variants.iter().find_map(|variant| variant.asset_id.clone()),
        portrait_asset_id: variants.iter().find_map(|variant| variant.portrait_asset_id.clone()),
        variants,
    })
}

pub(crate) fn normalize_character_label(value: &str) -> String {
    normalize_label(&value.replace('&', " and "))
}

fn character_names_match(left: &str, right: &str) -> bool {
    let left = normalize_character_label(left);
    !left.is_empty() && left == normalize_character_label(right)
}

pub(crate) fn character_names_match_for_game(game_id: &str, left: &str, right: &str) -> bool {
    let character_key = |name: &str| {
        let key = normalize_character_label(name);
        aliases()
            .get(game_id)
            .and_then(|entries| entries.get(&key))
            .map_or(key, |canonical| normalize_character_label(canonical))
    };
    let left = character_key(left);
    !left.is_empty() && left == character_key(right)
}

#[cfg(test)]
mod tests {
    use super::{
        canonical_character_for_catalog, has_game_character_asset, list_game_character_assets,
    };

    #[test]
    fn aliases_resolve_in_their_game_and_prefer_canonical_outfit_files() {
        let root = std::env::temp_dir().join(format!("jabs-aliases-{}", std::process::id()));
        let game = "street-fighter-6";
        let directory = root.join(game).join("characters");
        std::fs::create_dir_all(&directory).unwrap();
        for file in ["Bison2.png", "M.Bison2.png", "Viper.png", "AKI3.png"] {
            std::fs::write(directory.join(file), b"art").unwrap();
        }
        for (game, entries) in super::aliases() {
            for (alias, canonical) in entries {
                assert_eq!(canonical_character_for_catalog(&root, game, alias).as_ref(), Some(canonical));
                assert!(super::character_names_match_for_game(game, alias, canonical));
                assert!(super::character_names_match_for_game(game, canonical, alias));
            }
        }
        assert_eq!(canonical_character_for_catalog(&root, game, "Vega"), None);
        assert_eq!(canonical_character_for_catalog(&root, game, "Koopa"), None);
        let assets = list_game_character_assets(&root, game).unwrap();
        let bison = assets.iter().find(|asset| asset.character == "M. Bison").unwrap();
        assert_eq!(bison.variants.len(), 1);
        assert_eq!(bison.variants[0].label, "2");
        assert_eq!(bison.asset_id.as_deref(), Some("M.Bison2.png"));
        assert!(assets.iter().any(|asset| asset.character == "C. Viper"));
        assert!(assets.iter().any(|asset| asset.character == "A.K.I."));
        let custom = root.join("custom-game").join("characters");
        std::fs::create_dir_all(&custom).unwrap();
        std::fs::write(custom.join("Bison2.png"), b"portrait").unwrap();
        assert_eq!(canonical_character_for_catalog(&root, "custom-game", "Bison").as_deref(), Some("Bison"));
        assert_eq!(canonical_character_for_catalog(&root, "custom-game", "Dictator"), None);
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn optional_prepared_portraits_join_artwork_outfits_without_creating_a_folder() {
        let root = tempfile::tempdir().unwrap();
        let game = "street-fighter-6";
        let directory = root.path().join(game);
        assert!(list_game_character_assets(root.path(), game).unwrap().is_empty());
        assert!(!directory.join("portraits").exists());
        std::fs::create_dir(directory.join("portraits")).unwrap();
        std::fs::write(directory.join("characters/Ryu-2.png"), b"art").unwrap();
        std::fs::write(directory.join("portraits/Ryu-2.webp"), b"portrait").unwrap();
        std::fs::write(directory.join("portraits/Ken.png"), b"portrait").unwrap();
        let assets = list_game_character_assets(root.path(), game).unwrap();
        let ryu = assets.iter().find(|asset| asset.character == "Ryu").unwrap();
        assert_eq!(ryu.variants[0].asset_id.as_deref(), Some("Ryu-2.png"));
        assert_eq!(ryu.variants[0].portrait_asset_id.as_deref(), Some("Ryu-2.webp"));
        let ken = assets.iter().find(|asset| asset.character == "Ken").unwrap();
        assert!(ken.asset_id.is_none());
        assert_eq!(ken.portrait_asset_id.as_deref(), Some("Ken.png"));
        assert!(super::resolve_game_character_portrait(root.path(), game, "Ken.png").is_some());
        assert!(super::resolve_game_character_asset(root.path(), game, "Ken.png").is_none());
    }

    #[test]
    fn known_and_filename_derived_catalogs_group_flexible_variants() {
        let known_root = std::env::temp_dir().join(format!(
            "jabs-character-variants-{}-{}",
            std::process::id(),
            std::thread::current().name().unwrap_or("catalog")
        ));
        let directory = known_root.join("super-smash-bros-ultimate").join("characters");
        std::fs::create_dir_all(&directory).expect("variant catalog directory should be created");
        for asset_id in [
            "Mr Game and Watch 1.png", "mrgameandwatch2.png", "mr-game-and-watch-3.jpg",
            "MrGameAndWatch4.jpg", "MrGame&Watch (5).png", "Mr Game & Watch [6].jpg",
            "MRGaMeAnDWatCH-7.png", "Pyra and Mythra (1).png", "pyra-and-mythra-2.webp",
        ] {
            std::fs::write(directory.join(asset_id), b"variant test")
                .expect("variant catalog fixture should be written");
        }
        assert_eq!(
            canonical_character_for_catalog(&known_root, "super-smash-bros-ultimate", "Mr. Game & Watch").as_deref(),
            Some("Mr Game and Watch")
        );
        let assets = list_game_character_assets(&known_root, "super-smash-bros-ultimate")
            .expect("known character variants should load");
        let character = assets.iter().find(|asset| asset.character == "Mr Game and Watch")
            .expect("flexible filenames should resolve to the canonical character");
        assert_eq!(character.variants.len(), 7);
        assert_eq!(
            character.variants.iter().map(|variant| variant.label.as_str()).collect::<Vec<_>>(),
            vec!["1", "2", "3", "4", "5", "6", "7"]
        );
        let duo = assets.iter().find(|asset| asset.character == "Pyra and Mythra")
            .expect("Pyra and Mythra should share one canonical roster entry");
        assert_eq!(duo.variants.len(), 2);
        std::fs::remove_dir_all(&known_root).expect("variant catalog fixture should be removed");

        let dynamic_root = std::env::temp_dir().join(format!(
            "jabs-dynamic-catalog-{}-{}",
            std::process::id(),
            std::thread::current().name().unwrap_or("catalog")
        ));
        let directory = dynamic_root.join("samurai-shodown").join("characters");
        std::fs::create_dir_all(&directory).expect("dynamic catalog directory should be created");
        std::fs::write(directory.join("Haohmaru-1.png"), b"catalog test").unwrap();
        std::fs::write(directory.join("haohmaru2.webp"), b"catalog test").unwrap();
        std::fs::write(directory.join("Haohmaru.webp"), b"portrait test").unwrap();
        let assets = list_game_character_assets(&dynamic_root, "samurai-shodown").unwrap();
        assert_eq!(assets.len(), 1);
        assert_eq!(assets[0].character, "Haohmaru");
        assert_eq!(assets[0].variants.len(), 3);
        assert!(has_game_character_asset(&dynamic_root, "samurai-shodown", "Haohmaru"));
        assert!(!has_game_character_asset(&dynamic_root, "samurai-shodown", "Forged fighter"));
        std::fs::remove_dir_all(&dynamic_root).expect("dynamic catalog fixture should be removed");
    }

}
