use super::{Entry, QueueStore, ReportedResult, current_id, pause, reset_result, save};
use crate::{database::Database, state::SelectedSet};
use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Clone, Copy)]
pub(super) enum ResultSource {
    Overlay { result_invalidated: bool },
    Report(Option<u64>),
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum ResultStatus {
    Completed,
    Reported,
}

pub(super) fn result_status(set: &SelectedSet) -> Option<ResultStatus> {
    if set.state.as_deref() == Some("3") {
        Some(ResultStatus::Reported)
    } else if set.upstream_reset == Some(false) {
        // Only an acknowledged local score can produce Completed.
        set.winner().map(|_| ResultStatus::Completed)
    } else {
        None
    }
}

impl Entry {
    fn resolve_entrants(&mut self, summary: &Value) -> bool {
        let mut resolved = self.clone();
        let mut changed = false;
        for (field, id, name) in [
            ("entrantOne", &mut resolved.entrant_one_id, &mut resolved.player_one),
            ("entrantTwo", &mut resolved.entrant_two_id, &mut resolved.player_two),
        ] {
            let entrant = &summary[field];
            let Some(next_id) = entrant["id"].as_str().filter(|id| !id.is_empty()) else { continue };
            let next_name = entrant["name"].as_str().map(str::to_owned)
                .and_then(|name| crate::moderation::censor(Some(name)))
                .unwrap_or_else(|| "TBD".into());
            let next_name: String = next_name.chars().take(160).collect();
            changed |= *id != next_id || *name != next_name;
            *id = next_id.to_owned();
            *name = next_name;
        }
        if resolved.entrant_one_id == resolved.entrant_two_id { return false }
        let replaced = [
            resolved.entrant_one_id != self.entrant_one_id,
            resolved.entrant_two_id != self.entrant_two_id,
        ];
        if replaced.contains(&true) {
            resolved.scoreboard_scores = None;
            for (index, replaced) in replaced.into_iter().enumerate() {
                if !replaced { continue; }
                resolved.countries[index] = None;
                if let Some(details) = &mut resolved.board_details {
                    details.flags[index].clear();
                    details.scores = [None, None];
                }
                if let Some(names) = &mut resolved.temporary_names {
                    names[index].clear();
                }
            }
        }
        *self = resolved;
        changed
    }
    pub(super) fn update_double_dq(&mut self, observed: bool) -> bool {
        let changed = self.upstream_double_dq != observed;
        self.upstream_double_dq = observed;
        let cleared_result = observed && self.reported_result.take().is_some();
        changed || cleared_result
    }

    fn observe_reported_result(&mut self, summary: &Value, same_order: bool) -> bool {
        let mut changed = false;
        if let Some(double_dq) = summary["doubleDq"].as_bool() {
            changed = self.update_double_dq(double_dq);
        }
        if self.upstream_double_dq {
            return changed;
        }

        let winner = summary["winnerId"]
            .as_str()
            .or_else(|| summary["reportedOutcome"]["winnerId"].as_str());
        let Some(winner) = winner.filter(|id| *id == self.entrant_one_id || *id == self.entrant_two_id) else {
            return changed;
        };
        let score = |field: &str| summary[field].as_u64().unwrap_or(0).min(100) as u32;
        let one = score("entrantOneScore");
        let two = score("entrantTwoScore");
        let (score_one, score_two) = if same_order { (one, two) } else { (two, one) };
        let result = ReportedResult {
            winner_id: winner.to_owned(),
            score_one,
            score_two,
            disqualification: summary["reportedOutcome"]["kind"].as_str() == Some("disqualification"),
        };
        changed |= self.reported_result.as_ref() != Some(&result);
        self.reported_result = Some(result);
        changed
    }

    pub(super) fn restore_result(&mut self, database: &Database) {
        self.restore_saved_result(database, false);
    }

    pub(super) fn restore_fresh_result(&mut self, database: &Database) {
        self.restore_saved_result(database, true);
    }

