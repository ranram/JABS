mod merge;
mod planner;
pub(crate) mod remote;
mod source;
mod upstream;

#[cfg(test)]
mod tests;

use crate::{catalogs::normalize_character_label, database::Database, runtime::RuntimeState};
use merge::{Outcome, Status};
use planner::{Kind, Slot};
use serde::{Deserialize, Serialize};
use source::{Credits, Plan, Selection, Skipped};
use std::{
    collections::{BTreeMap, BTreeSet},
    path::Path,
    sync::{Arc, Mutex},
};
use tauri::{Manager, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

pub(crate) const UPSTREAM_URL: &str =
    "https://github.com/joaorb64/StreamHelperAssets/releases/tag/f6d1fc9d";

#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
enum Error {
    InvalidFolder,
    InvalidConfig,
    UnsupportedGame,
    NoPacks,
    Limits,
    Busy,
    StalePreview,
    NothingSelected,
    SourceChanged,
    Storage,
    OnlineUnavailable,
    NoOnlinePack,
    InvalidDownload,
    Cancelled,
}

impl From<Error> for String {
    fn from(error: Error) -> Self {
        let code = serde_json::to_value(error).expect("import errors serialize");
        format!(
            "artworkImport.errors.{}",
            code.as_str().expect("import error is a code")
        )
    }
}

#[derive(Default)]
pub(crate) struct Importer {
    pub operation: tokio::sync::Mutex<()>,
    preview: Mutex<PreviewSession>,
    gallery: remote::Gallery,
}

#[derive(Default)]
struct PreviewSession {
    id: u32,
    plan: Option<Prepared>,
}

struct Prepared {
    plan: Plan,
    statuses: BTreeMap<Slot, Status>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Preview {
    id: u32,
    game_id: String,
    known_game: bool,
    credits: Vec<Credits>,
    skipped: Vec<Skipped>,
    characters: Vec<Character>,
}

#[derive(Serialize)]
struct Character {
    name: String,
    outfits: Vec<Outfit>,
}

#[derive(Default, Serialize)]
struct Outfit {
    number: u32,
    render: Option<Status>,
    portrait: Option<Status>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Picker {
    folder_title: String,
    browse: bool,
    game: String,
}

impl Picker {
    fn pick(self, window: &WebviewWindow) -> Result<Option<Selection>, Error> {
        let mut dialog = window
            .dialog()
            .file()
            .set_title(self.folder_title)
            .set_parent(window);
        if let Ok(downloads) = window.path().download_dir() {
            if !self.browse {
                let entries = std::fs::read_dir(&downloads).map_err(|_| Error::InvalidFolder)?;
                let mut matches = entries
                    .flatten()
                    .filter(|entry| entry.file_type().is_ok_and(|kind| kind.is_dir()))
                    .map(|entry| entry.path())
                    .filter(|folder| source::matches_game_folder(folder, &self.game));
                if let Some(folder) = matches.next() {
                    if matches.next().is_none() {
                        return Ok(Some(Selection::GameFolder(folder)));
                    }
                }
                return Err(Error::InvalidFolder);
            }
            dialog = dialog.set_directory(downloads);
        }
        if !self.browse {
            return Err(Error::InvalidFolder);
        }
        dialog
            .blocking_pick_folder()
            .map(|picked| {
                picked
                    .into_path()
                    .map(Selection::GameFolder)
                    .map_err(|_| Error::InvalidFolder)
            })
            .transpose()
    }
}

#[tauri::command]
pub(crate) async fn preview_streamhelper_import(
    window: WebviewWindow,
    state: tauri::State<'_, Arc<RuntimeState>>,
    picker: Picker,
) -> Result<Option<Preview>, String> {
    let selection = tauri::async_runtime::spawn_blocking(move || picker.pick(&window))
        .await
        .map_err(|_| Error::InvalidFolder)??;
    let Some(selection) = selection else {
        return Ok(None);
    };
    let _operation = state
        .artwork_importer
        .operation
        .try_lock()
        .map_err(|_| Error::Busy)?;
    let runtime = state.inner().clone();
    let preview = tauri::async_runtime::spawn_blocking(move || {
        runtime
            .artwork_importer
            .preview(&runtime.game_asset_directory, selection)
    })
    .await
    .map_err(|_| Error::Storage)??;
    Ok(Some(preview))
}

impl Importer {
    fn preview(&self, root: &Path, selection: Selection) -> Result<Preview, Error> {
        let mut plan = source::inspect(root, selection)?;
        let statuses = merge::statuses(root, &plan)?;
        let mut characters = BTreeMap::<String, (String, BTreeMap<u32, Outfit>)>::new();
        for (slot, status) in &statuses {
            let outfit = characters
                .entry(normalize_character_label(&slot.character))
                .or_insert_with(|| (slot.character.clone(), BTreeMap::new()))
                .1
                .entry(slot.outfit)
                .or_insert_with(|| Outfit {
                    number: slot.outfit,
                    ..Outfit::default()
                });
            match slot.kind {
                Kind::Render => outfit.render = Some(*status),
                Kind::Portrait => outfit.portrait = Some(*status),
            }
        }
        let mut preview = self.preview.lock().map_err(|_| Error::Busy)?;
        preview.id = preview.id.wrapping_add(1);
        let result = Preview {
            id: preview.id,
            game_id: plan.game.id().to_owned(),
            known_game: plan.game.known(),
            credits: plan.credits.clone(),
            skipped: std::mem::take(&mut plan.skipped),
            characters: characters
                .into_values()
                .map(|(name, outfits)| Character {
                    name,
                    outfits: outfits.into_values().collect(),
                })
                .collect(),
        };
        preview.plan = Some(Prepared { plan, statuses });
        Ok(result)
    }

    fn install(
        &self,
        root: &Path,
        database: &Database,
        id: u32,
        renders: bool,
        portraits: bool,
    ) -> Result<Outcome, Error> {
        let mut session = self.preview.lock().map_err(|_| Error::Busy)?;
        if session.id != id {
            return Err(Error::StalePreview);
        }
        let prepared = session.plan.as_ref().ok_or(Error::StalePreview)?;
        let kinds = [(renders, Kind::Render), (portraits, Kind::Portrait)]
            .into_iter()
            .filter_map(|(selected, kind)| selected.then_some(kind))
            .collect::<BTreeSet<_>>();
        let result = merge::install(root, database, &prepared.plan, &prepared.statuses, &kinds)?;
        session.plan = None;
        Ok(result)
    }
}

#[derive(Serialize)]
pub(crate) struct ImportResult {
    #[serde(flatten)]
    outcome: Outcome,
    revision: u64,
}

#[tauri::command]
pub(crate) async fn import_streamhelper_artwork(
    state: tauri::State<'_, Arc<RuntimeState>>,
    id: u32,
    renders: bool,
    portraits: bool,
) -> Result<ImportResult, String> {
    let _operation = state
        .artwork_importer
        .operation
        .try_lock()
        .map_err(|_| Error::Busy)?;
    let runtime = state.inner().clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        let outcome = runtime.artwork_importer.install(
            &runtime.game_asset_directory,
            &runtime.database,
            id,
            renders,
            portraits,
        )?;
        Ok::<_, Error>(publish_import(&runtime, outcome))
    })
    .await
    .map_err(|_| Error::Storage)?;
    result.map_err(Into::into)
}

fn publish_import(runtime: &RuntimeState, outcome: Outcome) -> ImportResult {
    if outcome.installed > 0 {
        let _ = runtime.asset_changes.changed();
        runtime.player_stats.invalidate_images();
        runtime
            .asset_catalog_revision
            .send_modify(|revision| *revision = revision.wrapping_add(1));
    }
    ImportResult {
        outcome,
        revision: *runtime.asset_catalog_revision.borrow(),
    }
}

pub(crate) fn recover_at_startup(root: &Path, database: &Database) {
    merge::recover_at_startup(root, database);
}
