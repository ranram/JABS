use std::{
    collections::HashSet,
    fs::{self, File},
    io::{self, Read, Write},
    path::{Path, PathBuf},
};
use tempfile::NamedTempFile;
use zip::{CompressionMethod, ZipArchive, ZipWriter, write::SimpleFileOptions};

use super::{Manifest, Result};

pub(crate) const ASSET_NAMES: &[&str] = &[
    "game-assets",
    "players",
    "player_headshots",
    "sponsors",
    "tourney-logos",
    "custom-scoreboards",
    "fonts",
];
pub(super) const ALLOWLIST: &str = "moderation-allowlist.txt";
const CUSTOM_SCOREBOARDS: &str = "custom-scoreboards";
const MAX_FILES: usize = 200_000;
const MAX_BYTES: u64 = 200 * 1024 * 1024 * 1024;
const MAX_MANIFEST: u64 = 64 * 1024;
const MAX_ALLOWLIST: u64 = 256 * 1024;

fn portable_component(part: &str) -> bool {
    let stem = part
        .split('.')
        .next()
        .unwrap_or_default()
        .to_ascii_uppercase();
    let device = ["COM", "LPT"].iter().any(|prefix| {
        stem.strip_prefix(prefix).is_some_and(|number| {
            matches!(
                number,
                "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "¹" | "²" | "³"
            )
        })
    });
    !device
        && !part.is_empty()
        && !part.starts_with('.')
        && !part.ends_with(['.', ' '])
        && !part
            .chars()
            .any(|ch| ch.is_control() || "<>:\"\\|?*".contains(ch))
        && !matches!(stem.as_str(), "CON" | "PRN" | "AUX" | "NUL")
}

fn includes_asset_root(parts: super::Parts, root: &str, same_edition: bool) -> bool {
    if root == CUSTOM_SCOREBOARDS {
        same_edition && (parts.settings || parts.assets)
    } else if root == "fonts" {
        parts.assets || (same_edition && parts.settings)
    } else {
        parts.assets && ASSET_NAMES.contains(&root)
    }
}

pub(super) fn create(
    output: &Path,
    manifest: &Manifest,
    database: Option<&Path>,
    roots: &[PathBuf],
    allowlist: Option<&Path>,
) -> Result<()> {
    let parent = output.parent().ok_or("Choose a folder for the backup.")?;
    let mut temporary = tempfile::NamedTempFile::new_in(parent)?;
    let mut zip = ZipWriter::new(temporary.as_file_mut());
    let options = SimpleFileOptions::default()
        .compression_method(CompressionMethod::Stored)
        .large_file(true);
    zip.start_file("manifest.json", options)?;
    zip.write_all(&serde_json::to_vec(manifest)?)?;
    if let Some(database) = database {
        zip.start_file("jabs.sqlite", options)?;
        io::copy(&mut File::open(database)?, &mut zip)?;
    }
    if let Some(allowlist) = allowlist {
        zip.start_file(ALLOWLIST, options)?;
        io::copy(&mut File::open(allowlist)?, &mut zip)?;
    }
    for (name, root) in ASSET_NAMES.iter().zip(roots) {
        if includes_asset_root(manifest.parts, name, true) && root.is_dir() {
            write_tree(&mut zip, root, name, options)?;
        }
    }
    zip.finish()?;
    temporary.as_file().sync_all()?;
    inspect(temporary.path())?;
    temporary.persist(output)?;
    Ok(())
}

fn write_tree(
    zip: &mut ZipWriter<&mut File>,
    root: &Path,
    prefix: &str,
    options: SimpleFileOptions,
) -> Result<()> {
    if fs::symlink_metadata(root)?.is_symlink() {
        return Ok(());
    }
    for entry in fs::read_dir(root)? {
        let entry = entry?;
        let kind = entry.file_type()?;
        let name = entry.file_name();
        let name = name
            .to_str()
            .ok_or("An asset filename is not valid UTF-8.")?;
        if name.starts_with('.') || kind.is_symlink() {
            continue;
        }
        if !portable_component(name) {
            return Err(format!("Rename the asset before backing up: {name}").into());
        }
        let archive_path = format!("{prefix}/{name}");
        if kind.is_dir() {
            write_tree(zip, &entry.path(), &archive_path, options)?;
        } else if kind.is_file() {
            zip.start_file(archive_path, options)?;
            io::copy(&mut File::open(entry.path())?, zip)?;
        }
    }
    Ok(())
}

