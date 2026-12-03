use crate::artwork_eye_positions::PixelEyePosition;
use crate::catalogs::{
    canonical_character_for_catalog, character_asset_slot, is_regular_artwork_filename,
    normalize_character_label, placeholder_filename, raster_mime_type,
};
use serde::{Deserialize, Serialize};
use std::{
    collections::{BTreeMap, BTreeSet},
    path::Path,
};

#[derive(Clone)]
pub(super) struct Game {
    id: String,
    known: bool,
}

// IDs from the f6d1fc9d base configs. The last two have artwork rosters
// even though their stream layouts use a different game's styling profile.
pub(super) const CATALOGS: &[(u32, &str, &str)] = &[
    (43868, "street-fighter-6", "sf6"),
    (33945, "guilty-gear-strive", "ggst"),
    (49783, "tekken-8", "tekken8"),
    (1386, "super-smash-bros-ultimate", "ssbu"),
    (114292, "avatar-legends", "altfg"),
    (64423, "2xko", "riotpl"),
    (107706, "marvel-tokon", "mtfs"),
    (37, "blazblue-centralfiction", "bbcf"),
    (73221, "fatal-fury-city-of-the-wolves", "ffcotw"),
    (48548, "granblue-fantasy-versus-rising", "gbvsr"),
    (36963, "king-of-fighters-xv", "kofxv"),
    (36865, "melty-blood-type-lumina", "mbtl"),
    (48599, "mortal-kombat-1", "mk1"),
    (18, "ultimate-marvel-vs-capcom-3", "umvc3"),
    (50203, "under-night-in-birth-ii-sys-celes", "uni2"),
    (1, "super-smash-bros-melee", "ssbm"),
    (53945, "rivals-of-aether-ii", "roa2"),
];

impl Game {
    pub(super) fn from_config(base: &BaseConfig) -> Option<Self> {
        if let Some((_, id, _)) = CATALOGS
            .iter()
            .find(|(id, _, _)| Some(*id) == base.smashgg_game_id)
        {
            return Some(Self {
                id: (*id).to_owned(),
                known: true,
            });
        }
        let id = custom_catalog_slug(&base.name, base.smashgg_game_id)?;
        // An unrecognized ID must never import filename-derived art into a built-in roster.
        crate::catalogs::built_in_roster(&id)
            .is_none()
            .then_some(Self { id, known: false })
    }

    pub(super) fn for_gallery(upstream_directory: &str, slug: &str) -> Option<Self> {
        if let Some((_, id, _)) = CATALOGS.iter().find(|(_, _, code)| *code == upstream_directory) {
            return (*id == slug).then(|| Self { id: slug.to_owned(), known: true });
        }
        // Keep the selected game's existing library, including when its title
        // differs from the upstream pack name.
        (crate::catalogs::valid_game_asset_catalog_slug(slug)
            && crate::catalogs::built_in_roster(slug).is_none())
        .then(|| Self { id: slug.to_owned(), known: false })
    }

    pub(super) fn id(&self) -> &str {
        &self.id
    }

    pub(super) fn known(&self) -> bool {
        self.known
    }

    pub(super) fn portrait_folders(&self) -> &'static [&'static str] {
        match self.id() {
            "tekken-8" => &["vs_renders"],
            "street-fighter-6" => &["base_files/icon"],
            "mortal-kombat-1" | "super-smash-bros-ultimate" | "super-smash-bros-melee" => {
                &["portrait"]
            }
            _ if self.known => &[],
            _ => &["portrait", "base_files/icon"],
        }
    }
}

pub(super) fn custom_catalog_slug(name: &str, game_id: Option<u32>) -> Option<String> {
    use unicode_normalization::{UnicodeNormalization, char::is_combining_mark};
    // Keep in step with src/shared/gameAssetCatalog.ts when looking up custom games.
    let spaced: String = name
        .chars()
        .filter(|c| !matches!(c, '™' | '®' | '©'))
        .nfkd()
        .filter(|c| !is_combining_mark(*c))
        .map(|c| {
            if c.is_ascii_alphanumeric() {
                c.to_ascii_lowercase()
            } else {
                ' '
            }
        })
        .collect();
    let slug = spaced.split_whitespace().collect::<Vec<_>>().join("-");
    let slug = slug[..slug.len().min(80)].trim_end_matches('-');
    if slug.is_empty() {
        return game_id.map(|id| format!("startgg-game-{id}"));
    }
    Some(slug.to_owned())
}

