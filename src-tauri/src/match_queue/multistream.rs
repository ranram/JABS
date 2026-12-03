use super::{BoardDetails, QueueStore, ResultStatus, Snapshot, entrant_known};
use crate::database::Database;

#[derive(serde::Serialize)]
pub(super) struct QueueView<'a> {
    #[serde(flatten)]
    queue: &'a Snapshot,
    #[serde(rename = "stationEntries")]
    station_entries: Vec<usize>,
}

impl Snapshot {
    pub(super) fn view(&self) -> QueueView<'_> {
        QueueView { queue: self, station_entries: self.station_entries() }
    }

    /// Queue indices in OBS tile order. Reporting a match only advances its own tile.
    pub(crate) fn station_entries(&self) -> Vec<usize> {
        let count = usize::from(self.multistream_count).min(self.entries.len());
        if count == 0 { return Vec::new(); }
        let mut slots: Vec<_> = (0..count).collect();
        let mut reported: Vec<_> = self.entries.iter().enumerate()
            .filter(|(_, entry)| entry.result_status == Some(ResultStatus::Reported))
            .collect();
        reported.sort_by_key(|(_, entry)| entry.completed_at.as_deref());
        let mut finished = vec![false; self.entries.len()];
        let mut next = count;
        for (index, _) in reported {
            finished[index] = true;
            if let Some(slot) = slots.iter_mut().find(|slot| **slot == index) {
                while next < finished.len() && finished[next] { next += 1; }
                if next < finished.len() {
                    *slot = next;
                    next += 1;
                }
            }
        }
        slots
    }
}

impl QueueStore {
    pub(super) fn update_board(
        &self,
        database: &Database,
        revision: u64,
        set_id: Option<&str>,
        entrant_ids: Option<[String; 2]>,
        details: Option<BoardDetails>,
        names: Option<[String; 2]>,
    ) -> Result<Snapshot, String> {
        let details = details.ok_or("Invalid match queue entry.")?;
        let expected = entrant_ids.ok_or("Invalid match queue entry.")?;
        let names = names.map(|names| names.map(|name| name.trim().to_owned()));
        let valid_text = |value: &str| {
            value.encode_utf16().count() <= 100
                && !value.chars().any(char::is_control)
                && !crate::moderation::contains_blocked_text(value)
        };
        if !valid_text(&details.round)
            || names
                .as_ref()
                .is_some_and(|names| names.iter().any(|name| !valid_text(name)))
            || details.flags.iter().any(|flag| {
                !flag.is_empty()
                    && (flag.len() != 2
                        || !flag.bytes().all(|byte| byte.is_ascii_uppercase())
                        || crate::catalogs::state_options(flag).is_none())
            })
            || details.scores.iter().flatten().any(|score| *score > 100)
        {
            return Err("Invalid match queue entry.".into());
        }

        self.mutate(database, Some(revision), |inner| {
            if inner.loading {
                return Err("The queue changed. Review its current order and try again.".into());
            }
            let entry = inner
                .snapshot
                .entries
                .iter_mut()
                .find(|entry| {
                    Some(entry.set_id.as_str()) == set_id
                        && entry.result_status != Some(ResultStatus::Reported)
                })
                .ok_or("The queued match is unavailable.")?;

            if expected != [entry.entrant_one_id.clone(), entry.entrant_two_id.clone()] {
                return Err("The queue changed. Review its current order and try again.".into());
            }
            let known = [
                entrant_known(&entry.entrant_one_id, &entry.player_one),
                entrant_known(&entry.entrant_two_id, &entry.player_two),
            ];
            if (0..2).any(|index| {
                !known[index]
                    && (!details.flags[index].is_empty()
                        || names.as_ref().is_some_and(|names| !names[index].is_empty()))
            }) || (!known.into_iter().all(|ready| ready)
                && details.scores.iter().any(Option::is_some))
            {
                return Err("This match is waiting for opponents.".into());
            }

            entry.board_details = Some(details);
            if let Some(names) = names {
                entry.temporary_names = names.iter().any(|name| !name.is_empty()).then_some(names);
            }
            Ok(())
        })
    }
}
