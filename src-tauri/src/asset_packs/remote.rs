use super::{
    Error, ImportResult,
    merge::{self, OnlineArtwork, OnlineLibrary, OnlinePlacement},
    planner::{self, BaseConfig, Game, PackConfig, Slot, SlotKey},
    publish_import,
    source::{self, Credits, Fingerprint, Image, Plan, git_blob_sha},
    upstream::{self, ListedGame},
};
use crate::{
    artwork_eye_positions::PixelEyePosition,
    catalogs::{MAX_CATALOG_RASTER_BYTES, raster_mime_type},
    database::Database,
    runtime::RuntimeState,
};
use futures_util::{StreamExt, stream};
use reqwest::{Client, StatusCode, Url, redirect::Policy};
use serde::{Deserialize, Serialize, de::DeserializeOwned};
use std::{
    collections::{BTreeMap, BTreeSet},
    io::Cursor,
    path::{Path, PathBuf},
    sync::{Arc, Mutex, OnceLock},
    time::Duration,
};
use tauri::ipc::{Channel, Response};
use tokio::sync::{Semaphore, watch};

const OWNER: &str = "joaorb64";
const REPO: &str = "StreamHelperAssets";
const DIRECTORY_LIMIT: u64 = 2 * 1024 * 1024;

pub(super) struct Gallery {
    client: OnceLock<Result<Client, reqwest::Error>>,
    loaded: Mutex<BTreeMap<(String, Option<u32>), Arc<Catalog>>>,
    loading: tokio::sync::Mutex<()>,
    thumbnails: Semaphore,
    cancelled: watch::Sender<bool>,
}

impl Default for Gallery {
    fn default() -> Self {
        Self {
            client: OnceLock::new(),
            loaded: Mutex::default(),
            loading: tokio::sync::Mutex::default(),
            thumbnails: Semaphore::new(2),
            cancelled: watch::Sender::new(false),
        }
    }
}

impl Gallery {
    fn client(&self) -> Result<&Client, Error> {
        self.client
            .get_or_init(|| {
                Client::builder()
                    .https_only(true)
                    .redirect(Policy::none())
                    .user_agent("JABS-StreamHelperAssets")
                    .connect_timeout(Duration::from_secs(12))
                    .timeout(Duration::from_secs(60))
                    .build()
            })
            .as_ref()
            .map_err(|_| Error::OnlineUnavailable)
    }

    fn cached(&self, game: &str, videogame_id: Option<u32>) -> Result<Option<Arc<Catalog>>, Error> {
        Ok(self
            .loaded
            .lock()
            .map_err(|_| Error::Busy)?
            .get(&(game.to_owned(), videogame_id))
            .cloned())
    }

    async fn load(
        &self,
        root: &Path,
        game: &str,
        videogame_id: Option<u32>,
    ) -> Result<Arc<Catalog>, Error> {
        let _loading = self.loading.lock().await;
        if let Some(catalog) = self.cached(game, videogame_id)? {
            return Ok(catalog);
        }
        let entry = upstream::game_for_catalog(game, videogame_id).ok_or(Error::NoOnlinePack)?;
        let catalog = Arc::new(load_catalog(self.client()?, root, game, entry).await?);
        self.loaded
            .lock()
            .map_err(|_| Error::Busy)?
            .insert((game.to_owned(), videogame_id), catalog.clone());
        Ok(catalog)
    }
}

struct Catalog {
    game: Game,
    source_url: String,
    base_credits: Credits,
    packs: Vec<OnlinePack>,
    images: Vec<RemoteImage>,
}

#[derive(Clone, Serialize)]
struct OnlinePack {
    folder: &'static str,
    #[serde(flatten)]
    credits: Credits,
}

#[derive(Clone)]
struct RemoteImage {
    folder: &'static str,
    slot: Slot,
    target: String,
    url: Url,
    size: u64,
    blob_sha: String,
    eye_position: Option<PixelEyePosition>,
}

