use super::{
    Error, Importer,
    merge::{self, Status},
    planner::Kind,
    source::{self, Selection},
};
use crate::catalogs::list_game_character_assets;
use serde_json::{Value, json};
use std::{fs, io::Cursor, path::Path};

fn config(path: &Path, value: Value) {
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, serde_json::to_vec(&value).unwrap()).unwrap();
}

fn base(game: u32, characters: Value) -> Value {
    json!({
        "name": "Pack game",
        "smashgg_game_id": game,
        "version": "1",
        "credits": "Game credits",
        "character_to_codename": characters
    })
}

fn pack(kind: &str, prefix: &str, postfix: &str, version: &str) -> Value {
    json!({
        "name": "Pack artwork",
        "type": [kind],
        "prefix": prefix,
        "postfix": postfix,
        "version": version,
        "credits": "Artwork credits"
    })
}

fn raster(path: &Path, pixel: u8) -> Vec<u8> {
    let image = image::RgbImage::from_pixel(1, 1, image::Rgb([pixel, 80, 160]));
    let mut bytes = Cursor::new(Vec::new());
    image.write_to(&mut bytes, image::ImageFormat::Png).unwrap();
    let bytes = bytes.into_inner();
    fs::write(path, &bytes).unwrap();
    bytes
}

#[test]
fn reviewed_pack_names_map_to_all_built_in_catalogs() {
    // One filename and its upstream metadata per roster. The collision between
    // Fatal Fury's Kim and its start.gg alias needs the reviewed pack version.
    let examples = [
        (43868, "1", "file_", "_", "Bison", "M. Bison", "M. Bison", 0),
        (33945, "1", "full_", "_", "Bed", "Bedman?", "Bedman", 0),
        (
            49783,
            "26.10.27.74688",
            "TK8_ch_",
            "_icon_new_webp_",
            "jac",
            "Jack-8",
            "Jack-8",
            0,
        ),
        (
            1386,
            "26.07.31.49734",
            "chara_1_",
            "_",
            "koopajr",
            "Bowser Jr.",
            "Bowser Jr-7",
            7,
        ),
        (
            114292,
            "26.09.15.66702",
            "file_",
            "_",
            "Aang",
            "Aang",
            "Aang",
            0,
        ),
        (
            64423,
            "26.10.30.80994",
            "file_",
            "_",
            "Ahri",
            "Ahri",
            "Ahri",
            0,
        ),
        (
            107706,
            "26.10.29.36023",
            "file_",
            "_",
            "Champion",
            "The Champion",
            "Champion",
            0,
        ),
        (
            37,
            "26.07.31.49734",
            "full_",
            "_",
            "Lambda11",
            "Λ-No.11-",
            "Lambda-11",
            0,
        ),
        (
            73221,
            "26.10.08.56145",
            "file_",
            "_",
            "Kim",
            "Kim Kaphwan",
            "Kim Kaphwan",
            0,
        ),
        (
            48548,
            "26.09.21.81779",
            "full_",
            "_",
            "Narmaya",
            "Narmaya",
            "Narmaya-1",
            1,
        ),
        (
            36963,
            "26.07.31.49734",
            "full_",
            "_",
            "TheKingofDinosaurs",
            "The King of Dinosaurs",
            "King of Dinosaurs",
            0,
        ),
        (
            36865,
            "26.07.31.49734",
            "full_",
            "_",
            "Count",
            "The Count of Monte Cristo",
            "Count of Monte Cristo",
            0,
        ),
        (
            48599,
            "26.07.31.49734",
            "file_",
            "_",
            "Scorpion",
            "Scorpion",
            "Scorpion",
            0,
        ),
        (
            18,
            "26.07.31.49734",
            "file_",
            "_",
            "Haggar",
            "Mike Haggar",
            "Haggar",
            0,
        ),
        (
            50203,
            "26.10.29.36023",
            "full_",
            "_",
            "yuzuriha",
            "Yuzuriha",
            "Yuzuriha",
            0,
        ),
        (1, "26.07.31.49734", "", "_", "fox", "Fox", "Fox-3", 3),
        (
            53945,
            "26.08.19.63383",
            "",
            "-3D_",
            "Zetterburn",
            "Zetterburn",
            "Zetterburn",
            0,
        ),
    ];
    let temp = tempfile::tempdir().unwrap();
    let path = temp.path().canonicalize().unwrap();
    let root = path.join("library");
    for (id, version, prefix, postfix, codename, name, target, number) in examples {
        let folder = path.join(id.to_string());
        let mut metadata = base(id, json!({name: { "codename": codename }}));
        if id == 73221 {
            metadata["character_to_codename"][name]["smashgg_name"] = json!("Kim");
        }
        config(&folder.join("base_files/config.json"), metadata);
        config(
            &folder.join("full/config.json"),
            pack("full", prefix, postfix, version),
        );
        raster(
            &folder
                .join("full")
                .join(format!("{prefix}{codename}{postfix}{number:02}.png")),
            50,
        );

        let plan = source::inspect(&root, Selection::GameFolder(folder)).unwrap();
        assert!(plan.game.known());
        assert_eq!(plan.images.len(), 1, "game {id}");
        let (slot, image) = plan.images.first_key_value().unwrap();
        assert_eq!(slot.outfit, number);
        assert_eq!(image.target, format!("{target}.png"));
    }
}