#[derive(Clone, Copy, Debug, Deserialize, Eq, Ord, PartialEq, PartialOrd, Serialize)]
#[serde(rename_all = "kebab-case")]
pub(super) enum Kind {
    Render,
    Portrait,
}

#[derive(Deserialize)]
pub(super) struct BaseConfig {
    pub name: String,
    pub(super) smashgg_game_id: Option<u32>,
    pub version: String,
    #[serde(default)]
    pub credits: String,
    #[serde(rename = "type")]
    pub pack_types: Option<Vec<String>>,
    #[serde(default)]
    character_to_codename: BTreeMap<String, CharacterCode>,
}

#[derive(Deserialize)]
struct CharacterCode {
    codename: String,
    smashgg_name: Option<String>,
}

#[derive(Deserialize)]
pub(super) struct PackConfig {
    #[serde(default)]
    pub name: String,
    pub version: String,
    #[serde(default)]
    pub credits: String,
    #[serde(default, rename = "type")]
    types: Vec<String>,
    #[serde(default)]
    prefix: String,
    #[serde(default)]
    postfix: String,
    skin_mapping: Option<serde_json::Value>,
    #[serde(default)]
    eyesights: serde_json::Value,
    smashgg_game_id: Option<u32>,
}

impl PackConfig {
    pub(super) fn is_scoreboard_icon(&self) -> bool {
        self.types.iter().any(|kind| kind == "icon")
            && !self
                .types
                .iter()
                .any(|kind| matches!(kind.as_str(), "full" | "portrait"))
    }
}

#[derive(Clone, Copy)]
pub(super) struct PackRule {
    pub kind: Kind,
    max_outfit: u32,
    reviewed: bool,
}

pub(super) fn pack_rule(base: &BaseConfig, game: &Game, pack: &PackConfig) -> Option<PackRule> {
    let kind = pack_kind(base, pack)?;
    if !game.known() {
        return Some(PackRule {
            kind,
            max_outfit: u32::MAX,
            reviewed: false,
        });
    }
    if !supported_naming(base, pack) {
        return None;
    }

    // The pinned release has independent version numbers for each pack.
    // Smash Ultimate shares slots 00–07 across both packs, including
    // Koopalings and Alex. Tekken uses 0 for both artwork types.
    use Kind::{Portrait, Render};
    let (prefix, postfix, version, max_outfit) = match (game.id(), kind) {
        ("street-fighter-6", Render) => ("file_", "_", None, u32::MAX),
        ("street-fighter-6", Portrait) => ("", "_", None, u32::MAX),
        ("guilty-gear-strive", Render) => ("full_", "_", None, u32::MAX),
        ("tekken-8", Render) => ("TK8_ch_", "_icon_new_webp_", Some("26.10.27.74688"), 0),
        ("tekken-8", Portrait) => ("", "_", Some("26.08.20.81649"), 0),
        ("super-smash-bros-ultimate", Render) => ("chara_1_", "_", Some("26.07.31.49734"), 7),
        ("super-smash-bros-ultimate", Portrait) => ("chara_0_", "_", Some("26.07.31.49734"), 7),
        ("avatar-legends", Render) => ("file_", "_", Some("26.09.15.66702"), 0),
        ("2xko", Render) => ("file_", "_", Some("26.10.30.80994"), 0),
        ("marvel-tokon", Render) => ("file_", "_", Some("26.10.29.36023"), 0),
        ("blazblue-centralfiction" | "melty-blood-type-lumina", Render) => {
            ("full_", "_", Some("26.07.31.49734"), 0)
        }
        ("fatal-fury-city-of-the-wolves", Render) => ("file_", "_", Some("26.10.08.56145"), 0),
        ("granblue-fantasy-versus-rising", Render) => ("full_", "_", Some("26.09.21.81779"), 1),
        ("king-of-fighters-xv", Render) => ("full_", "_", Some("26.07.31.49734"), 1),
        ("mortal-kombat-1", Render | Portrait) | ("ultimate-marvel-vs-capcom-3", Render) => {
            ("file_", "_", Some("26.07.31.49734"), 0)
        }
        ("under-night-in-birth-ii-sys-celes", Render) => ("full_", "_", Some("26.10.29.36023"), 0),
        ("super-smash-bros-melee", Render | Portrait) => ("", "_", Some("26.07.31.49734"), 5),
        ("rivals-of-aether-ii", Render) => ("", "-3D_", Some("26.08.19.63383"), 0),
        _ => return None,
    };
    (pack.prefix == prefix && pack.postfix == postfix).then_some(PackRule {
        kind,
        max_outfit,
        reviewed: version.is_some_and(|reviewed| pack.version == reviewed),
    })
}

