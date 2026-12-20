use crate::{
    database::now_rfc3339,
    runtime::RuntimeState,
    secrets,
    startgg_queries,
    state::{BroadcastPresentation, Player, SelectedSet},
};
use futures_util::future::join_all;
pub use jabs_startgg_client::{
    ApiError,
    StartggClient as StartggService,
};
use serde::Serialize;
use serde_json::{Map, Value, json};
use std::collections::HashSet;
const MAX_EVENT_HEAD_TO_HEAD_PAGES: u32 = 5;
mod history;
mod queued_sets;
mod report_games;
pub(crate) use report_games::reported_games;
mod set_scores;
pub(crate) mod round_formats;
use set_scores::{completed_double_dq, slot_score, summary_reported_outcome};
pub(crate) use queued_sets::queued_sets;

pub async fn events(runtime: &RuntimeState, slug: &str) -> Result<Value, ApiError> {
    required_text(slug, "Enter a tournament slug or start.gg URL first.")?;
    let data: Value = request(runtime, startgg_queries::EVENTS, json!({ "slug": slug })).await?;
    let tournament = optional_object(data.get("tournament"));
    let nodes = node_list(tournament.and_then(|value| value.get("events")), "tournament events")?;
    let events = nodes.into_iter().filter_map(|node| {
        let object = node.as_object()?;
        let id = normalized_id(object.get("id")?)?;
        let name = optional_text(object.get("name")).unwrap_or_else(|| format!("Event {id}"));
        let videogame = optional_object(object.get("videogame")).and_then(|game| {
            let id = normalized_id(game.get("id")?)?;
            Some(json!({
                "id": id,
                "name": optional_text(game.get("name")).unwrap_or_else(|| "Unknown game".to_owned())
            }))
        });
        let roster = &node["teamRosterSize"];
        let team = ["minPlayers", "maxPlayers"].iter().any(|key| roster[*key].as_u64().unwrap_or(0) > 1);
        Some(json!({
            "id": id, "name": name, "videogame": videogame,
            "isTeam": team
        }))
    }).collect::<Vec<_>>();
    if let Some(nodes) = data["tournament"]["events"].as_array() {
        crate::match_history::remember_events(&runtime.database, nodes);
    }
    let mut result = json!({ "events": events });
    if runtime.database.record_recent_tournament(slug).is_err() {
        result["warning"] = Value::String("recent-history-not-saved".to_owned());
    }
    Ok(live_result(result))
}

pub async fn stream_queue(runtime: &RuntimeState, slug: &str) -> Result<Value, ApiError> {
    required_text(slug, "Enter a tournament slug first.")?;
    let graphql_slug = if slug.starts_with("tournament/") {
        slug.to_owned()
    } else {
        format!("tournament/{slug}")
    };
    let data: Value = request(
        runtime,
        startgg_queries::STREAM_QUEUE,
        json!({ "slug": graphql_slug }),
    ).await?;
    let tournament = optional_object(data.get("tournament"));
    let entries = node_list(
        tournament.and_then(|value| value.get("streamQueue")),
        "tournament stream queue",
    )?;
    let mut assignments = Vec::new();
    for entry in entries {
        let Some(entry) = entry.as_object() else { continue };
        let stream = optional_object(entry.get("stream"));
        let stream_name = stream
            .and_then(|stream| optional_text(stream.get("streamName")))
            .unwrap_or_else(|| "Stream".to_owned());
        let stream_source = stream
            .and_then(|stream| optional_text(stream.get("streamSource")))
            .unwrap_or_else(|| "UNKNOWN".to_owned());
        let sets = node_list(entry.get("sets"), "stream queue sets")?;
        for (index, set) in sets.into_iter().enumerate() {
            let Some(set_id) = set.as_object()
                .and_then(|set| set.get("id"))
                .and_then(normalized_id)
            else { continue };
            assignments.push(json!({
                "setId": set_id,
                "streamName": stream_name,
                "streamSource": stream_source,
                "queuePosition": index + 1
            }));
        }
    }
    Ok(live_result(json!({ "assignments": assignments })))
}

pub async fn phases(runtime: &RuntimeState, event_id: &str) -> Result<Value, ApiError> {
    required_text(event_id, "Select an event first.")?;
    let data: Value = request(
        runtime,
        startgg_queries::PHASES,
        json!({ "eventId": event_id }),
    ).await?;
    let event = optional_object(data.get("event"));
    let nodes = node_list(event.and_then(|value| value.get("phases")), "event phases")?;
    runtime.top_eight_qualifiers.observe_phases(event_id, &nodes).await;
    let phases = nodes.into_iter().filter_map(|node| {
        let object = node.as_object()?;
        let id = normalized_id(object.get("id")?)?;
        Some(json!({
            "id": id,
            "name": optional_text(object.get("name")).unwrap_or_else(|| format!("Phase {id}"))
        }))
    }).collect::<Vec<_>>();
    Ok(live_result(json!({ "phases": phases })))
}

pub async fn event_standings(
    runtime: &RuntimeState,
    event_id: &str,
) -> Result<Value, ApiError> {
    required_text(event_id, "Choose an event before loading final standings.")?;
    let data: Value = request(
        runtime,
        startgg_queries::EVENT_STANDINGS,
        json!({ "eventId": event_id }),
    ).await?;
    crate::player_library::startgg::observe(&runtime.database, &data).map_err(|s| upstream(&s, "upstream"))?;
    map_event_standings(data)
}

pub async fn event_standings_by_slug(
    runtime: &RuntimeState,
    event_slug: &str,
) -> Result<Value, ApiError> {
    validate_event_slug(event_slug)?;
    let data: Value = request(
        runtime,
        startgg_queries::EVENT_STANDINGS_BY_SLUG,
        json!({ "eventSlug": event_slug }),
    ).await?;
    crate::player_library::startgg::observe(&runtime.database, &data).map_err(|s| upstream(&s, "upstream"))?;
    map_event_standings(data)
}

fn map_event_standings(data: Value) -> Result<Value, ApiError> {
    let Some(event) = optional_object(data.get("event")) else {
        return Err(invalid_response("start.gg did not return the selected event."));
    };
    let standings_connection = optional_object(event.get("standings"))
        .ok_or_else(|| invalid_response("start.gg returned invalid event standings."))?;
    let nodes = node_list(standings_connection.get("nodes"), "event standings")?;
    let mut standings = nodes.into_iter().filter_map(|standing| {
        let standing = standing.as_object()?;
        let placement = finite_u64(standing.get("placement"))?;
        if placement == 0 || placement > 8 {
            return None;
        }
        let is_final = standing.get("isFinal").and_then(Value::as_bool).unwrap_or(false);
        let entrant = optional_object(standing.get("entrant"))?;
        let participant = entrant.get("participants")
            .and_then(Value::as_array)
            .and_then(|participants| participants.first())
            .and_then(Value::as_object);
        let name = participant
            .and_then(|participant| optional_text(participant.get("gamerTag")))
            .or_else(|| optional_text(entrant.get("name")))?;
        let prefix = participant.and_then(|participant| optional_text(participant.get("prefix")));
        let x_handle = participant
            .map(|participant| x_handle_from_participant(Some(participant)))
            .flatten();
        let country = participant
            .and_then(|participant| participant.get("user"))
            .and_then(|user| user.get("location"))
            .and_then(|location| optional_text(location.get("country")));
        let (country_code, _) = crate::catalogs::normalize_imported_location(country.as_deref(), None);
        Some(json!({
            "playerId": entrant.get("participants").and_then(Value::as_array).filter(|p| p.len() == 1).and(participant).and_then(|p| p.get("player")).and_then(|p| p.get("id")).and_then(normalized_id),
            "placement": placement,
            "name": crate::moderation::censor(Some(name)).unwrap_or_else(|| "[blocked]".to_owned()),
            "prefix": crate::moderation::censor(prefix),
            "xHandle": crate::moderation::censor(x_handle),
            "country": country_code,
            "isFinal": is_final
        }))
    }).collect::<Vec<_>>();
    standings.sort_by_key(|standing| standing.get("placement").and_then(Value::as_u64));
    let event_game_name = optional_object(event.get("videogame"))
        .and_then(|videogame| optional_text(videogame.get("name")));
    let event_url = optional_text(event.get("slug"))
        .filter(|slug| !slug.is_empty())
        .map(|slug| format!("https://start.gg/{slug}"));
    let num_entrants = event.get("numEntrants").and_then(Value::as_u64).filter(|n| *n > 0);
    // Registration can include people who never played. Count the published placings for a short bracket.
    let ranked_count = standings_connection.get("pageInfo").and_then(|page| finite_u64(page.get("total")));
    let expected = ranked_count.unwrap_or(8).min(8);
    let complete_page = expected > 0 && standings.len() as u64 == expected;
    // Completed events can retain false isFinal flags on individual standings.
    let event_completed = event.get("state").and_then(Value::as_str) == Some("COMPLETED");
    Ok(json!({
        "eventName": optional_text(event.get("name")).unwrap_or_else(|| "Tournament Finals".to_owned()),
        "eventGameName": event_game_name,
        "eventVideogameId": optional_object(event.get("videogame")).and_then(|game| game.get("id")).and_then(normalized_id),
        "eventState": event.get("state").and_then(normalized_id),
        "eventUrl": event_url,
        "numEntrants": if event_completed && expected < 8 { ranked_count } else { num_entrants },
        "standings": standings,
        "finalized": complete_page && (event_completed || (expected == 8 && standings.iter().all(|standing| {
            standing.get("isFinal").and_then(Value::as_bool) == Some(true)
        })))
    }))
}

