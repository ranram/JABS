use super::{BroadcastPresentation, OverlayStore, SelectedSet, default_state, next_timestamp, persist_stream_state};
use crate::database::Database;
use serde_json::Value;
use std::collections::HashMap;

#[derive(Default)]
pub(super) struct StreamPresentation {
    first_to: bool,
    station: Option<Option<String>>,
    broadcast: Option<Option<BroadcastPresentation>>,
    broadcast_custom_scoreboard_id: Option<String>,
    styles: HashMap<String, ScoreboardStyle>,
}

#[derive(Clone, PartialEq, Eq)]
struct ScoreboardStyle {
    game_id: Option<String>,
    cabinets: Option<bool>,
    custom_id: Option<String>,
    custom_revision: Option<String>,
}

impl ScoreboardStyle {
    fn from_set(set: &SelectedSet) -> Self {
        Self {
            game_id: set.styling_game_id.clone(),
            cabinets: set.cabinets,
            custom_id: set.custom_scoreboard_id.clone(),
            custom_revision: set.custom_scoreboard_revision.clone(),
        }
    }
}

impl StreamPresentation {
    pub(super) fn record_edit(&mut self, previous: &SelectedSet, next: &SelectedSet) {
        if next.set_id.is_some() {
            self.first_to = next.show_first_to;
        }
        if previous.station != next.station {
            self.station = Some(next.station.clone());
        }
        if previous.broadcast != next.broadcast {
            self.broadcast = Some(next.broadcast.clone());
            self.broadcast_custom_scoreboard_id = next.custom_scoreboard_id.clone();
        }
        let style = ScoreboardStyle::from_set(next);
        if style != ScoreboardStyle::from_set(previous) {
            self.styles.insert(scoreboard_game(next).to_owned(), style);
        }
    }

    pub(super) fn apply(&self, set: &mut SelectedSet) {
        set.show_first_to = set.set_id.is_some() && self.first_to;
        if let Some(station) = &self.station {
            set.station = station.clone();
        }
        if let Some(broadcast) = &self.broadcast {
            set.broadcast = broadcast.clone();
        }
        self.apply_style(set);
    }

    pub(super) fn apply_style(&self, set: &mut SelectedSet) {
        let style = self.styles.get(scoreboard_game(set));
        let custom_id = style.and_then(|style| style.custom_id.as_ref());
        let broadcast_custom_id = self.broadcast_custom_scoreboard_id.as_ref()
            .or(set.custom_scoreboard_id.as_ref());
        if let Some(broadcast) = &mut set.broadcast
            && custom_id != broadcast_custom_id
        {
            broadcast.custom_scores_visible = None;
        }
        set.styling_game_id = style.and_then(|style| style.game_id.clone())
            .or_else(|| Some(set.game_id.clone()));
        set.cabinets = style.and_then(|style| style.cabinets);
        set.custom_scoreboard_id = custom_id.cloned();
        set.custom_scoreboard_revision = style.and_then(|style| style.custom_revision.clone());
    }
}

fn scoreboard_game(set: &SelectedSet) -> &str {
    set.asset_catalog_slug.as_deref().unwrap_or(&set.game_id)
}

impl OverlayStore {
    pub fn clear_selected_set(&self, database: &Database) -> Result<Value, String> {
        self.clear_selected_set_for_game(database, None)
    }

    pub(crate) fn clear_selected_set_for_game(
        &self, database: &Database, game: Option<(&str, &str)>,
    ) -> Result<Value, String> {
        let mut current = self.state.write()
            .map_err(|_| "Local stream state is unavailable.".to_owned())?;
        let mut next = default_state();
        if let Some((game_id, catalog_slug)) = game {
            next.selected_set.game_id = game_id.to_owned();
            next.selected_set.asset_catalog_slug = Some(catalog_slug.to_owned());
        }
        self.presentation.lock().map_err(|_| "Stream settings are unavailable.")?.apply(&mut next.selected_set);
        next.selected_set.updated_at = next_timestamp(&current.selected_set.updated_at)?;
        let payload = serde_json::to_string(&next)
            .map_err(|_| "Unable to serialize local stream state.".to_owned())?;
        persist_stream_state(database, &current.selected_set, &next, &payload)?;
        self.record_matchup_change(&current.selected_set, &next.selected_set);
        *current = next;
        let _ = self.updates.send(payload.clone());
        drop(current);
        serde_json::from_str(&payload)
            .map_err(|_| "Unable to serialize local stream state.".to_owned())
    }
}

