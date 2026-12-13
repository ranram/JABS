use super::*;
use crate::{
    local_server::{reject_untrusted_mutation, startgg_error},
    player_library::routes::respond,
    runtime::RuntimeState,
    startgg::{SAFE_SET_PAGE_SIZE, normalized_id, request},
};
use axum::{Json, extract::State, http::HeaderMap, response::Response};
use serde_json::json;
use std::{collections::HashMap, sync::Arc};

const PAGE: &str = r#"
query MatchHistoryPage($event: ID!, $page: Int!, $perPage: Int!) {
 event(id:$event) {
  id name isOnline tournament { name }
  sets(page:$page, perPage:$perPage, sortType:STANDARD) {
   pageInfo { totalPages }
   nodes {
    id state completedAt winnerId fullRoundText displayScore
    slots {
     entrant { id participants { gamerTag player { id } } }
     standing { stats { score { value } } }
    }
   }
  }
 }
}"#;
#[derive(Deserialize)]
pub(super) struct Page {
    event: String,
    page: u32,
    #[serde(rename = "perPage")]
    per_page: Option<u32>,
}
pub(super) async fn preview(
    State(rt): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(page): Json<Page>,
) -> Response {
    if let Some(res) = reject_untrusted_mutation(&headers) {
        return res;
    }
    if !player_library::valid_startgg_id(&page.event) || page.page == 0 {
        return respond(Err("Choose an event.".into()));
    }
    let per_page = page.per_page.unwrap_or(SAFE_SET_PAGE_SIZE).clamp(1, SAFE_SET_PAGE_SIZE);
    let variables = json!({"event":page.event,"page":page.page,"perPage":per_page});
    let data: Value = match request(&rt, PAGE, variables).await {
        Ok(data) => data,
        Err(e) => return startgg_error(e),
    };
    respond(parse(&rt.database, &data["event"], &page.event))
}

fn parse(db: &Database, event: &Value, id: &str) -> Result<Value, String> {
    if normalized_id(&event["id"]).as_deref() != Some(id) {
        return Err("Event unavailable.".into());
    }
    let sets = &event["sets"];
    let nodes = sets["nodes"].as_array().ok_or("Missing event sets.")?;
    let pages = sets["pageInfo"]["totalPages"]
        .as_u64()
        .ok_or("Missing page count.")?;
    let c = db.connection.lock().map_err(|_| "Database unavailable.")?;
    let mut players = HashMap::new();
    let mut results = vec![];
    let mut excluded = vec![];
    for node in nodes {
        let Some(key) = normalized_id(&node["id"]).filter(|v| player_library::valid_startgg_id(v))
        else {
            continue;
        };
        let key = format!("gg:{key}");
        if matches!(node["state"].as_i64(), Some(1 | 2)) {
            let previous: bool = c
                .query_row(
                    "SELECT EXISTS(SELECT 1 FROM match_history WHERE id=?1 AND source='startgg')",
                    [&key],
                    |r| r.get(0),
                )
                .map_err(db_error)?;
            if previous {
                excluded.push(key);
            }
            continue;
        }
        if node["state"].as_i64() != Some(3) {
            continue;
        }
        let Some(slots) = node["slots"].as_array().filter(|s| s.len() == 2) else {
            continue;
        };
        let score =
            |i: usize| crate::startgg::finite_i64(slots[i].pointer("/standing/stats/score/value"));
        let display = node["displayScore"]
            .as_str()
            .unwrap_or("")
            .to_ascii_lowercase();
        if (0..2).any(|i| score(i).is_some_and(|s| s < 0))
            || matches!(display.as_str(), "dq" | "ff" | "forfeit" | "double dq")
        {
            excluded.push(key);
            continue;
        }
        let Some(played) = node["completedAt"].as_i64().filter(|n| *n > 0) else {
            continue;
        };
        let Some(w) = normalized_id(&node["winnerId"]) else {
            continue;
        };
        let mut entrants = vec![];
        for slot in slots {
            let e = &slot["entrant"];
            let Some(entrant) = normalized_id(&e["id"]) else {
                break;
            };
            let Some(single) = e["participants"].as_array().filter(|p| p.len() == 1) else {
                break;
            };
            let p = &single[0];
            let remote =
                normalized_id(&p["player"]["id"]).filter(|v| player_library::valid_startgg_id(v));
            let local = remote
                .as_deref()
                .map(|v| linked_id(&c, v))
                .transpose()?
                .flatten();
            let name = player_library::clean_text(p["gamerTag"].as_str().unwrap_or(""));
            entrants.push((entrant, json!({"name":name,"remote":remote,"local":local})));
        }
        if entrants.len() != 2 {
            continue;
        }
        let Some(i) = entrants.iter().position(|e| e.0 == w) else {
            continue;
        };
        let (high, low) = match (score(i), score(1 - i)) {
            (Some(h), Some(l)) if h > l => (Some(h), Some(l)),
            _ => (None, None),
        };
        results.push(json!({"id":key,"winner":w,"loser":entrants[1-i].0,"played":played,"high":high,"low":low,
 "event":player_library::clean_text(event["tournament"]["name"].as_str().or(event["name"].as_str()).unwrap_or("")),
 "round":player_library::clean_text(node["fullRoundText"].as_str().unwrap_or("")),"online":event["isOnline"].as_bool()}));
        players.extend(entrants);
    }
    Ok(
        json!({"pages":pages,"players":players,"results":results,"excluded":excluded,"skipped":nodes.len()-results.len()}),
    )
}
#[derive(Deserialize)]
struct Entrant {
    name: String,
    remote: Option<String>,
    local: Option<String>,
}
#[derive(Deserialize)]
pub(super) struct Batch {
    game: String,
    players: HashMap<String, Entrant>,
    results: Vec<ResultRow>,
    excluded: Vec<String>,
}
pub(super) async fn commit(
    State(rt): State<Arc<RuntimeState>>,
    headers: HeaderMap,
    Json(batches): Json<Vec<Batch>>,
) -> Response {
    if let Some(res) = reject_untrusted_mutation(&headers) {
        return res;
    }
    respond(
        tokio::task::spawn_blocking(move || {
            let count = apply(&rt.database, batches)?;
            rt.player_library_revision.send_modify(|n| *n += 1);
            Ok(json!({"count":count}))
        })
        .await
        .unwrap_or_else(|_| Err("Import interrupted.".into())),
    )
}
fn apply(db: &Database, batches: Vec<Batch>) -> Result<usize, String> {
    let mut c = db.connection.lock().map_err(|_| "Database unavailable.")?;
    let tx = c.transaction().map_err(db_error)?;
    let mut count = 0;
    for batch in batches {
        count += save_event(&tx, batch)?;
    }
    tx.commit().map_err(db_error)?;
    Ok(count)
}