#[test]
fn paired_preview_installs_verified_artwork_and_preserves_existing_slots_on_repeat() {
    let temp = tempfile::tempdir().unwrap();
    let path = temp.path().canonicalize().unwrap();
    let root = path.join("library");
    let game = root.join("street-fighter-6");
    fs::create_dir_all(game.join("characters")).unwrap();
    let source_folder = path.join("sf6");
    let full = source_folder.join("full");
    let base_path = source_folder.join("base_files/config.json");
    let portraits = source_folder.join("base_files/icon");
    config(
        &base_path,
        base(
            43868,
            json!({
                "M. Bison": {"codename":"Bison"},
                "A.K.I.": {"codename":"AKI"},
                "Ryu": {"codename":"Ryu"},
                "Ken": {"codename":"Ken"}
            }),
        ),
    );
    config(&full.join("config.json"), pack("full", "file_", "_", "1"));
    let mut portrait_pack = pack("portrait", "", "_", "1");
    portrait_pack["eyesights"] = json!({ "AKI": { "2": { "x": 0.25, "y": 0.5 } } });
    config(&portraits.join("config.json"), portrait_pack);
    let original = raster(&game.join("characters/Dictator-2.png"), 12);
    let new = raster(&full.join("file_Bison_0.png"), 35);
    raster(&full.join("file_Bison_2.png"), 60);
    raster(&portraits.join("AKI_2.png"), 50);
    raster(&full.join("file_AKI_2.png"), 51);
    raster(&full.join("file_Ryu_0.png"), 50);
    raster(&full.join("file_Ryu_00.png"), 50);
    fs::write(full.join("file_Ken_0.png"), b"\x89PNG\r\n\x1a\n").unwrap();
    fs::write(game.join("characters/M. Bison.png"), []).unwrap();
    #[cfg(unix)]
    std::os::unix::fs::symlink(full.join("file_Bison_0.png"), portraits.join("Ken_0.png")).unwrap();

    let importer = Importer::default();
    assert!(source::matches_game_folder(
        &source_folder,
        "street-fighter-6"
    ));
    assert!(!source::matches_game_folder(&source_folder, "tekken-8"));
    let pick = || Selection::GameFolder(source_folder.clone());
    let preview = importer.preview(&root, pick()).unwrap();
    assert_eq!(preview.credits[0].credits, "Game credits");
    assert_eq!(preview.credits[2].credits, "Artwork credits");
    let aki = preview
        .characters
        .iter()
        .find(|character| character.name == "A.K.I.")
        .unwrap();
    assert_eq!(aki.outfits[0].number, 1);
    assert_eq!(aki.outfits[0].portrait, Some(Status::Ready));
    assert_eq!(aki.outfits[1].number, 2);
    assert_eq!(aki.outfits[1].render, Some(Status::Ready));
    assert_eq!(preview.skipped.len(), if cfg!(unix) { 4 } else { 3 });
    let database = test_database();
    let outcome = importer.install(&root, &database, preview.id, true, true).unwrap();
    assert_eq!(outcome.installed, 3);
    assert!(!outcome.needs_retry);
    assert_eq!(fs::read(game.join("characters/M. Bison.png")).unwrap(), new);
    assert_eq!(
        fs::read(game.join("characters/Dictator-2.png")).unwrap(),
        original
    );
    let assets =
        serde_json::to_value(list_game_character_assets(&root, "street-fighter-6").unwrap())
            .unwrap();
    let aki = assets
        .as_array()
        .unwrap()
        .iter()
        .find(|asset| asset["character"] == "A.K.I.")
        .unwrap();
    assert_eq!(aki["variants"][0]["assetId"], "A.K.I-1.png");
    assert_eq!(aki["variants"][1]["assetId"], "A.K.I-2.png");

    let shifted = game.join("characters/A.K.I-1.png");
    let saved = fs::read(&shifted).unwrap();
    let point = crate::artwork_eye_positions::find(&database, "street-fighter-6", "A.K.I-1.png", &saved).unwrap();
    assert_eq!(point.header(), "0.25,0.5");
    let replacement = fs::read(game.join("characters/A.K.I-2.png")).unwrap();
    assert!(crate::artwork_eye_positions::find(&database, "street-fighter-6", "A.K.I-1.png", &replacement).is_none());

    fs::write(game.join("characters/A.K.I-3.png"), &saved).unwrap();
    let reopened_library = test_database();
    merge::recover_at_startup(&root, &reopened_library);
    let blob = source::git_blob_sha(&saved);
    let point = serde_json::from_value(json!({ "x": 0.25, "y": 0.5 })).unwrap();
    let points = [((saved.len() as u64, blob.as_str()), point)].into_iter().collect();
    assert_eq!(merge::import_eye_positions(&root, &reopened_library, "street-fighter-6", &points).unwrap(), 1);
    assert_eq!(merge::import_eye_positions(&root, &reopened_library, "street-fighter-6", &points).unwrap(), 0);
    assert_eq!(crate::artwork_eye_positions::find(&reopened_library, "street-fighter-6", "A.K.I-1.png", &saved).unwrap().header(), "0.25,0.5");
    assert!(crate::artwork_eye_positions::find(&reopened_library, "street-fighter-6", "A.K.I-2.png", &replacement).is_none());
    assert!(crate::artwork_eye_positions::find(&reopened_library, "street-fighter-6", "A.K.I-3.png", &saved).is_none());

    fs::write(game.join("characters/M. Bison.png"), b"local edit").unwrap();
    let repeat = importer.preview(&root, pick()).unwrap();
    let aki = repeat
        .characters
        .iter()
        .find(|character| character.name == "A.K.I.")
        .unwrap();
    assert_eq!(aki.outfits[0].portrait, Some(Status::Present));
    let bison = repeat
        .characters
        .iter()
        .find(|character| character.name == "M. Bison")
        .unwrap();
    assert!(
        bison
            .outfits
            .iter()
            .all(|outfit| outfit.render == Some(Status::Conflict))
    );
    assert!(matches!(
        importer.install(&root, &test_database(), repeat.id, true, true),
        Err(Error::NothingSelected)
    ));
    assert_eq!(
        fs::read(game.join("characters/M. Bison.png")).unwrap(),
        b"local edit"
    );
}