    fn restore_saved_result(&mut self, database: &Database, freshly_fetched: bool) {
        if self.result_status == Some(ResultStatus::Reported) && !self.upstream_reset {
            return;
        }
        let Some(saved) = self.saved_progress(database) else {
            return;
        };
        // A fresh unreported set takes precedence over a saved report from before a reset.
        if freshly_fetched && self.result_status.is_none() && saved.state.as_deref() == Some("3") {
            self.upstream_reset = true;
            return;
        }
        if saved.upstream_reset == Some(true) {
            self.upstream_reset = true;
            self.result_status = None;
            return;
        }
        if self.result_status.is_some() {
            return;
        }
        let result = result_status(&saved);
        if !self.upstream_reset
            || (saved.upstream_reset == Some(false) && result != Some(ResultStatus::Reported))
        {
            self.result_status = result;
        }
    }

    pub(crate) fn completed_progress(&self, database: &Database, event_id: &str) -> Option<SelectedSet> {
        let expected = self.result_status.as_ref()?;
        if self.upstream_reset && *expected == ResultStatus::Reported { return None; }
        let saved = self.saved_progress(database)?;
        if saved.event_id.as_deref() != Some(event_id) || saved.upstream_reset == Some(true) ||
            result_status(&saved).as_ref() != Some(expected) { return None; }
        Some(saved)
    }

    fn saved_progress(&self, database: &Database) -> Option<SelectedSet> {
        database
            .load_set_override(&self.set_id)
            .ok()
            .flatten()
            .and_then(|payload| serde_json::from_str::<SelectedSet>(&payload).ok())
            .and_then(|mut saved| {
                crate::state::migrate_match_format(&mut saved);
                let same_players = (saved.player_one.entrant_id == self.entrant_one_id
                    && saved.player_two.entrant_id == self.entrant_two_id)
                    || (saved.player_one.entrant_id == self.entrant_two_id
                        && saved.player_two.entrant_id == self.entrant_one_id);
                if saved.set_id.as_deref() == Some(self.set_id.as_str())
                    && same_players
                    && crate::state::validate_selected_set(&saved).is_ok()
                {
                    Some(saved)
                } else {
                    None
                }
            })
    }
}

impl QueueStore {
    pub(super) fn observe_result(&self, database: &Database, set: &SelectedSet) {
        if let Some(set_id) = &set.set_id {
            let _ = self.record_result(
                database,
                set_id,
                result_status(set),
                ResultSource::Overlay {
                    result_invalidated: set.upstream_reset == Some(true),
                },
            );
        }
    }

    pub fn result_was_reset(&self, set: &SelectedSet) -> Result<bool, String> {
        let inner = self
            .inner
            .lock()
            .map_err(|_| "The match queue is unavailable.")?;
        Ok(inner
            .snapshot
            .context
            .as_ref()
            .map(|context| context.event_id.as_str())
            == set.event_id.as_deref()
            && inner.snapshot.entries.iter().any(|entry| {
                Some(entry.set_id.as_str()) == set.set_id.as_deref() && entry.upstream_reset
            }))
    }