fn save_event(tx: &Connection, batch: Batch) -> Result<usize, String> {
    let mut ids = HashMap::new();
    for (id, p) in batch.players {
        let local = profile(tx, p.local.as_deref(), p.remote.as_deref(), &p.name)?
            .ok_or("Choose a profile for each player.")?;
        ids.insert(id, local);
    }
    let valid = |id: &str| {
        id.strip_prefix("gg:")
            .is_some_and(player_library::valid_startgg_id)
    };
    for id in batch.excluded {
        if !valid(&id) {
            return Err("Invalid set ID.".into());
        }
        tx.execute("DELETE FROM match_history WHERE id=?1", [id])
            .map_err(db_error)?;
    }
    let count = batch.results.len();
    for mut row in batch.results {
        if !valid(&row.id) {
            return Err("Invalid set ID.".into());
        }
        row.winner = ids.get(&row.winner).ok_or("Unknown winner.")?.clone();
        row.loser = ids.get(&row.loser).ok_or("Unknown opponent.")?.clone();
        row.save(tx, &batch.game, "startgg", false)?;
    }
    Ok(count)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn preview_is_read_only_and_reimport_corrects_the_same_singles_set() {
        let db = Database::open(std::path::Path::new(":memory:")).unwrap();
        let slot = |id: u32, score: i32| json!({"entrant":{"id":id,"participants":[{"gamerTag":format!("P{id}"),"player":{"id":id+10}}]},"standing":{"stats":{"score":{"value":score}}}});
        let mut event = json!({"id":42,"isOnline":true,"tournament":{"name":"Weekly"},"sets":{"pageInfo":{"totalPages":1},"nodes":[
        {"id":20,"state":3,"winnerId":1,"completedAt":500,"slots":[slot(1,3),slot(2,1)]},
        {"id":21,"state":3,"winnerId":1,"completedAt":510,"slots":[slot(1,0),slot(2,-1)]},
        {"id":22,"state":3,"winnerId":2,"completedAt":512,"slots":[slot(1,1),slot(2,3)]}
        ]}});
        event["sets"]["nodes"][2]["slots"][1]["entrant"]["participants"] = json!([{}, {}]);
        let preview = |event: &Value| {
            let mut data = parse(&db, event, "42").unwrap();
            data["game"] = json!("street-fighter-6");
            serde_json::from_value::<Batch>(data).unwrap()
        };
        let batch = preview(&event);
        assert_eq!(batch.results.len(), 1);
        assert_eq!(batch.excluded, ["gg:21"]);
        assert!(db.library_resolve(None, Some("11")).unwrap().is_none());
        let mut invalid = preview(&event);
        invalid.results[0].winner = "unknown".into();
        assert!(apply(&db, vec![preview(&event), invalid]).is_err());
        assert!(db.library_resolve(None, Some("11")).unwrap().is_none());
        apply(&db, vec![batch]).unwrap();
        event["sets"]["nodes"][0]["winnerId"] = json!(2);
        event["sets"]["nodes"][0]["slots"] = json!([slot(1, 2), slot(2, 3)]);
        apply(&db, vec![preview(&event)]).unwrap();
        let c = db.connection.lock().unwrap();
        let (count, winner, online, low): (i64, String, bool, u32) = c
            .query_row(
                "SELECT count(*),winner,online,low FROM match_history",
                [],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
            )
            .unwrap();
        assert_eq!(
            (count, winner, online, low),
            (1, linked_id(&c, "12").unwrap().unwrap(), true, 2)
        );
    }
}