#[derive(Deserialize)]
struct Directory {
    tree: Vec<Entry>,
    truncated: bool,
}

#[derive(Deserialize)]
struct Entry {
    path: String,
    mode: String,
    size: Option<u64>,
    sha: String,
    #[serde(rename = "type")]
    kind: String,
}

fn raw_url(revision: &str, path: &str, file: &str) -> Url {
    let mut url = Url::parse("https://raw.githubusercontent.com").expect("fixed artwork host");
    url.path_segments_mut()
        .expect("hierarchical URL")
        .extend([OWNER, REPO, revision, "games"])
        .extend(path.split('/'))
        .push(file);
    url
}

fn directory_url(revision: &str, path: &str) -> Url {
    let mut url = Url::parse("https://api.github.com").expect("fixed gallery host");
    url.path_segments_mut()
        .expect("hierarchical URL")
        .extend(["repos", OWNER, REPO, "git", "trees"])
        .push(&format!("{revision}:games/{path}"));
    url
}

async fn read_json<T: DeserializeOwned>(client: &Client, url: Url, limit: u64) -> Result<T, Error> {
    let bytes = fetch(client, url, limit, |_| Ok(())).await?;
    serde_json::from_slice(&bytes).map_err(|_| Error::OnlineUnavailable)
}

async fn fetch(
    client: &Client,
    url: Url,
    limit: u64,
    mut on_bytes: impl FnMut(u64) -> Result<(), Error>,
) -> Result<Vec<u8>, Error> {
    let mut response = client
        .get(url)
        .send()
        .await
        .map_err(|_| Error::OnlineUnavailable)?;
    if response.status() != StatusCode::OK {
        return Err(Error::OnlineUnavailable);
    }
    if response.content_length().is_some_and(|size| size > limit) {
        return Err(Error::Limits);
    }
    let mut bytes = Vec::new();
    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|_| Error::OnlineUnavailable)?
    {
        let received = bytes.len() as u64 + chunk.len() as u64;
        if received > limit {
            return Err(Error::Limits);
        }
        bytes.extend_from_slice(&chunk);
        on_bytes(received)?;
    }
    Ok(bytes)
}

async fn load_catalog(
    client: &Client,
    root: &Path,
    slug: &str,
    entry: &ListedGame,
) -> Result<Catalog, Error> {
    let upstream = entry.directory;
    let revision = entry.revision();
    let base = read_json::<BaseConfig>(
        client,
        raw_url(revision, &format!("{upstream}/base_files"), "config.json"),
        source::MAX_CONFIG_BYTES,
    )
    .await?;
    if base.smashgg_game_id != entry.videogame_id {
        return Err(Error::InvalidConfig);
    }
    let game = Game::for_gallery(upstream, slug).ok_or(Error::InvalidConfig)?;
    let base_credits = Credits {
        kind: None,
        name: base.name.clone(),
        version: base.version.clone(),
        credits: base.credits.clone(),
    };
    let mut packs = Vec::new();
    let mut images = Vec::new();
    let mut seen = BTreeSet::new();
    let default_portraits = if game.known() {
        game.portrait_folders()
    } else {
        &[]
    };
    let folders = entry
        .folders
        .iter()
        .copied()
        .filter(|folder| *folder == "full")
        .chain(default_portraits.iter().copied())
        .chain(entry.folders.iter().copied());
    for folder in folders.filter(|folder| seen.insert(*folder)) {
        let path = format!("{upstream}/{folder}");
        let pack = read_json::<PackConfig>(
            client,
            raw_url(revision, &path, "config.json"),
            source::MAX_CONFIG_BYTES,
        )
        .await?;
        let Some(rule) = planner::gallery_pack_rule(&base, &game, &pack, folder) else {
            continue;
        };
        let credits = Credits {
            kind: Some(rule.kind),
            name: if folder == "base_files/icon" && pack.name.is_empty() {
                format!("{} base artwork", base.name)
            } else {
                pack.name.clone()
            },
            version: pack.version.clone(),
            credits: if folder.starts_with("base_files/") && pack.credits.trim().is_empty() {
                base.credits.clone()
            } else {
                pack.credits.clone()
            },
        };
        if !credits.valid() {
            return Err(Error::InvalidConfig);
        }
        let directory =
            read_json::<Directory>(client, directory_url(revision, &path), DIRECTORY_LIMIT).await?;
        if directory.truncated {
            return Err(Error::Limits);
        }
        let codes = planner::resolve_online_codes(root, &game, &base, rule);
        let mut candidates = BTreeMap::<SlotKey, Option<RemoteImage>>::new();
        for entry in directory.tree {
            let Some(size @ 1..=MAX_CATALOG_RASTER_BYTES) = entry.size else {
                continue;
            };
            if entry.kind != "blob"
                || !matches!(entry.mode.as_str(), "100644" | "100755")
                || entry.sha.len() != 40
                || !entry.sha.bytes().all(|byte| byte.is_ascii_hexdigit())
            {
                continue;
            }
            let Ok((slot, target, eye_position)) =
                planner::map_filename(root, &game, &pack, rule, &codes, &entry.path)
            else {
                continue;
            };
            let image = RemoteImage {
                folder,
                url: raw_url(revision, &path, &entry.path),
                slot,
                target,
                size,
                blob_sha: entry.sha,
                eye_position,
            };
            candidates
                .entry(image.slot.key())
                .and_modify(|candidate| *candidate = None)
                .or_insert(Some(image));
        }
        let start = images.len();
        images.extend(candidates.into_values().flatten());
        if images.len() > start {
            packs.push(OnlinePack { folder, credits });
        }
    }
    if images.is_empty() {
        return Err(Error::NoOnlinePack);
    }
    Ok(Catalog {
        game,
        source_url: format!("https://github.com/{OWNER}/{REPO}/tree/{revision}/games/{upstream}"),
        base_credits,
        packs,
        images,
    })
}