    /// Reconcile only matches returned by this event's existing bracket request.
    pub fn observe_bracket(
        &self,
        database: &Database,
        event_id: &str,
        sets: &[Value],
    ) -> Result<Vec<String>, String> {
        let mut inner = self
            .inner
            .lock()
            .map_err(|_| "The match queue is unavailable.")?;
        if inner
            .snapshot
            .context
            .as_ref()
            .map(|context| context.event_id.as_str())
            != Some(event_id)
        {
            return Ok(Vec::new());
        }
        let mut next = inner.clone();
        let game_id = next.snapshot.context.as_ref().map(|context| context.game_id.as_str());
        let active_id = current_id(&inner.snapshot).map(str::to_owned);
        let mut changed = false;
        let mut active_reset = false;
        let mut reset_ids = Vec::new();
        let active_result = inner.snapshot.running
            || inner.reported
            || inner.winner.is_some()
            || inner.snapshot.remaining_ms.is_some()
            || inner.loading;
        for entry in &mut next.snapshot.entries {
            let Some(set) = sets
                .iter()
                .find(|set| set["id"].as_str() == Some(entry.set_id.as_str()))
            else {
                continue;
            };
            if let Some(format) = set.get("startggBestOf") {
                let confirmed = format.as_u64().and_then(|value| u32::try_from(value).ok())
                    .filter(|value| crate::state::valid_startgg_best_of(*value));
                let offline = match set["offlineBestOf"].as_u64() {
                    Some(n @ (3 | 5)) => Some(n as u32),
                    _ => None,
                };
                let best_of = offline.or(confirmed).unwrap_or_else(|| crate::match_formats::default_best_of(
                    game_id.unwrap_or_default(),
                    set["phase"].as_str().or(entry.phase.as_deref()),
                    set["phaseGroup"].as_str(),
                    set["round"].as_str().or(entry.round.as_deref()),
                ));
                changed |= entry.startgg_best_of != confirmed || entry.best_of != Some(best_of);
                let offline_confirmed = set["offlineFormatConfirmed"].as_bool();
                changed |= entry.offline_format_confirmed != offline_confirmed;
                entry.offline_format_confirmed = offline_confirmed;
                entry.startgg_best_of = confirmed;
                entry.best_of = Some(best_of);
            }
            if !entry.has_players() && active_id.as_deref() != Some(entry.set_id.as_str()) {
                changed |= entry.resolve_entrants(set);
            }
            let one = set["entrantOne"]["id"].as_str();
            let two = set["entrantTwo"]["id"].as_str();
            let same_players = (one == Some(entry.entrant_one_id.as_str())
                && two == Some(entry.entrant_two_id.as_str()))
                || (one == Some(entry.entrant_two_id.as_str())
                    && two == Some(entry.entrant_one_id.as_str()));
            if same_players {
                for (i, slot) in ["entrantOne", "entrantTwo"].iter().enumerate() {
                    let index = if one == Some(entry.entrant_one_id.as_str()) { i } else { 1-i };
                    if let Some(country) = set[*slot]["country"].as_str() {
                        if entry.countries[index].as_deref() != Some(country) {
                            entry.countries[index] = Some(country.to_owned());
                            changed = true;
                        }
                    }
                }
                if let (Some(one_score), Some(two_score)) = (
                    set["entrantOneScore"].as_u64(), set["entrantTwoScore"].as_u64(),
                ) {
                    let mut scores = [one_score.min(100) as u32, two_score.min(100) as u32];
                    if one != Some(entry.entrant_one_id.as_str()) {
                        scores.swap(0, 1);
                    }
                    changed |= entry.scoreboard_scores != Some(scores);
                    entry.scoreboard_scores = Some(scores);
                }
            }
            if same_players && set["state"].as_str() == Some("3") {
                changed |= entry.observe_reported_result(set, one == Some(entry.entrant_one_id.as_str()));
            }
            match set["state"].as_str() {
                Some("3")
                    if same_players
                        && (entry.result_status != Some(ResultStatus::Reported)
                            || entry.upstream_reset) =>
                {
                    entry.completed_at = crate::database::now_rfc3339().ok();
                    entry.result_status = Some(ResultStatus::Reported);
                    entry.upstream_reset = false;
                    changed = true;
                }
                Some("1" | "2") => {
                    let reopened = entry.result_status == Some(ResultStatus::Reported);
                    if entry.result_status.is_none() && !entry.upstream_reset {
                        continue;
                    }
                    let local_reset = entry
                        .saved_progress(database)
                        .and_then(|saved| saved.upstream_reset);
                    let legacy_completed = entry.result_status == Some(ResultStatus::Completed)
                        && local_reset.is_none();
                    if !reopened && !entry.upstream_reset && !legacy_completed {
                        continue;
                    }
                    if !reopened && local_reset == Some(false) {
                        continue;
                    }
                    let invalidated = entry.result_status.is_some() || !entry.upstream_reset;
                    if reopened || local_reset.is_none() {
                        reset_ids.push(entry.set_id.clone());
                    }
                    entry.result_status = None;
                    entry.scoreboard_scores = Some([0, 0]);
                    entry.reported_result = None;
                    entry.completed_at = None;
                    entry.upstream_reset = true;
                    entry.upstream_double_dq = false;
                    active_reset |= active_id.as_deref() == Some(entry.set_id.as_str())
                        && (invalidated || (local_reset.is_none() && active_result));
                    changed |= invalidated;
                }
                _ => {}
            }
        }
        let externally_reported = next.snapshot.entries.iter().any(|entry|
            Some(entry.set_id.as_str()) == active_id.as_deref()
                && entry.result_status == Some(ResultStatus::Reported) && !entry.upstream_reset);
        if externally_reported && !next.reported {
            next.reported = true;
            changed = true;
        }
        if !changed && !active_reset {
            return Ok(reset_ids);
        }
        if active_reset {
            pause(&mut next);
            reset_result(&mut next);
        }
        next.snapshot.revision += 1;
        save(database, &next.snapshot)?;
        *inner = next;
        self.publish(&inner);
        Ok(reset_ids)
    }

