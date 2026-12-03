use super::{
    Error,
    planner::{self, BaseConfig, Game, Kind, PackConfig, SkipReason, Slot, SlotKey},
};
use crate::{
    artwork_eye_positions::{EyePosition, PixelEyePosition},
    catalogs::{MAX_CATALOG_RASTER_BYTES, raster_mime_type, valid_raster_bytes},
};
use image::{
    ImageDecoder, Limits,
    codecs::{jpeg::JpegDecoder, png::PngDecoder, webp::WebPDecoder},
};
use serde::{Deserialize, Serialize, de::DeserializeOwned};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, BTreeSet},
    fs::{self, File, Metadata},
    io::{Cursor, ErrorKind, Read},
    path::{Path, PathBuf},
};

pub(super) const MAX_CONFIG_BYTES: u64 = 2 * 1024 * 1024;
const MAX_PACK_FILES: usize = 10_000;
pub(super) const MAX_BATCH_BYTES: u64 = 2 * 1024 * 1024 * 1024;
pub(super) type Hash = [u8; 32];

pub(super) fn hash(bytes: &[u8]) -> Hash {
    Sha256::digest(bytes).into()
}

pub(super) fn git_blob_sha(bytes: &[u8]) -> String {
    let mut digest = sha1::Sha1::new();
    digest.update(format!("blob {}\0", bytes.len()));
    digest.update(bytes);
    format!("{:x}", digest.finalize())
}

pub(super) fn hex_hash(hash: Hash) -> String {
    hash.iter().map(|byte| format!("{byte:02x}")).collect()
}

pub(super) fn is_link(metadata: &Metadata) -> bool {
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if metadata.file_attributes() & 0x400 != 0 {
            return true; // Includes directory junctions.
        }
    }
    metadata.file_type().is_symlink()
}

pub(super) fn directory_exists(path: &Path) -> std::io::Result<bool> {
    match fs::symlink_metadata(path) {
        Ok(metadata) if !is_link(&metadata) && metadata.is_dir() => Ok(true),
        Err(error) if error.kind() == ErrorKind::NotFound => Ok(false),
        Err(error) => Err(error),
        _ => Err(std::io::Error::new(
            ErrorKind::InvalidInput,
            "expected local directory",
        )),
    }
}

fn local_directory(path: &Path) -> Result<(), Error> {
    for ancestor in path.ancestors() {
        if !directory_exists(ancestor).map_err(|_| Error::InvalidFolder)? {
            return Err(Error::InvalidFolder);
        }
    }
    Ok(())
}

pub(super) fn read_bounded(path: &Path, limit: u64) -> std::io::Result<Vec<u8>> {
    let invalid = || std::io::Error::new(ErrorKind::InvalidData, "invalid local file");
    let metadata = fs::symlink_metadata(path)?;
    if is_link(&metadata) || !metadata.is_file() || metadata.len() > limit {
        return Err(invalid());
    }
    let file = File::open(path)?;
    let opened = file.metadata()?;
    if !opened.is_file() || opened.len() > limit {
        return Err(invalid());
    }
    let mut bytes = Vec::with_capacity(opened.len() as usize);
    file.take(limit + 1).read_to_end(&mut bytes)?;
    if bytes.len() as u64 > limit {
        return Err(invalid());
    }
    Ok(bytes)
}

fn config<T: DeserializeOwned>(path: PathBuf) -> Result<(T, Fingerprint), Error> {
    let bytes = read_bounded(&path, MAX_CONFIG_BYTES).map_err(|_| Error::InvalidConfig)?;
    let config = serde_json::from_slice(&bytes).map_err(|_| Error::InvalidConfig)?;
    Ok((
        config,
        Fingerprint {
            path,
            digest: hash(&bytes),
        },
    ))
}

pub(super) struct Fingerprint {
    pub path: PathBuf,
    pub digest: Hash,
}

impl Fingerprint {
    pub(super) fn verify_config(&self) -> Result<(), Error> {
        local_directory(self.path.parent().ok_or(Error::SourceChanged)?)
            .map_err(|_| Error::SourceChanged)?;
        let bytes = read_bounded(&self.path, MAX_CONFIG_BYTES).map_err(|_| Error::SourceChanged)?;
        if hash(&bytes) != self.digest {
            return Err(Error::SourceChanged);
        }
        Ok(())
    }

    pub(super) fn verify_image(&self) -> Result<Vec<u8>, Error> {
        local_directory(self.path.parent().ok_or(Error::SourceChanged)?)
            .map_err(|_| Error::SourceChanged)?;
        let bytes =
            read_bounded(&self.path, MAX_CATALOG_RASTER_BYTES).map_err(|_| Error::SourceChanged)?;
        if hash(&bytes) != self.digest {
            return Err(Error::SourceChanged);
        }
        Ok(bytes)
    }
}

