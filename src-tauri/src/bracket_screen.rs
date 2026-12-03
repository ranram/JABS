use crate::{
    database::{now_rfc3339, Database},
    runtime::RuntimeState,
};
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    response::Response,
    Json,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::{Arc, RwLock};
use std::time::{Duration, Instant};
use tokio::sync::{broadcast, Mutex};

mod reader;

const POOL_REFRESH_INTERVAL: Duration = Duration::from_secs(60);
const TOP_EIGHT_REFRESH_INTERVAL: Duration = Duration::from_secs(30);

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Scope {
    pub event_id: String,
    pub phase_id: String,
    pub phase_group_id: String,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub styling_game_id: String,
    pub show_background: bool,
    pub show_tournament_logo: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub logo_asset_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub heading: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub event_label: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winners_round: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub losers_round: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub scope: Option<Scope>,
    pub updated_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ScreenState {
    settings: Settings,
    #[serde(skip)]
    scope_revision: u64,
    #[serde(skip)]
    last_refresh_started_at: Option<Instant>,
    #[serde(skip_serializing_if = "Option::is_none")]
    snapshot: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

impl ScreenState {
    fn automatic_refresh_due(&self, now: Instant) -> bool {
        let snapshot = self.snapshot.as_ref().unwrap_or(&Value::Null);
        let completed = snapshot["completed"].as_bool() == Some(true);
        if completed
            && snapshot["matches"]
                .as_array()
                .is_some_and(|matches| !matches.is_empty())
        {
            return false;
        }
        let top_eight = snapshot["phaseName"]
            .as_str()
            .is_some_and(crate::match_formats::is_named_top_eight_phase);
        let interval = if top_eight && !completed && self.error.is_none() {
            TOP_EIGHT_REFRESH_INTERVAL
        } else {
            POOL_REFRESH_INTERVAL
        };
        self.last_refresh_started_at
            .is_none_or(|started| now.duration_since(started) >= interval)
    }
}

pub struct BracketScreenStore {
    state: RwLock<ScreenState>,
    updates: broadcast::Sender<String>,
    refresh: Mutex<()>,
}

impl BracketScreenStore {
    pub fn load(database: &Database) -> Result<Self, String> {
        let mut settings = crate::persisted_state::restore(
            database,
            "Bracket",
            database.load_broadcast_surface("bracket-screen")?,
            || {
                Ok(Settings {
                    styling_game_id: "street-fighter-6".into(),
                    show_background: true,
                    show_tournament_logo: true,
                    logo_asset_id: None,
                    heading: None,
                    event_label: None,
                    winners_round: None,
                    losers_round: None,
                    scope: None,
                    updated_at: now_rfc3339()?,
                })
            },
            validate,
        )?;
        // A new session keeps styling, but cannot present the previous tournament.
        settings.scope = None;
        settings.winners_round = None;
        settings.losers_round = None;
        settings.updated_at = now_rfc3339()?;
        save(database, &settings)?;
        let (updates, _) = broadcast::channel(16);
        Ok(Self {
            state: RwLock::new(ScreenState {
                settings,
                scope_revision: 0,
                last_refresh_started_at: None,
                snapshot: None,
                error: None,
            }),
            updates,
            refresh: Mutex::new(()),
        })
    }
    pub fn current(&self) -> Result<Value, String> {
        let state = self
            .state
            .read()
            .map_err(|_| "Bracket settings are unavailable.")?;
        serde_json::to_value(&*state).map_err(|_| "Could not read the bracket screen.".into())
    }
    pub fn subscribe(&self) -> broadcast::Receiver<String> {
        self.updates.subscribe()
    }
    fn publish(&self, state: &ScreenState) -> Result<Value, String> {
        let value =
            serde_json::to_value(state).map_err(|_| "Could not read the bracket screen.")?;
        let _ = self
            .updates
            .send(json!({ "event": "bracket-screen-state", "payload": value }).to_string());
        Ok(value)
    }
    pub fn replace(&self, database: &Database, mut submitted: Settings) -> Result<Value, String> {
        validate(&mut submitted)?;
        let mut state = self
            .state
            .write()
            .map_err(|_| "Bracket settings are unavailable.")?;
        crate::persisted_state::check_revision(&submitted.updated_at, &state.settings.updated_at)?;
        submitted.updated_at = crate::state::next_timestamp(&state.settings.updated_at)?;
        save(database, &submitted)?;
        if submitted.scope != state.settings.scope {
            state.scope_revision += 1;
            state.last_refresh_started_at = None;
            state.snapshot = None;
            state.error = None;
        }
        state.settings = submitted;
        self.publish(&state)
    }
    pub fn clear(&self, database: &Database) -> Result<(), String> {
        let mut state = self
            .state
            .write()
            .map_err(|_| "Bracket settings are unavailable.")?;
        state.settings.scope = None;
        state.scope_revision += 1;
        state.last_refresh_started_at = None;
        state.settings.winners_round = None;
        state.settings.losers_round = None;
        state.settings.updated_at = crate::state::next_timestamp(&state.settings.updated_at)?;
        state.snapshot = None;
        state.error = None;
        save(database, &state.settings)?;
        self.publish(&state)?;
        Ok(())
    }
    fn finish(
        &self,
        scope: &Scope,
        revision: u64,
        result: Result<Value, String>,
    ) -> Result<(), String> {
        let mut state = self
            .state
            .write()
            .map_err(|_| "Bracket settings are unavailable.")?;
        if state.settings.scope.as_ref() == Some(scope) && state.scope_revision == revision {
            match result {
                Ok(snapshot) => {
                    state.snapshot = Some(snapshot);
                    state.error = None;
                }
                Err(error) => state.error = Some(error),
            }
            self.publish(&state)?;
        }
        Ok(())
    }
}

fn validate(settings: &mut Settings) -> Result<(), String> {
    if !crate::state::is_supported_game_id(&settings.styling_game_id)
        || settings
            .winners_round
            .is_some_and(|round| !(1..=100).contains(&round))
        || settings
            .losers_round
            .is_some_and(|round| !(-100..=-1).contains(&round))
        || settings
            .logo_asset_id
            .as_deref()
            .is_some_and(|id| !crate::catalogs::valid_logo_id(id))
    {
        return Err("Choose valid bracket styling, logo and view settings.".into());
    }
    for label in [&mut settings.heading, &mut settings.event_label] {
        if let Some(text) = label {
            if text.encode_utf16().count() > 100 || text.chars().any(char::is_control) {
                return Err(
                    "Bracket header labels must be at most 100 characters on one line.".into(),
                );
            }
            let trimmed = text.trim();
            *label = if trimmed.is_empty() {
                None
            } else {
                crate::moderation::censor(Some(trimmed.to_owned()))
            };
        }
    }
    if settings.scope.as_ref().is_some_and(|scope| {
        [&scope.event_id, &scope.phase_id, &scope.phase_group_id]
            .iter()
            .any(|id| {
                id.is_empty() || id.len() > 20 || !id.bytes().all(|byte| byte.is_ascii_digit())
            })
    }) {
        return Err("Select an event, phase and pool for the bracket.".into());
    }
    Ok(())
}
fn save(database: &Database, settings: &Settings) -> Result<(), String> {
    let payload =
        serde_json::to_string(settings).map_err(|_| "Could not save bracket settings.")?;
    database.save_broadcast_surface("bracket-screen", &payload, &settings.updated_at)
}
pub async fn current(State(runtime): State<Arc<RuntimeState>>) -> Response {
    respond(runtime.bracket_screen.current())
}
pub async fn update(
    State(runtime): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(settings): Json<Settings>,
) -> Response {
    if let Some(response) = crate::local_server::reject_untrusted_mutation(&headers) {
        return response;
    }
    let scope_changed = runtime
        .bracket_screen
        .current()
        .ok()
        .and_then(|state| serde_json::from_value::<Settings>(state["settings"].clone()).ok())
        .is_some_and(|previous| previous.scope != settings.scope);
    let result = runtime.bracket_screen.replace(&runtime.database, settings);
    if result.is_ok() && scope_changed {
        let next = runtime.clone();
        tokio::spawn(async move {
            let _ = refresh(&next, false).await;
        });
    }
    respond(result)
}
pub async fn refresh_route(
    State(runtime): State<Arc<RuntimeState>>,
    headers: HeaderMap,
) -> Response {
    if let Some(response) = crate::local_server::reject_untrusted_mutation(&headers) {
        return response;
    }
    respond(
        refresh(&runtime, true)
            .await
            .and_then(|()| runtime.bracket_screen.current()),
    )
}
fn respond(result: Result<Value, String>) -> Response {
    match result {
        Ok(value) => crate::local_server::secure_json(Json(value)),
        Err(error) => crate::local_server::secure_json((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(json!({ "error": error })),
        )),
    }
}
async fn refresh(runtime: &RuntimeState, force: bool) -> Result<(), String> {
    // All OBS clients share one refresh. A selector change starts a fresh request
    // after the old one ends, and finish() refuses to publish into a different pool.
    let _guard = runtime.bracket_screen.refresh.lock().await;
    let (scope, revision) = {
        let mut state = runtime
            .bracket_screen
            .state
            .write()
            .map_err(|_| "Bracket settings are unavailable.")?;
        let Some(scope) = state.settings.scope.as_ref() else {
            return Ok(());
        };
        let now = Instant::now();
        if !force && !state.automatic_refresh_due(now) {
            return Ok(());
        }
        let scope = scope.clone();
        state.last_refresh_started_at = Some(now);
        (scope, state.scope_revision)
    };
    let result = reader::read(runtime, &scope).await;
    runtime.bracket_screen.finish(&scope, revision, result)
}
pub async fn run_refresh(runtime: Arc<RuntimeState>) {
    // Check local deadlines independently of when the operator selected or refreshed a pool.
    let mut tick = tokio::time::interval(Duration::from_secs(1));
    tick.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
    loop {
        tick.tick().await;
        let _ = refresh(&runtime, false).await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_active_top_eight_phases_poll_every_thirty_seconds() {
        let db = Database::open(std::path::Path::new(":memory:")).unwrap();
        let store = BracketScreenStore::load(&db).unwrap();
        let mut state = store.state.write().unwrap();
        let started = Instant::now();
        assert!(state.automatic_refresh_due(started));
        state.last_refresh_started_at = Some(started);

        for (phase, interval) in [
            ("Top 8", 30),
            ("Top8", 30),
            ("TOP-EIGHT", 30),
            ("Pools", 60),
            ("Top 8 Qualifiers", 60),
            ("Top 80", 60),
        ] {
            state.snapshot = Some(json!({"phaseName": phase, "completed": false}));
            assert!(!state.automatic_refresh_due(started + Duration::from_secs(interval - 1)));
            assert!(state.automatic_refresh_due(started + Duration::from_secs(interval)));
        }

        state.snapshot = Some(json!({"phaseName": "Top 8", "completed": false}));
        state.error = Some("Rate limit exceeded".into());
        assert!(!state.automatic_refresh_due(started + Duration::from_secs(30)));
        assert!(state.automatic_refresh_due(started + Duration::from_secs(60)));

        state.error = None;
        state.snapshot = Some(json!({"phaseName": "Top 8", "completed": true, "matches": [{}]}));
        assert!(!state.automatic_refresh_due(started + Duration::from_secs(120)));
    }

    #[test]
    fn bracket_scope_changes_reject_late_results_and_preserve_only_styling_on_restart() {
        let db = Database::open(std::path::Path::new(":memory:")).unwrap();
        let store = BracketScreenStore::load(&db).unwrap();
        let mut settings: Settings =
            serde_json::from_value(store.current().unwrap()["settings"].clone()).unwrap();
        let first = Scope {
            event_id: "1".into(),
            phase_id: "2".into(),
            phase_group_id: "3".into(),
        };
        settings.scope = Some(first.clone());
        settings.styling_game_id = "tekken-8".into();
        settings.heading = Some(" Finals ".into());
        settings.event_label = Some("SF6".into());
        store.replace(&db, settings.clone()).unwrap();
        assert!(store.replace(&db, settings).is_err());
        store.clear(&db).unwrap();
        store
            .finish(&first, 1, Ok(json!({ "matches": [] })))
            .unwrap();
        assert!(store.current().unwrap().get("snapshot").is_none());
        let mut again: Settings =
            serde_json::from_value(store.current().unwrap()["settings"].clone()).unwrap();
        again.scope = Some(first.clone());
        store.replace(&db, again).unwrap();
        store
            .finish(&first, 1, Ok(json!({ "matches": [] })))
            .unwrap();
        assert!(store.current().unwrap().get("snapshot").is_none());
        let restored = BracketScreenStore::load(&db).unwrap().current().unwrap();
        assert_eq!(restored["settings"]["stylingGameId"], "tekken-8");
        assert_eq!(restored["settings"]["heading"], "Finals");
        assert_eq!(restored["settings"]["eventLabel"], "SF6");
        let mut labels: Settings = serde_json::from_value(restored["settings"].clone()).unwrap();
        labels.heading = Some(" ".into());
        labels.event_label = Some(" ".into());
        validate(&mut labels).unwrap();
        assert!(labels.heading.is_none() && labels.event_label.is_none());
        labels.heading = Some("x".repeat(101));
        assert!(validate(&mut labels).is_err());
        assert!(restored["settings"].get("scope").is_none());
    }
}