fn validate_event_slug(value: &str) -> Result<(), ApiError> {
    let parts = value.split('/').collect::<Vec<_>>();
    if parts.len() != 4
        || parts[0] != "tournament"
        || parts[1].is_empty()
        || parts[2] != "event"
        || parts[3].is_empty()
        || parts.iter().any(|part| !part.chars().all(|character| {
            character.is_ascii_alphanumeric() || matches!(character, '-' | '_')
        }))
    {
        return Err(invalid_response("Enter an official start.gg URL for a specific event."));
    }
    Ok(())
}

pub async fn phase_groups(
    runtime: &RuntimeState,
    phase_id: &str,
    page: u32,
    per_page: u32,
) -> Result<Value, ApiError> {
    phase_groups_for_event(runtime, phase_id, page, per_page, None).await
}

pub(crate) async fn phase_groups_for_event(
    runtime: &RuntimeState, phase_id: &str, page: u32, per_page: u32, event_id: Option<&str>,
) -> Result<Value, ApiError> {
    required_text(phase_id, "Select a phase first.")?;
    validate_page(page, per_page)?;
    let data: Value = request(
        runtime,
        startgg_queries::PHASE_GROUPS,
        json!({ "phaseId": phase_id, "page": page, "perPage": per_page }),
    ).await?;
    if let Some(event_id) = event_id {
        require_event_owner(&data["phase"]["event"], event_id)?;
    }
    let phase = optional_object(data.get("phase"));
    let connection = optional_object(phase.and_then(|value| value.get("phaseGroups")));
    let nodes = node_list(
        connection.and_then(|value| value.get("nodes")),
        "phase groups",
    )?;
    let groups = nodes.into_iter().filter_map(|node| {
        let object = node.as_object()?;
        let id = normalized_id(object.get("id")?)?;
        Some(json!({
            "id": id,
            "displayIdentifier": optional_text(object.get("displayIdentifier"))
                .unwrap_or_else(|| format!("Pool {id}"))
        }))
    }).collect::<Vec<_>>();
    let page_info = page_info(connection, page, per_page);
    Ok(live_result(json!({ "phaseGroups": groups, "pageInfo": page_info })))
}

pub struct SetsRequest<'a> {
    pub scope: &'a str,
    pub event_id: &'a str,
    pub phase_id: Option<&'a str>,
    pub phase_group_id: Option<&'a str>,
    pub station_number: Option<u32>,
    pub page: u32,
    pub per_page: u32,
}

// start.gg charges query complexity for every nested object, not just each set node.
// Set summaries deliberately include entrants, participants, scores, phase context, and
// station data, so keep this lower than the API's generic 100-object pagination limit.
pub(crate) const SAFE_SET_PAGE_SIZE: u32 = 20;

pub async fn sets(runtime: &RuntimeState, input: SetsRequest<'_>) -> Result<Value, ApiError> {
    load_sets(runtime, input, false).await
}

pub(crate) async fn scoped_sets(runtime: &RuntimeState, input: SetsRequest<'_>) -> Result<Value, ApiError> {
    load_sets(runtime, input, true).await
}

fn require_event_owner(event: &Value, expected: &str) -> Result<(), ApiError> {
    if normalized_id(&event["id"]).as_deref() != Some(expected) {
        return Err(invalid_response("This phase or pool is outside the event selected on JABS Desktop."));
    }
    Ok(())
}

async fn load_sets(runtime: &RuntimeState, input: SetsRequest<'_>, check_owner: bool) -> Result<Value, ApiError> {
    required_text(input.event_id, "Select an event first.")?;
    validate_page(input.page, input.per_page)?;
    let per_page = input.per_page.min(SAFE_SET_PAGE_SIZE);
    let query = startgg_queries::sets(input.scope)
        .ok_or_else(|| invalid_response("Choose a recognized set browsing scope."))?;
    let (root, variables) = match input.scope {
        "event" => ("event", json!({
            "eventId": input.event_id,
            "page": input.page,
            "perPage": per_page
        })),
        "phase" => ("phase", json!({
            "phaseId": required_option(input.phase_id, "Select a phase first.")?,
            "page": input.page,
            "perPage": per_page
        })),
        "phaseGroup" => ("phaseGroup", json!({
            "phaseGroupId": required_option(input.phase_group_id, "Select a pool first.")?,
            "page": input.page,
            "perPage": per_page
        })),
        "station" => ("event", json!({
            "eventId": input.event_id,
            "stationNumbers": [input.station_number.ok_or_else(|| invalid_response("Enter a positive station number."))?],
            "page": input.page,
            "perPage": per_page
        })),
        _ => return Err(invalid_response("Choose a recognized set browsing scope.")),
    };
    let data: Value = request(runtime, &query, variables).await?;
    if check_owner {
        match root {
            "phase" => require_event_owner(&data[root]["event"], input.event_id)?,
            "phaseGroup" => require_event_owner(&data[root]["phase"]["event"], input.event_id)?,
            _ => {}
        }
    }
    let parent = optional_object(data.get(root));
    let connection = optional_object(parent.and_then(|value| value.get("sets")));
    let nodes = node_list(connection.and_then(|value| value.get("nodes")), "set nodes")?;
    let page_info = page_info(connection, input.page, per_page);
    runtime.top_eight_qualifiers.observe_sets(input.event_id, &nodes, input.scope == "event", &page_info).await;
    let mut summaries = Vec::new();
    for node in nodes {
        if let Some(summary) = set_summary(&node)? {
            summaries.push(summary);
        }
    }
    Ok(live_result(json!({ "sets": summaries, "pageInfo": page_info })))
}

pub struct SelectedSetRequest<'a> {
    pub set_id: &'a str,
    pub game_id: &'a str,
    pub asset_catalog_slug: Option<&'a str>,
    pub event_id: Option<&'a str>,
    pub tournament_slug: Option<&'a str>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportedGame {
    pub game_num: usize,
    pub winner_id: String,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub selections: Vec<ReportedGameSelection>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReportedGameSelection {
    pub entrant_id: String,
    pub character_id: String,
}