pub(super) struct Image {
    pub source: Fingerprint,
    pub target: String,
    pub eye_position: Option<EyePosition>,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Credits {
    pub kind: Option<Kind>,
    pub name: String,
    pub version: String,
    pub credits: String,
}

impl Credits {
    pub(super) fn valid(&self) -> bool {
        self.name.len() <= 200
            && !self.version.is_empty()
            && self.version.len() <= 80
            && self.credits.len() <= 16 * 1024
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Skipped {
    pub source: String,
    pub reason: SkipReason,
}

pub(super) struct Plan {
    pub game: Game,
    pub source_url: String,
    pub credits: Vec<Credits>,
    pub configs: Vec<Fingerprint>,
    pub images: BTreeMap<Slot, Image>,
    pub skipped: Vec<Skipped>,
}

pub(super) enum Selection {
    GameFolder(PathBuf),
}

pub(super) fn matches_game_folder(folder: &Path, game: &str) -> bool {
    let directory = folder.join("base_files");
    matches!(directory_exists(&directory), Ok(true))
        && config::<BaseConfig>(directory.join("config.json")).is_ok_and(|(base, _)| {
            base.pack_types.is_none()
                && Game::from_config(&base).is_some_and(|candidate| candidate.id() == game)
        })
}

pub(super) fn inspect(root: &Path, selection: Selection) -> Result<Plan, Error> {
    let base_path = match &selection {
        Selection::GameFolder(folder) => folder.join("base_files").join("config.json"),
    };
    local_directory(base_path.parent().ok_or(Error::InvalidFolder)?)
        .map_err(|_| Error::InvalidConfig)?;
    let (base, fingerprint) = config::<BaseConfig>(base_path)?;
    if base.pack_types.is_some() {
        return Err(Error::InvalidConfig);
    }
    let game = Game::from_config(&base).ok_or(Error::UnsupportedGame)?;
    let base_credits = Credits {
        kind: None,
        name: base.name.clone(),
        version: base.version.clone(),
        credits: base.credits.clone(),
    };
    if base.name.is_empty() || !base_credits.valid() {
        return Err(Error::InvalidConfig);
    }
    let mut plan = Plan {
        game,
        source_url: super::UPSTREAM_URL.to_owned(),
        credits: vec![base_credits],
        configs: vec![fingerprint],
        images: BTreeMap::new(),
        skipped: Vec::new(),
    };
    let folders: Vec<(PathBuf, Option<Kind>)> = match selection {
        Selection::GameFolder(folder) => std::iter::once((folder.join("full"), Some(Kind::Render)))
            .chain(
                plan.game
                    .portrait_folders()
                    .iter()
                    .map(|path| (folder.join(path), Some(Kind::Portrait))),
            )
            .collect(),
    };
    let mut budget = Budget::default();
    let mut candidates = BTreeMap::<SlotKey, Vec<(Slot, PathBuf, String, Option<PixelEyePosition>)>>::new();
    let mut seen = BTreeSet::new();
    for (folder, expected) in folders {
        if !seen.insert(folder.clone()) || matches!(directory_exists(&folder), Ok(false)) {
            continue;
        }
        let folder_label = file_label(&folder);
        let pack = local_directory(&folder)
            .and_then(|()| config::<PackConfig>(folder.join("config.json")));
        let Ok((pack, fingerprint)) = pack else {
            plan.skipped.push(Skipped {
                source: folder_label,
                reason: SkipReason::UnsupportedPack,
            });
            continue;
        };
        let rule = if folder.ends_with("base_files/icon") {
            planner::gallery_pack_rule(&base, &plan.game, &pack, "base_files/icon")
        } else {
            planner::pack_rule(&base, &plan.game, &pack)
        }
        .filter(|rule| expected.is_none_or(|kind| kind == rule.kind));
        let Some(rule) = rule else {
            plan.skipped.push(Skipped {
                source: folder_label,
                reason: SkipReason::UnsupportedPack,
            });
            continue;
        };
        let credits = Credits {
            kind: Some(rule.kind),
            name: pack.name.clone(),
            version: pack.version.clone(),
            credits: pack.credits.clone(),
        };
        if !credits.valid() {
            plan.skipped.push(Skipped {
                source: folder_label,
                reason: SkipReason::UnsupportedPack,
            });
            continue;
        }
        let codes = planner::resolve_codes(root, &plan.game, &base, rule);
        let entries = fs::read_dir(&folder).map_err(|_| Error::InvalidFolder)?;
        for entry in entries {
            budget.files += 1;
            if budget.files > MAX_PACK_FILES {
                return Err(Error::Limits);
            }
            let path = entry.map_err(|_| Error::InvalidFolder)?.path();
            let source = path
                .file_name()
                .and_then(|name| name.to_str())
                .unwrap_or_default();
            if matches!(source, "config.json" | "README.md") {
                continue;
            }
            match planner::map_filename(root, &plan.game, &pack, rule, &codes, source) {
                Ok((slot, target, eye_position)) => candidates
                    .entry(slot.key())
                    .or_default()
                    .push((slot, path, target, eye_position)),
                Err(reason) => plan.skipped.push(Skipped {
                    source: file_label(&path),
                    reason,
                }),
            }
        }
        plan.credits.push(credits);
        plan.configs.push(fingerprint);
    }
    if plan.credits.len() == 1 && plan.skipped.is_empty() {
        return Err(Error::NoPacks);
    }
    for mut images in candidates.into_values() {
        if images.len() != 1 {
            plan.skipped
                .extend(images.into_iter().map(|(_, path, _, _)| Skipped {
                    source: file_label(&path),
                    reason: SkipReason::DuplicateSlot,
                }));
            continue;
        }
        let (slot, path, target, eye_position) = images.remove(0);
        match inspect_image(path, target, eye_position, &mut budget)? {
            Ok(image) => {
                plan.images.insert(slot, image);
            }
            Err(skipped) => plan.skipped.push(skipped),
        }
    }
    // Render files keep their source outfit numbers. A portrait from the
    // same local import uses the first unused outfit if the two slots overlap.
    let mut occupied: BTreeSet<_> = plan.images.keys().map(Slot::artwork_slot).collect();
    let mut paired = BTreeSet::new();
    for (mut slot, mut image) in std::mem::take(&mut plan.images) {
        if !paired.insert(slot.artwork_slot()) {
            let (character, _) = slot.artwork_slot();
            slot.outfit = (1..=u32::MAX)
                .find(|outfit| occupied.insert((character.clone(), *outfit)))
                .ok_or(Error::Limits)?;
            let (_, extension) = image.target.rsplit_once('.').ok_or(Error::InvalidConfig)?;
            image.target = planner::target_filename(&slot.character, slot.outfit, extension)
                .ok_or(Error::InvalidConfig)?;
        }
        plan.images.insert(slot, image);
    }
    plan.skipped
        .sort_by(|left, right| left.source.cmp(&right.source));
    Ok(plan)
}

#[derive(Default)]
struct Budget {
    files: usize,
    bytes: u64,
}

fn inspect_image(
    path: PathBuf,
    target: String,
    eye_position: Option<PixelEyePosition>,
    budget: &mut Budget,
) -> Result<Result<Image, Skipped>, Error> {
    let invalid = || Skipped {
        source: file_label(&path),
        reason: SkipReason::InvalidFile,
    };
    let Ok(bytes) = read_bounded(&path, MAX_CATALOG_RASTER_BYTES) else {
        return Ok(Err(invalid()));
    };
    budget.bytes += bytes.len() as u64;
    if budget.bytes > MAX_BATCH_BYTES {
        return Err(Error::Limits);
    }
    let mime = raster_mime_type(&target).ok_or(Error::InvalidConfig)?;
    let Some(decoded) = decode_raster(&bytes, mime) else {
        return Ok(Err(invalid()));
    };
    Ok(Ok(Image {
        target,
        eye_position: eye_position.and_then(|point| point.normalize(decoded.width(), decoded.height())),
        source: Fingerprint {
            path,
            digest: hash(&bytes),
        },
    }))
}

fn file_label(path: &Path) -> String {
    path.file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .chars()
        .take(255)
        .collect()
}

pub(super) fn decode_raster(bytes: &[u8], mime: &str) -> Option<image::DynamicImage> {
    if !valid_raster_bytes(bytes, mime) {
        return None;
    }

    fn decode(mut decoder: impl ImageDecoder, limits: Limits) -> Option<image::DynamicImage> {
        decoder.set_limits(limits).ok()?;
        let (width, height) = decoder.dimensions();
        (width != 0 && height != 0 && u64::from(width) * u64::from(height) <= 32 * 1024 * 1024)
            .then(|| image::DynamicImage::from_decoder(decoder).ok())
            .flatten()
    }

    let mut limits = Limits::default();
    limits.max_image_width = Some(8192);
    limits.max_image_height = Some(8192);
    limits.max_alloc = Some(256 * 1024 * 1024);
    let reader = Cursor::new(bytes);
    match mime {
        "image/png" => {
            let decoder = PngDecoder::with_limits(reader, limits.clone()).ok()?;
            if decoder.is_apng().ok()? {
                return None;
            }
            decode(decoder, limits)
        }
        "image/jpeg" => decode(JpegDecoder::new(reader).ok()?, limits),
        "image/webp" => {
            let decoder = WebPDecoder::new(reader).ok()?;
            if decoder.has_animation() {
                return None;
            }
            decode(decoder, limits)
        }
        _ => None,
    }
}
