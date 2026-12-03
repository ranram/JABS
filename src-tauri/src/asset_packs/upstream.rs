use super::planner::{CATALOGS, custom_catalog_slug};
use serde::Deserialize;
use std::sync::OnceLock;

// The index contains the game names and start.gg IDs from base_files/config.json
// and artwork folder names from assets.json at this commit. Each game's
// base_files/icon config is checked separately because the release bundles it
// inside base_files instead of listing it as a separate pack. Individual
// games can pin a newer revision for artwork added since the release.
const COMMIT: &str = "01bbb95476cddb0dc22b4a704116530c1a8bb8cf";
const INDEX: &str = include_str!("../../resources/streamhelper_games.json");

#[derive(Deserialize)]
pub(super) struct ListedGame {
    pub directory: &'static str,
    name: String,
    pub videogame_id: Option<u32>,
    revision: Option<&'static str>,
    pub folders: Vec<&'static str>,
}

impl ListedGame {
    pub(super) fn revision(&self) -> &'static str {
        self.revision.unwrap_or(COMMIT)
    }
}

pub(super) fn game_for_catalog(
    slug: &str,
    videogame_id: Option<u32>,
) -> Option<&'static ListedGame> {
    static GAMES: OnceLock<Vec<ListedGame>> = OnceLock::new();
    let games =
        GAMES.get_or_init(|| serde_json::from_str(INDEX).expect("pinned artwork game index"));
    // Handle JABS catalog names that differ from the upstream titles when no
    // event or game selected in the application provides an ID.
    let preferred = CATALOGS
        .iter()
        .find(|(_, key, _)| *key == slug)
        .map(|(_, _, code)| *code)
        .or(match slug {
            "samurai-shodown" => Some("samsho2019"),
            "vampire-savior-the-lord-of-vampire" => Some("vsav"),
            _ => None,
        });
    let matches_title = |game: &ListedGame| {
        custom_catalog_slug(&game.name, None).as_deref() == Some(slug)
    };
    if let Some(id) = videogame_id {
        let candidates = || games.iter().filter(|game| game.videogame_id == Some(id));
        if candidates().next().is_some() {
            return unique(candidates())
                .or_else(|| candidates().find(|game| preferred == Some(game.directory)))
                .or_else(|| unique(candidates().filter(|game| matches_title(game))));
        }
    }
    unique(games.iter().filter(|game| matches_title(game)))
        .or_else(|| {
            let directory = match slug {
                // The upstream catalog files the SFIV artwork under its Ultra edition.
                "street-fighter-iv" | "street-fighter-4" | "ultra-street-fighter-4" => Some("usfiv"),
                _ if videogame_id.is_none() => preferred,
                _ => None,
            }?;
            games.iter().find(|game| game.directory == directory)
        })
}

fn unique<'a>(mut matches: impl Iterator<Item = &'a ListedGame>) -> Option<&'a ListedGame> {
    let first = matches.next()?;
    matches.next().is_none().then_some(first)
}

#[cfg(test)]
mod tests {
    use super::game_for_catalog;

    #[test]
    fn matches_games_whose_only_artwork_is_in_the_base_bundle() {
        for (slug, id, code) in [
            ("ultra-street-fighter-iv", 16, "usfiv"),
            ("mortal-kombat-11", 3200, "mk11"),
        ] {
            let game = game_for_catalog(slug, Some(id)).unwrap();
            assert_eq!(game.directory, code);
            assert_eq!(game.folders, ["base_files/icon"]);
        }
        assert_eq!(game_for_catalog("street-fighter-iv", None).unwrap().directory, "usfiv");
        assert_eq!(game_for_catalog("street-fighter-4", Some(16)).unwrap().directory, "usfiv");
        assert!(game_for_catalog("super-street-fighter-iv", None).is_none());
    }

    #[test]
    fn duplicate_ids_use_the_game_title_or_builtin_catalog() {
        for (slug, id, directory) in [
            ("melty-blood-type-lumina", 36865, "mbtl"),
            ("melty-blood-twi-lumina", 36865, "mbtl2"),
            ("x-men-children-of-the-atom", 9968, "xcota"),
            ("marvel-vs-capcom-clash-of-super-heroes", 9968, "mvc"),
        ] {
            assert_eq!(game_for_catalog(slug, Some(id)).unwrap().directory, directory);
        }
        assert!(game_for_catalog("startgg-game-9968", Some(9968)).is_none());
    }

    #[test]
    fn matches_titles_and_startgg_ids_without_selecting_another_edition() {
        for (slug, id, code) in [
            ("samurai-shodown", 3568, "samsho2019"),
            ("vampire-savior-the-lord-of-vampire", 582, "vsav"),
        ] {
            assert_eq!(game_for_catalog(slug, Some(id)).unwrap().directory, code);
            assert_eq!(game_for_catalog(slug, None).unwrap().directory, code);
            assert!(game_for_catalog(slug, Some(u32::MAX)).is_none());
        }
        assert_eq!(
            game_for_catalog("different-display-title", Some(582))
                .unwrap()
                .directory,
            "vsav"
        );
        assert_eq!(
            game_for_catalog("samurai-shodown-vi", None)
                .unwrap()
                .directory,
            "samsho6"
        );
    }
}