pub struct ReportReceipt {
    pub id: String,
    pub state: String,
}

pub async fn report_set(
    runtime: &RuntimeState,
    set_id: &str,
    winner_id: &str,
    game_data: Option<&[ReportedGame]>,
    is_dq: bool,
) -> Result<ReportReceipt, ApiError> {
    required_text(set_id, "Choose a set to report.")?;
    required_text(winner_id, "Choose the winning entrant.")?;
    let (query, variables) = match game_data {
        Some(game_data) => (
            startgg_queries::REPORT_SET_WITH_GAMES,
            json!({ "setId": set_id, "winnerId": winner_id, "gameData": game_data }),
        ),
        None => (
            startgg_queries::REPORT_SET_WINNER_ONLY,
            json!({ "setId": set_id, "winnerId": winner_id, "isDQ": is_dq }),
        ),
    };
    let data: Value = authenticated_request(runtime, query, variables).await?;
    let nodes = node_list(data.get("reportBracketSet"), "set-reporting response")?;
    let reported = nodes.into_iter().find_map(|node| {
        let object = node.as_object()?;
        let id = object.get("id").and_then(normalized_id)?;
        if id != set_id { return None; }
        let state = object.get("state").and_then(normalized_id)?;
        Some(ReportReceipt { id, state })
    }).ok_or_else(|| invalid_response("start.gg did not confirm the reported set."))?;
    Ok(reported)
}

pub async fn selected_set(
    runtime: &RuntimeState,
    input: SelectedSetRequest<'_>,
) -> Result<Option<SelectedSet>, ApiError> {
    required_text(input.set_id, "Choose a set first.")?;
    if !crate::state::is_supported_game_id(input.game_id) {
        return Err(invalid_response("Choose a recognized game profile."));
    }
    let data: Value = request(
        runtime,
        startgg_queries::SET_BY_ID,
        json!({ "setId": input.set_id }),
    ).await?;
    crate::player_library::startgg::observe(&runtime.database, &data).map_err(|s| upstream(&s, "upstream"))?;
    let Some(set) = optional_object(data.get("set")) else {
        return Ok(None);
    };
    let Some(set_id) = set.get("id").and_then(normalized_id) else {
        return Err(invalid_response("start.gg returned a selected set without a valid ID."));
    };
    let slots = node_list(set.get("slots"), "selected set slots")?;
    let games = set.get("games");
    let player_one = player_from_slot(slots.first().copied(), games, &set_id, 1);
    let player_two = player_from_slot(slots.get(1).copied(), games, &set_id, 2);
    let phase_group = optional_object(set.get("phaseGroup"));
    let phase = phase_group
        .and_then(|group| optional_object(group.get("phase")))
        .and_then(|phase| optional_text(phase.get("name")));
    let phase_group_name = phase_group
        .and_then(|group| optional_text(group.get("displayIdentifier")));
    let round = optional_text(set.get("fullRoundText"));
    let winners_side_entrant_id = winners_side_entrant_id(runtime, round.as_deref(), &slots).await;
    let startgg_best_of = startgg_best_of(set);
    let fallback_best_of = crate::match_formats::default_best_of(
        input.game_id,
        phase.as_deref(),
        phase_group_name.as_deref(),
        round.as_deref(),
    );
    let state = set.get("state").and_then(normalized_id);
    let event = set.get("event");
    let event_id = event.and_then(|event| event.get("id")).and_then(normalized_id);
    let online = event.and_then(|event| event["isOnline"].as_bool())
        .or_else(|| event_id.as_deref().and_then(|id| runtime.database.event_is_online(id)));
    let offline = online == Some(false) && event_id.is_some() && state.as_deref() != Some("3");
    let saved_format = event_id.as_deref().filter(|_| offline)
        .and_then(|id| runtime.database.offline_format(id));
    let double_dq = completed_double_dq(state.as_deref(), &slots);
    let best_of = imported_best_of(
        saved_format.or(startgg_best_of),
        fallback_best_of,
        player_one.score,
        player_two.score,
        state.as_deref() == Some("3") && double_dq != Some(true),
    );
    let station = optional_object(set.get("station"))
        .and_then(|station| finite_u64(station.get("number")))
        .filter(|number| *number > 0)
        .map(|number| format!("Station {number}"));
    let game_history = (player_one.score == 0 && player_two.score == 0).then(Vec::new);
    let game_name = optional_object(set.get("event"))
        .and_then(|event| optional_object(event.get("videogame")))
        .and_then(|videogame| optional_text(videogame.get("name")));
    if let Some(event) = set.get("event") {
        crate::match_history::remember_events(&runtime.database, std::slice::from_ref(event));
    }
    crate::match_history::remember_completion(&runtime.database, &set_id, finite_i64(set.get("completedAt")));
    runtime.player_stats.remember_event(set.get("event"));
    let mut selected_set = SelectedSet {
        report_baseline: None,
        reported_outcome: None,
        use_reported_broadcast_winner: false,
        upstream_double_dq: double_dq,
        upstream_reset: None,
        set_id: Some(set_id),
        event_id: event_id.or_else(|| optional_context(input.event_id)),
        tournament_slug: optional_context(input.tournament_slug),
        tournament_name: set.get("event").and_then(|event| event.get("tournament"))
            .and_then(|tournament| optional_text(tournament.get("name")))
            .map(|name| safe_history_text(Some(&Value::String(name)), "Tournament")),
        display_name: format!("{} vs {}", player_one.name, player_two.name),
        phase,
        phase_group: phase_group_name,
        round,
        winners_side_entrant_id,
        station,
        state,
        game_id: input.game_id.to_owned(),
        game_name,
        videogame_id: optional_object(set.get("event"))
            .and_then(|event| optional_object(event.get("videogame")))
            .and_then(|game| game.get("id")).and_then(normalized_id),
        styling_game_id: Some(input.game_id.to_owned()),
        cabinets: None,
        custom_scoreboard_id: None,
        custom_scoreboard_revision: None,
        asset_catalog_slug: input.asset_catalog_slug.map(str::to_owned),
        match_format: Some("best-of".to_owned()),
        best_of,
        startgg_best_of,
        offline_format_confirmed: offline.then_some(saved_format == Some(best_of)),
        show_first_to: false,
        broadcast: Some(BroadcastPresentation::default()),
        game_history,
        player_one,
        player_two,
        updated_at: now_rfc3339().map_err(|message| upstream(&message, "upstream"))?,
    };
    if let (Some(event), Some(set)) = (selected_set.event_id.as_deref(), selected_set.set_id.as_deref()) {
        if let Some(raw) = data.get("set") {
            runtime.top_eight_qualifiers.observe_sets(event, &[raw], false, &Value::Null).await;
        }
        if let Some(label) = runtime.top_eight_qualifiers.cached_label(event, set).await {
            selected_set.round = Some(label.into());
        }
    }
    crate::state::censor_untrusted_selected_set(&mut selected_set);
    crate::state::validate_selected_set(&selected_set)
        .map_err(|message| invalid_response(&message))?;
    selected_set.report_baseline = Some(crate::state::ReportBaseline::from_set(&selected_set));
    Ok(Some(selected_set))
}

fn startgg_best_of(set: &Map<String, Value>) -> Option<u32> {
    // start.gg uses mode 1 for best-of. Fixed game counts use a different field.
    if set.get("setGamesType").and_then(Value::as_u64) != Some(1) {
        return None;
    }
    set.get("bestOf")
        .and_then(Value::as_u64)
        .and_then(|value| u32::try_from(value).ok())
        .filter(|value| crate::state::valid_startgg_best_of(*value))
}