async fn image_bytes(
    client: &Client,
    image: &RemoteImage,
    on_bytes: impl FnMut(u64) -> Result<(), Error>,
) -> Result<Vec<u8>, Error> {
    let bytes = fetch(client, image.url.clone(), image.size, on_bytes).await?;
    if bytes.len() as u64 != image.size || git_blob_sha(&bytes) != image.blob_sha {
        return Err(Error::InvalidDownload);
    }
    Ok(bytes)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct GalleryView {
    packs: Vec<OnlinePack>,
    images: Vec<ImageView>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ImageView {
    id: usize,
    folder: &'static str,
    character: String,
    outfit: u32,
    library_outfit: u32,
    bytes: u64,
    in_library: bool,
    can_import_eye_position: bool,
}

fn gallery_view(root: &Path, catalog: &Catalog, database: &Database) -> Result<GalleryView, Error> {
    let sizes: BTreeSet<_> = catalog.images.iter().map(|image| image.size).collect();
    let library = OnlineLibrary::read(root, catalog.game.id(), |size| sizes.contains(&size), Some(database))?;
    let mut images = Vec::new();
    for pack in &catalog.packs {
        let pack_images: Vec<_> = catalog
            .images
            .iter()
            .enumerate()
            .filter(|(_, image)| image.folder == pack.folder)
            .collect();
        let placements =
            library.placements(pack_images.iter().map(|(_, image)| image.artwork()))?;
        images.extend(
            pack_images
                .into_iter()
                .zip(placements)
                .map(|((id, image), placement)| {
                    let (library_outfit, in_library) = match placement {
                        OnlinePlacement::Existing(outfit) => (outfit, true),
                        OnlinePlacement::Save { outfit, .. } => (outfit, false),
                    };
                    ImageView {
                        id,
                        folder: image.folder,
                        character: image.slot.character.clone(),
                        outfit: image.slot.outfit,
                        library_outfit,
                        bytes: image.size,
                        in_library,
                        can_import_eye_position: image.eye_position.is_some()
                            && library.was_imported(&image.artwork()),
                    }
                }),
        );
    }
    Ok(GalleryView {
        packs: catalog.packs.clone(),
        images,
    })
}

impl RemoteImage {
    fn artwork(&self) -> OnlineArtwork<'_> {
        OnlineArtwork {
            slot: &self.slot,
            target: &self.target,
            blob_sha: &self.blob_sha,
        }
    }
}

fn parse_videogame_id(value: Option<&str>) -> Result<Option<u32>, Error> {
    value
        .map(str::parse)
        .transpose()
        .map_err(|_| Error::NoOnlinePack)
}

#[tauri::command]
pub(crate) async fn browse_streamhelper_assets(
    state: tauri::State<'_, Arc<RuntimeState>>,
    game: String,
    videogame_id: Option<String>,
) -> Result<GalleryView, String> {
    let catalog = state
        .artwork_importer
        .gallery
        .load(
            &state.game_asset_directory,
            &game,
            parse_videogame_id(videogame_id.as_deref())?,
        )
        .await?;
    let runtime = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || gallery_view(&runtime.game_asset_directory, &catalog, &runtime.database))
        .await
        .map_err(|_| Error::Storage)?
        .map_err(Into::into)
}

