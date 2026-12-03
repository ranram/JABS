use crate::{
    match_queue::{
        Snapshot,
        addition::{AddError, add_sets},
        engine,
    },
    runtime::RuntimeState,
};
use serde::Deserialize;
use std::sync::Arc;

#[derive(Deserialize)]
#[serde(
    tag = "action",
    rename_all = "camelCase",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub(super) enum Edit {
    Add { event_id: String, set_id: String },
    Move { from: usize, to: usize },
    Remove { index: usize },
    Jump { index: usize },
    Clear,
}

pub(super) async fn apply(
    runtime: &Arc<RuntimeState>,
    queue: Snapshot,
    revision: u64,
    edit: Edit,
) -> Result<Snapshot, String> {
    if queue.revision != revision {
        return Err("The queue changed. Review its current order and try again.".into());
    }
    if queue.status == "loading" {
        return Err("A queued match is already loading.".into());
    }
    if !matches!(&edit, Edit::Add { .. }) {
        runtime
            .mobile_link
            .require_queue_event(queue.context.as_ref())?;
    }
    let store = &runtime.match_queue;
    match edit {
        Edit::Move { from, to } => {
            let mut order: Vec<_> = queue
                .entries
                .into_iter()
                .map(|entry| entry.set_id)
                .collect();
            if from >= order.len() || to >= order.len() || from == to {
                return Err("Choose a valid queue position.".into());
            }
            let moved = order.remove(from);
            order.insert(to, moved);
            store.edit(
                &runtime.database,
                revision,
                "reorder",
                None,
                Some(&order),
                None,
                None,
            )
        }
        Edit::Remove { index } | Edit::Jump { index } => {
            let id = &queue
                .entries
                .get(index)
                .ok_or("The queued match is unavailable.")?
                .set_id;
            let action = if matches!(edit, Edit::Jump { .. }) {
                "jump"
            } else {
                "remove"
            };
            engine::navigate_mobile(runtime, revision, action, Some(id)).await
        }
        Edit::Clear => store.edit(&runtime.database, revision, "clear", None, None, None, None),
        Edit::Add { event_id, set_id } => {
            let context = runtime.mobile_link.bracket_for_event(&event_id)?;
            add_sets(runtime, revision, context, vec![set_id], false, true)
                .await
                .map_err(|error| match error {
                    AddError::Queue(error) => error,
                    AddError::Startgg(error) => error.error,
                })
        }
    }
}