#[test]
fn filename_based_import_preserves_names_and_revalidates_sources_and_destinations() {
    let temp = tempfile::tempdir().unwrap();
    let path = temp.path().canonicalize().unwrap();
    let folder = path.join("source");
    let root = path.join("library");
    let library = root.join("game-of-champs");
    fs::create_dir_all(&root).unwrap();
    config(
        &folder.join("base_files/config.json"),
        json!({"name":"Game of Champs™","version":"1","character_to_codename":{"Different Name":{"codename":"My-Hero"}}}),
    );
    config(
        &folder.join("full/config.json"),
        pack("full", "irrelevant", "_", "1"),
    );
    let full = folder.join("full");
    raster(&full.join("My-Hero_2.png"), 40);
    let source = full.join("My Other Hero.png");
    raster(&source, 60);

    let inspect = || source::inspect(&root, Selection::GameFolder(folder.clone())).unwrap();
    let plan = inspect();
    assert!(!plan.game.known());
    assert_eq!(plan.game.id(), "game-of-champs");
    assert!(!library.exists());
    let preview = merge::statuses(&root, &plan).unwrap();
    let selected = [Kind::Render].into_iter().collect();

    raster(&source, 61);
    assert!(matches!(
        merge::install(&root, &test_database(), &plan, &preview, &selected),
        Err(Error::SourceChanged)
    ));
    assert!(!library.join("characters").exists());

    let plan = inspect();
    let preview = merge::statuses(&root, &plan).unwrap();
    fs::create_dir_all(library.join("characters")).unwrap();
    let local = library.join("characters/my hero (2).webp");
    fs::write(&local, b"local artwork").unwrap();
    let outcome = merge::install(&root, &test_database(), &plan, &preview, &selected).unwrap();
    assert_eq!((outcome.installed, outcome.preserved), (1, 1));
    assert!(library.join("characters/My Other Hero.png").is_file());
    assert_eq!(fs::read(&local).unwrap(), b"local artwork");
    assert!(!library.join("characters/My-Hero_2.png").exists());
}