fn imported_best_of(configured: Option<u32>, fallback: u32, one: u32, two: u32, complete: bool) -> u32 {
    let high = one.max(two);
    // Historical results can exceed their configured length. Keep the recorded score intact.
    let minimum = high.saturating_mul(2).saturating_sub(1).max(1);
    if let Some(configured) = configured {
        return configured.max(minimum);
    }
    let fallback = if complete { 3 } else { fallback };
    let tied_minimum = if one == two && !complete {
        (minimum + 2).min(19)
    } else {
        minimum
    };
    fallback.max(tied_minimum)
}

pub async fn versus_history(
    runtime: &RuntimeState,
    selected_set: &SelectedSet,
) -> Result<crate::versus_screen::VersusHistory, ApiError> {
    if selected_set.set_id.is_none() {
        return history::exhibition_history(runtime, selected_set).await;
    }
    let event_id = selected_set
        .event_id
        .as_deref()
        .ok_or_else(|| invalid_response("The active set does not include an event ID."))?;
    let player_one_id = selected_set
        .player_one
        .player_id
        .as_deref()
        .ok_or_else(|| {
            invalid_response("Player 1 does not have a linked start.gg player profile.")
        })?;
    let player_two_id = selected_set
        .player_two
        .player_id
        .as_deref()
        .ok_or_else(|| {
            invalid_response("Player 2 does not have a linked start.gg player profile.")
        })?;
    let entrant_ids = [
        selected_set.player_one.entrant_id.clone(),
        selected_set.player_two.entrant_id.clone(),
    ];
    // These reads are independent. Starting them together removes several
    // network round trips from the Versus refresh without increasing query
    // complexity inside any individual GraphQL operation.
    let (profile_result, event_result, global_result) = tokio::join!(
        retried_history_request(
            runtime,
            startgg_queries::VERSUS_HISTORY,
            json!({
                "eventId": event_id
            }),
        ),
        retried_history_request(
            runtime,
            startgg_queries::EVENT_HEAD_TO_HEAD,
            json!({
                "eventId": event_id,
                "entrantIds": entrant_ids.clone(),
                "page": 1,
                "perPage": SAFE_SET_PAGE_SIZE
            }),
        ),
        retried_history_request(
            runtime,
            startgg_queries::PLAYER_SET_HISTORY,
            json!({
                "playerId": player_one_id,
                "page": 1,
                "perPage": SAFE_SET_PAGE_SIZE
            }),
        ),
    );
    let data = profile_result?;
    let videogame_id = optional_object(data.get("currentEvent"))
        .and_then(|event| optional_object(event.get("videogame")))
        .and_then(|videogame| videogame.get("id"))
        .and_then(normalized_id)
        .ok_or_else(|| invalid_response("start.gg did not return the active event's game."))?;
    let mut history_sets = Vec::new();
    let mut history_set_ids = HashSet::new();
    // Keep successful head-to-head pages if the other source is unavailable.
    let event_total_pages = event_result
        .ok()
        .and_then(|event_data| {
            append_history_page(
                &event_data,
                "event",
                "event head-to-head sets",
                &mut history_sets,
                &mut history_set_ids,
            )
            .ok()
        })
        .unwrap_or(0)
        .min(MAX_EVENT_HEAD_TO_HEAD_PAGES);
    for first_page in (2..=event_total_pages).step_by(2) {
        let responses = join_all((first_page..=(first_page + 1).min(event_total_pages)).map(
            |page| {
                retried_history_request(
                    runtime,
                    startgg_queries::EVENT_HEAD_TO_HEAD,
                    json!({
                        "eventId": event_id,
                        "entrantIds": entrant_ids.clone(),
                        "page": page,
                        "perPage": SAFE_SET_PAGE_SIZE
                    }),
                )
            },
        ))
        .await;
        for event_data in responses.into_iter().flatten() {
            let _ = append_history_page(
                &event_data,
                "event",
                "event head-to-head sets",
                &mut history_sets,
                &mut history_set_ids,
            );
        }
    }

    let global_sets = history::player_sets(
        global_result, player_one_id, player_two_id, &videogame_id,
        |page| retried_history_request(
            runtime,
            startgg_queries::PLAYER_SET_HISTORY,
            json!({ "playerId": player_one_id, "page": page, "perPage": SAFE_SET_PAGE_SIZE }),
        ),
    ).await?;
    append_unique_sets(&mut history_sets, &mut history_set_ids, global_sets.iter().collect());
    Ok(crate::versus_screen::VersusHistory {
        tournament_name: data.get("currentEvent").and_then(|event| event.get("tournament"))
            .and_then(|tournament| optional_text(tournament.get("name")))
            .map(|name| safe_history_text(Some(&Value::String(name)), "Tournament")),
        player_one_placements: vec![],
        player_two_placements: vec![],
        head_to_head: head_to_head_sets(
            &history_sets,
            player_one_id,
            player_two_id,
            &videogame_id,
        )?,
    })
}

async fn retried_history_request(
    runtime: &RuntimeState,
    query: &str,
    variables: Value,
) -> Result<Value, ApiError> {
    match request(runtime, query, variables.clone()).await {
        Err(error) if matches!(error.code, "network" | "timeout") => {
            request(runtime, query, variables).await
        }
        result => result,
    }
}

fn append_history_page(
    data: &Value,
    parent_name: &str,
    label: &str,
    target: &mut Vec<Value>,
    ids: &mut HashSet<String>,
) -> Result<u32, ApiError> {
    let connection = optional_object(data.get(parent_name))
        .and_then(|parent| optional_object(parent.get("sets")));
    append_unique_sets(
        target,
        ids,
        node_list(connection.and_then(|sets| sets.get("nodes")), label)?,
    );
    Ok(connection
        .and_then(|sets| optional_object(sets.get("pageInfo")))
        .and_then(|page_info| finite_u64(page_info.get("totalPages")))
        .unwrap_or(1)
        .min(u64::from(u32::MAX)) as u32)
}

fn append_unique_sets(target: &mut Vec<Value>, ids: &mut HashSet<String>, nodes: Vec<&Value>) {
    for node in nodes {
        let id = node.get("id").and_then(normalized_id);
        if id.as_ref().is_some_and(|id| ids.insert(id.clone())) {
            target.push(node.clone());
        }
    }
}

fn head_to_head_sets(
    nodes: &[Value],
    player_one_id: &str,
    player_two_id: &str,
    videogame_id: &str,
) -> Result<Vec<crate::versus_screen::HeadToHead>, ApiError> {
    let mut sets = nodes.iter().filter_map(|set| {
        let set = set.as_object()?;
        if set.get("state").and_then(normalized_id).as_deref() != Some("3") { return None; }
        let event = optional_object(set.get("event"))?;
        let event_game_id = optional_object(event.get("videogame"))
            .and_then(|game| game.get("id"))
            .and_then(normalized_id)?;
        if event_game_id != videogame_id { return None; }
        let slots = set.get("slots")?.as_array()?;
        let score_for = |player_id: &str| -> Option<u64> {
            slots.iter().find_map(|slot| {
                let slot = slot.as_object()?;
                let entrant = optional_object(slot.get("entrant"))?;
                let has_player = entrant.get("participants")?.as_array()?.iter().any(|participant| {
                    optional_object(Some(participant))
                        .and_then(|participant| optional_object(participant.get("player")))
                        .and_then(|player| player.get("id"))
                        .and_then(normalized_id)
                        .as_deref() == Some(player_id)
                });
                has_player.then(|| slot_score(&Value::Object(slot.clone())).map(|score| score.max(0) as u64)).flatten()
            })
        };
        let player_one_score = score_for(player_one_id)?;
        let player_two_score = score_for(player_two_id)?;
        let tournament = optional_object(event.get("tournament"))?;
        Some(crate::versus_screen::HeadToHead {
            set_id: set.get("id").and_then(normalized_id),
            round: optional_text(set.get("fullRoundText"))
                .map(|round| safe_history_text(Some(&Value::String(round)), "Round")),
            phase: set.get("phaseGroup").and_then(|group| group.get("phase"))
                .and_then(|phase| optional_text(phase.get("name")))
                .map(|phase| safe_history_text(Some(&Value::String(phase)), "Phase")),
            tournament_name: safe_history_text(tournament.get("name"), "Tournament"),
            event_name: safe_history_text(event.get("name"), "Event"),
            completed_at: finite_u64(set.get("completedAt")),
            player_one_score,
            player_two_score,
        })
    }).collect::<Vec<_>>();
    sets.sort_by_key(|set| std::cmp::Reverse(set.completed_at.unwrap_or(0)));
    sets.truncate(4);
    Ok(sets)
}

