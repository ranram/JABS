use super::{
    Error,
    planner::{ArtworkSlot, Kind, Slot, target_filename},
    source::{
        Credits, Image, Plan, decode_raster, directory_exists, git_blob_sha, hash, hex_hash, is_link, read_bounded,
    },
};
use crate::{
    artwork_eye_positions::{self, EyePosition, PixelEyePosition},
    catalogs::{MAX_CATALOG_RASTER_BYTES, character_asset_slot, is_regular_artwork_filename, raster_mime_type},
    database::Database,
};
use serde::{Deserialize, Serialize};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs::{self, File, OpenOptions},
    io::{self, ErrorKind, Write},
    path::{Path, PathBuf},
};
use tempfile::{Builder, NamedTempFile, TempDir};

const PENDING: &str = ".jabs-pack-streamhelper.pending.json";
const STAGING: &str = ".jabs-staging";
const RECEIPTS: &str = ".jabs-pack-streamhelper";
const MAX_JOURNAL_BYTES: u64 = 8 * 1024 * 1024;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Status {
    Ready,
    Present,
    Conflict,
}

enum Destination {
    Missing(PathBuf),
    Placeholder(PathBuf),
    Present,
    Conflict,
}

impl Destination {
    fn status(&self) -> Status {
        match self {
            Self::Missing(_) | Self::Placeholder(_) => Status::Ready,
            Self::Present => Status::Present,
            Self::Conflict => Status::Conflict,
        }
    }
}

struct Destinations {
    directory: PathBuf,
    slots: BTreeMap<ArtworkSlot, Vec<PathBuf>>,
}

impl Destinations {
    fn read(root: &Path, game: &str) -> Result<Self, Error> {
        let game_directory = root.join(game);
        let directory = game_directory.join("characters");
        let mut slots = BTreeMap::<ArtworkSlot, Vec<PathBuf>>::new();
        if directory_exists(root).map_err(|_| Error::Storage)?
            && directory_exists(&game_directory).map_err(|_| Error::Storage)?
            && directory_exists(&directory).map_err(|_| Error::Storage)?
        {
            for entry in fs::read_dir(&directory).map_err(|_| Error::Storage)? {
                let entry = entry.map_err(|_| Error::Storage)?;
                let name = entry.file_name();
                let Some(name) = name
                    .to_str()
                    .filter(|name| is_regular_artwork_filename(name))
                else {
                    continue;
                };
                if let Some((character, outfit)) = character_asset_slot(root, game, name) {
                    slots
                        .entry((crate::catalogs::normalize_character_label(&character), outfit))
                        .or_default()
                        .push(entry.path());
                }
            }
        }
        Ok(Self { directory, slots })
    }

    fn classify(&self, slot: &Slot, image: &Image) -> Destination {
        self.classify_target(slot, &image.target, |path| {
            read_bounded(path, MAX_CATALOG_RASTER_BYTES)
                .is_ok_and(|bytes| hash(&bytes) == image.source.digest)
        })
    }

    fn classify_target(
        &self,
        slot: &Slot,
        target_name: &str,
        matches_image: impl Fn(&Path) -> bool,
    ) -> Destination {
        let target = self.directory.join(target_name);
        let mut destination = Destination::Missing(target.clone());
        let mut present = false;
        for path in self.slots.get(&slot.artwork_slot()).into_iter().flatten() {
            let metadata = match fs::symlink_metadata(path) {
                Ok(metadata) if metadata.is_file() && !is_link(&metadata) => metadata,
                Err(error) if error.kind() == ErrorKind::NotFound => continue,
                _ => return Destination::Conflict,
            };
            if metadata.len() == 0 {
                let same_path_ignoring_case =
                    path.file_name()
                        .zip(target.file_name())
                        .is_some_and(|(left, right)| {
                            left.to_string_lossy()
                                .eq_ignore_ascii_case(&right.to_string_lossy())
                        });
                if path == &target
                    || (same_path_ignoring_case
                        && fs::symlink_metadata(&target).is_ok_and(|entry| {
                            entry.is_file() && !is_link(&entry) && entry.len() == 0
                        }))
                {
                    destination = Destination::Placeholder(path.clone());
                }
                continue;
            }
            if matches_image(path) {
                present = true;
            } else {
                return Destination::Conflict;
            }
        }
        if present {
            Destination::Present
        } else {
            destination
        }
    }
}

