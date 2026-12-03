use super::{Context, Entry, Snapshot, validate};
use crate::{
    local_server::{SelectedSetBody, fetch_selected_set},
    runtime::RuntimeState,
};

pub(crate) enum AddError {
    Queue(String),
    Startgg(crate::startgg::ApiError),
}

impl From<String> for AddError {
    fn from(error: String) -> Self {
        Self::Queue(error)
    }
}

pub(crate) async fn add_sets(
    runtime: &RuntimeState,
    revision: u64,
    context: Context,
    set_ids: Vec<String>,
    batch: bool,
    mobile: bool,
) -> Result<Snapshot, AddError> {
    validate(&mut Snapshot {
        context: Some(context.clone()),
        ..Snapshot::default()
    })?;
    if set_ids.is_empty()
        || set_ids.len() > 100
        || set_ids.iter().any(|id| id.is_empty() || id.len() > 80)
    {
        return Err(AddError::Queue("Invalid match queue entry.".into()));
    }
    let before = runtime.match_queue.current()?;
    if before.revision != revision {
        return Err(AddError::Queue(
            "The queue changed. Review its current order and try again.".into(),
        ));
    }
    if mobile && !before.entries.is_empty() {
        runtime
            .mobile_link
            .require_queue_event(before.context.as_ref())?;
    }

    let mut entries = Vec::new();
    for set_id in set_ids {
        let request = SelectedSetBody {
            set_id,
            game_id: context.game_id.clone(),
            asset_catalog_slug: context.asset_catalog_slug.clone(),
            event_id: (!mobile).then(|| context.event_id.clone()),
            tournament_slug: Some(context.tournament_slug.clone()),
            queue_context: None,
            restore_overrides: false,
            preserve_broadcast: false,
        };
        let mut set = fetch_selected_set(runtime, &request)
            .await
            .map_err(AddError::Startgg)?
            .ok_or_else(|| AddError::Queue("Set not found.".into()))?;
        if set.event_id.as_deref() != Some(&context.event_id) {
            return Err(AddError::Queue(
                "The queued set belongs to another event.".into(),
            ));
        }
        if batch && set.state.as_deref() == Some("3") {
            continue;
        }
        set = crate::local_server::prepare_imported_set(runtime, &request, set)?;
        crate::state::censor_untrusted_selected_set(&mut set);
        entries.push(Entry::from_set(&set)?);
    }
    if mobile {
        runtime.mobile_link.bracket_for_event(&context.event_id)?;
    }
    if entries.is_empty() {
        return Ok(runtime.match_queue.current()?);
    }
    if batch {
        Ok(runtime
            .match_queue
            .add_many(&runtime.database, revision, context, entries)?)
    } else {
        Ok(runtime
            .match_queue
            .add(&runtime.database, revision, context, entries.remove(0))?)
    }
}