pub(crate) fn safe_history_text(value: Option<&Value>, fallback: &str) -> String {
    let value = crate::moderation::censor(optional_text(value))
        .unwrap_or_else(|| fallback.to_owned());
    value.chars().take(96).collect()
}

async fn winners_side_entrant_id(
    runtime: &RuntimeState,
    round: Option<&str>,
    slots: &[&Value],
) -> Option<String> {
    if !is_initial_grand_final(round?) {
        return None;
    }
    let (first_entrant_id, first_set_id) = grand_final_prerequisite(slots, 0)?;
    let (second_entrant_id, second_set_id) = grand_final_prerequisite(slots, 1)?;
    let data = request::<Value>(
        runtime,
        startgg_queries::SET_PREREQUISITE_ROUNDS,
        json!({ "firstSetId": first_set_id, "secondSetId": second_set_id }),
    )
    .await
    .ok()?;
    let first_is_winners_final = prerequisite_is_winners_final(data.get("first"));
    let second_is_winners_final = prerequisite_is_winners_final(data.get("second"));
    match (first_is_winners_final, second_is_winners_final) {
        (true, false) => Some(first_entrant_id),
        (false, true) => Some(second_entrant_id),
        _ => None,
    }
}

fn grand_final_prerequisite(slots: &[&Value], slot_index: u64) -> Option<(String, String)> {
    let slot = slots.iter().copied().find(|slot| {
        slot.as_object()
            .and_then(|slot| finite_u64(slot.get("slotIndex")))
            == Some(slot_index)
    })?;
    let slot = slot.as_object()?;
    let prerequisite_type = optional_text(slot.get("prereqType"))?;
    if !prerequisite_type.eq_ignore_ascii_case("set")
        || finite_u64(slot.get("prereqPlacement")) != Some(1)
    {
        return None;
    }
    let prerequisite_id = optional_text(slot.get("prereqId"))?;
    let entrant_id = optional_object(slot.get("entrant"))?
        .get("id")
        .and_then(normalized_id)?;
    Some((entrant_id, prerequisite_id))
}

fn prerequisite_is_winners_final(value: Option<&Value>) -> bool {
    let round = optional_object(value)
        .and_then(|set| optional_text(set.get("fullRoundText")));
    round.as_deref().is_some_and(is_winners_final)
}

