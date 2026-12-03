use crate::{database::Database, runtime::RuntimeState, versus_screen::MediaTransform};
use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, Path, State},
    http::{HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::get,
};
use rusqlite::params;
use serde::Deserialize;
use std::{collections::BTreeMap, sync::Arc};

type Framing = BTreeMap<String, MediaTransform>;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Edit {
    key: String,
    transform: Option<MediaTransform>,
}

pub(crate) fn router() -> Router<Arc<RuntimeState>> {
    Router::new().route(
        "/api/generators/top-eight/framing/{game}",
        get(current).put(update).layer(DefaultBodyLimit::max(8192)),
    )
}

async fn current(State(runtime): State<Arc<RuntimeState>>, Path(game): Path<String>) -> Response {
    if !crate::catalogs::valid_game_asset_catalog_slug(&game) {
        return error(StatusCode::BAD_REQUEST, "Invalid Top 8 game catalog.");
    }
    match load(&runtime.database, &game) {
        Ok(framing) => Json(framing).into_response(),
        Err(_) => error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Unable to load saved Top 8 character framing.",
        ),
    }
}

async fn update(
    State(runtime): State<Arc<RuntimeState>>,
    Path(game): Path<String>,
    headers: HeaderMap,
    Json(edit): Json<Edit>,
) -> Response {
    if let Some(response) = crate::local_server::reject_untrusted_mutation(&headers) {
        return response;
    }
    if !crate::catalogs::valid_game_asset_catalog_slug(&game)
        || edit.key.is_empty()
        || edit.key.len() > 2048
        || edit.transform.as_ref().is_some_and(|transform| {
            !transform.x.is_finite()
                || !transform.y.is_finite()
                || !(0.18..=4.0).contains(&transform.scale)
        })
    {
        return error(StatusCode::BAD_REQUEST, "Invalid Top 8 character framing.");
    }
    match save(&runtime.database, &game, &edit) {
        Ok(()) => StatusCode::NO_CONTENT.into_response(),
        Err(_) => error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Unable to save Top 8 character framing.",
        ),
    }
}

fn load(database: &Database, game: &str) -> rusqlite::Result<Framing> {
    let connection = database
        .connection
        .lock()
        .map_err(|_| rusqlite::Error::InvalidQuery)?;
    let mut statement = connection.prepare(
        "SELECT artwork_key, x, y, scale, flipped FROM top_eight_character_framing WHERE game_id = ?1",
    )?;
    statement
        .query_map([game], |row| {
            Ok((
                row.get(0)?,
                MediaTransform {
                    x: row.get(1)?,
                    y: row.get(2)?,
                    scale: row.get(3)?,
                    flipped: row.get(4)?,
                },
            ))
        })?
        .collect()
}

fn save(database: &Database, game: &str, edit: &Edit) -> rusqlite::Result<()> {
    let connection = database
        .connection
        .lock()
        .map_err(|_| rusqlite::Error::InvalidQuery)?;
    if let Some(transform) = &edit.transform {
        connection.execute(
            "INSERT INTO top_eight_character_framing (game_id, artwork_key, x, y, scale, flipped)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(game_id, artwork_key) DO UPDATE SET
               x = excluded.x, y = excluded.y, scale = excluded.scale, flipped = excluded.flipped",
            params![
                game,
                edit.key,
                transform.x,
                transform.y,
                transform.scale,
                transform.flipped
            ],
        )?;
    } else {
        connection.execute(
            "DELETE FROM top_eight_character_framing WHERE game_id = ?1 AND artwork_key = ?2",
            params![game, edit.key],
        )?;
    }
    Ok(())
}

fn error(status: StatusCode, message: &str) -> Response {
    (status, Json(serde_json::json!({ "error": message }))).into_response()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn framing_survives_reopening_and_resets_only_the_selected_game_and_artwork() {
        let temp = tempfile::tempdir().unwrap();
        let path = temp.path().join("jabs.sqlite3");
        let database = Database::open(&path).unwrap();
        let key = "elena-default".to_owned();
        let transform = MediaTransform {
            x: 1.5,
            y: -2.5,
            scale: 3.,
            flipped: true,
        };
        let edit = Edit {
            key: key.clone(),
            transform: Some(transform),
        };
        save(&database, "street-fighter-6", &edit).unwrap();
        save(&database, "another-game", &edit).unwrap();
        drop(database);

        let database = Database::open(&path).unwrap();
        let framing = load(&database, "street-fighter-6").unwrap();
        assert_eq!(framing[&key].y, -2.5);
        assert_eq!(framing[&key].scale, 3.);
        assert!(framing[&key].flipped);
        save(
            &database,
            "street-fighter-6",
            &Edit {
                key: key.clone(),
                transform: None,
            },
        )
        .unwrap();
        assert!(load(&database, "street-fighter-6").unwrap().is_empty());
        assert!(load(&database, "another-game").unwrap().contains_key(&key));
    }
}