    pub(super) fn record_result(
        &self,
        database: &Database,
        set_id: &str,
        result: Option<ResultStatus>,
        source: ResultSource,
    ) -> Result<(), String> {
        let mut inner = self
            .inner
            .lock()
            .map_err(|_| "The match queue is unavailable.")?;
        let Some(index) = inner
            .snapshot
            .entries
            .iter()
            .position(|entry| entry.set_id == set_id)
        else {
            return Ok(());
        };
        let entry = &inner.snapshot.entries[index];
        let observed_reset = matches!(
            source,
            ResultSource::Overlay {
                result_invalidated: true
            }
        );
        // Local score updates cannot undo an upstream report; bracket refreshes detect resets.
        if entry.result_status == Some(ResultStatus::Reported)
            && matches!(source, ResultSource::Overlay { .. })
            && !observed_reset
        {
            return Ok(());
        }
        let reset_pending = entry.upstream_reset || observed_reset;
        let invalidates_current =
            observed_reset && !entry.upstream_reset && current_id(&inner.snapshot) == Some(set_id);
        if reset_pending {
            match source {
                ResultSource::Overlay { .. } if result == Some(ResultStatus::Reported) => {
                    return Ok(());
                }
                ResultSource::Report(Some(token)) if token != inner.activation => return Ok(()),
                _ => {}
            }
        }
        let upstream_reset = reset_pending && result != Some(ResultStatus::Reported);
        let new_report = matches!(source, ResultSource::Report(_))
            && (entry.reported_result.is_some() || entry.upstream_double_dq);
        if entry.result_status == result && entry.upstream_reset == upstream_reset && !new_report {
            return Ok(());
        }
        let mut next = inner.clone();
        next.snapshot.entries[index].completed_at = if result == Some(ResultStatus::Reported) && entry.result_status != result {
            crate::database::now_rfc3339().ok()
        } else if result.is_some() {
            next.snapshot.entries[index].completed_at.clone().or_else(|| crate::database::now_rfc3339().ok())
        } else { None };
        next.snapshot.entries[index].reported_result = None;
        next.snapshot.entries[index].result_status = result;
        next.snapshot.entries[index].upstream_reset = upstream_reset;
        if new_report || observed_reset {
            next.snapshot.entries[index].upstream_double_dq = false;
        }
        if invalidates_current {
            pause(&mut next);
            reset_result(&mut next);
        }
        next.snapshot.revision += 1;
        save(database, &next.snapshot)?;
        *inner = next;
        self.publish(&inner);
        Ok(())
    }
}