fn normalized_round(value: &str) -> String {
    value
        .chars()
        .map(|character| if character.is_alphanumeric() { character.to_ascii_lowercase() } else { ' ' })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn is_initial_grand_final(value: &str) -> bool {
    matches!(normalized_round(value).as_str(), "grand final" | "grand finals")
}

fn is_winners_final(value: &str) -> bool {
    matches!(normalized_round(value).as_str(), "winners final" | "winners finals")
}

pub(crate) fn x_handle_from_participant(participant: Option<&Map<String, Value>>) -> Option<String> {
    let participant = participant?;
    if let Some(connected) = participant.get("connectedAccounts").and_then(Value::as_object) {
        for key in ["twitter", "Twitter", "x", "X"] {
            if let Some(value) = connected.get(key) {
                let raw = if let Some(text) = value.as_str() {
                    Some(text.to_owned())
                } else if let Some(obj) = value.as_object() {
                    obj.get("username")
                        .or_else(|| obj.get("handle"))
                        .or_else(|| obj.get("value"))
                        .and_then(Value::as_str)
                        .map(str::to_owned)
                } else {
                    None
                };
                if let Some(raw) = raw {
                    let handle = raw.trim().trim_start_matches('@').trim().to_owned();
                    if !handle.is_empty() {
                        return Some(handle);
                    }
                }
            }
        }
    }
    participant
        .get("user")
        .and_then(Value::as_object)
        .and_then(|user| user.get("authorizations"))
        .and_then(Value::as_array)
        .and_then(|authorizations| {
            authorizations.iter().find_map(|authorization| {
                authorization
                    .as_object()
                    .and_then(|obj| obj.get("externalUsername"))
                    .and_then(Value::as_str)
                    .map(str::to_owned)
            })
        })
        .map(|raw| raw.trim().trim_start_matches('@').trim().to_owned())
        .filter(|handle| !handle.is_empty())
}

fn character_for_entrant_from_games(games: Option<&Value>, entrant_id: &str) -> Option<String> {
    let games = games.and_then(Value::as_array)?;
    for game in games {
        let Some(selections) = game.get("selections").and_then(Value::as_array) else {
            continue;
        };
        for selection in selections {
            let selection_obj = selection.as_object()?;
            let Some(selection_entrant_id) = selection_obj
                .get("entrant")
                .and_then(|entrant| entrant.get("id"))
                .and_then(normalized_id)
            else {
                continue;
            };
            if selection_entrant_id != entrant_id {
                continue;
            }
            if let Some(name) = selection_obj
                .get("character")
                .and_then(|character| optional_text(character.get("name")))
            {
                return Some(name);
            }
        }
    }
    None
}

fn player_from_slot(slot: Option<&Value>, games: Option<&Value>, set_id: &str, side: u8) -> Player {
    let entrant = slot
        .and_then(Value::as_object)
        .and_then(|slot| optional_object(slot.get("entrant")));
    let entrant_id_for_character = entrant
        .and_then(|entrant| entrant.get("id"))
        .and_then(normalized_id);
    let participant = entrant
        .and_then(|entrant| entrant.get("participants"))
        .and_then(Value::as_array)
        .and_then(|participants| participants.first())
        .and_then(Value::as_object);
    let entrant_id = entrant
        .and_then(|entrant| entrant.get("id"))
        .and_then(normalized_id)
        .unwrap_or_else(|| format!("set-{set_id}-player-{side}"));
    let player_id = entrant.and_then(|e| e.get("participants")).and_then(Value::as_array)
        .filter(|participants| participants.len() == 1).and(participant)
        .and_then(|participant| optional_object(participant.get("player")))
        .and_then(|player| player.get("id"))
        .and_then(normalized_id);
    let fallback_name = format!("Player {side}");
    let name = participant
        .and_then(|participant| optional_text(participant.get("gamerTag")))
        .or_else(|| entrant.and_then(|entrant| optional_text(entrant.get("name"))))
        .unwrap_or(fallback_name);
    let prefix = participant.and_then(|participant| optional_text(participant.get("prefix")));
    let seed = entrant
        .and_then(|entrant| finite_u64(entrant.get("initialSeedNum")))
        .and_then(|seed| u32::try_from(seed).ok())
        .filter(|seed| *seed > 0);
    let user = participant.and_then(|participant| optional_object(participant.get("user")));
    let pronouns = user.and_then(|user| optional_text(user.get("genderPronoun")));
    let location = user.and_then(|user| optional_object(user.get("location")));
    let (country, state) = crate::catalogs::normalize_imported_location(
        location.and_then(|location| location.get("country")).and_then(Value::as_str),
        location.and_then(|location| location.get("state")).and_then(Value::as_str),
    );
    let x_handle = x_handle_from_participant(participant)
        .map(|handle| crate::moderation::censor(Some(handle)))
        .flatten();
    let score = slot.and_then(slot_score).unwrap_or(0).clamp(0, 10) as u32;
    let character = entrant_id_for_character
        .and_then(|entrant_id| character_for_entrant_from_games(games, &entrant_id))
        .and_then(|name| crate::moderation::censor(Some(name)));
    Player {
        local_player_id: None, player_photo_asset_id: None, portrait_asset_id: None,
        entrant_id,
        player_id,
        name,
        prefix,
        sponsor: None,
        characters: character.clone().into_iter().collect(),
        character,
        character_asset_id: None,
        country,
        display_flag: None,
        state,
        pronouns,
        x_handle,
        seed,
        score,
    }
}

fn optional_context(value: Option<&str>) -> Option<String> {
    value.map(str::trim).filter(|value| !value.is_empty()).map(str::to_owned)
}

pub(crate) async fn request<T: serde::de::DeserializeOwned>(
    runtime: &RuntimeState,
    query: &str,
    variables: Value,
) -> Result<T, ApiError> {
    match secrets::token(runtime) {
        Ok(Some(token)) => runtime.startgg.request(token.as_str(), query, variables).await,
        // Public reads remain available on systems without credential storage.
        Ok(None) | Err(_) => runtime.startgg.request_anonymous(query, variables).await,
    }
}

async fn authenticated_request<T: serde::de::DeserializeOwned>(
    runtime: &RuntimeState,
    query: &str,
    variables: Value,
) -> Result<T, ApiError> {
    let token = secrets::token(runtime).map_err(|_| token_missing())?
        .ok_or_else(token_missing)?;
    runtime.startgg.request(token.as_str(), query, variables).await
}

fn set_summary(value: &Value) -> Result<Option<Value>, ApiError> {
    let Some(object) = value.as_object() else { return Ok(None) };
    let Some(id) = object.get("id").and_then(normalized_id) else { return Ok(None) };
    let slots = node_list(object.get("slots"), "set slots")?;
    let entrant_one = slots.first().and_then(|slot| entrant_summary(slot));
    let entrant_two = slots.get(1).and_then(|slot| entrant_summary(slot));
    let state = object.get("state").and_then(normalized_id);
    let winner_id = object.get("winnerId").and_then(normalized_id);
    let double_dq = completed_double_dq(state.as_deref(), &slots);
    let entrant_one_score = slots.first().and_then(|slot| slot_score(slot));
    let entrant_two_score = slots.get(1).and_then(|slot| slot_score(slot));
    let phase_group = optional_object(object.get("phaseGroup"));
    let phase = phase_group
        .and_then(|group| optional_object(group.get("phase")))
        .and_then(|phase| optional_text(phase.get("name")));
    let phase_order = phase_group
        .and_then(|group| optional_object(group.get("phase")))
        .and_then(|phase| finite_i64(phase.get("phaseOrder")));
    let phase_group_name = phase_group
        .and_then(|group| optional_text(group.get("displayIdentifier")));
    let phase_group_id = phase_group
        .and_then(|group| group.get("id"))
        .and_then(normalized_id);
    let prerequisites = slots.iter().filter_map(|slot| {
        if !optional_text(slot.get("prereqType"))?.eq_ignore_ascii_case("set") { return None; }
        Some(json!({
            "setId": optional_text(slot.get("prereqId"))?,
            "placement": finite_u64(slot.get("prereqPlacement"))?
        }))
    }).collect::<Vec<_>>();
    let station = optional_object(object.get("station"))
        .and_then(|station| finite_i64(station.get("number")))
        .map(|number| format!("Station {number}"));
    let stream = optional_object(object.get("stream"));
    Ok(Some(json!({
        "id": id,
        "roundNumber": finite_i64(object.get("round")),
        "displayScore": optional_text(object.get("displayScore")),
        "reportedOutcome": summary_reported_outcome(state.as_deref(), winner_id.as_deref(), &slots),
        "doubleDq": double_dq,
        "winnerId": winner_id,
        "entrantOneScore": entrant_one_score,
        "entrantTwoScore": entrant_two_score,
        "phase": phase,
        "phaseOrder": phase_order,
        "phaseGroup": phase_group_name,
        "phaseGroupId": phase_group_id,
        "round": optional_text(object.get("fullRoundText")),
        "state": state,
        "station": station,
        "streamName": stream.and_then(|value| optional_text(value.get("streamName"))),
        "streamSource": stream.and_then(|value| optional_text(value.get("streamSource"))),
        "entrantOne": entrant_one,
        "entrantTwo": entrant_two,
        "prerequisites": prerequisites
    })))
}

fn entrant_summary(slot: &Value) -> Option<Value> {
    let entrant = slot.as_object()
        .and_then(|slot| optional_object(slot.get("entrant")))?;
    let id = entrant.get("id").and_then(normalized_id)?;
    let participant_name = entrant.get("participants")
        .and_then(Value::as_array)
        .and_then(|participants| participants.first())
        .and_then(Value::as_object)
        .and_then(|participant| optional_text(participant.get("gamerTag")));
    let sponsor = entrant.get("participants")
        .and_then(Value::as_array)
        .and_then(|participants| participants.first())
        .and_then(Value::as_object)
        .and_then(|participant| optional_text(participant.get("prefix")));
    let name = participant_name
        .or_else(|| optional_text(entrant.get("name")))
        .unwrap_or_else(|| "TBD".to_owned());
    let player_id = entrant.get("participants").and_then(Value::as_array)
        .filter(|participants| participants.len() == 1).and_then(|participants| participants.first())
        .and_then(|participant| participant.pointer("/player/id")).and_then(normalized_id);
    let country = entrant.get("participants").and_then(|p| p.pointer("/0/user/location/country")).and_then(Value::as_str);
    let (country, _) = crate::catalogs::normalize_imported_location(country, None);
    Some(json!({ "id": id, "playerId": player_id, "name": name, "sponsor": sponsor, "country": country }))
}

fn page_info(connection: Option<&Map<String, Value>>, page: u32, per_page: u32) -> Value {
    let info = connection.and_then(|connection| optional_object(connection.get("pageInfo")));
    let total = info.and_then(|info| finite_u64(info.get("total"))).unwrap_or(0);
    let fallback_pages = if total == 0 { 0 } else { total.div_ceil(u64::from(per_page)) };
    let total_pages = info
        .and_then(|info| finite_u64(info.get("totalPages")))
        .unwrap_or(fallback_pages);
    json!({
        "page": page,
        "perPage": per_page,
        "total": total,
        "totalPages": total_pages
    })
}

pub(crate) fn node_list<'a>(value: Option<&'a Value>, label: &str) -> Result<Vec<&'a Value>, ApiError> {
    match value {
        None | Some(Value::Null) => Ok(Vec::new()),
        Some(Value::Array(nodes)) => Ok(nodes.iter().filter(|node| !node.is_null()).collect()),
        Some(_) => Err(invalid_response(&format!("start.gg returned invalid {label}."))),
    }
}

fn optional_object(value: Option<&Value>) -> Option<&Map<String, Value>> {
    value.and_then(Value::as_object)
}

pub(crate) fn normalized_id(value: &Value) -> Option<String> {
    match value {
        Value::String(value) => {
            let value = value.trim();
            if value.is_empty() { None } else { Some(value.to_owned()) }
        }
        Value::Number(value) => Some(value.to_string()),
        _ => None,
    }
}

fn optional_text(value: Option<&Value>) -> Option<String> {
    value.and_then(Value::as_str).map(str::trim).filter(|value| !value.is_empty()).map(str::to_owned)
}

pub(crate) fn finite_i64(value: Option<&Value>) -> Option<i64> {
    value.and_then(Value::as_i64)
        .or_else(|| value.and_then(Value::as_f64).filter(|value| value.is_finite()).map(|value| value.trunc() as i64))
}

