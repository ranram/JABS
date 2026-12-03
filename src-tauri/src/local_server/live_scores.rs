use crate::runtime::RuntimeState;

pub(crate) fn apply_score(
    runtime: &RuntimeState, side: &str, score: u32, updated_at: Option<&str>,
) -> Result<serde_json::Value, String> {
    match updated_at {
        Some(version) => runtime.overlay.set_score_checked(&runtime.database, side, score, Some(version)),
        None => runtime.overlay.set_score(&runtime.database, side, score),
    }
}

pub(crate) fn apply_reset_scores(
    runtime: &RuntimeState, updated_at: Option<&str>,
) -> Result<serde_json::Value, String> {
    runtime.overlay.reset_scores(&runtime.database, updated_at)
}

pub(crate) fn apply_swap_players(
    runtime: &RuntimeState, updated_at: Option<&str>,
) -> Result<serde_json::Value, String> {
    let previous = runtime.overlay.selected_set().ok();
    let result = runtime.overlay.swap_players(&runtime.database, updated_at);
    if let (Some(previous), Ok(state)) = (previous, &result) {
        if let Ok(next) = serde_json::from_value::<crate::state::OverlayState>(state.clone()) {
            let _ = runtime.versus_screen.restore_media_for_match_change(
                &runtime.database, &previous, &next.selected_set,
                &runtime.game_asset_directory, &runtime.player_photo_directory,
            );
        }
    }
    result
}
