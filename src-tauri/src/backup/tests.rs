use super::*;
use rusqlite::params;
use std::{fs::File, io::Write};
use zip::{ZipWriter, write::SimpleFileOptions};

fn parts(settings: bool, database: bool, assets: bool) -> Parts {
    Parts {
        settings,
        database,
        assets,
    }
}

fn fixture() -> Database {
    let database = Database::open(Path::new(":memory:")).unwrap();
    database
        .save_broadcast_surface(
            "funda-screen",
            "{\"artworkFraming\":{\"Ryu\":{\"x\":0.4,\"scale\":2}}}",
            "now",
        )
        .unwrap();
    let connection = database.connection.lock().unwrap();
    connection.execute(
        "INSERT INTO players(local_id, imported_profile, updated_at, seen_at) VALUES ('p1', '{}', 'now', 'now')",
        [],
    ).unwrap();
    connection
        .execute(
            "INSERT INTO player_versus_media VALUES ('p1', 'layout', '{}')",
            [],
        )
        .unwrap();
    connection
        .execute(
            "INSERT INTO startgg_cache VALUES ('cache', 'cached contents', 'now')",
            [],
        )
        .unwrap();
    drop(connection);
    database
}

#[test]
fn snapshots_only_selected_tables_and_restores_settings_without_replacing_players() {
    let fixture = fixture();
    let folder = tempfile::tempdir().unwrap();
    let file = folder.path().join("settings.sqlite");
    let settings = parts(true, false, false);
    data::snapshot(&fixture, &file, settings).unwrap();
    data::validate(&file, settings, true).unwrap();
    let snapshot = rusqlite::Connection::open(&file).unwrap();
    assert!(snapshot.prepare("SELECT * FROM players").is_err());
    assert!(snapshot.prepare("SELECT * FROM startgg_cache").is_err());

    fixture
        .save_broadcast_surface("funda-screen", "{}", "now")
        .unwrap();
    data::restore(&fixture, &file, settings, true, || Ok(())).unwrap();
    assert!(
        fixture
            .load_broadcast_surface("funda-screen")
            .unwrap()
            .unwrap()
            .contains("Ryu")
    );
    let retained: String = fixture
        .connection
        .lock()
        .unwrap()
        .query_row(
            "SELECT placement FROM player_versus_media WHERE player_id = 'p1'",
            [],
            |row| row.get(0),
        )
        .unwrap();
    assert_eq!(retained, "{}");
}

#[test]
fn cross_edition_restore_keeps_destination_layouts_and_imports_shared_profiles() {
    let source = fixture();
    let folder = tempfile::tempdir().unwrap();
    let path = folder.path().join("full.sqlite");
    data::snapshot(&source, &path, parts(true, true, false)).unwrap();
    let destination = Database::open(Path::new(":memory:")).unwrap();
    destination
        .save_broadcast_surface("funda-screen", "{\"keep\":true}", "now")
        .unwrap();
    data::restore(
        &destination,
        &path,
        parts(false, true, false),
        false,
        || Ok(()),
    )
    .unwrap();
    assert_eq!(
        destination
            .load_broadcast_surface("funda-screen")
            .unwrap()
            .unwrap(),
        "{\"keep\":true}"
    );
    let connection = destination.connection.lock().unwrap();
    for (table, expected) in [("players", 1), ("player_versus_media", 0)] {
        let count: i64 = connection
            .query_row(&format!("SELECT count(*) FROM {table}"), [], |row| {
                row.get(0)
            })
            .unwrap();
        assert_eq!(count, expected);
    }
}

#[test]
fn archive_round_trip_merges_assets_and_rejects_path_traversal() {
    let temp = tempfile::tempdir().unwrap();
    let directory = temp.path();
    let source = directory.join("source");
    fs::create_dir_all(source.join("SF6/characters")).unwrap();
    fs::write(source.join("SF6/characters/Ryu.png"), b"art").unwrap();
    let file = directory.join("backup.zip");
    let assets = parts(false, false, true);
    let manifest = Manifest::new(assets, None).unwrap();
    archive::create(&file, &manifest, None, &[source], None).unwrap();
    let (zip, read_manifest) = archive::inspect(&file).unwrap();
    assert_eq!(manifest, read_manifest);
    let staging = directory.join("staging");
    archive::extract(zip, &staging, assets, true).unwrap();
    let destination = directory.join("destination");
    fs::create_dir_all(&destination).unwrap();
    fs::write(destination.join("keep.txt"), "keep").unwrap();
    let mut restore = archive::RestoreFiles::default();
    restore
        .merge_assets(&staging, &[destination.clone()])
        .unwrap();
    restore.commit();
    assert_eq!(
        fs::read(destination.join("SF6/characters/Ryu.png")).unwrap(),
        b"art"
    );
    assert!(destination.join("keep.txt").is_file());

    let malicious = directory.join("malicious.zip");
    let mut zip = ZipWriter::new(File::create(&malicious).unwrap());
    zip.start_file("manifest.json", SimpleFileOptions::default())
        .unwrap();
    zip.write_all(&serde_json::to_vec(&manifest).unwrap())
        .unwrap();
    zip.start_file("game-assets/../escaped.png", SimpleFileOptions::default())
        .unwrap();
    zip.write_all(b"outside").unwrap();
    zip.finish().unwrap();
    assert!(archive::inspect(&malicious).is_err());
}

