use crate::{
    catalogs,
    database::{now_rfc3339, Database},
    local_server::{reject_untrusted_mutation, secure_json},
    runtime::RuntimeState,
};
use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    response::Response,
    routing::get,
    Json, Router,
};
use serde::{Deserialize, Serialize};
use std::sync::{Arc, Mutex};
use tokio::sync::watch;

const SURFACE: &str = "team-battle";
const MAX_SAFE_INTEGER: u64 = (1 << 53) - 1;

#[derive(Clone, Default, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Team {
    name: String,
    score: u64,
    display_flag: Option<String>,
    country: Option<String>,
    logo: Option<String>,
}

#[derive(Clone, Default, Deserialize, Serialize)]
struct Board {
    font: Option<String>,
    teams: [Team; 2],
    revision: u64,
}

impl Board {
    fn validate(&self) -> Result<(), String> {
        if self.font.as_deref().is_some_and(|id| !crate::fonts::valid_scoreboard_font(id)) {
            return Err("Choose a valid scoreboard font.".into());
        }
        for team in &self.teams {
            if team.name.chars().count() > 64
                || team.score > MAX_SAFE_INTEGER
                || team.display_flag.as_deref().is_some_and(|flag| !catalogs::is_pride_flag(flag))
                || team
                    .country
                    .as_deref()
                    .is_some_and(|code| catalogs::state_options(code).is_none())
                || team
                    .logo
                    .as_deref()
                    .is_some_and(|id| !catalogs::valid_media_id(id))
            {
                return Err("Invalid team details.".into());
            }
            crate::moderation::assert_safe(&[("Team name", Some(&team.name))])?;
        }
        Ok(())
    }
}

pub struct Store {
    board: Mutex<Board>,
    pub updates: watch::Sender<String>,
}

impl Store {
    pub fn load(db: &Database) -> Result<Self, String> {
        let board = crate::persisted_state::restore(
            db,
            SURFACE,
            db.load_broadcast_surface(SURFACE)?,
            || Ok(Board::default()),
            |board: &mut Board| board.validate(),
        )?;
        Ok(Self {
            board: Mutex::new(board),
            updates: watch::channel(String::new()).0,
        })
    }
}

pub fn router() -> Router<Arc<RuntimeState>> {
    Router::new()
        .route("/api/broadcast/team-battle", get(read).put(update))
        .route("/api/assets/sponsor-logos", get(logos))
}

async fn logos(State(runtime): State<Arc<RuntimeState>>) -> Response {
    match catalogs::catalog_asset_ids_result(&runtime.sponsor_directory) {
        Ok(logos) => secure_json(Json(logos)),
        Err(error) => failure(StatusCode::INTERNAL_SERVER_ERROR, &error),
    }
}

fn failure(status: StatusCode, message: &str) -> Response {
    secure_json((status, Json(serde_json::json!({"error":message}))))
}

async fn read(State(runtime): State<Arc<RuntimeState>>) -> Response {
    match runtime.team_battle.board.lock() {
        Ok(board) => secure_json(Json(board.clone())),
        Err(_) => failure(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Team Battle unavailable.",
        ),
    }
}

async fn update(
    State(runtime): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(mut next): Json<Board>,
) -> Response {
    if let Some(response) = reject_untrusted_mutation(&headers) {
        return response;
    }
    if let Err(error) = next.validate() {
        return failure(StatusCode::UNPROCESSABLE_ENTITY, &error);
    }
    let store = &runtime.team_battle;
    let Ok(mut current) = store.board.lock() else {
        return failure(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Team Battle unavailable.",
        );
    };
    if next.revision != current.revision {
        return failure(StatusCode::CONFLICT, crate::persisted_state::STALE_SETTINGS);
    }
    for (team, old) in next.teams.iter().zip(&current.teams) {
        if team.logo != old.logo
            && team.logo.as_deref().is_some_and(|id| {
                catalogs::resolve_media_path(&runtime.sponsor_directory, id).is_none()
            })
        {
            return failure(
                StatusCode::UNPROCESSABLE_ENTITY,
                "Choose an available sponsor logo.",
            );
        }
    }
    next.revision += 1;
    let payload = serde_json::json!(next);
    if let Err(error) = now_rfc3339().and_then(|time| {
        runtime
            .database
            .save_broadcast_surface(SURFACE, &payload.to_string(), &time)
    }) {
        return failure(StatusCode::INTERNAL_SERVER_ERROR, &error);
    }
    *current = next;
    store
        .updates
        .send_replace(serde_json::json!({"event":SURFACE,"payload":payload}).to_string());
    secure_json(Json(payload))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[tokio::test]
    async fn exhibition_stocks_persist_and_stale_updates_leave_the_board_alone() {
        let assets = Path::new("/jabs-unused-assets");
        let runtime = Arc::new(
            RuntimeState::new(
                Database::open(Path::new(":memory:")).unwrap(),
                assets.into(),
                assets.into(),
                assets.into(),
                assets.into(),
                assets.into(),
                assets.into(),
            )
            .unwrap(),
        );
        let mut headers = HeaderMap::new();
        headers.insert("x-jabs-action", "renderer-v1".parse().unwrap());
        let mut opening = Board::default();
        opening.teams[0].name = "Honduras".into();
        opening.teams[0].country = Some("HN".into());
        opening.teams[0].score = 30;
        opening.teams[1].score = 30;
        let submit = |board| update(State(runtime.clone()), headers.clone(), Json(board));
        assert_eq!(submit(opening.clone()).await.status(), StatusCode::OK);
        assert_eq!(submit(opening).await.status(), StatusCode::CONFLICT);
        let restored = Store::load(&runtime.database).unwrap();
        let mut next = restored.board.into_inner().unwrap();
        assert_eq!(next.teams[0].score, 30);
        next.teams[0].score -= 1;
        assert_eq!(submit(next).await.status(), StatusCode::OK);
        let event: serde_json::Value =
            serde_json::from_str(&runtime.team_battle.updates.borrow()).unwrap();
        assert_eq!(event["payload"]["teams"][0]["score"], 29);
        assert_eq!(event["payload"]["teams"][1]["score"], 30);
    }
}
