use super::*;
use crate::{
    local_server::reject_untrusted_mutation, player_library::routes::respond, runtime::RuntimeState,
};
use axum::{
    extract::{DefaultBodyLimit, Query, State},
    http::HeaderMap,
    response::Response,
    routing::post,
    Json, Router,
};
use serde_json::json;
use std::sync::Arc;

pub fn router() -> Router<Arc<RuntimeState>> {
    Router::new()
        .route("/api/matches", axum::routing::get(list).post(write))
        .route("/api/matches/game", axum::routing::get(game_history))
        .route("/api/matches/records", axum::routing::get(records))
        .route("/api/matches/note", post(note))
        .route("/api/matches/preview", post(import::preview))
        .route(
            "/api/matches/import",
            post(import::commit).layer(DefaultBodyLimit::max(12 * 1024 * 1024)),
        )
}

#[derive(Deserialize)]
struct Records {
    game: String,
    one: String,
    two: String,
}

async fn records(State(rt): State<Arc<RuntimeState>>, Query(input): Query<Records>) -> Response {
    respond(
        tokio::task::spawn_blocking(move || {
            let c = rt
                .database
                .connection
                .lock()
                .map_err(|_| "Database unavailable.")?;
            let one = record(&c, &input.game, &input.one)?;
            let two = record(&c, &input.game, &input.two)?;
            Ok(json!([one, two]))
        })
        .await
        .unwrap_or_else(|_| Err("Could not load player records.".into())),
    )
}

// Only send totals to Versus, even for profiles with years of history.
fn record(c: &Connection, game: &str, player: &str) -> Result<Value, String> {
    c.query_row(
 "SELECT count(*) FILTER (WHERE winner=?2), count(*) FILTER (WHERE loser=?2),
         coalesce(sum(CASE WHEN winner=?2 THEN high ELSE low END),0),
         coalesce(sum(CASE WHEN winner=?2 THEN low ELSE high END),0),
         count(high)
  FROM match_history WHERE game=?1 AND (winner=?2 OR loser=?2)",
 params![game,player],|r|{
 let wins:i64=r.get(0)?;
 let losses:i64=r.get(1)?;
 let game_wins:i64=r.get(2)?;
 let game_losses:i64=r.get(3)?;
 let scored:i64=r.get(4)?;
 Ok(json!({"wins":wins,"losses":losses,"gameWins":game_wins,"gameLosses":game_losses,"scored":scored}))
 }).map_err(db_error)
}

fn match_entry(r: &rusqlite::Row<'_>) -> rusqlite::Result<Value> {
    let row = ResultRow {
        id: r.get(0)?,
        winner: r.get(1)?,
        loser: r.get(2)?,
        played: r.get(3)?,
        high: r.get(4)?,
        low: r.get(5)?,
        event: r.get(6)?,
        round: r.get(7)?,
        online: r.get(8)?,
    };
    let source: String = r.get(9)?;
    let opponent: String = r.get(10)?;
    Ok(json!({"result":row,"source":source,"opponent":opponent}))
}

#[derive(Deserialize)]
struct GameHistory {
    game: String,
    page: u32,
    size: u32,
}

async fn game_history(
    State(rt): State<Arc<RuntimeState>>,
    Query(input): Query<GameHistory>,
) -> Response {
    respond(
        tokio::task::spawn_blocking(move || {
            let c = rt
                .database
                .connection
                .lock()
                .map_err(|_| "Database unavailable.")?;
            game_page(&c, input)
        })
        .await
        .unwrap_or_else(|_| Err("Could not load match history.".into())),
    )
}

fn game_page(c: &Connection, input: GameHistory) -> Result<Value, String> {
    let size = input.size.clamp(1, 100);
    let total: u32 = c
        .query_row(
            "SELECT count(*) FROM match_history WHERE game=?1",
            [&input.game],
            |r| r.get(0),
        )
        .map_err(db_error)?;
    let page = input.page.clamp(1, total.div_ceil(size).max(1));
    let mut stmt = c.prepare(
        "SELECT m.id,winner,loser,played,high,low,event,round,online,source,
            coalesce(nullif(json_extract(l.overrides,'$.name'),''),json_extract(l.imported_profile,'$.name')),
            coalesce(nullif(json_extract(w.overrides,'$.name'),''),json_extract(w.imported_profile,'$.name'))
         FROM match_history m
         JOIN players w ON w.local_id=m.winner
         JOIN players l ON l.local_id=m.loser
         WHERE m.game=?1 ORDER BY m.played DESC,m.rowid DESC LIMIT ?2 OFFSET ?3"
    ).map_err(db_error)?;
    let rows = stmt
        .query_map(params![input.game, size, (page - 1) * size], |r| {
            let mut entry = match_entry(r)?;
            entry["winnerName"] = Value::String(r.get(11)?);
            Ok(entry)
        })
        .map_err(db_error)?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(db_error)?;
    Ok(json!({"rows":rows,"total":total,"page":page}))
}