#[test]
fn failed_apply_rolls_back_database_changes() {
    let database = fixture();
    let folder = tempfile::tempdir().unwrap();
    let file = folder.path().join("players.sqlite");
    let selected = parts(false, true, false);
    data::snapshot(&database, &file, selected).unwrap();
    database
        .connection
        .lock()
        .unwrap()
        .execute("UPDATE players SET updated_at = ?1", params!["newer"])
        .unwrap();
    assert!(
        data::restore(&database, &file, selected, true, || Err(
            "write failed".into()
        ))
        .is_err()
    );
    let updated: String = database
        .connection
        .lock()
        .unwrap()
        .query_row("SELECT updated_at FROM players", [], |row| row.get(0))
        .unwrap();
    assert_eq!(updated, "newer");
    let original = folder.path().join("original.png");
    let replacement = folder.path().join("replacement.png");
    let added = folder.path().join("added.png");
    fs::write(&original, b"original").unwrap();
    fs::write(&replacement, b"replacement").unwrap();
    {
        let mut files = archive::RestoreFiles::default();
        files.replace(&replacement, &original).unwrap();
        files.replace(&replacement, &added).unwrap();
    }
    assert_eq!(fs::read(original).unwrap(), b"original");
    assert!(!added.exists());
}

#[test]
fn startup_applies_a_full_backup_and_consumes_its_pending_restore() {
    let directory = tempfile::tempdir().unwrap();
    let directory = directory.path();
    let roots = |base: &Path| {
        archive::ASSET_NAMES
            .iter()
            .map(|name| base.join(name))
            .collect::<Vec<_>>()
    };
    let pending = directory.join(PENDING);
    fs::create_dir(&pending).unwrap();
    let source = fixture();
    let parts = parts(true, true, true);
    let preferences = OperatorPreferences {
        locale: Locale::LatinAmericanSpanish,
        quick_start_dismissed: true,
    };
    let source_assets = directory.join("source");
    fs::create_dir_all(source_assets.join("game-assets")).unwrap();
    fs::write(source_assets.join("game-assets/portrait.png"), b"portrait").unwrap();
    fs::create_dir_all(source_assets.join("fonts/file-a")).unwrap();
    fs::write(source_assets.join("fonts/file-a/font"), b"source font").unwrap();
    fs::write(source_assets.join("fonts/file-a/name"), "Source font").unwrap();
    let source_allowlist = directory.join("source-allowlist.txt");
    fs::write(&source_allowlist, "# saved words").unwrap();
    let archive_path = directory.join("source.zip");
    make_backup(
        &source,
        &roots(&source_assets),
        &source_allowlist,
        &archive_path,
        parts,
        Some(preferences),
    )
    .unwrap();
    let (zip, manifest) = archive::inspect(&archive_path).unwrap();
    archive::extract(zip, &pending, parts, true).unwrap();
    fs::write(
        pending.join("restore.json"),
        serde_json::to_vec(&Pending { parts, manifest }).unwrap(),
    )
    .unwrap();
    let allowlist = directory.join(archive::ALLOWLIST);
    let destination = Database::open(Path::new(":memory:")).unwrap();
    let assets = directory.join("assets");
    // These edits happen after the restore has been staged.
    destination
        .save_broadcast_surface("funda-screen", "{\"lateEdit\":true}", "later")
        .unwrap();
    fs::create_dir_all(assets.join("fonts/file-a")).unwrap();
    fs::write(assets.join("fonts/file-a/font"), b"latest font").unwrap();
    let late_preferences = OperatorPreferences {
        locale: Locale::English,
        quick_start_dismissed: true,
    };
    write_recovery_preferences(&pending, late_preferences).unwrap();
    let restored = apply_pending(directory, &destination, &roots(&assets), &allowlist);
    assert_eq!(restored, Some(preferences));
    assert!(
        destination
            .load_broadcast_surface("funda-screen")
            .unwrap()
            .unwrap()
            .contains("Ryu")
    );
    assert_eq!(
        fs::read(assets.join("game-assets/portrait.png")).unwrap(),
        b"portrait"
    );
    assert_eq!(
        fs::read(assets.join("fonts/file-a/font")).unwrap(),
        b"source font"
    );
    assert_eq!(
        fs::read_to_string(assets.join("fonts/file-a/name")).unwrap(),
        "Source font"
    );
    assert_eq!(fs::read_to_string(allowlist).unwrap(), "# saved words");
    assert!(!pending.exists());
    let safety_copy = fs::read_dir(directory.join("backup-recovery"))
        .unwrap()
        .next()
        .unwrap()
        .unwrap()
        .path();
    let (zip, manifest) = archive::inspect(&safety_copy).unwrap();
    assert_eq!(manifest.preferences, Some(late_preferences));
    let recovery = directory.join("recovery-check");
    archive::extract(zip, &recovery, parts, true).unwrap();
    assert_eq!(
        fs::read(recovery.join("fonts/file-a/font")).unwrap(),
        b"latest font"
    );
    let saved = rusqlite::Connection::open(recovery.join("jabs.sqlite")).unwrap();
    let previous: String = saved
        .query_row(
            "SELECT payload FROM broadcast_surfaces WHERE surface_id = 'funda-screen'",
            [],
            |row| row.get(0),
        )
        .unwrap();
    assert_eq!(previous, "{\"lateEdit\":true}");
}