pub(super) fn inspect(path: &Path) -> Result<(ZipArchive<File>, Manifest)> {
    let mut zip = ZipArchive::new(File::open(path)?)?;
    if zip.len() > MAX_FILES {
        return Err("This backup has too many files.".into());
    }
    let manifest: Manifest = {
        let file = zip.by_name("manifest.json")?;
        let mut bytes = Vec::new();
        file.take(MAX_MANIFEST + 1).read_to_end(&mut bytes)?;
        if bytes.len() as u64 > MAX_MANIFEST {
            return Err("This backup has an invalid manifest.".into());
        }
        serde_json::from_slice(&bytes)?
    };
    manifest.validate()?;
    let mut names = HashSet::new();
    let mut total = 0u64;
    for index in 0..zip.len() {
        let entry = zip.by_index(index)?;
        let name = entry.name()?;
        let approved = match name.as_ref() {
            "manifest.json" => true,
            ALLOWLIST => manifest.parts.settings && entry.size() <= MAX_ALLOWLIST,
            "jabs.sqlite" => manifest.parts.settings || manifest.parts.database,
            _ => name.split_once('/').is_some_and(|(root, rest)| {
                includes_asset_root(manifest.parts, root, true)
                    && rest.split('/').count() <= 32
                    && rest.split('/').all(portable_component)
            }),
        };
        if !approved
            || !entry.is_file()
            || !names.insert(name.to_lowercase())
            || entry.compression() != CompressionMethod::Stored
            || entry.size() != entry.compressed_size()
        {
            return Err("This ZIP contains an invalid or duplicate backup file.".into());
        }
        total = total.saturating_add(entry.size());
        if total > MAX_BYTES {
            return Err("This backup exceeds the restore size limit.".into());
        }
    }
    if (manifest.parts.settings || manifest.parts.database) && !names.contains("jabs.sqlite") {
        return Err("This backup is missing its SQLite copy.".into());
    }
    Ok((zip, manifest))
}

pub(super) fn extract(
    mut zip: ZipArchive<File>,
    directory: &Path,
    parts: super::Parts,
    same_edition: bool,
) -> Result<()> {
    for index in 0..zip.len() {
        let mut entry = zip.by_index(index)?;
        let name = entry.name()?;
        if (name == "jabs.sqlite" && (parts.settings || parts.database))
            || (name == ALLOWLIST && parts.settings)
            || name
                .split_once('/')
                .is_some_and(|(root, _)| includes_asset_root(parts, root, same_edition))
        {
            let path = directory.join(name.as_ref());
            fs::create_dir_all(path.parent().ok_or("Invalid backup folder.")?)?;
            let mut file = File::options().write(true).create_new(true).open(path)?;
            let written = io::copy(&mut entry, &mut file)?;
            if written != entry.size() {
                return Err("A file in this backup is incomplete.".into());
            }
        }
    }
    Ok(())
}

#[derive(Default)]
pub(super) struct RestoreFiles {
    previous: Vec<(PathBuf, Option<NamedTempFile>)>,
}

impl RestoreFiles {
    pub(super) fn merge_assets(&mut self, staging: &Path, roots: &[PathBuf]) -> Result<()> {
        for (name, root) in ASSET_NAMES.iter().zip(roots) {
            let source = staging.join(name);
            if source.is_dir() {
                self.merge_tree(&source, root)?;
            }
        }
        Ok(())
    }

    fn merge_tree(&mut self, source: &Path, destination: &Path) -> Result<()> {
        if fs::symlink_metadata(destination).is_ok_and(|metadata| !metadata.file_type().is_dir()) {
            return Err("An existing asset folder is linked or blocked by a file.".into());
        }
        fs::create_dir_all(destination)?;
        for entry in fs::read_dir(source)? {
            let entry = entry?;
            let target = destination.join(entry.file_name());
            if entry.file_type()?.is_dir() {
                self.merge_tree(&entry.path(), &target)?;
            } else {
                self.replace(&entry.path(), &target)?;
            }
        }
        Ok(())
    }

    pub(super) fn replace(&mut self, source: &Path, target: &Path) -> Result<()> {
        let directory = target.parent().ok_or("Invalid restore path.")?;
        let mut next = NamedTempFile::new_in(directory)?;
        io::copy(&mut File::open(source)?, &mut next)?;
        next.as_file().sync_all()?;
        let previous = match fs::symlink_metadata(target) {
            Ok(metadata) if metadata.file_type().is_file() => {
                let mut file = NamedTempFile::new_in(directory)?;
                io::copy(&mut File::open(target)?, &mut file)?;
                file.as_file().sync_all()?;
                Some(file)
            }
            Ok(_) => return Err("A restore file is blocked by an existing folder or link.".into()),
            Err(error) if error.kind() == io::ErrorKind::NotFound => None,
            Err(error) => return Err(error.into()),
        };
        next.persist(target)?;
        self.previous.push((target.to_path_buf(), previous));
        Ok(())
    }

    pub(super) fn commit(mut self) {
        self.previous.clear();
    }
}

impl Drop for RestoreFiles {
    fn drop(&mut self) {
        for (path, previous) in self.previous.drain(..).rev() {
            if let Some(previous) = previous {
                if let Err(error) = previous.persist(&path) {
                    // Leave the rollback copy on disk if the destination is blocked.
                    let _ = error.file.keep();
                    eprintln!("JABS could not roll back an asset restore: {path:?}");
                }
            } else if let Err(error) = fs::remove_file(&path) {
                eprintln!("JABS could not remove a newly restored asset: {error}");
            }
        }
    }
}