#[cfg(test)]
mod tests {
    use crate::{database::Database, state::{OverlayStore, report_readiness}};
    use std::path::Path;

    #[test]
    fn custom_score_visibility_follows_its_layout_across_match_changes() {
        let initial = super::default_state().selected_set;
        let mut presentation = super::StreamPresentation::default();
        let mut first = initial.clone();
        first.custom_scoreboard_id = Some("first-layout".into());
        let broadcast = first.broadcast.as_mut().unwrap();
        broadcast.scores_visible = Some(false);
        broadcast.custom_scores_visible = Some(true);
        presentation.record_edit(&initial, &first);

        let mut second = initial.clone();
        second.game_id = "tekken-8".into();
        second.custom_scoreboard_id = Some("second-layout".into());
        presentation.record_edit(&initial, &second);
        presentation.apply(&mut second);
        assert_eq!(second.custom_scoreboard_id.as_deref(), Some("second-layout"));
        assert_eq!(second.broadcast.as_ref().unwrap().custom_scores_visible, None);
        assert_eq!(second.broadcast.as_ref().unwrap().scores_visible, Some(false));

        let mut next = initial;
        presentation.apply(&mut next);
        assert_eq!(next.custom_scoreboard_id.as_deref(), Some("first-layout"));
        assert_eq!(next.broadcast.as_ref().unwrap().custom_scores_visible, Some(true));
    }

    #[test]
    fn scoreboard_choices_follow_the_game_from_preview_to_set() {
        let assets = Path::new("/jabs-no-test-assets");
        let database = Database::open(Path::new(":memory:")).unwrap();
        let store = OverlayStore::load(&database).unwrap();
        let tokon = Some(("marvel-tokon", "marvel-tokon"));
        store.clear_selected_set_for_game(&database, tokon).unwrap();
        let mut preview = store.selected_set().unwrap();
        assert_eq!(preview.styling_game_id.as_deref(), Some("marvel-tokon"));
        assert!(preview.set_id.is_none());
        preview.cabinets = Some(true);
        preview.styling_game_id = Some("guilty-gear-strive".into());
        store.update_selected_set(&database, assets, assets, preview).unwrap();

        store.clear_selected_set_for_game(&database, Some(("tekken-8", "tekken-8"))).unwrap();
        let mut next = store.selected_set().unwrap();
        assert_eq!(next.styling_game_id.as_deref(), Some("tekken-8"));
        assert_eq!(next.cabinets, None);
        next.game_id = "marvel-tokon".into();
        next.asset_catalog_slug = Some("marvel-tokon".into());
        next.set_id = Some("123".into());
        store.replace_selected_set(&database, assets, assets, next).unwrap();
        assert_eq!(store.selected_set().unwrap().cabinets, Some(true));
        assert_eq!(store.selected_set().unwrap().styling_game_id.as_deref(), Some("guilty-gear-strive"));

        store.clear_selected_set_for_game(&database, tokon).unwrap();
        assert_eq!(store.selected_set().unwrap().styling_game_id.as_deref(), Some("guilty-gear-strive"));
    }