#[tauri::command]
pub(crate) async fn preview_streamhelper_image(
    state: tauri::State<'_, Arc<RuntimeState>>,
    game: String,
    image_id: usize,
    videogame_id: Option<String>,
) -> Result<Response, String> {
    let gallery = &state.artwork_importer.gallery;
    let catalog = gallery
        .cached(&game, parse_videogame_id(videogame_id.as_deref())?)?
        .ok_or(Error::StalePreview)?;
    let image = catalog.images.get(image_id).ok_or(Error::StalePreview)?;
    let _permit = gallery
        .thumbnails
        .acquire()
        .await
        .map_err(|_| Error::Busy)?;
    let bytes = image_bytes(gallery.client()?, image, |_| Ok(())).await?;
    let mime = raster_mime_type(&image.target).ok_or(Error::InvalidDownload)?;
    let preview = tauri::async_runtime::spawn_blocking(move || {
        let image = source::decode_raster(&bytes, mime).ok_or(Error::InvalidDownload)?;
        let mut png = Cursor::new(Vec::new());
        image
            .thumbnail(256, 256)
            .write_to(&mut png, image::ImageFormat::Png)
            .map_err(|_| Error::InvalidDownload)?;
        Ok::<_, Error>(png.into_inner())
    })
    .await
    .map_err(|_| Error::InvalidDownload)??;
    Ok(Response::new(preview))
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Progress {
    percent: u64,
    saving: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PackSelection {
    game: String,
    videogame_id: Option<String>,
    folder: String,
}

#[derive(Serialize)]
pub(crate) struct EyePositionImport {
    saved: usize,
    revision: u64,
}

#[tauri::command]
pub(crate) async fn import_streamhelper_eye_positions(
    state: tauri::State<'_, Arc<RuntimeState>>,
    request: PackSelection,
) -> Result<EyePositionImport, String> {
    let importer = &state.artwork_importer;
    let _operation = importer.operation.try_lock().map_err(|_| Error::Busy)?;
    let catalog = importer.gallery
        .cached(&request.game, parse_videogame_id(request.videogame_id.as_deref())?)?
        .ok_or(Error::StalePreview)?;
    if !catalog.packs.iter().any(|pack| pack.folder == request.folder) {
        return Err(Error::StalePreview.into());
    }

    let runtime = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || {
        let points = catalog.images.iter()
            .filter(|image| image.folder == request.folder)
            .filter_map(|image| image.eye_position.map(|point| ((image.size, image.blob_sha.as_str()), point)))
            .collect();
        let saved = merge::import_eye_positions(
            &runtime.game_asset_directory, &runtime.database, catalog.game.id(), &points,
        )?;
        if saved > 0 {
            runtime.asset_catalog_revision.send_modify(|revision| *revision = revision.wrapping_add(1));
        }
        let revision = *runtime.asset_catalog_revision.borrow();
        Ok::<_, Error>(EyePositionImport { saved, revision })
    }).await.map_err(|_| Error::Storage)?.map_err(Into::into)
}

#[tauri::command]
pub(crate) async fn download_streamhelper_assets(
    state: tauri::State<'_, Arc<RuntimeState>>,
    request: PackSelection,
    progress: Channel<Progress>,
) -> Result<ImportResult, String> {
    let importer = &state.artwork_importer;
    let _operation = importer.operation.try_lock().map_err(|_| Error::Busy)?;
    let gallery = &importer.gallery;
    gallery.cancelled.send_replace(false);
    let catalog = gallery
        .cached(
            &request.game,
            parse_videogame_id(request.videogame_id.as_deref())?,
        )?
        .ok_or(Error::StalePreview)?;
    let root = state.game_asset_directory.clone();
    let game = request.game;
    let pack = catalog
        .packs
        .iter()
        .find(|pack| pack.folder == request.folder)
        .ok_or(Error::StalePreview)?;
    let kind = pack.credits.kind.ok_or(Error::InvalidConfig)?;
    let folder = pack.folder;
    let sizes: BTreeSet<_> = catalog
        .images
        .iter()
        .filter(|image| image.folder == folder)
        .map(|image| image.size)
        .collect();
    let library = tauri::async_runtime::spawn_blocking(move || {
        OnlineLibrary::read(&root, &game, |size| sizes.contains(&size), None)
    })
    .await
    .map_err(|_| Error::Storage)??;
    let images: Vec<_> = catalog
        .images
        .iter()
        .filter(|image| {
            image.folder == folder && library.outfit_in_library(&image.artwork()).is_none()
        })
        .cloned()
        .collect();
    if images.is_empty() {
        return Err(Error::NothingSelected.into());
    }
    let staged = stage_pack(gallery, images, |state| {
        let _ = progress.send(state);
    })
    .await?;
    let plan = Plan {
        game: catalog.game.clone(),
        source_url: catalog.source_url.clone(),
        credits: vec![catalog.base_credits.clone(), pack.credits.clone()],
        configs: Vec::new(),
        images: staged.images,
        skipped: Vec::new(),
    };
    check_cancel(gallery)?;
    let _ = progress.send(Progress {
        percent: 100,
        saving: true,
    });

    let runtime = state.inner().clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        let _staged = staged.directory;
        let root = &runtime.game_asset_directory;
        let pack = catalog
            .images
            .iter()
            .filter(|image| image.folder == folder)
            .map(RemoteImage::artwork)
            .collect::<Vec<_>>();
        let outcome = merge::install_online(root, &runtime.database, &plan, kind, &pack)?;
        Ok::<_, Error>(publish_import(&runtime, outcome))
    })
    .await
    .map_err(|_| Error::Storage)??;
    Ok(result)
}