#[derive(Clone, Copy)]
pub(super) struct OnlineArtwork<'a> {
    pub slot: &'a Slot,
    pub target: &'a str,
    pub blob_sha: &'a str,
}

pub(super) enum OnlinePlacement {
    Existing(u32),
    Save {
        outfit: u32,
        path: PathBuf,
        replace: bool,
    },
}

pub(super) struct OnlineLibrary {
    destinations: Destinations,
    occupied: BTreeSet<(String, u32)>,
    blobs: BTreeMap<(String, String), BTreeSet<u32>>,
    imported_blobs: BTreeSet<(String, String)>,
}

impl OnlineLibrary {
    pub(super) fn read(
        root: &Path,
        game: &str,
        include_size: impl Fn(u64) -> bool,
        database: Option<&Database>,
    ) -> Result<Self, Error> {
        let imported = match database {
            Some(database) => artwork_eye_positions::imported_files(database, game).map_err(|_| Error::Storage)?,
            None => BTreeMap::new(),
        };
        let destinations = Destinations::read(root, game)?;
        let occupied = destinations.slots.iter()
            .filter_map(|((character, outfit), paths)| {
                paths
                    .iter()
                    .any(|path| {
                        fs::symlink_metadata(path).is_ok_and(|metadata| {
                            metadata.is_file() && !is_link(&metadata) && metadata.len() > 0
                        })
                    })
                    .then_some((character.clone(), *outfit))
            })
            .collect();
        let mut blobs = BTreeMap::<_, BTreeSet<_>>::new();
        let mut imported_blobs = BTreeSet::new();
        for ((character, outfit), paths) in &destinations.slots {
            for path in paths {
                if !fs::symlink_metadata(path).is_ok_and(|metadata| {
                    metadata.is_file() && !is_link(&metadata) && include_size(metadata.len())
                }) {
                    continue;
                }
                if let Ok(bytes) = read_bounded(path, MAX_CATALOG_RASTER_BYTES) {
                    let key = (character.clone(), git_blob_sha(&bytes));
                    let known_import = path.file_name().and_then(|name| name.to_str())
                        .and_then(|asset_id| imported.get(asset_id))
                        .is_some_and(|digests| digests.contains(&hex_hash(hash(&bytes))));
                    if known_import {
                        imported_blobs.insert(key.clone());
                    }
                    blobs
                        .entry(key)
                        .or_default()
                        .insert(*outfit);
                }
            }
        }
        Ok(Self {
            destinations,
            occupied,
            blobs,
            imported_blobs,
        })
    }

    pub(super) fn outfit_in_library(&self, image: &OnlineArtwork<'_>) -> Option<u32> {
        let (character, _) = image.slot.artwork_slot();
        let outfits = self.blobs.get(&(character, image.blob_sha.to_owned()))?;
        outfits
            .get(&image.slot.outfit)
            .or_else(|| outfits.first())
            .copied()
    }

    pub(super) fn was_imported(&self, image: &OnlineArtwork<'_>) -> bool {
        let (character, _) = image.slot.artwork_slot();
        self.imported_blobs.contains(&(character, image.blob_sha.to_owned()))
    }