    #[test]
    fn offline_format_is_saved_per_event_and_controls_reporting() {
        let database = Database::open(Path::new(":memory:")).unwrap();
        let store = OverlayStore::load(&database).unwrap();
        let assets = Path::new("/jabs-no-test-assets");
        let mut selected = store.selected_set().unwrap();
        selected.set_id = Some("100".into());
        selected.event_id = Some("50".into());
        crate::match_history::remember_events(&database, &[
            serde_json::json!({"id": "50", "isOnline": false}),
            serde_json::json!({"id": "51", "isOnline": true}),
        ]);
        selected.startgg_best_of = Some(3);
        selected.restore_offline_format(&database);
        assert_eq!(selected.offline_format_confirmed, Some(false));
        assert!(database.save_offline_format("51", 5).is_err());
        assert!(database.save_offline_format("50", 7).is_err());
        store.replace_selected_set(&database, assets, assets, selected).unwrap();
        assert_eq!(database.offline_format("50"), None);
        for (length, wins) in [(3, 2), (5, 3)] {
            let mut edit = store.selected_set().unwrap();
            edit.best_of = length;
            edit.offline_format_confirmed = Some(true);
            store.update_selected_set(&database, assets, assets, edit).unwrap();
            assert_eq!(database.offline_format("50"), Some(length));
            assert_eq!(database.offline_format("51"), None);
            assert!(report_readiness(&store.selected_set().unwrap(), None).is_err());
            store.set_score(&database, "one", wins).unwrap();
            assert_eq!(report_readiness(&store.selected_set().unwrap(), None).unwrap().winner_score, wins);
        }
        database.save_offline_format("50", 3).unwrap();
        assert_eq!(database.offline_format("50"), Some(3));
        assert_eq!(store.selected_set().unwrap().best_of, 5);
    }

    #[test]
    fn stream_edits_follow_the_session_and_keep_the_startgg_scoring_rules() {
        let database = Database::open(Path::new(":memory:")).unwrap();
        let store = OverlayStore::load(&database).unwrap();
        let assets = Path::new("/jabs-no-test-assets");
        let mut selected = store.selected_set().unwrap();
        selected.set_id = Some("100".into());
        selected.best_of = 19;
        selected.startgg_best_of = Some(19);
        store.replace_selected_set(&database, assets, assets, selected).unwrap();

        let mut edit = store.selected_set().unwrap();
        edit.best_of = 3;
        edit.startgg_best_of = Some(3);
        edit.match_format = Some("first-to".into());
        edit.show_first_to = true;
        edit.station = Some("Feature station".into());
        edit.round = Some("Local round title".into());
        edit.styling_game_id = Some("tekken-8".into());
        edit.broadcast.as_mut().unwrap().info_bar_enabled = true;
        edit.broadcast.as_mut().unwrap().info_left = Some("!bracket".into());
        edit.broadcast.as_mut().unwrap().flags_visible = Some(false);
        edit.broadcast.as_mut().unwrap().sponsor_theme_colors = Some(false);
        store.update_selected_set(&database, assets, assets, edit).unwrap();
        store.set_score(&database, "one", 9).unwrap();
        assert!(report_readiness(&store.selected_set().unwrap(), None).is_err());
        store.set_score(&database, "one", 10).unwrap();

        let restored = OverlayStore::load(&database).unwrap().selected_set().unwrap();
        assert_eq!(restored.best_of, 19);
        assert_eq!(restored.match_format.as_deref(), Some("best-of"));
        assert_eq!(report_readiness(&restored, None).unwrap().winner_score, 10);
        assert_eq!(restored.broadcast.as_ref().unwrap().flags_visible, Some(false));

        let mut next = super::super::default_state().selected_set;
        next.set_id = Some("200".into());
        next.best_of = 7;
        next.startgg_best_of = Some(7);
        next.round = Some("Winners Final".into());
        next.station = Some("Station 2".into());
        store.clear_selected_set(&database).unwrap();
        let version = store.selected_set().unwrap().updated_at;
        store.replace_selected_set_if_current(&database, assets, assets, next.clone(), Some(&version)).unwrap();
        let active = store.selected_set().unwrap();
        assert!(active.show_first_to);
        assert_eq!(active.startgg_best_of, Some(7));
        assert_eq!(active.round.as_deref(), Some("Winners Final"));
        assert_eq!(active.station.as_deref(), Some("Feature station"));
        assert_eq!(active.styling_game_id.as_deref(), Some("tekken-8"));
        assert_eq!(active.broadcast.as_ref().unwrap().info_left.as_deref(), Some("!bracket"));
        assert_eq!(active.broadcast.as_ref().unwrap().sponsor_theme_colors, Some(false));
        assert_eq!(active.player_one.score, 0);

        let restarted = OverlayStore::load(&database).unwrap();
        restarted.replace_selected_set(&database, assets, assets, next).unwrap();
        let active = restarted.selected_set().unwrap();
        assert!(!active.show_first_to);
        assert_eq!(active.station.as_deref(), Some("Station 2"));
    }

}
