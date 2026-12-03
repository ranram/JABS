use super::*;
use crate::{
    local_server::{reject_untrusted_mutation, secure_json},
    runtime::RuntimeState,
};
use axum::{
    Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode},
    response::Response,
    routing::{get, post},
};
use std::sync::Arc;

pub fn router() -> Router<Arc<RuntimeState>> {
    Router::new()
        .route("/api/match-queue", get(current))
        .route("/api/match-queue/add", post(add))
        .route("/api/match-queue/refresh", post(refresh))
        .route("/api/match-queue/action", post(action))
        .route("/api/match-queue/heartbeat", post(heartbeat))
}
fn result(value: Result<Snapshot, String>) -> Response {
    match value {
        Ok(s) => secure_json(Json(s.view())),
        Err(error) => secure_json((
            StatusCode::CONFLICT,
            Json(serde_json::json!({"error":error})),
        )),
    }
}
async fn current(State(runtime): State<Arc<RuntimeState>>) -> Response {
    result(runtime.match_queue.current())
}
async fn refresh(State(runtime): State<Arc<RuntimeState>>, headers: HeaderMap) -> Response {
    if let Some(response) = reject_untrusted_mutation(&headers) {
        return response;
    }
    match super::refresh::refresh(&runtime).await {
        Ok(()) => result(runtime.match_queue.current()),
        Err(error) => secure_json((StatusCode::BAD_GATEWAY, Json(serde_json::json!({"error":error})))),
    }
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Add {
    revision: u64,
    context: Context,
    set_id: Option<String>,
    set_ids: Option<Vec<String>>,
}
async fn add(
    State(runtime): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(body): Json<Add>,
) -> Response {
    if let Some(response) = reject_untrusted_mutation(&headers) {
        return response;
    }
    let batch = body.set_ids.is_some();
    let set_ids = match (body.set_id, body.set_ids) {
        (Some(id), None) => vec![id],
        (None, Some(ids)) => ids,
        _ => return result(Err("Invalid match queue entry.".into())),
    };
    use super::addition::AddError;
    match super::addition::add_sets(&runtime, body.revision, body.context, set_ids, batch, false).await {
        Ok(queue) => result(Ok(queue)),
        Err(AddError::Queue(error)) => result(Err(error)),
        Err(AddError::Startgg(error)) => crate::local_server::startgg_error(error),
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Action {
    revision: u64,
    action: String,
    set_id: Option<String>,
    order: Option<Vec<String>>,
    mode: Option<Mode>,
    delay_minutes: Option<u32>,
    board_details: Option<BoardDetails>,
    entrant_ids: Option<[String; 2]>,
    temporary_names: Option<[String; 2]>,
    multistream_count: Option<u8>,
    multistream_style: Option<String>,
}
async fn action(
    State(runtime): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(body): Json<Action>,
) -> Response {
    if let Some(response) = reject_untrusted_mutation(&headers) {
        return response;
    }
    match body.action.as_str() {
        "start" | "previous" | "next" | "jump" | "remove" => result(
            super::engine::navigate(
                &runtime,
                body.revision,
                &body.action,
                body.set_id.as_deref(),
            )
            .await,
        ),
        "board-details" => result(runtime.match_queue.update_board(
            &runtime.database,
            body.revision,
            body.set_id.as_deref(),
            body.entrant_ids,
            body.board_details,
            body.temporary_names,
        )),
        "multistream" => result(runtime.match_queue.mutate(&runtime.database, Some(body.revision), |inner| {
            if inner.loading {
                return Err("The queue changed. Review its current order and try again.".into());
            }
            if let Some(count) = body.multistream_count {
                inner.snapshot.multistream_count = count;
            }
            if let Some(style) = body.multistream_style {
                if style != "auto" && !crate::state::is_supported_game_id(&style)
                    && !style.strip_prefix("custom:").is_some_and(|id| !id.is_empty() && id.len() <= 64
                        && id.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')) {
                    return Err("Unsupported overlay style.".into());
                }
                inner.snapshot.multistream_style = (style != "auto").then_some(style);
            }
            Ok(())
        })),
        "resume" => result(runtime.overlay.selected_set().and_then(|live| {
            runtime
                .match_queue
                .resume(&runtime.database, body.revision, &live)
        })),
        _ => result(runtime.match_queue.edit(
            &runtime.database,
            body.revision,
            &body.action,
            body.set_id.as_deref(),
            body.order.as_deref(),
            body.mode,
            body.delay_minutes,
        )),
    }
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Heartbeat {
    client_id: String,
    event_id: Option<String>,
    busy: bool,
    sequence: u64,
    #[serde(default, rename = "preserveStation")]
    _legacy_preserve_station: bool,
    #[serde(default, rename = "preserveMatchLength")]
    _legacy_preserve_match_length: bool,
}
async fn heartbeat(
    State(runtime): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(body): Json<Heartbeat>,
) -> Response {
    if let Some(response) = reject_untrusted_mutation(&headers) {
        return response;
    }
    match runtime.match_queue.heartbeat(
        body.client_id,
        body.event_id,
        body.busy,
        Some(body.sequence),
    ) {
        Ok(()) => secure_json(StatusCode::NO_CONTENT),
        Err(error) => result(Err(error)),
    }
}