struct StagedPack {
    directory: Arc<tempfile::TempDir>,
    images: BTreeMap<Slot, Image>,
}

async fn stage_pack(
    gallery: &Gallery,
    images: Vec<RemoteImage>,
    progress: impl Fn(Progress) + Sync,
) -> Result<StagedPack, Error> {
    let total: u64 = images.iter().map(|image| image.size).sum();
    if total > source::MAX_BATCH_BYTES {
        return Err(Error::Limits);
    }
    let client = gallery.client()?;
    let directory = Arc::new(tempfile::tempdir().map_err(|_| Error::Storage)?);
    let bytes_and_percent = Mutex::new((0u64, 0u64));
    let transfers = stream::iter(images.into_iter().enumerate())
        .map(|(index, image)| {
            let directory = directory.clone();
            let bytes_and_percent = &bytes_and_percent;
            let progress = &progress;
            async move {
                let mut previous = 0;
                let bytes = image_bytes(client, &image, |received| {
                    let mut counter = bytes_and_percent.lock().map_err(|_| Error::Busy)?;
                    counter.0 += received - previous;
                    previous = received;
                    let percent = counter.0 * 100 / total;
                    if percent > counter.1 {
                        counter.1 = percent;
                        progress(Progress {
                            percent,
                            saving: false,
                        });
                    }
                    Ok(())
                })
                .await?;
                let target = image.target.clone();
                let eye_position = image.eye_position;
                let verified = tauri::async_runtime::spawn_blocking(move || {
                    verify_and_stage(directory.path().join(index.to_string()), target, bytes, eye_position)
                })
                .await
                .map_err(|_| Error::InvalidDownload)??;
                Ok::<_, Error>((image.slot.clone(), verified))
            }
        })
        .buffer_unordered(3);
    let mut transfers = Box::pin(transfers);
    let mut cancellation = gallery.cancelled.subscribe();
    let mut images = BTreeMap::new();
    loop {
        let next = tokio::select! {
            biased;
            _ = cancellation.wait_for(|cancelled| *cancelled) => return Err(Error::Cancelled),
            result = transfers.next() => result,
        };
        let Some(result) = next else { break };
        let (slot, verified) = result?;
        images.insert(slot, verified);
    }
    drop(transfers);
    Ok(StagedPack { directory, images })
}