fn pack_kind(base: &BaseConfig, pack: &PackConfig) -> Option<Kind> {
    let kind = match (
        pack.types.iter().any(|value| value == "full"),
        pack.types.iter().any(|value| value == "portrait"),
    ) {
        (true, false) => Kind::Render,
        (false, true) => Kind::Portrait,
        _ => return None,
    };
    if pack.smashgg_game_id.is_some() && pack.smashgg_game_id != base.smashgg_game_id {
        return None;
    }
    Some(kind)
}

fn supported_naming(base: &BaseConfig, pack: &PackConfig) -> bool {
    !base.character_to_codename.is_empty()
        && pack
            .skin_mapping
            .as_ref()
            .is_none_or(|mapping| match mapping {
                serde_json::Value::Object(entries) => entries.is_empty(),
                serde_json::Value::Array(entries) => entries.is_empty(),
                _ => false,
            })
}

pub(super) fn alternate_pack_folders(game: &Game) -> impl Iterator<Item = &'static str> {
    alternate_layouts(game).iter().map(|(folder, ..)| *folder)
}

type AlternateLayout = (&'static str, &'static str, &'static str, &'static str, u32);

fn alternate_layouts(game: &Game) -> &'static [AlternateLayout] {
    match game.id() {
        "street-fighter-6" => &[("website", "file_", "_", "26.09.10.41179", 0)],
        "avatar-legends" => &[("art", "file_", "_", "26.09.15.66702", 0)],
        "tekken-8" => &[("costume_select", "", "_", "26.08.20.81649", 11)],
        "marvel-tokon" => &[
            ("stand", "file_", "_Standing_", "26.10.29.36023", 0),
            ("stand", "file_", "_Standing_", "26.11.02.80604", 0),
        ],
        "super-smash-bros-ultimate" => &[
            ("vs_renders", "chara_3_", "_", "26.10.29.36023", 7),
            ("website", "", "_", "26.10.29.36023", 7),
        ],
        "super-smash-bros-melee" => &[
            ("CSProject_MeleeFull", "", "_", "26.07.31.49734", 6),
            ("CSProject_AltFull", "", "_", "26.07.31.49734", 6),
        ],
        "mortal-kombat-1" => &[("costume", "file_", "_", "26.07.31.49734", 167)],
        _ => &[],
    }
}

pub(super) fn alternate_pack_rule(
    base: &BaseConfig,
    game: &Game,
    pack: &PackConfig,
    folder: &str,
) -> Option<PackRule> {
    let (_, prefix, postfix, _, max_outfit) = *alternate_layouts(game)
        .iter()
        .find(|(directory, _, _, version, _)| *directory == folder && *version == pack.version)?;
    (pack_kind(base, pack) == Some(Kind::Render)
        && supported_naming(base, pack)
        && pack.prefix == prefix
        && pack.postfix == postfix)
        .then_some(PackRule {
            kind: Kind::Render,
            max_outfit,
            reviewed: true,
        })
}

pub(super) fn gallery_pack_rule(
    base: &BaseConfig,
    game: &Game,
    pack: &PackConfig,
    folder: &str,
) -> Option<PackRule> {
    if alternate_pack_folders(game).any(|name| name == folder) {
        return alternate_pack_rule(base, game, pack, folder);
    }
    if folder == "full" || game.portrait_folders().contains(&folder) && game.known() {
        if let Some(rule) = pack_rule(base, game, pack) {
            return Some(rule);
        }
        if folder != "base_files/icon" {
            return None;
        }
    }
    if !supported_naming(base, pack)
        || pack.smashgg_game_id.is_some() && pack.smashgg_game_id != base.smashgg_game_id
    {
        return None;
    }
    let kind = if let Some(kind) = pack_kind(base, pack) {
        kind
    } else if (folder == "base_files/icon" && (pack.is_scoreboard_icon() || pack.types.is_empty()))
        || (folder == "pixel_art" && pack.is_scoreboard_icon())
    {
        Kind::Portrait
    } else if pack.types.iter().any(|kind| {
        matches!(
            kind.as_str(),
            "art"
                | "art_contest"
                | "artwork"
                | "cartoon"
                | "chibi"
                | "comic"
                | "costume"
                | "full_website"
                | "kangyaku"
                | "lol"
                | "render"
                | "stat"
                | "tsukihime"
        )
    }) || (pack.types.is_empty()
        && (folder == "mural_art" || folder.starts_with("versus_screen")))
    {
        Kind::Render
    } else {
        return None;
    };
    Some(PackRule {
        kind,
        max_outfit: u32::MAX,
        reviewed: false,
    })
}