    pub(super) fn placements<'a>(
        &self,
        images: impl IntoIterator<Item = OnlineArtwork<'a>>,
    ) -> Result<Vec<OnlinePlacement>, Error> {
        let images: Vec<_> = images
            .into_iter()
            .map(|image| {
                let existing = self.outfit_in_library(&image);
                (image, existing)
            })
            .collect();
        // An incomplete default pack can fill its missing defaults on retry.
        let use_default =
            self.occupied.is_empty() || images.iter().any(|(_, existing)| *existing == Some(0));
        let mut reserved = BTreeMap::<String, BTreeSet<u32>>::new();
        let pending = images
            .iter()
            .filter(|(_, existing)| existing.is_none())
            .map(|(image, _)| image.slot.artwork_slot());
        let local = self
            .destinations
            .slots
            .keys()
            .cloned();
        for (character, outfit) in self.occupied.iter().cloned().chain(local).chain(pending) {
            reserved.entry(character).or_default().insert(outfit);
        }
        images
            .into_iter()
            .map(|(image, existing)| {
                if let Some(outfit) = existing {
                    return Ok(OnlinePlacement::Existing(outfit));
                }
                let outfit = image.slot.outfit;
                let (character, _) = image.slot.artwork_slot();
                let destination = if (outfit == 0 && !use_default)
                    || self.occupied.contains(&(character.clone(), outfit))
                {
                    Destination::Conflict
                } else {
                    self.destinations
                        .classify_target(image.slot, image.target, |_| false)
                };
                match destination {
                    Destination::Missing(path) => Ok(OnlinePlacement::Save {
                        outfit,
                        path,
                        replace: false,
                    }),
                    Destination::Placeholder(path) => Ok(OnlinePlacement::Save {
                        outfit,
                        path,
                        replace: true,
                    }),
                    Destination::Present | Destination::Conflict => {
                        let outfits = reserved.get_mut(&character).ok_or(Error::Storage)?;
                        let outfit = (1..=u32::MAX)
                            .find(|number| outfits.insert(*number))
                            .ok_or(Error::Limits)?;
                        let (_, extension) =
                            image.target.rsplit_once('.').ok_or(Error::InvalidConfig)?;
                        let target = target_filename(&image.slot.character, outfit, extension)
                            .ok_or(Error::InvalidConfig)?;
                        let path = self.destinations.directory.join(target);
                        Ok(OnlinePlacement::Save {
                            outfit,
                            path,
                            replace: false,
                        })
                    }
                }
            })
            .collect()
    }
}

pub(super) fn import_eye_positions(
    root: &Path,
    database: &Database,
    game: &str,
    points: &BTreeMap<(u64, &str), PixelEyePosition>,
) -> Result<usize, Error> {
    if points.is_empty() {
        return Ok(0);
    }
    let sizes: BTreeSet<_> = points.keys().map(|(size, _)| *size).collect();
    let library = Destinations::read(root, game)?;
    let imported = artwork_eye_positions::imported_files(database, game).map_err(|_| Error::Storage)?;
    let mut matched = BTreeMap::new();
    for path in library.slots.values().flatten() {
        let Some(asset_id) = path.file_name().and_then(|name| name.to_str()) else { continue };
        let Some(imported_hashes) = imported.get(asset_id) else { continue };
        let Ok(metadata) = fs::symlink_metadata(path) else { continue };
        if !metadata.is_file() || is_link(&metadata) || !sizes.contains(&metadata.len()) {
            continue;
        }
        let Ok(bytes) = read_bounded(path, MAX_CATALOG_RASTER_BYTES) else { continue };
        let blob = git_blob_sha(&bytes);
        let Some(point) = points.get(&(bytes.len() as u64, blob.as_str())) else { continue };
        let digest = hex_hash(hash(&bytes));
        if !imported_hashes.contains(&digest) {
            continue;
        }
        let Some(mime) = raster_mime_type(asset_id) else { continue };
        let Some(image) = decode_raster(&bytes, mime) else { continue };
        if let Some(position) = point.normalize(image.width(), image.height()) {
            matched.insert(digest, position);
        }
    }
    artwork_eye_positions::save(database, matched.iter().map(|(hash, point)| (hash.as_str(), *point)))
        .map_err(|_| Error::Storage)
}

