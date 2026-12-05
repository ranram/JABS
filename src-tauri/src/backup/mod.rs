mod archive;
mod data;

use crate::{database::Database, runtime::RuntimeState};
use serde::{Deserialize, Serialize};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;

type Result<T> = std::result::Result<T, Box<dyn std::error::Error + Send + Sync>>;
const FORMAT: u32 = 1;
const PENDING: &str = "backup-restore-pending";
const EDITION: &str = "JABS";

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub struct Parts {
    settings: bool,
    database: bool,
    assets: bool,
}

impl Parts {
    fn any(self) -> bool {
        self.settings || self.database || self.assets
    }

    fn allows(self, selection: Self) -> bool {
        selection.any()
            && (!selection.settings || self.settings)
            && (!selection.database || self.database)
            && (!selection.assets || self.assets)
    }
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct OperatorPreferences {
    locale: Locale,
    quick_start_dismissed: bool,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
enum Locale {
    #[serde(rename = "en")]
    English,
    #[serde(rename = "es-419")]
    LatinAmericanSpanish,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
struct Manifest {
    format: u32,
    edition: String,
    app_version: String,
    created_at: String,
    parts: Parts,
    preferences: Option<OperatorPreferences>,
}

impl Manifest {
    fn new(parts: Parts, preferences: Option<OperatorPreferences>) -> Result<Self> {
        Ok(Self {
            format: FORMAT,
            edition: EDITION.into(),
            app_version: env!("CARGO_PKG_VERSION").into(),
            created_at: crate::database::now_rfc3339()?,
            parts,
            preferences: preferences.filter(|_| parts.settings),
        })
    }

    fn validate(&self) -> Result<()> {
        if self.format != FORMAT || !self.parts.any() {
            return Err("This JABS backup format is unavailable in this version.".into());
        }
        Ok(())
    }

    fn same_edition(&self) -> bool {
        self.edition == EDITION
    }

    fn allows(&self, parts: Parts) -> bool {
        self.parts.allows(parts) && (!parts.settings || self.same_edition())
    }
}

#[derive(Default)]
pub struct BackupState(Mutex<BackupSession>);

impl BackupState {
    pub(crate) fn new(restored: Option<OperatorPreferences>) -> Self {
        Self(Mutex::new(BackupSession {
            restored,
            ..BackupSession::default()
        }))
    }
}

#[tauri::command]
pub fn backup_restored_preferences(state: State<'_, BackupState>) -> Option<OperatorPreferences> {
    state.0.lock().ok()?.restored.take()
}

#[derive(Default)]
struct BackupSession {
    restore: Option<(PathBuf, Manifest)>,
    restored: Option<OperatorPreferences>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RestorePreview {
    file_name: String,
    manifest: Manifest,
    same_edition: bool,
}

fn asset_roots(runtime: &RuntimeState) -> [PathBuf; 7] {
    [
        runtime.game_asset_directory.clone(),
        runtime.player_photo_directory.clone(),
        runtime.player_headshot_directory.clone(),
        runtime.sponsor_directory.clone(),
        runtime.logo_directory.clone(),
        runtime.custom_scoreboard_directory.clone(),
        crate::fonts::directory(&runtime.custom_scoreboard_directory),
    ]
}

fn make_backup(
    database: &Database,
    roots: &[PathBuf],
    allowlist_path: &Path,
    path: &Path,
    parts: Parts,
    preferences: Option<OperatorPreferences>,
) -> Result<()> {
    if !parts.any() {
        return Err("Choose something to back up.".into());
    }
    let manifest = Manifest::new(parts, preferences)?;
    let temporary = tempfile::tempdir()?;
    let snapshot = temporary.path().join("jabs.sqlite");
    let needs_database = parts.settings || parts.database;
    if needs_database {
        data::snapshot(database, &snapshot, parts)?;
    }
    archive::create(
        path,
        &manifest,
        needs_database.then_some(snapshot.as_path()),
        roots,
        Some(allowlist_path).filter(|path| parts.settings && path.is_file()),
    )
}

#[tauri::command]
pub async fn backup_save(
    app: AppHandle,
    runtime: State<'_, Arc<RuntimeState>>,
    parts: Parts,
    preferences: OperatorPreferences,
) -> std::result::Result<bool, String> {
    let app_data = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    let runtime = runtime.inner().clone();
    tauri::async_runtime::spawn_blocking(move || -> Result<bool> {
        let state = app.state::<BackupState>();
        let _job = state.0.try_lock().map_err(|_| "Backup is busy.")?;
        if app_data.join(PENDING).exists() {
            return Err("Restart JABS to finish the pending restore first.".into());
        }
        let date = crate::database::now_rfc3339()?.replace(':', "-");
        let Some(path) = app
            .dialog()
            .file()
            .add_filter("JABS backup", &["zip"])
            .set_file_name(format!("JABS-backup-{date}.zip"))
            .blocking_save_file()
        else {
            return Ok(false);
        };
        let path = path.into_path()?;
        if !path
            .extension()
            .is_some_and(|extension| extension.eq_ignore_ascii_case("zip"))
        {
            return Err("Save the backup with a .zip extension.".into());
        }
        let parent = path
            .parent()
            .ok_or("Choose a folder for the backup.")?
            .canonicalize()?;
        if asset_roots(&runtime).iter().any(|root| {
            root.canonicalize()
                .is_ok_and(|root| parent.starts_with(root))
        }) {
            return Err("Save the ZIP outside the JABS asset folders.".into());
        }
        make_backup(
            &runtime.database,
            &asset_roots(&runtime),
            &runtime.moderation_allowlist_path,
            &path,
            parts,
            Some(preferences),
        )?;
        Ok(true)
    })
    .await
    .map_err(|error| error.to_string())?
    .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn backup_pick_restore(
    app: AppHandle,
) -> std::result::Result<Option<RestorePreview>, String> {
    tauri::async_runtime::spawn_blocking(move || -> Result<Option<RestorePreview>> {
        let state = app.state::<BackupState>();
        let mut session = state.0.try_lock().map_err(|_| "Backup is busy.")?;
        session.restore = None;
        let Some(path) = app
            .dialog()
            .file()
            .add_filter("JABS backup", &["zip"])
            .blocking_pick_file()
        else {
            return Ok(None);
        };
        let path = path.into_path()?;
        let (_, manifest) = archive::inspect(&path)?;
        let file_name = path
            .file_name()
            .ok_or("Invalid backup name.")?
            .to_string_lossy()
            .into_owned();
        session.restore = Some((path, manifest.clone()));
        Ok(Some(RestorePreview {
            file_name,
            same_edition: manifest.same_edition(),
            manifest,
        }))
    })
    .await
    .map_err(|error| error.to_string())?
    .map_err(|error| error.to_string())
}

#[derive(Serialize, Deserialize)]
struct Pending {
    parts: Parts,
    manifest: Manifest,
}

#[tauri::command]
pub async fn backup_stage_restore(
    app: AppHandle,
    parts: Parts,
    preferences: OperatorPreferences,
) -> std::result::Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || -> Result<String> {
        let state = app.state::<BackupState>();
        let mut session = state.0.try_lock().map_err(|_| "Backup is busy.")?;
        let (path, inspected) = session
            .restore
            .as_ref()
            .ok_or("Choose a backup ZIP first.")?;
        let (zip, manifest) = archive::inspect(path)?;
        if &manifest != inspected || !manifest.allows(parts) {
            return Err(
                "The backup changed or these options are unavailable for this edition.".into(),
            );
        }
        let app_data = app.path().app_data_dir()?;
        let pending = app_data.join(PENDING);
        if pending.exists() {
            return Err("Restart JABS to finish the pending restore first.".into());
        }
        let staging = tempfile::Builder::new()
            .prefix(".restore-")
            .tempdir_in(&app_data)?;
        archive::extract(zip, staging.path(), parts, manifest.same_edition())?;
        if parts.settings || parts.database {
            data::validate(
                &staging.path().join("jabs.sqlite"),
                parts,
                manifest.same_edition(),
            )?;
        }
        let allowlist = staging.path().join(archive::ALLOWLIST);
        if allowlist.exists() {
            crate::moderation::validate_backup_allowlist(&fs::read_to_string(allowlist)?)?;
        }
        fs::write(
            staging.path().join("restore.json"),
            serde_json::to_vec(&Pending { parts, manifest })?,
        )?;
        if parts.settings {
            write_recovery_preferences(staging.path(), preferences)?;
        }
        fs::rename(staging.path(), pending)?;
        session.restore = None;
        Ok(app_data
            .join("backup-recovery")
            .to_string_lossy()
            .into_owned())
    })
    .await
    .map_err(|error| error.to_string())?
    .map_err(|error| error.to_string())
}

const RECOVERY_PREFERENCES: &str = "recovery-preferences.json";

fn write_recovery_preferences(directory: &Path, preferences: OperatorPreferences) -> Result<()> {
    let mut file = tempfile::NamedTempFile::new_in(directory)?;
    serde_json::to_writer(file.as_file_mut(), &preferences)?;
    file.as_file().sync_all()?;
    file.persist(directory.join(RECOVERY_PREFERENCES))?;
    Ok(())
}

#[tauri::command]
pub fn backup_update_pending_preferences(
    app: AppHandle,
    preferences: OperatorPreferences,
) -> std::result::Result<(), String> {
    let update = || -> Result<()> {
        let pending = app.path().app_data_dir()?.join(PENDING);
        if pending.join(RECOVERY_PREFERENCES).is_file() {
            write_recovery_preferences(&pending, preferences)?;
        }
        Ok(())
    };
    update().map_err(|error| error.to_string())
}

pub(crate) fn apply_pending(
    app_data: &Path,
    database: &Database,
    roots: &[PathBuf],
    allowlist_path: &Path,
) -> Option<OperatorPreferences> {
    let pending = app_data.join(PENDING);
    if !pending.exists() {
        return None;
    }
    let mut safety_copy_saved = false;
    let restore = (|| -> Result<Option<OperatorPreferences>> {
        let plan: Pending = serde_json::from_slice(&fs::read(pending.join("restore.json"))?)?;
        plan.manifest.validate()?;
        if !plan.manifest.allows(plan.parts) {
            return Err("This backup no longer matches this edition.".into());
        }
        let snapshot = pending.join("jabs.sqlite");
        let restore_database = plan.parts.settings || plan.parts.database;
        if restore_database {
            data::validate(&snapshot, plan.parts, plan.manifest.same_edition())?;
        }
        let recovery = app_data.join("backup-recovery");
        fs::create_dir_all(&recovery)?;
        let date = crate::database::now_rfc3339()?.replace(':', "-");
        let safety_copy = recovery.join(format!("before-restore-{date}.zip"));
        let preferences = if plan.parts.settings {
            match fs::read(pending.join(RECOVERY_PREFERENCES)) {
                Ok(bytes) => Some(serde_json::from_slice(&bytes)?),
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => None,
                Err(error) => return Err(error.into()),
            }
        } else {
            None
        };
        make_backup(
            database,
            roots,
            allowlist_path,
            &safety_copy,
            plan.parts,
            preferences,
        )?;
        safety_copy_saved = true;

        let mut files = archive::RestoreFiles::default();
        let mut apply_assets = || {
            if plan.parts.settings || plan.parts.assets {
                files.merge_assets(&pending, roots)?;
            }
            let saved_allowlist = pending.join(archive::ALLOWLIST);
            if plan.parts.settings && saved_allowlist.is_file() {
                files.replace(&saved_allowlist, allowlist_path)?;
            }
            Ok(())
        };
        if restore_database {
            data::restore(
                database,
                &snapshot,
                plan.parts,
                plan.manifest.same_edition(),
                apply_assets,
            )?;
        } else {
            apply_assets()?;
        }
        files.commit();
        // Clear the pending marker before cleaning up files so a failed cleanup
        // cannot cause the backup to overwrite newer data on the next launch.
        let cleanup = tempfile::tempdir_in(app_data)?;
        fs::rename(&pending, cleanup.path().join("finished"))?;
        Ok(plan.manifest.preferences.filter(|_| plan.parts.settings))
    })();
    match restore {
        Ok(preferences) => {
            let _ = database.record_recovery_notice("backup.restored".into());
            preferences
        }
        Err(error) => {
            // Keep the staged files for recovery but avoid retrying over edits made
            // after a failed startup restore.
            if let Ok(failed) = tempfile::Builder::new()
                .prefix("failed-restore-")
                .tempdir_in(app_data)
            {
                let _ = fs::rename(&pending, failed.path().join("staged"));
                let _ = failed.keep();
            }
            eprintln!("JABS backup restore: {error}");
            let notice = if safety_copy_saved {
                "backup.restoreFailed"
            } else {
                "backup.restoreNotStarted"
            };
            let _ = database.record_recovery_notice(notice.into());
            None
        }
    }
}

#[cfg(test)]
mod tests;