#[derive(Deserialize)]
struct Filter {
    game: String,
    player: String,
    opponent: Option<String>,
}
async fn list(State(rt): State<Arc<RuntimeState>>, Query(f): Query<Filter>) -> Response {
    respond(
        tokio::task::spawn_blocking(move || query(&rt.database, f))
            .await
            .unwrap_or_else(|_| Err("Could not load match history.".into())),
    )
}
fn query(db: &Database, f: Filter) -> Result<Value, String> {
    let c = db.connection.lock().map_err(|_| "Database unavailable.")?;
    let mut stmt = c
        .prepare(
            "SELECT m.id,winner,loser,played,high,low,event,round,online,source,
 coalesce(nullif(json_extract(p.overrides,'$.name'),''),json_extract(p.imported_profile,'$.name'))
 FROM match_history m JOIN players p ON p.local_id=CASE WHEN winner=?2 THEN loser ELSE winner END
 WHERE game=?1 AND (winner=?2 OR loser=?2) AND (?3 IS NULL OR p.local_id=?3)
 ORDER BY played DESC,m.rowid DESC",
        )
        .map_err(db_error)?;
    let rows = stmt
        .query_map(params![f.game, f.player, f.opponent], match_entry)
        .map_err(db_error)?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(db_error)?;
    Ok(json!(rows))
}
#[derive(Deserialize)]
struct Edit {
    game: String,
    result: ResultRow,
    previous: Option<ResultRow>,
    #[serde(default)]
    delete: bool,
}
// Correct only the saved result. Never change the live set or report to start.gg.
fn correct_result(
    c: &Connection,
    game: &str,
    previous: &ResultRow,
    row: &ResultRow,
) -> Result<(), String> {
    let same_pair = (previous.winner == row.winner && previous.loser == row.loser)
        || (previous.winner == row.loser && previous.loser == row.winner);
    let valid_score = match (row.high, row.low) {
        (None, None) => true,
        (Some(high), Some(low)) => high > low,
        _ => false,
    };
    if previous.id != row.id || !same_pair || !valid_score {
        return Err("Check the players and score.".into());
    }
    let changed = c
        .execute(
            "UPDATE match_history SET winner=?1, loser=?2, high=?3, low=?4,
            online=CASE WHEN source='jabs' THEN ?5 ELSE online END
         WHERE id=?6 AND game=?7 AND source IN ('jabs','startgg')
           AND winner=?8 AND loser=?9 AND high IS ?10 AND low IS ?11 AND online IS ?12",
            params![
                row.winner,
                row.loser,
                row.high,
                row.low,
                row.online,
                row.id,
                game,
                previous.winner,
                previous.loser,
                previous.high,
                previous.low,
                previous.online
            ],
        )
        .map_err(db_error)?;
    if changed != 1 {
        return Err("That match has changed.".into());
    }
    Ok(())
}

fn delete_result(c: &Connection, game: &str, row: &ResultRow) -> Result<(), String> {
    let changed = c.execute(
        "DELETE FROM match_history WHERE id=?1 AND game=?2 AND winner=?3 AND loser=?4
         AND high IS ?5 AND low IS ?6 AND played=?7 AND event=?8 AND round=?9 AND online IS ?10",
        params![row.id, game, row.winner, row.loser, row.high, row.low, row.played,
                row.event, row.round, row.online],
    ).map_err(db_error)?;
    if changed != 1 {
        return Err("That match has changed.".into());
    }
    Ok(())
}

async fn write(
    State(rt): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(mut input): Json<Edit>,
) -> Response {
    if let Some(res) = reject_untrusted_mutation(&headers) {
        return res;
    }
    let result = (|| {
        let mut c = rt
            .database
            .connection
            .lock()
            .map_err(|_| "Database unavailable.")?;
        let tx = c.transaction().map_err(db_error)?;
        let row = &mut input.result;
        if input.delete {
            let previous = input.previous.as_ref().ok_or("Missing original result.")?;
            if previous.id != row.id {
                return Err("That match has changed.".into());
            }
            delete_result(&tx, &input.game, previous)?;
        } else if row.id.starts_with("live:") || row.id.starts_with("gg:") {
            let previous = input.previous.as_ref().ok_or("Missing original result.")?;
            correct_result(&tx, &input.game, previous, row)?;
        } else {
            if row.id.is_empty() {
                row.id = format!("manual:{}", new_id(&tx)?);
            } else if row.id.starts_with("manual:") {
                let previous = input.previous.as_ref().filter(|r| r.id == row.id)
                    .ok_or("Missing original result.")?;
                delete_result(&tx, &input.game, previous)?;
            } else {
                return Err("Invalid manual result.".into());
            }
            row.save(&tx, &input.game, "manual", false)?;
        }
        tx.commit().map_err(db_error)?;
        rt.player_library_revision.send_modify(|n| *n += 1);
        Ok(json!({"saved":true}))
    })();
    respond(result)
}

#[cfg(test)]
mod tests;

#[derive(Deserialize)]
struct Note {
    game: String,
    player: String,
    opponent: String,
    note: Option<String>,
}
async fn note(
    State(rt): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(input): Json<Note>,
) -> Response {
    if let Some(res) = reject_untrusted_mutation(&headers) {
        return res;
    }
    respond((|| {
        let mut pair = [input.player, input.opponent];
        pair.sort();
        if pair[0] == pair[1] || !crate::catalogs::valid_game_asset_catalog_slug(&input.game) {
            return Err("Choose two different players.".into());
        }
        let c = rt
            .database
            .connection
            .lock()
            .map_err(|_| "Database unavailable.")?;
        if let Some(text) = input.note {
            let text = player_library::clean_text(&text);
            if text.is_empty() {
                c.execute(
                    "DELETE FROM match_notes WHERE game=?1 AND first=?2 AND second=?3",
                    params![input.game, pair[0], pair[1]],
                )
                .map_err(db_error)?;
            } else {
                c.execute(
                    "INSERT OR REPLACE INTO match_notes VALUES(?1,?2,?3,?4)",
                    params![input.game, pair[0], pair[1], text],
                )
                .map_err(db_error)?;
            }
        }
        let note: String = c
            .query_row(
                "SELECT note FROM match_notes WHERE game=?1 AND first=?2 AND second=?3",
                params![input.game, pair[0], pair[1]],
                |r| r.get(0),
            )
            .optional()
            .map_err(db_error)?
            .unwrap_or_default();
        Ok(json!({"note":note}))
    })())
}