pub(super) type Codes = BTreeMap<String, BTreeSet<String>>;

pub(super) fn resolve_codes(root: &Path, game: &Game, base: &BaseConfig, rule: PackRule) -> Codes {
    let mut codes = Codes::new();
    if !game.known() {
        return codes;
    }
    for (label, entry) in &base.character_to_codename {
        let candidates = codes.entry(entry.codename.clone()).or_default();
        for name in [Some(label.as_str()), entry.smashgg_name.as_deref()]
            .into_iter()
            .flatten()
        {
            candidates.extend(canonical_character_for_catalog(root, game.id(), name));
        }
    }
    // Scope the overrides to the reviewed pack layouts. Mii classes stay
    // unresolved because JABS has one shared Mii Fighter roster entry.
    if rule.reviewed {
        let overrides: &[(&str, &str)] = match game.id() {
            "tekken-8" => &[("kin", "King"), ("jac", "Jack-8")],
            "super-smash-bros-ultimate" => &[
                ("koopa", "Bowser"),
                ("gamewatch", "Mr Game and Watch"),
                ("eflame", "Pyra and Mythra"),
            ],
            "blazblue-centralfiction" => &[
                ("BangShishigami", "Bang"),
                ("CarlClover", "Carl"),
                ("CelicaAMercury", "Celica"),
                ("HibikiKohaku", "Hibiki"),
                ("IronTager", "Tager"),
                ("JinKisaragi", "Jin"),
                ("KaguraMutsuki", "Kagura"),
                ("Lambda11", "Lambda-11"),
                ("LitchiFayeLing", "Litchi"),
                ("MaiNatsume", "Mai"),
                ("MakotoNanaya", "Makoto"),
                ("Mu12", "Mu-12"),
                ("NaotoKurogane", "Naoto"),
                ("NinethePhantom", "Nine"),
                ("NoelVermillion", "Noel"),
                ("Nu13", "Nu-13"),
                ("PlatinumtheTrinity", "Platinum"),
                ("RachelAlucard", "Rachel"),
                ("RagnatheBloodedge", "Ragna"),
                ("ReliusClover", "Relius"),
                ("TsubakiYayoi", "Tsubaki"),
                ("ValkenhaynRHellsing", "Valkenhayn"),
                ("YuukiTerumi", "Terumi"),
            ],
            "fatal-fury-city-of-the-wolves" => &[("Kim", "Kim Kaphwan")],
            "king-of-fighters-xv" => &[
                ("Krohnen", "Krohnen"),
                ("TheKingofDinosaurs", "King of Dinosaurs"),
            ],
            "melty-blood-type-lumina" => &[("Count", "Count of Monte Cristo")],
            "ultimate-marvel-vs-capcom-3" => &[("DrStrange", "Dr Strange")],
            _ => &[],
        };
        for &(code, character) in overrides {
            if let Some(candidates) = codes.get_mut(code) {
                *candidates = BTreeSet::from([character.to_owned()]);
            }
        }
    }
    codes
}

pub(super) fn resolve_online_codes(
    root: &Path,
    game: &Game,
    base: &BaseConfig,
    rule: PackRule,
) -> Codes {
    if game.known() {
        return resolve_codes(root, game, base, rule);
    }
    let mut codes = Codes::new();
    for (label, entry) in &base.character_to_codename {
        let name = match (base.smashgg_game_id, entry.codename.as_str()) {
            // The 2019 pack uses a spelling error as its filename codename.
            (Some(3568), "Haomaru") => "Haohmaru",
            _ => entry
                .smashgg_name
                .as_deref()
                .filter(|name| !name.trim().is_empty())
                .unwrap_or(label),
        };
        codes
            .entry(entry.codename.clone())
            .or_default()
            .insert(name.to_owned());
    }
    codes
}