fn verify_and_stage(
    path: PathBuf,
    target: String,
    bytes: Vec<u8>,
    eye_position: Option<PixelEyePosition>,
) -> Result<Image, Error> {
    let mime = raster_mime_type(&target).ok_or(Error::InvalidDownload)?;
    let decoded = source::decode_raster(&bytes, mime).ok_or(Error::InvalidDownload)?;
    let eye_position = eye_position.and_then(|point| point.normalize(decoded.width(), decoded.height()));
    let path = path
        .parent()
        .ok_or(Error::Storage)?
        .canonicalize()
        .map_err(|_| Error::Storage)?
        .join(path.file_name().ok_or(Error::Storage)?);
    std::fs::write(&path, &bytes).map_err(|_| Error::Storage)?;
    Ok(Image {
        source: Fingerprint {
            path,
            digest: source::hash(&bytes),
        },
        target,
        eye_position,
    })
}

fn check_cancel(gallery: &Gallery) -> Result<(), Error> {
    if *gallery.cancelled.borrow() {
        Err(Error::Cancelled)
    } else {
        Ok(())
    }
}

#[tauri::command]
pub(crate) fn cancel_streamhelper_download(state: tauri::State<'_, Arc<RuntimeState>>) {
    state.artwork_importer.gallery.cancelled.send_replace(true);
}

#[cfg(test)]
mod live_gallery_check {
    use super::*;
    use crate::asset_packs::planner::Kind;

