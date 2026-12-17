mod import;
mod routes;
use crate::{
    database::{Database, now_rfc3339},
    player_library::{
        self,
        storage::{add_alias, linked_id},
    },
    state::{ReportOutcomeKind, SelectedSet},
};
pub use routes::router;
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use time::OffsetDateTime;

pub const SCHEMA: &str = "
CREATE TABLE IF NOT EXISTS match_notes(
 game TEXT NOT NULL, first TEXT NOT NULL REFERENCES players(local_id) ON DELETE CASCADE,
 second TEXT NOT NULL REFERENCES players(local_id) ON DELETE CASCADE,
 note TEXT NOT NULL, PRIMARY KEY(game,first,second), CHECK(first<second)
);
CREATE TABLE IF NOT EXISTS set_completion(id TEXT PRIMARY KEY, played INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS event_modes(id TEXT PRIMARY KEY, online INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS match_history(
 id TEXT PRIMARY KEY NOT NULL, game TEXT NOT NULL,
 winner TEXT NOT NULL REFERENCES players(local_id) ON DELETE CASCADE,
 loser TEXT NOT NULL REFERENCES players(local_id) ON DELETE CASCADE,
 played INTEGER NOT NULL, high INTEGER, low INTEGER,
 event TEXT NOT NULL, round TEXT NOT NULL, online INTEGER,
 source TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 0,
 CHECK(winner<>loser), CHECK((high IS NULL AND low IS NULL) OR (high>low AND low>=0))
);
CREATE UNIQUE INDEX IF NOT EXISTS active_exhibition ON match_history(active) WHERE active=1;
CREATE INDEX IF NOT EXISTS history_by_game ON match_history(game,played);
CREATE INDEX IF NOT EXISTS wins ON match_history(game,winner,played DESC);
CREATE INDEX IF NOT EXISTS losses ON match_history(game,loser,played DESC);";

fn db_error(_: rusqlite::Error) -> String {
    "Could not access local match history.".into()
}
pub fn remember_completion(db: &Database, id: &str, played: Option<i64>) {
    if let Ok(c) = db.connection.lock() {
        if let Some(time) = played.filter(|n| *n > 0 && *n <= 253402300799) {
            let _ = c.execute(
                "INSERT OR REPLACE INTO set_completion VALUES(?1,?2)",
                params![id, time],
            );
        } else {
            let _ = c.execute("DELETE FROM set_completion WHERE id=?1", [id]);
        }
    }
}
pub fn remember_events(db: &Database, nodes: &[Value]) {
    if let Ok(conn) = db.connection.lock() {
        for node in nodes {
            if let (Some(id), Some(online)) = (
                crate::startgg::normalized_id(&node["id"]),
                node["isOnline"].as_bool(),
            ) {
                let _ = conn.execute(
                    "INSERT OR REPLACE INTO event_modes VALUES(?1,?2)",
                    params![id, online],
                );
            }
        }
    }
}

#[derive(Serialize, Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
struct ResultRow {
    id: String,
    winner: String,
    loser: String,
    played: i64,
    high: Option<u32>,
    low: Option<u32>,
    event: String,
    round: String,
    online: Option<bool>,
}

impl ResultRow {
    fn save(&self, c: &Connection, game: &str, source: &str, active: bool) -> Result<(), String> {
        if !crate::catalogs::valid_game_asset_catalog_slug(game)
            || self.winner == self.loser
            || self.played <= 0
            || self.played > 253402300799
            || !matches!((self.high, self.low), (None, None))
                && !matches!((self.high,self.low),(Some(h),Some(l)) if h>l)
        {
            return Err("Check the game, players, date and score.".into());
        }
        c.execute("INSERT INTO match_history(id,game,winner,loser,played,high,low,event,round,online,source,active)
 VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)
 ON CONFLICT(id) DO UPDATE SET game=excluded.game,winner=excluded.winner,loser=excluded.loser,
 played=CASE WHEN excluded.source='jabs' THEN match_history.played ELSE excluded.played END,
 high=excluded.high,low=excluded.low,event=excluded.event,round=excluded.round,
 online=CASE WHEN excluded.source='jabs' THEN coalesce(match_history.online,excluded.online) ELSE excluded.online END,
 source=excluded.source,active=excluded.active",
 params![self.id,game,self.winner,self.loser,self.played,self.high,self.low,player_library::clean_text(&self.event),player_library::clean_text(&self.round),self.online,source,active]).map_err(db_error)?;
        Ok(())
    }
}

fn new_id(c: &Connection) -> Result<String, String> {
    c.query_row("SELECT lower(hex(randomblob(16)))", [], |r| r.get(0))
        .map_err(db_error)
}
fn profile(
    c: &Connection,
    local: Option<&str>,
    remote: Option<&str>,
    name: &str,
) -> Result<Option<String>, String> {
    let remote = remote.filter(|id| player_library::valid_startgg_id(id));
    if let Some(id) = local {
        let existing: Option<Option<String>> = c
            .query_row(
                "SELECT startgg_player_id FROM players WHERE local_id=?1",
                [id],
                |r| r.get(0),
            )
            .optional()
            .map_err(db_error)?;
        if let Some(link) = existing {
            if remote.is_none() || remote == link.as_deref() {
                return Ok(Some(id.into()));
            }
        }
    }
    let Some(remote) = remote else {
        return Ok(None);
    };
    if let Some(id) = linked_id(c, remote)? {
        return Ok(Some(id));
    }
    let id = new_id(c)?;
    let mut name = player_library::clean_text(name);
    if name.is_empty() {
        name = format!("Player #{remote}")
    }
    let data = player_library::Profile {
        name: name.clone(),
        ..Default::default()
    };
    c.execute("INSERT INTO players(local_id,startgg_player_id,imported_profile,updated_at,seen_at) VALUES(?1,?2,?3,?4,?4)",
 params![id,remote,serde_json::to_string(&data).map_err(|_|"Invalid player.")?,now_rfc3339()?]).map_err(db_error)?;
    add_alias(c, &id, &name)?;
    Ok(Some(id))
}

// Presentation-only saves must not recreate deleted results or overwrite corrections.
pub fn result_changed(before: &SelectedSet, after: &SelectedSet) -> bool {
    let player_changed = |a: &crate::state::Player, b: &crate::state::Player| {
        a.local_player_id != b.local_player_id || a.player_id != b.player_id
            || a.entrant_id != b.entrant_id || a.score != b.score
    };
    before.set_id != after.set_id || before.event_id != after.event_id
        || before.game_id != after.game_id || before.asset_catalog_slug != after.asset_catalog_slug
        || before.videogame_id != after.videogame_id || before.winner() != after.winner()
        || before.upstream_reset != after.upstream_reset
        || before.upstream_double_dq != after.upstream_double_dq
        || before.reported_outcome != after.reported_outcome
        || player_changed(&before.player_one, &after.player_one)
        || player_changed(&before.player_two, &after.player_two)
}

pub fn record_live(c: &Connection, s: &SelectedSet) -> Result<(), String> {
    record_result(c, s, true)
}

fn record_result(c: &Connection, s: &SelectedSet, on_air: bool) -> Result<(), String> {
    let game = match (&s.asset_catalog_slug, &s.videogame_id) {
        (Some(slug), Some(id)) if !crate::state::is_supported_game_id(slug) => {
            format!("startgg-game-{id}")
        }
        (Some(slug), _) => slug.clone(),
        _ => s.game_id.clone(),
    };
    let exhibition = s.set_id.is_none();
    let winner = s.winner().filter(|_| {
        s.upstream_double_dq != Some(true)
            && !s
                .reported_outcome
                .as_ref()
                .is_some_and(|r| r.kind == ReportOutcomeKind::Disqualification)
    });
    let active: Option<(String, String, String, String)> = c
        .query_row(
            "SELECT id,game,winner,loser FROM match_history WHERE active=1",
            [],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .optional()
        .map_err(db_error)?;
    let identify = |p: &crate::state::Player| -> Result<Option<String>, String> {
        if winner.is_some() {
            return profile(
                c,
                p.local_player_id.as_deref(),
                p.player_id.as_deref(),
                &p.name,
            );
        }
        if let Some(id) = &p.local_player_id {
            return Ok(Some(id.clone()));
        }
        if let Some(id) = &p.player_id {
            return linked_id(c, id);
        }
        Ok(None)
    };
    let (a, b) = (identify(&s.player_one)?, identify(&s.player_two)?);
    let same = active.as_ref().is_some_and(|(_, previous_game, w, l)| {
        exhibition
            && *previous_game == game
            && ((a.as_ref(), b.as_ref()) == (Some(w), Some(l))
                || (a.as_ref(), b.as_ref()) == (Some(l), Some(w)))
    });
    if on_air && active.is_some() && !same {
        c.execute("UPDATE match_history SET active=0 WHERE active=1", [])
            .map_err(db_error)?;
    }
    let key = s
        .set_id
        .as_ref()
        .map(|id| format!("gg:{id}"))
        .or_else(|| active.filter(|_| same).map(|r| r.0));
    let Some(side) = winner else {
        if let Some(id) = key {
            c.execute(
                "DELETE FROM match_history WHERE id=?1 AND (source='jabs' OR ?2)",
                params![
                    id,
                    s.upstream_reset == Some(true)
                        || s.upstream_double_dq == Some(true)
                        || s.reported_outcome.is_some()
                ],
            )
            .map_err(db_error)?;
        }
        return Ok(());
    };
    let (Some(a), Some(b)) = (a, b) else {
        return Ok(());
    };
    if a == b || !crate::catalogs::valid_game_asset_catalog_slug(&game) {
        return Ok(());
    }
    let (winner, loser, h, l) = if side == "one" {
        (a, b, s.player_one.score, s.player_two.score)
    } else {
        (b, a, s.player_two.score, s.player_one.score)
    };
    let played: i64 = c
        .query_row(
            "SELECT played FROM set_completion WHERE id=?1",
            [&s.set_id],
            |r| r.get(0),
        )
        .optional()
        .map_err(db_error)?
        .unwrap_or_else(|| OffsetDateTime::now_utc().unix_timestamp());
    // A winner-only refresh can confirm a local score, but never reverse it.
    let scored = h > l;
    let online = c
        .query_row(
            "SELECT online FROM event_modes WHERE id=?1",
            [&s.event_id],
            |r| r.get(0),
        )
        .optional()
        .map_err(db_error)?;
    let id = match key {
        Some(id) => id,
        None => format!("live:{}", new_id(c)?),
    };
    ResultRow {
        id,
        winner,
        loser,
        high: scored.then_some(h),
        low: scored.then_some(l),
        online,
        played,
        event: s.tournament_name.clone().unwrap_or_default(),
        round: s.round.clone().unwrap_or_default(),
    }
    .save(c, &game, "jabs", exhibition)
}

// A quick report belongs to another set. It must never close the on-air exhibition.
pub fn record_quick(db: &Database, s: &SelectedSet) -> Result<(), String> {
    let mut c = db.connection.lock().map_err(|_| "Database unavailable.")?;
    let tx = c.transaction().map_err(db_error)?;
    record_result(&tx, s, false)?;
    tx.commit().map_err(db_error)
}

pub fn remove_resets(db: &Database, ids: &[String]) -> Result<(), String> {
    if ids.is_empty() {
        return Ok(());
    }
    let mut c = db.connection.lock().map_err(|_| "Database unavailable.")?;
    let tx = c.transaction().map_err(db_error)?;
    for id in ids {
        tx.execute(
            "DELETE FROM match_history WHERE id=?1",
            [format!("gg:{id}")],
        )
        .map_err(db_error)?;
    }
    tx.commit().map_err(db_error)
}