pub(super) fn statuses(root: &Path, plan: &Plan) -> Result<BTreeMap<Slot, Status>, Error> {
    let destinations = Destinations::read(root, plan.game.id())?;
    Ok(plan.images.iter().map(|(slot, image)| {
        (slot.clone(), destinations.classify(slot, image).status())
    }).collect())
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Record {
    kind: Kind,
    target: String,
    sha256: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    eye_position: Option<EyePosition>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Journal {
    operation: String,
    game_id: String,
    source_url: String,
    credits: Vec<Credits>,
    files: Vec<Record>,
}

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Outcome {
    pub installed: usize,
    pub preserved: usize,
    pub failed: usize,
    pub needs_retry: bool,
}

struct Staged<'a> {
    slot: &'a Slot,
    image: &'a Image,
    file: NamedTempFile,
}

pub(super) fn install(
    root: &Path,
    database: &Database,
    plan: &Plan,
    preview: &BTreeMap<Slot, Status>,
    kinds: &BTreeSet<Kind>,
) -> Result<Outcome, Error> {
    install_with_policy(root, database, plan, preview, kinds, None)
}

pub(super) fn install_online(
    root: &Path,
    database: &Database,
    plan: &Plan,
    kind: Kind,
    pack: &[OnlineArtwork<'_>],
) -> Result<Outcome, Error> {
    let ready = plan
        .images
        .keys()
        .map(|slot| (slot.clone(), Status::Ready))
        .collect();
    install_with_policy(root, database, plan, &ready, &BTreeSet::from([kind]), Some(pack))
}

fn install_with_policy(
    root: &Path,
    database: &Database,
    plan: &Plan,
    preview: &BTreeMap<Slot, Status>,
    kinds: &BTreeSet<Kind>,
    online_pack: Option<&[OnlineArtwork<'_>]>,
) -> Result<Outcome, Error> {
    let selected: Vec<_> = plan
        .images
        .iter()
        .filter(|(slot, _)| {
            kinds.contains(&slot.kind) && preview.get(*slot) == Some(&Status::Ready)
        })
        .collect();
    if selected.is_empty() {
        return Err(Error::NothingSelected);
    }
    verify_selected_configs(plan, kinds)?;
    let game_dir = root.join(plan.game.id());
    for path in [root, &game_dir] {
        ensure_directory(path)?;
    }
    let _lock = lock_game(&game_dir)?;
    let mut outcome = Outcome::default();
    recover(&game_dir, plan.game.id(), database).map_err(|_| Error::Storage)?;
    let staging = game_dir.join(STAGING);
    ensure_directory(&staging)?;
    let operation = Builder::new()
        .prefix("streamhelper-")
        .tempdir_in(&staging)
        .map_err(|_| Error::Storage)?;
    let mut staged = Vec::new();
    for (slot, image) in selected {
        let bytes = image.source.verify_image()?;
        let mut file = NamedTempFile::new_in(operation.path()).map_err(|_| Error::Storage)?;
        file.as_file_mut()
            .write_all(&bytes)
            .map_err(|_| Error::Storage)?;
        file.as_file().sync_all().map_err(|_| Error::Storage)?;
        staged.push(Staged { slot, image, file });
    }
    verify_selected_configs(plan, kinds)?;

    let mut journal = Journal {
        operation: operation
            .path()
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .into_owned(),
        game_id: plan.game.id().to_owned(),
        source_url: plan.source_url.clone(),
        credits: plan
            .credits
            .iter()
            .filter(|entry| entry.kind.is_none_or(|kind| kinds.contains(&kind)))
            .cloned()
            .collect(),
        files: Vec::new(),
    };
    let mut ready = Vec::new();
    for kind in kinds {
        let items: Vec<_> = staged
            .extract_if(.., |item| item.slot.kind == *kind)
            .collect();
        let placements = if let Some(pack) = online_pack {
            let mut ready: BTreeMap<_, _> = pack
                .iter()
                .zip(
                    OnlineLibrary::read(root, plan.game.id(), |size| size != 0, None)?
                        .placements(pack.iter().copied())?,
                )
                .filter_map(|(image, placement)| match placement {
                    OnlinePlacement::Existing(_) => None,
                    OnlinePlacement::Save { path, replace, .. } => {
                        Some((image.slot, (path, replace)))
                    }
                })
                .collect();
            items
                .iter()
                .map(|item| ready.remove(item.slot))
                .collect::<Vec<_>>()
        } else {
            let destinations = Destinations::read(root, plan.game.id())?;
            items
                .iter()
                .map(|item| match destinations.classify(item.slot, item.image) {
                    Destination::Missing(path) => Some((path, false)),
                    Destination::Placeholder(path) => Some((path, true)),
                    Destination::Present | Destination::Conflict => None,
                })
                .collect()
        };
        for (item, placement) in items.into_iter().zip(placements) {
            let Some((path, replace)) = placement else {
                outcome.preserved += 1;
                continue;
            };
            let target = path
                .file_name()
                .unwrap_or_default()
                .to_string_lossy()
                .into_owned();
            journal.files.push(Record {
                kind: *kind,
                target,
                sha256: hex_hash(item.image.source.digest),
                eye_position: item.image.eye_position,
            });
            ready.push((item.file, path, replace));
        }
    }
    if ready.is_empty() {
        return Ok(outcome);
    }
    for directory in ready
        .iter()
        .filter_map(|(_, path, _)| path.parent())
        .collect::<BTreeSet<_>>()
    {
        ensure_directory(directory)?;
    }
    write_json(&game_dir.join(PENDING), &journal).map_err(|_| Error::Storage)?;
    commit(&game_dir, operation, journal, ready, &mut outcome, database);
    Ok(outcome)
}

fn verify_selected_configs(plan: &Plan, kinds: &BTreeSet<Kind>) -> Result<(), Error> {
    for (config, credits) in plan.configs.iter().zip(&plan.credits) {
        if credits.kind.is_none_or(|kind| kinds.contains(&kind)) {
            config.verify_config()?;
        }
    }
    Ok(())
}

fn commit(
    game_dir: &Path,
    operation: TempDir,
    mut journal: Journal,
    ready: Vec<(NamedTempFile, PathBuf, bool)>,
    outcome: &mut Outcome,
    database: &Database,
) {
    let records = std::mem::take(&mut journal.files);
    for ((file, path, replace), record) in ready.into_iter().zip(records) {
        let directory_ok = path
            .parent()
            .is_some_and(|parent| matches!(directory_exists(parent), Ok(true)));
        if !directory_ok || !matches!(directory_exists(game_dir), Ok(true)) {
            outcome.failed += 1;
            continue;
        }
        let replace = replace
            && fs::symlink_metadata(&path).is_ok_and(|metadata| {
                !is_link(&metadata) && metadata.is_file() && metadata.len() == 0
            });
        let written = if replace {
            file.persist(&path)
        } else {
            file.persist_noclobber(&path)
        };
        match written {
            Ok(_) => {
                outcome.installed += 1;
                journal.files.push(record);
            }
            Err(error) if error.error.kind() == ErrorKind::AlreadyExists => outcome.preserved += 1,
            Err(_) => outcome.failed += 1,
        }
    }
    let receipt_saved = finish(game_dir, &journal, database).is_ok();
    outcome.needs_retry = outcome.failed != 0 || !receipt_saved;
    drop(operation);
}

fn ensure_directory(path: &Path) -> Result<(), Error> {
    if !directory_exists(path).map_err(|_| Error::Storage)? {
        match fs::create_dir(path) {
            Ok(()) => {}
            Err(error) if error.kind() == ErrorKind::AlreadyExists => {}
            Err(_) => return Err(Error::Storage),
        }
        if !directory_exists(path).map_err(|_| Error::Storage)? {
            return Err(Error::Storage);
        }
    }
    Ok(())
}

fn lock_game(game_dir: &Path) -> Result<File, Error> {
    let path = game_dir.join(".jabs-pack-streamhelper.lock");
    if fs::symlink_metadata(&path).is_ok_and(|metadata| is_link(&metadata) || !metadata.is_file()) {
        return Err(Error::Storage);
    }
    let lock = OpenOptions::new()
        .read(true)
        .write(true)
        .create(true)
        .truncate(false)
        .open(path)
        .map_err(|_| Error::Storage)?;
    lock.try_lock().map_err(|_| Error::Busy)?;
    Ok(lock)
}

fn write_json(path: &Path, value: &impl Serialize) -> io::Result<()> {
    let mut temp = NamedTempFile::new_in(path.parent().ok_or(ErrorKind::InvalidInput)?)?;
    serde_json::to_writer(temp.as_file_mut(), value)?;
    temp.as_file().sync_all()?;
    temp.persist(path)?;
    Ok(())
}

fn finish(game_dir: &Path, journal: &Journal, database: &Database) -> io::Result<()> {
    record_imports(database, journal)?;
    artwork_eye_positions::save(database, journal.files.iter().filter_map(|record| {
        record.eye_position.map(|point| (record.sha256.as_str(), point))
    })).map_err(io::Error::other)?;
    if !journal.files.is_empty() {
        let receipts = game_dir.join(RECEIPTS);
        ensure_directory(&receipts).map_err(|_| ErrorKind::PermissionDenied)?;
        write_json(
            &receipts.join(format!("{}.json", journal.operation)),
            journal,
        )?;
    }
    fs::remove_file(game_dir.join(PENDING))
}

// An interrupted batch may have installed a prefix of its files. Record only
// matching bytes, then let a new preview select any remaining slots.
fn recover(game_dir: &Path, game: &str, database: &Database) -> io::Result<()> {
    let bytes = match read_bounded(&game_dir.join(PENDING), MAX_JOURNAL_BYTES) {
        Ok(bytes) => bytes,
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(()),
        Err(error) => return Err(error),
    };
    let mut journal: Journal = serde_json::from_slice(&bytes)?;
    let safe_operation = journal
        .operation
        .strip_prefix("streamhelper-")
        .is_some_and(|suffix| {
            !suffix.is_empty()
                && suffix.len() <= 32
                && suffix.bytes().all(|byte| byte.is_ascii_alphanumeric())
        });
    if journal.game_id != game || !safe_operation {
        return Err(ErrorKind::InvalidData.into());
    }
    journal.files.retain(|record| {
        if !is_regular_artwork_filename(&record.target) {
            return false;
        }
        // Older pending imports recorded portrait pack files in a separate folder.
        let matches_file = |folder| {
            let directory = game_dir.join(folder);
            matches!(directory_exists(&directory), Ok(true))
                && read_bounded(&directory.join(&record.target), MAX_CATALOG_RASTER_BYTES)
                    .is_ok_and(|bytes| hex_hash(hash(&bytes)) == record.sha256)
        };
        matches_file("characters") || (record.kind == Kind::Portrait && matches_file("portraits"))
    });
    let staging = game_dir.join(STAGING);
    if directory_exists(&staging)? {
        let operation = staging.join(&journal.operation);
        if directory_exists(&operation)? {
            fs::remove_dir_all(operation)?;
        }
    }
    finish(game_dir, &journal, database)
}

pub(super) fn recover_at_startup(root: &Path, database: &Database) {
    if !matches!(directory_exists(root), Ok(true)) {
        return;
    }
    // Custom games can also have an interrupted import.
    let Ok(entries) = fs::read_dir(root) else {
        return;
    };
    for entry in entries.flatten() {
        let game_dir = entry.path();
        let name = entry.file_name();
        let Some(game) = name.to_str() else { continue };
        if !crate::catalogs::valid_game_asset_catalog_slug(game)
            || !matches!(directory_exists(&game_dir), Ok(true))
        {
            continue;
        }
        restore_import_receipts(&game_dir, game, database);
        if fs::symlink_metadata(game_dir.join(PENDING)).is_ok() {
            if let Ok(_lock) = lock_game(&game_dir) {
                let _ = recover(&game_dir, game, database);
            }
        }
    }
}

fn record_imports(database: &Database, journal: &Journal) -> io::Result<()> {
    let files = journal.files.iter().filter(|record| {
        is_regular_artwork_filename(&record.target)
            && record.sha256.len() == 64
            && record.sha256.bytes().all(|byte| byte.is_ascii_hexdigit())
    }).map(|record| (record.target.as_str(), record.sha256.as_str()));
    artwork_eye_positions::record_imports(database, &journal.game_id, files).map_err(io::Error::other)
}

fn restore_import_receipts(game_dir: &Path, game: &str, database: &Database) {
    let directory = game_dir.join(RECEIPTS);
    if !matches!(directory_exists(&directory), Ok(true)) { return; }
    let Ok(entries) = fs::read_dir(directory) else { return };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().is_none_or(|extension| extension != "json") { continue; }
        let Ok(bytes) = read_bounded(&path, MAX_JOURNAL_BYTES) else { continue };
        let Ok(journal) = serde_json::from_slice::<Journal>(&bytes) else { continue };
        if journal.game_id == game {
            let _ = record_imports(database, &journal);
        }
    }
}