    #[test]
    #[ignore = "manual upstream smoke test"]
    fn marvel_tokon_offers_phoenix_cyclops_with_a_partial_library() {
        let gallery = Gallery::default();
        let database = crate::database::Database::open(Path::new(":memory:")).unwrap();
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("library");
        let characters = root.join("marvel-tokon/characters");
        std::fs::create_dir_all(&characters).unwrap();
        tauri::async_runtime::block_on(async {
            let catalog = gallery.load(&root, "marvel-tokon", Some(107706)).await.unwrap();
            let folders = catalog.packs.iter().map(|pack| pack.folder).collect::<BTreeSet<_>>();
            assert_eq!(folders, BTreeSet::from(["base_files/icon", "costume", "full", "stand"]));

            let renders = catalog.images.iter().filter(|image| image.folder == "full").collect::<Vec<_>>();
            let storm = renders.iter().find(|image| image.slot.character == "Storm").unwrap();
            let storm = image_bytes(gallery.client().unwrap(), storm, |_| Ok(())).await.unwrap();
            std::fs::write(characters.join("Storm.png"), &storm).unwrap();

            let view = gallery_view(&root, &catalog, &database).unwrap();
            for folder in ["full", "base_files/icon"] {
                assert!(view.images.iter().any(|card| {
                    card.character == "Phoenix Cyclops" && card.folder == folder && !card.in_library
                }));
            }
            assert!(view.images.iter().any(|card| {
                card.character == "Storm" && card.folder == "full" && card.in_library && !card.can_import_eye_position
            }));

            let cyclops = renders.into_iter().find(|image| image.slot.character == "Phoenix Cyclops").unwrap();
            let staged = stage_pack(&gallery, vec![cyclops.clone()], |_| {}).await.unwrap();
            let pack = catalog.images.iter().filter(|image| image.folder == "full")
                .map(RemoteImage::artwork).collect::<Vec<_>>();
            let plan = Plan {
                game: catalog.game.clone(),
                source_url: catalog.source_url.clone(),
                credits: vec![catalog.base_credits.clone(), catalog.packs[0].credits.clone()],
                configs: Vec::new(),
                images: staged.images,
                skipped: Vec::new(),
            };
            let outcome = merge::install_online(&root, &database, &plan, Kind::Render, &pack).unwrap();
            assert_eq!(outcome.installed, 1);
            assert_eq!(cyclops.target, "Phoenix Cyclops.png");
            let installed_cyclops = std::fs::read(characters.join(&cyclops.target)).unwrap();
            let position = crate::artwork_eye_positions::find(&database, "marvel-tokon", &cyclops.target, &installed_cyclops).unwrap();
            let decoded = source::decode_raster(&installed_cyclops, "image/png").unwrap();
            let expected = cyclops.eye_position.unwrap().normalize(decoded.width(), decoded.height()).unwrap();
            assert_eq!(position.header(), expected.header());
            assert_eq!(std::fs::read(characters.join("Storm.png")).unwrap(), storm);
            assert!(gallery_view(&root, &catalog, &database).unwrap().images.iter().any(|card| {
                card.character == "Phoenix Cyclops" && card.folder == "full" && card.in_library && card.can_import_eye_position
            }));
        });
    }