#[test]
fn online_packs_preserve_local_art_and_track_exact_files_across_outfits() {
    let temp = tempfile::tempdir().unwrap();
    let path = temp.path().canonicalize().unwrap();
    let root = path.join("library");
    let art = root.join("street-fighter-6/characters");
    fs::create_dir_all(&art).unwrap();
    let original = raster(&art.join("Ryu.png"), 20);

    let source_dir = path.join("alternative");
    config(
        &source_dir.join("base_files/config.json"),
        base(
            43868,
            json!({
                "Ryu": { "codename": "Ryu" }
            }),
        ),
    );
    config(
        &source_dir.join("full/config.json"),
        pack("full", "file_", "_", "1"),
    );
    let alternate = raster(&source_dir.join("full/file_Ryu_0.png"), 40);
    let outfit = raster(&source_dir.join("full/file_Ryu_1.png"), 70);
    let plan = source::inspect(&root, Selection::GameFolder(source_dir)).unwrap();

    let blob_sha = source::git_blob_sha(&alternate);
    let first = plan
        .images
        .iter()
        .find(|(slot, _)| slot.outfit == 0)
        .unwrap();
    let second = plan
        .images
        .iter()
        .find(|(slot, _)| slot.outfit == 1)
        .unwrap();
    fn artwork<'a>(
        (slot, image): (&'a super::planner::Slot, &'a source::Image),
        blob_sha: &'a str,
    ) -> merge::OnlineArtwork<'a> {
        merge::OnlineArtwork {
            slot,
            target: &image.target,
            blob_sha,
        }
    }
    let library = || {
        merge::OnlineLibrary::read(&root, plan.game.id(), |size| size > 0, None).unwrap()
    };
    assert_eq!(
        library().outfit_in_library(&artwork(first, &source::git_blob_sha(&original))),
        Some(0)
    );
    assert_eq!(
        library().outfit_in_library(&artwork(first, &blob_sha)),
        None
    );
    let outfit_blob = source::git_blob_sha(&outfit);
    let pack = [artwork(first, &blob_sha), artwork(second, &outfit_blob)];
    let preview = library().placements(pack).unwrap();
    assert!(matches!(
        preview[..],
        [
            merge::OnlinePlacement::Save { outfit: 2, .. },
            merge::OnlinePlacement::Save { outfit: 1, .. }
        ]
    ));

    // A different character's artwork must not divert the first outfit past
    // the empty default that JABS created from the roster.
    let mixed = path.join("mixed");
    let characters = mixed.join("street-fighter-6/characters");
    fs::create_dir_all(&characters).unwrap();
    let ken = raster(&characters.join("Ken.png"), 90);
    crate::catalogs::prepare_character_files(&mixed, plan.game.id(), &["Ryu".into()]).unwrap();
    let preview = merge::OnlineLibrary::read(&mixed, plan.game.id(), |size| size > 0, None)
        .unwrap()
        .placements(pack)
        .unwrap();
    assert!(matches!(
        preview[..],
        [
            merge::OnlinePlacement::Save { outfit: 0, replace: true, .. },
            merge::OnlinePlacement::Save { outfit: 1, replace: false, .. }
        ]
    ));
    let result = merge::install_online(&mixed, &test_database(), &plan, Kind::Render, &pack).unwrap();
    assert_eq!(result.installed, 2);
    assert_eq!(fs::read(characters.join("Ryu.png")).unwrap(), alternate);
    assert_eq!(fs::read(characters.join("Ryu-1.png")).unwrap(), outfit);
    assert_eq!(fs::read(characters.join("Ken.png")).unwrap(), ken);

    let result = merge::install_online(&root, &test_database(), &plan, Kind::Render, &pack).unwrap();
    assert_eq!(result.installed, 2);
    assert_eq!(fs::read(art.join("Ryu.png")).unwrap(), original);
    assert_eq!(fs::read(art.join("Ryu-1.png")).unwrap(), outfit);
    assert_eq!(fs::read(art.join("Ryu-2.png")).unwrap(), alternate);
    assert_eq!(
        library().outfit_in_library(&artwork(first, &blob_sha)),
        Some(2)
    );
    assert_eq!(
        merge::install_online(&root, &test_database(), &plan, Kind::Render, &pack)
            .unwrap()
            .installed,
        0
    );
}

