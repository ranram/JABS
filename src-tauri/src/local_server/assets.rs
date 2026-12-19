use super::{reject_untrusted_mutation, secure_json, serve_raster};
use crate::runtime::RuntimeState;
use axum::{
    Json, Router,
    routing::{get, post},
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    response::Response,
};
use serde::Deserialize;
use std::sync::Arc;

pub(super) fn router() -> Router<Arc<RuntimeState>> {
    Router::new()
        .route("/api/assets/reload", post(reload))
        .route("/api/assets/check", post(check))
        .route("/api/character-rosters", get(|| async {
            secure_json(Json(crate::roster_feed::current()))
        }))
        .route("/api/character-rosters/latest", get(|| async {
            secure_json(Json(crate::roster_feed::snapshot(true).await))
        }))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct CharacterRasterQuery {
    #[serde(default)]
    eye_position: bool,
    #[serde(default)]
    portrait: bool,
}

pub(super) async fn game_character_asset(
    State(runtime): State<Arc<RuntimeState>>,
    Path((game_id, asset_id)): Path<(String, String)>,
    Query(query): Query<CharacterRasterQuery>,
) -> Response {
    let resolve = if query.portrait {
        crate::catalogs::resolve_game_character_portrait
    } else {
        crate::catalogs::resolve_game_character_asset
    };
    let resolved = resolve(&runtime.game_asset_directory, &game_id, &asset_id);
    let eyes = (query.eye_position && !query.portrait).then_some((runtime, game_id, asset_id));
    serve_raster(resolved, "Character artwork", eyes).await
}

pub(super) async fn reload(
    State(runtime): State<Arc<RuntimeState>>,
    headers: HeaderMap,
) -> Response {
    refresh(runtime, headers, true).await
}

pub(super) async fn check(
    State(runtime): State<Arc<RuntimeState>>,
    headers: HeaderMap,
) -> Response {
    refresh(runtime, headers, false).await
}

async fn refresh(runtime: Arc<RuntimeState>, headers: HeaderMap, force: bool) -> Response {
    if let Some(response) = reject_untrusted_mutation(&headers) {
        return response;
    }
    let Ok(_artwork_operation) = runtime.artwork_importer.operation.try_lock() else {
        if force {
            return secure_json((
                StatusCode::CONFLICT,
                Json(serde_json::json!({ "error": "artworkImport.errors.busy" })),
            ));
        }
        return secure_json(Json(serde_json::json!({
            "revision": *runtime.asset_catalog_revision.borrow(), "changed": false
        })));
    };
    let checking = runtime.clone();
    let changed = tokio::task::spawn_blocking(move || checking.asset_changes.changed()).await;
    let changed = match changed {
        Ok(Ok(changed)) => changed,
        _ if force => true,
        _ => {
            return secure_json((
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({
                    "error": "Could not check artwork files."
                })),
            ));
        }
    };
    if force || changed {
        runtime.player_stats.invalidate_images();
        runtime
            .asset_catalog_revision
            .send_modify(|revision| *revision += 1);
    }
    secure_json(Json(serde_json::json!({
        "revision": *runtime.asset_catalog_revision.borrow(), "changed": force || changed
    })))
}