    #[test]
    #[ignore = "manual upstream smoke test"]
    fn downloads_and_installs_pinned_artwork() {
        let gallery = Gallery::default();
        let database = crate::database::Database::open(Path::new(":memory:")).unwrap();
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("library");
        std::fs::create_dir(&root).unwrap();
        let workspace = temp.path().join("downloads");
        std::fs::create_dir(&workspace).unwrap();
        tauri::async_runtime::block_on(async {
            for (slug, id, character, folders) in [
                ("street-fighter-iv", 16, "Ryu", &["base_files/icon"][..]),
                ("samurai-shodown", 3568, "Haohmaru", &["full", "base_files/icon"][..]),
                (
                    "vampire-savior-the-lord-of-vampire",
                    582,
                    "Demitri",
                    &["full", "base_files/icon", "full_new", "portrait"][..],
                ),
            ] {
                let catalog = gallery.load(&root, slug, Some(id)).await.unwrap();
                assert_eq!(catalog.game.id(), slug);
                assert!(folders.iter().all(|folder| catalog.packs.iter().any(|pack| pack.folder == *folder)));
                for folder in folders {
                    assert!(
                        catalog
                            .images
                            .iter()
                            .any(|image| image.folder == *folder
                                && image.slot.character == character)
                    );
                }
            }
            let base = gallery.load(&root, "street-fighter-iv", Some(16)).await.unwrap();
            let base_images = &base.images;
            assert!(base_images.len() >= 40);
            assert!(base_images.iter().all(|image| image.folder == "base_files/icon"));
            let staged = stage_pack(&gallery, base_images.clone(), |_| {}).await.unwrap();
            let kind = base.packs[0].credits.kind.unwrap();
            let plan = Plan {
                game: base.game.clone(),
                source_url: base.source_url.clone(),
                credits: vec![base.base_credits.clone(), base.packs[0].credits.clone()],
                configs: Vec::new(),
                images: staged.images,
                skipped: Vec::new(),
            };
            let pack = base_images.iter().map(RemoteImage::artwork).collect::<Vec<_>>();
            let result = merge::install_online(&root, &database, &plan, kind, &pack).unwrap();
            assert_eq!(result.installed, base_images.len());
            assert!(root.join("street-fighter-iv/characters/Ryu.png").is_file());
            assert!(!root.join("street-fighter-iv/portraits").exists());

            let catalog = gallery
                .load(&root, "street-fighter-6", Some(43868))
                .await
                .unwrap();
            let folders = catalog
                .packs
                .iter()
                .map(|pack| pack.folder)
                .collect::<BTreeSet<_>>();
            for name in [
                "full",
                "base_files/icon",
                "website",
                "art",
                "art_contest",
                "cartoon",
                "chibi",
                "comic",
                "kangyaku",
                "pixel_art",
                "stat",
                "versus_screen",
                "versus_screen_back",
                "versus_screen_down",
                "versus_screen_forward",
                "versus_screen_up",
            ] {
                assert!(folders.contains(name), "pack missing: {name}");
            }
            let selected: Vec<_> = catalog
                .images
                .iter()
                .filter(|image| image.folder == "website")
                .cloned()
                .collect();
            assert!(selected.len() >= 30);
            let expected = selected.len();
            let first = &selected[0];
            let other = catalog
                .images
                .iter()
                .find(|image| image.folder == "full" && image.slot == first.slot)
                .unwrap();
            let original = image_bytes(gallery.client().unwrap(), other, |_| Ok(()))
                .await
                .unwrap();
            let local_directory = root.join("street-fighter-6/characters");
            std::fs::create_dir_all(&local_directory).unwrap();
            let original_file = local_directory.join(&other.target);
            std::fs::write(&original_file, &original).unwrap();
            let view = gallery_view(&root, &catalog, &database).unwrap();
            let card = view
                .images
                .iter()
                .find(|card| card.folder == "website" && card.character == first.slot.character)
                .unwrap();
            assert!(!card.in_library);
            assert_eq!(card.library_outfit, 1);
            assert!(view.images.iter().any(|card| card.folder == "full"
                && card.character == other.slot.character
                && card.in_library
                && card.library_outfit == 0));
            let bytes = image_bytes(gallery.client().unwrap(), first, |_| Ok(()))
                .await
                .unwrap();
            let mime = raster_mime_type(&first.target).unwrap();
            let mut png = Cursor::new(Vec::new());
            source::decode_raster(&bytes, mime)
                .unwrap()
                .thumbnail(256, 256)
                .write_to(&mut png, image::ImageFormat::Png)
                .unwrap();
            assert!(png.get_ref().starts_with(b"\x89PNG"));

            let progress = Mutex::new(Vec::new());
            let staged = stage_pack(&gallery, selected, |event| {
                progress.lock().unwrap().push(event.percent)
            })
            .await
            .unwrap();
            assert_eq!(staged.images.len(), expected);
            let progress = progress.into_inner().unwrap();
            assert_eq!(progress.last(), Some(&100));
            assert!(progress.windows(2).all(|pair| pair[1] > pair[0]));
            let plan = Plan {
                game: catalog.game.clone(),
                source_url: catalog.source_url.clone(),
                credits: vec![
                    catalog.base_credits.clone(),
                    catalog
                        .packs
                        .iter()
                        .find(|pack| pack.folder == "website")
                        .unwrap()
                        .credits
                        .clone(),
                ],
                configs: Vec::new(),
                images: staged.images,
                skipped: Vec::new(),
            };
            let pack = catalog
                .images
                .iter()
                .filter(|image| image.folder == "website")
                .map(RemoteImage::artwork)
                .collect::<Vec<_>>();
            let result = merge::install_online(&root, &database, &plan, Kind::Render, &pack).unwrap();
            assert_eq!(result.installed, expected);
            assert_eq!(std::fs::read(original_file).unwrap(), original);
            assert_eq!(
                gallery_view(&root, &catalog, &database)
                    .unwrap()
                    .images
                    .iter()
                    .filter(|image| image.in_library && image.folder == "website")
                    .count(),
                expected
            );
        });
    }
}