pub(crate) fn finite_u64(value: Option<&Value>) -> Option<u64> {
    finite_i64(value).map(|value| value.max(0) as u64)
}

fn validate_page(page: u32, per_page: u32) -> Result<(), ApiError> {
    if page == 0 || per_page == 0 || per_page > 100 {
        return Err(invalid_response("Pagination must use a positive page and 1 through 100 results per page."));
    }
    Ok(())
}

fn required_text<'a>(value: &'a str, message: &str) -> Result<&'a str, ApiError> {
    let value = value.trim();
    if value.is_empty() { Err(invalid_response(message)) } else { Ok(value) }
}

fn required_option<'a>(value: Option<&'a str>, message: &str) -> Result<&'a str, ApiError> {
    required_text(value.unwrap_or_default(), message)
}

fn live_result(mut result: Value) -> Value {
    if let Some(object) = result.as_object_mut() {
        object.insert("source".to_owned(), Value::String("live".to_owned()));
    }
    result
}

fn token_missing() -> ApiError {
    upstream("Enter a start.gg token in Connect start.gg first.", "token-missing")
}

fn invalid_response(message: &str) -> ApiError {
    upstream(message, "invalid-response")
}

fn upstream(message: &str, code: &'static str) -> ApiError {
    jabs_startgg_client::api_error(message, code)
}

#[cfg(test)]
mod tests {
    #[test]
    fn scoped_browsing_requires_a_matching_upstream_event() {
        let event = serde_json::json!({ "id": 42 });
        assert!(super::require_event_owner(&event, "42").is_ok());
        assert!(super::require_event_owner(&event, "43").is_err());
        assert!(super::require_event_owner(&serde_json::Value::Null, "42").is_err());
    }
    use super::{
        character_for_entrant_from_games, grand_final_prerequisite, head_to_head_sets,
        is_initial_grand_final, is_winners_final, node_list, player_from_slot, set_summary,
        validate_event_slug, map_event_standings, normalized_id,
    };
    use serde_json::{Value, json};

    #[test]
    fn reads_startgg_round_settings_and_preserves_recorded_scores() {
        for best_of in (1..=19).step_by(2) {
            let set = json!({"bestOf": best_of, "setGamesType": 1});
            let configured = super::startgg_best_of(set.as_object().unwrap());
            assert_eq!(configured, Some(best_of));
            assert_eq!(super::imported_best_of(configured, 5, 0, 0, false), best_of);
        }
        for set in [json!({"bestOf": 4, "setGamesType": 1}), json!({"bestOf": 3, "setGamesType": 2})] {
            assert_eq!(super::startgg_best_of(set.as_object().unwrap()), None);
        }
        assert_eq!(super::imported_best_of(Some(3), 5, 3, 1, true), 5);
        assert_eq!(super::imported_best_of(None, 3, 6, 6, false), 13);
    }

    #[test]
    fn rejects_malformed_collections_and_invalid_event_slugs() {
        assert!(node_list(Some(&json!({})), "set nodes").is_err());
        assert_eq!(node_list(Some(&json!([null, { "id": "1" }])), "set nodes").unwrap().len(), 1);
        assert!(validate_event_slug("tournament/ceo-2026/event/street-fighter-6").is_ok());
        assert!(validate_event_slug("https://start.gg/tournament/ceo/event/sf6").is_err());
        assert!(validate_event_slug("tournament/ceo/event/../../token").is_err());
    }

    #[test]
    fn completed_event_standings_accept_unset_final_flags_without_accepting_partial_results() {
        // Some completed events set isFinal only on the last standing.
        let nodes = [1, 2, 3, 4, 5, 5, 7, 7].into_iter().enumerate().map(|(index, placement)| {
            json!({
                "placement": placement,
                "isFinal": index == 7,
                "entrant": { "name": format!("Player {}", index + 1) }
            })
        }).collect::<Vec<_>>();
        let mut data = json!({ "event": {
            "name": "Funda Series",
            "state": "COMPLETED",
            "standings": { "nodes": nodes }
        }});
        let result = map_event_standings(data.clone()).unwrap();
        assert_eq!(result["finalized"], true);
        assert_eq!(result["standings"][0]["isFinal"], false);
        assert_eq!(result["standings"].as_array().unwrap().len(), 8);

        for state in [json!("ACTIVE"), json!("CREATED"), json!(null)] {
            data["event"]["state"] = state;
            assert_eq!(map_event_standings(data.clone()).unwrap()["finalized"], false);
        }
        data["event"]["state"] = json!("ACTIVE");
        for standing in data["event"]["standings"]["nodes"].as_array_mut().unwrap() {
            standing["isFinal"] = json!(true);
        }
        assert_eq!(map_event_standings(data.clone()).unwrap()["finalized"], true);
        data["event"]["state"] = json!("COMPLETED");
        data["event"]["standings"]["nodes"].as_array_mut().unwrap().pop();
        assert_eq!(map_event_standings(data.clone()).unwrap()["finalized"], false);

        // Fight for Glory, Fecha 1: eleven registered, six ranked, including two tied for fifth.
        data["event"]["standings"]["nodes"].as_array_mut().unwrap().truncate(6);
        data["event"]["numEntrants"] = json!(11);
        data["event"]["standings"]["pageInfo"] = json!({ "total": 6 });
        let short = map_event_standings(data.clone()).unwrap();
        assert_eq!(short["finalized"], true);
        assert_eq!(short["numEntrants"], 6);
        assert_eq!(short["standings"].as_array().unwrap().len(), 6);
        data["event"]["state"] = json!("ACTIVE");
        assert_eq!(map_event_standings(data.clone()).unwrap()["finalized"], false);
        data["event"]["state"] = json!("COMPLETED");
        data["event"]["standings"]["pageInfo"]["total"] = json!(11);
        assert_eq!(map_event_standings(data).unwrap()["finalized"], false);
    }

    #[test]
    fn completed_summary_preserves_dq_and_scoreless_winners_without_changing_scores() {
        for (one, two, winner, kind) in [
            (json!(-1), json!(0), json!(2), "disqualification"),
            (json!(0), json!(-1), json!("1"), "disqualification"),
            (json!(0), json!(0), json!(1), "win-loss"),
            (Value::Null, Value::Null, json!("2"), "win-loss"),
        ] {
            let mut source = json!({
                "id": 42, "state": 3, "winnerId": winner,
                "slots": [
                    {"entrant": {"id": 1}, "standing": {"stats": {"score": {"value": one}}}},
                    {"entrant": {"id": 2}, "standing": {"stats": {"score": {"value": two}}}}
                ]
            });
            let summary = set_summary(&source).unwrap().unwrap();
            assert_eq!(summary["reportedOutcome"], json!({
                "kind": kind, "winnerId": normalized_id(&winner).unwrap()
            }));
            for (field, raw) in [("entrantOneScore", &one), ("entrantTwoScore", &two)] {
                assert_eq!(summary[field], if raw.is_null() { Value::Null } else { json!(0) });
            }
            source["state"] = json!(1);
            assert!(set_summary(&source).unwrap().unwrap()["reportedOutcome"].is_null());
            source["state"] = json!(3);
            source["winnerId"] = json!(999);
            assert!(set_summary(&source).unwrap().unwrap()["reportedOutcome"].is_null());
            source["winnerId"] = winner;
            source["slots"][0]["standing"]["stats"]["score"]["value"] = json!(3);
            source["slots"][1]["standing"]["stats"]["score"]["value"] = json!(2);
            let numeric = set_summary(&source).unwrap().unwrap();
            assert!(numeric["reportedOutcome"].is_null());
            assert_eq!(numeric["entrantOneScore"], 3);
            assert_eq!(numeric["entrantTwoScore"], 2);
        }
    }

