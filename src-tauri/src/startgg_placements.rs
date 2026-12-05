//! Shared placement parsing for Versus (three results) and Player Stats (five).
use crate::startgg::{finite_u64, node_list, normalized_id, safe_history_text};
use jabs_startgg_client::ApiError;
use serde::Serialize;
use serde_json::{Map, Value};
use sha2::{Digest, Sha256};

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentPlacement {
    #[serde(flatten)]
    pub placing: crate::versus_screen::Placement,
    #[serde(flatten)]
    pub logo: Option<TournamentLogo>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub num_entrants: Option<u64>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TournamentLogo {
    pub logo_asset_id: String,
    #[serde(skip)]
    pub urls: Vec<String>,
    #[serde(skip)]
    pub event_id: Option<String>,
}

pub fn tournament_image_urls(tournament: &Value) -> Vec<String> {
    let Some(images) = tournament.get("images").and_then(Value::as_array) else {
        return vec![];
    };
    let mut candidates = images
        .iter()
        .filter_map(|image| {
            let url = image.get("url")?.as_str()?;
            if !jabs_startgg_client::is_tournament_image_url(url) {
                return None;
            }
            let priority = match image.get("type").and_then(Value::as_str) {
                Some("profile") => 0,
                Some("banner") => 1,
                _ => 2,
            };
            Some((priority, url))
        })
        .collect::<Vec<_>>();
    candidates.sort_by_key(|(priority, _)| *priority);
    let mut urls = Vec::new();
    for (_, url) in candidates {
        if !urls.iter().any(|existing| existing == url) {
            urls.push(url.to_owned());
        }
        if urls.len() == 3 {
            break;
        }
    }
    urls
}

fn tournament_logo(tournament: &Value, event: &Value) -> Option<TournamentLogo> {
    let id = tournament.get("id").and_then(normalized_id)?;
    let urls = tournament_image_urls(tournament);
    let event_id = event.get("id").and_then(normalized_id);
    if urls.is_empty() && event_id.is_none() {
        return None;
    }

    // The renderer's image cache must see a new ID if organizers change artwork.
    let digest = format!("{:x}", Sha256::digest(urls.join("\n")));
    Some(TournamentLogo {
        logo_asset_id: format!("{id}-{}", &digest[..16]),
        urls,
        event_id,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn prefers_the_profile_logo_and_uses_the_banner_when_needed() {
        let profile = "https://images.start.gg/images/tournament/971865/image-0724f84edffb9042de2784287418d730-optimized.png";
        let banner = "https://images.start.gg/images/tournament/971865/image-6801e40e3d1dc3abd39052be1c752fc6-optimized.jpg";
        let mut snow_league = json!({"id": 971865, "images": [
            {"type": "banner", "url": banner},
            {"type": "profile", "url": "http://127.0.0.1/private"},
            {"type": "profile", "url": profile}
        ]});
        let event = json!({"id": 1});
        let logo = tournament_logo(&snow_league, &event).unwrap();
        assert_eq!(logo.urls, [profile, banner]);
        snow_league["images"].as_array_mut().unwrap().pop();
        let banner_only = tournament_logo(&snow_league, &event).unwrap();
        assert_eq!(banner_only.urls, [banner]);
        assert_ne!(logo.logo_asset_id, banner_only.logo_asset_id);
    }

    #[test]
    fn shares_game_filtering_and_ordering_but_stats_keeps_five_logos() {
        let mut standings = (1..=7).map(|number| json!({
            "placement": number,
            "entrant": {"event": {"id": number, "name": "Singles", "numEntrants": 2048 + number, "videogame": {"id": 10}, "tournament": {
                "id": number, "name": format!("Tournament {number}"), "startAt": number,
                "images": [{"url": format!("https://images.start.gg/images/{number}.png")}]
            }}}
        })).collect::<Vec<_>>();
        let mut wrong_game = standings[0].clone();
        wrong_game["entrant"]["event"]["videogame"]["id"] = json!(20);
        standings.push(wrong_game);
        let player = json!({"recentStandings": standings});
        let five = recent_placements(player.as_object().unwrap(), Some("10"), 5).unwrap();
        assert_eq!(five.len(), 5);
        assert_eq!(five[0].placing.placement, 7);
        assert!(
            five[0]
                .logo
                .as_ref()
                .unwrap()
                .logo_asset_id
                .starts_with("7-")
        );
        assert_eq!(five[0].num_entrants, Some(2055));
        let serialized = serde_json::to_value(&five[0]).unwrap();
        assert_eq!(serialized["numEntrants"], 2055);
        assert_eq!(
            serialized["logoAssetId"],
            five[0].logo.as_ref().unwrap().logo_asset_id
        );
        assert!(serialized.get("urls").is_none());
        for invalid in [Value::Null, json!(0), json!(-1), json!(3.5), json!("2048")] {
            let mut missing_count = player.clone();
            missing_count["recentStandings"][6]["entrant"]["event"]["numEntrants"] = invalid;
            let placing =
                recent_placements(missing_count.as_object().unwrap(), Some("10"), 5).unwrap();
            assert_eq!(placing[0].num_entrants, None);
            assert!(
                serde_json::to_value(&placing[0])
                    .unwrap()
                    .get("numEntrants")
                    .is_none()
            );
        }
        assert_eq!(
            recent_placements(player.as_object().unwrap(), Some("10"), 3)
                .unwrap()
                .len(),
            3
        );
        let mut unsafe_image = player.clone();
        unsafe_image["recentStandings"][6]["entrant"]["event"]["tournament"]["images"] =
            json!([{"url": "http://127.0.0.1/private"}]);
        let placements =
            recent_placements(unsafe_image.as_object().unwrap(), Some("10"), 5).unwrap();
        let missing_logo = placements[0].logo.as_ref().unwrap();
        assert!(missing_logo.urls.is_empty());
        assert_eq!(missing_logo.event_id.as_deref(), Some("7"));
    }
}

pub fn recent_placements(
    player: &Map<String, Value>,
    game_id: Option<&str>,
    limit: usize,
) -> Result<Vec<RecentPlacement>, ApiError> {
    let nodes = node_list(player.get("recentStandings"), "recent player standings")?;
    let mut results = nodes
        .into_iter()
        .filter_map(|standing| {
            let placement = finite_u64(standing.get("placement")).filter(|value| *value > 0)?;
            let event = standing.pointer("/entrant/event")?;
            if game_id.is_some_and(|id| {
                event
                    .pointer("/videogame/id")
                    .and_then(normalized_id)
                    .as_deref()
                    != Some(id)
            }) {
                return None;
            }
            let tournament = event.get("tournament")?;
            Some((
                finite_u64(tournament.get("startAt")).unwrap_or(0),
                RecentPlacement {
                    placing: crate::versus_screen::Placement {
                        placement,
                        tournament_name: safe_history_text(tournament.get("name"), "Tournament"),
                        event_name: safe_history_text(event.get("name"), "Event"),
                    },
                    logo: tournament_logo(tournament, event),
                    num_entrants: event
                        .get("numEntrants")
                        .and_then(Value::as_u64)
                        .filter(|count| *count > 0),
                },
            ))
        })
        .collect::<Vec<_>>();
    results.sort_by_key(|(at, _)| std::cmp::Reverse(*at));
    Ok(results
        .into_iter()
        .take(limit)
        .map(|(_, placing)| placing)
        .collect())
}