#[derive(Clone, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub(super) struct Slot {
    pub kind: Kind,
    pub character: String,
    pub outfit: u32,
}

pub(super) type SlotKey = (Kind, String, u32);
pub(super) type ArtworkSlot = (String, u32);

impl Slot {
    pub(super) fn key(&self) -> SlotKey {
        let (character, outfit) = self.artwork_slot();
        (self.kind, character, outfit)
    }

    pub(super) fn artwork_slot(&self) -> ArtworkSlot {
        (normalize_character_label(&self.character), self.outfit)
    }
}

#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum SkipReason {
    InvalidFile,
    UnknownName,
    UnknownOutfit,
    DuplicateSlot,
    UnsupportedPack,
}

pub(super) fn map_filename(
    root: &Path,
    game: &Game,
    pack: &PackConfig,
    rule: PackRule,
    codes: &Codes,
    source: &str,
) -> Result<(Slot, String, Option<PixelEyePosition>), SkipReason> {
    if source.len() > 255 || raster_mime_type(source).is_none() {
        return Err(SkipReason::InvalidFile);
    }
    let (stem, extension) = source.rsplit_once('.').ok_or(SkipReason::InvalidFile)?;
    let digits_start = stem.trim_end_matches(|c: char| c.is_ascii_digit()).len();
    let codename = stem[..digits_start]
        .strip_prefix(&pack.prefix)
        .and_then(|name| name.strip_suffix(&pack.postfix))
        .filter(|name| !name.is_empty());
    let suffix = &stem[digits_start..];
    if !game.known() && codes.is_empty() {
        return is_regular_artwork_filename(source)
            .then(|| character_asset_slot(root, game.id(), source))
            .flatten()
            .map(|(character, outfit)| {
                (
                    Slot {
                        kind: rule.kind,
                        character,
                        outfit,
                    },
                    source.to_owned(),
                    codename.and_then(|name| source_eye_position(pack, name, suffix)),
                )
            })
            .ok_or(SkipReason::InvalidFile);
    }
    let codename = codename.ok_or(SkipReason::UnknownName)?;
    let matches = codes.get(codename).filter(|matches| matches.len() == 1);
    let character = matches
        .and_then(BTreeSet::first)
        .ok_or(SkipReason::UnknownName)?;
    let outfit = suffix.parse::<u32>()
        .ok()
        .filter(|number| *number <= rule.max_outfit)
        .ok_or(SkipReason::UnknownOutfit)?;

    let target = target_filename(character, outfit, extension).ok_or(SkipReason::UnknownName)?;
    let slot = Slot {
        kind: rule.kind,
        character: character.clone(),
        outfit,
    };
    if !character_asset_slot(root, game.id(), &target).is_some_and(|(name, number)| {
        normalize_character_label(&name) == normalize_character_label(&slot.character)
            && number == slot.outfit
    }) {
        return Err(SkipReason::UnknownName);
    }
    let eye_position = source_eye_position(pack, codename, suffix);
    Ok((slot, target, eye_position))
}

fn source_eye_position(pack: &PackConfig, codename: &str, suffix: &str) -> Option<PixelEyePosition> {
    let variants = pack.eyesights.get(codename)?;
    let point = variants.get(suffix).or_else(|| {
        let canonical_suffix = suffix.trim_start_matches('0');
        variants.get(if canonical_suffix.is_empty() && !suffix.is_empty() { "0" } else { canonical_suffix })
    })?;
    PixelEyePosition::deserialize(point).ok()
}

pub(super) fn target_filename(character: &str, outfit: u32, extension: &str) -> Option<String> {
    let placeholder = placeholder_filename(character)?;
    let base = placeholder.strip_suffix(".png")?;
    if normalize_character_label(base) != normalize_character_label(character) {
        return None;
    }
    let extension = extension.to_ascii_lowercase();
    let filename = if outfit == 0 {
        format!("{base}.{extension}")
    } else {
        format!("{base}-{outfit}.{extension}")
    };
    is_regular_artwork_filename(&filename).then_some(filename)
}