    #[test]
    fn double_dq_requires_two_scores_from_a_completed_set() {
        let mut source = json!({
            "id": 42, "state": 3, "winnerId": 1,
            "slots": [
                {"entrant": {"id": 1}, "standing": {"stats": {"score": {"value": -1}}}},
                {"entrant": {"id": 2}, "standing": {"stats": {"score": {"value": -1}}}}
            ]
        });
        let summary = set_summary(&source).unwrap().unwrap();
        assert_eq!(summary["doubleDq"], true);
        assert!(summary["reportedOutcome"].is_null());

        let score = "/slots/1/standing/stats/score/value";
        *source.pointer_mut(score).unwrap() = Value::Null;
        assert!(set_summary(&source).unwrap().unwrap()["doubleDq"].is_null());

        *source.pointer_mut(score).unwrap() = json!(0);
        assert_eq!(set_summary(&source).unwrap().unwrap()["doubleDq"], false);

        *source.pointer_mut(score).unwrap() = json!(-1);
        source["state"] = json!(2);
        assert!(set_summary(&source).unwrap().unwrap()["doubleDq"].is_null());
    }

    #[test]
    fn maps_set_summary_and_selected_player_metadata() {
        let summary = set_summary(&json!({
            "id": 42,
            "fullRoundText": "Winners Semi-Final",
            "phaseGroup": { "displayIdentifier": "A1", "phase": { "name": "Pools" } },
            "station": { "number": 3 },
            "stream": { "streamSource": "TWITCH", "streamName": "mainstage" },
            "slots": [
                { "entrant": { "id": 1, "name": "TEAM | Player", "participants": [{ "gamerTag": "Player" }] }, "standing": { "stats": { "score": { "value": 2 } } } },
                { "entrant": { "id": 2, "name": "Opponent", "participants": [] }, "standing": { "stats": { "score": { "value": 1 } } } }
            ]
        })).unwrap().unwrap();
        assert_eq!(summary["id"], "42");
        assert_eq!(summary["entrantOne"]["name"], "Player");
        assert_eq!(summary["phase"], "Pools");
        assert_eq!(summary["phaseGroup"], "A1");
        assert_eq!(summary["station"], "Station 3");
        assert_eq!(summary["streamSource"], "TWITCH");
        assert_eq!(summary["streamName"], "mainstage");
        let player = player_from_slot(Some(&json!({
            "entrant": {
                "id": "entrant-1",
                "name": "TEAM | Player",
                "initialSeedNum": 7,
                "participants": [{
                    "gamerTag": "Player",
                    "prefix": "TEAM",
                    "player": { "id": 1000 },
                    "user": { "genderPronoun": "they/them" }
                }]
            },
            "standing": { "stats": { "score": { "value": 1 } } }
        })), None, "set-1", 1);
        assert_eq!(player.name, "Player");
        assert_eq!(player.prefix.as_deref(), Some("TEAM"));
        assert_eq!(player.player_id.as_deref(), Some("1000"));
        assert_eq!(player.pronouns.as_deref(), Some("they/them"));
        assert_eq!(player.seed, Some(7));

        let unseeded = player_from_slot(Some(&json!({
            "entrant": { "id": "entrant-2", "name": "Player", "initialSeedNum": 0 }
        })), None, "set-1", 2);
        assert_eq!(unseeded.seed, None);
        let games = json!([{
            "selections": [
                { "entrant": { "id": "entrant-1" }, "character": { "id": 1, "name": "Ryu" } },
                { "entrant": { "id": "entrant-2" }, "character": { "id": 2, "name": "Ken" } }
            ]
        }]);
        assert_eq!(
            character_for_entrant_from_games(Some(&games), "entrant-1").as_deref(),
            Some("Ryu")
        );
        assert_eq!(
            character_for_entrant_from_games(Some(&games), "entrant-2").as_deref(),
            Some("Ken")
        );
        assert!(character_for_entrant_from_games(Some(&games), "entrant-3").is_none());
        assert!(character_for_entrant_from_games(None, "entrant-1").is_none());

        let from_connected = player_from_slot(Some(&json!({
            "entrant": {
                "id": "entrant-1",
                "name": "TEAM | Player",
                "participants": [{
                    "gamerTag": "Player",
                    "connectedAccounts": { "twitter": { "username": "@PlayerTag" } }
                }]
            }
        })), None, "set-1", 1);
        assert_eq!(from_connected.x_handle.as_deref(), Some("PlayerTag"));

        let from_authorization = player_from_slot(Some(&json!({
            "entrant": {
                "id": "entrant-2",
                "name": "Player",
                "participants": [{
                    "gamerTag": "Player",
                    "user": { "authorizations": [{ "externalUsername": "@OtherHandle" }] }
                }]
            }
        })), None, "set-1", 2);
        assert_eq!(from_authorization.x_handle.as_deref(), Some("OtherHandle"));

        let none = player_from_slot(Some(&json!({
            "entrant": { "id": "entrant-3", "name": "Player", "participants": [{ "gamerTag": "Player" }] }
        })), None, "set-1", 1);
        assert_eq!(none.x_handle, None);
    }

    #[test]
    fn grand_final_provenance_requires_a_winning_set_prerequisite() {
        assert!(is_initial_grand_final("Grand Finals"));
        assert!(!is_initial_grand_final("Grand Final Reset"));
        assert!(is_winners_final("Winners Final"));
        let slots = json!([
            {
                "slotIndex": 0,
                "prereqId": "winners-final-set",
                "prereqType": "set",
                "prereqPlacement": 1,
                "entrant": { "id": "entrant-one" }
            },
            {
                "slotIndex": 1,
                "prereqId": "losers-final-set",
                "prereqType": "set",
                "prereqPlacement": 1,
                "entrant": { "id": "entrant-two" }
            }
        ]);
        let slots = slots.as_array().unwrap().iter().collect::<Vec<_>>();
        assert_eq!(
            grand_final_prerequisite(&slots, 0),
            Some(("entrant-one".to_owned(), "winners-final-set".to_owned()))
        );
    }

    #[test]
    fn head_to_head_keeps_same_tournament_rematches_and_their_rounds() {
        let nodes = ["Winners Quarter-Final", "Winners Final", "Grand Final", "Grand Final Reset"].iter().enumerate()
            .map(|(index, round)| json!({
                "id": index + 1, "state": 3, "completedAt": 100 + index,
                "fullRoundText": round,
                "phaseGroup": {"phase": {"name": "Top 8"}},
                "event": {"name": "Singles", "videogame": {"id": 10}, "tournament": {"name": "Same Major"}},
                "slots": [
                    {"entrant": {"participants": [{"player": {"id": 1}}]}, "standing": {"stats": {"score": {"value": 3}}}},
                    {"entrant": {"participants": [{"player": {"id": 2}}]}, "standing": {"stats": {"score": {"value": 1}}}}
                ]
            })).collect::<Vec<_>>();
        let results = head_to_head_sets(&nodes, "1", "2", "10").unwrap();
        assert_eq!(results.len(), 4);
        assert_eq!(results[0].phase.as_deref(), Some("Top 8"));
        assert_eq!(results[0].round.as_deref(), Some("Grand Final Reset"));
        assert_eq!(results[1].round.as_deref(), Some("Grand Final"));
        assert_eq!(results[2].round.as_deref(), Some("Winners Final"));
        assert_eq!(results[0].set_id.as_deref(), Some("4"));
        assert_eq!(results[3].round.as_deref(), Some("Winners Quarter-Final"));
        let reversed = head_to_head_sets(&nodes, "2", "1", "10").unwrap();
        assert_eq!(reversed[0].player_one_score, 1);
        assert!(head_to_head_sets(&nodes, "1", "2", "999").unwrap().is_empty());
    }
}