#[test]
fn a_restore_waits_for_a_safety_copy_before_overwriting_assets() {
    let directory = tempfile::tempdir().unwrap();
    let directory = directory.path();
    let pending = directory.join(PENDING);
    fs::create_dir_all(pending.join("game-assets")).unwrap();
    fs::write(pending.join("game-assets/portrait.png"), b"would replace").unwrap();
    let parts = parts(false, false, true);
    let manifest = Manifest::new(parts, None).unwrap();
    fs::write(
        pending.join("restore.json"),
        serde_json::to_vec(&Pending { parts, manifest }).unwrap(),
    )
    .unwrap();

    let assets = directory.join("assets");
    fs::create_dir(&assets).unwrap();
    fs::write(assets.join("portrait.png"), b"keep").unwrap();
    fs::write(directory.join("backup-recovery"), b"blocks safety copy").unwrap();
    let destination = Database::open(Path::new(":memory:")).unwrap();
    apply_pending(
        directory,
        &destination,
        &[assets.clone()],
        &directory.join(archive::ALLOWLIST),
    );

    assert_eq!(fs::read(assets.join("portrait.png")).unwrap(), b"keep");
    assert_eq!(
        destination.recovery_notices().unwrap(),
        ["backup.restoreNotStarted"]
    );
    assert!(!pending.exists());
}

#[test]
fn database_backup_restores_match_history_and_accepts_older_snapshots() {
    let db = fixture();
    let folder = tempfile::tempdir().unwrap();
    let file = folder.path().join("records.sqlite");
    let selection = parts(false, true, false);
    db.connection.lock().unwrap().execute_batch("
        INSERT INTO players(local_id, imported_profile, updated_at, seen_at)
          VALUES ('p2', '{}', 'now', 'now');
        INSERT INTO match_notes VALUES('tekken-8','p1','p2','Earlier tally');
        INSERT INTO match_history(id,game,winner,loser,played,event,round,online,source)
          VALUES ('manual:abc','tekken-8','p1','p2',100,'Major','',0,'manual');
    ").unwrap();
    data::snapshot(&db, &file, selection).unwrap();
    let target=Database::open(Path::new(":memory:")).unwrap();
    let restore=||{
        data::validate(&file,selection,true).unwrap();
        data::restore(&target,&file,selection,true,||Ok(())).unwrap();
        target.connection.lock().unwrap().query_row("SELECT count(*) FROM match_history WHERE winner='p1' AND online=0",[],|r|r.get::<_,i64>(0)).unwrap()
    };
    assert_eq!(restore(),1);
    let text:String=target.connection.lock().unwrap().query_row("SELECT note FROM match_notes",[],|r|r.get(0)).unwrap();
    assert_eq!(text,"Earlier tally");
    rusqlite::Connection::open(&file).unwrap().execute_batch("DROP TABLE match_history; DROP TABLE match_notes;").unwrap();
    assert_eq!(restore(),0);
}