#[test]
fn later_portrait_packs_install_as_outfits_in_the_character_library() {
    let temp = tempfile::tempdir().unwrap();
    let path = temp.path().canonicalize().unwrap();
    let root = path.join("library");
    let game = root.join("street-fighter-6");
    let renders = game.join("characters");

    let source_dir = path.join("portrait-pack");
    config(
        &source_dir.join("base_files/config.json"),
        base(
            43868,
            json!({
                "Ryu": { "codename": "Ryu" },
                "Ken": { "codename": "Ken" }
            }),
        ),
    );
    let source_portraits = source_dir.join("base_files/icon");
    config(
        &source_portraits.join("config.json"),
        pack("portrait", "", "_", "1"),
    );
    let ryu = raster(&source_portraits.join("Ryu_0.png"), 30);
    let ken = raster(&source_portraits.join("Ken_0.png"), 60);
    let plan = source::inspect(&root, Selection::GameFolder(source_dir)).unwrap();

    let ryu_hash = source::git_blob_sha(&ryu);
    let ken_hash = source::git_blob_sha(&ken);
    let pack: Vec<_> = plan
        .images
        .iter()
        .map(|(slot, image)| merge::OnlineArtwork {
            slot,
            target: &image.target,
            blob_sha: if slot.character == "Ryu" {
                &ryu_hash
            } else {
                &ken_hash
            },
        })
        .collect();
    let placements = || {
        merge::OnlineLibrary::read(&root, plan.game.id(), |size| size > 0, None)
            .unwrap()
            .placements(pack.iter().copied())
            .unwrap()
    };

    assert!(
        placements()
            .iter()
            .all(|slot| matches!(slot, merge::OnlinePlacement::Save { outfit: 0, .. }))
    );
    fs::create_dir_all(&renders).unwrap();
    raster(&renders.join("Ryu.png"), 90);
    assert!(
        placements()
            .iter()
            .all(|slot| matches!(slot, merge::OnlinePlacement::Save { outfit: 1, .. }))
    );

    let result = merge::install_online(&root, &test_database(), &plan, Kind::Portrait, &pack).unwrap();
    assert_eq!(result.installed, 2);
    assert_eq!(fs::read(renders.join("Ryu-1.png")).unwrap(), ryu);
    assert_eq!(fs::read(renders.join("Ken-1.png")).unwrap(), ken);
    assert!(!game.join("portraits").exists());

    // A previously imported default from the same pack lets a retry fill its
    // remaining defaults, even when other characters already have renders.
    fs::rename(renders.join("Ryu-1.png"), renders.join("Ryu.png")).unwrap();
    fs::remove_file(renders.join("Ken-1.png")).unwrap();
    assert!(matches!(
        placements()[..],
        [
            merge::OnlinePlacement::Save { outfit: 0, .. },
            merge::OnlinePlacement::Existing(0)
        ]
    ));
}

fn test_database() -> crate::database::Database {
    crate::database::Database::open(std::path::Path::new(":memory:")).unwrap()
}
