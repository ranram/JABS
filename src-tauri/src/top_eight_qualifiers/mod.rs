mod graph;
#[cfg(test)]
mod tests;

use graph::{Node, Side};
use serde_json::Value;
use std::{
    collections::{HashMap, HashSet, VecDeque},
    time::{Duration, Instant},
};
use tokio::sync::Mutex;

const MAX_EVENTS: usize = 4;
const MAX_SETS: usize = 4096;
const CACHE_AGE: Duration = Duration::from_secs(300);

struct Event {
    id: String,
    nodes: HashMap<String, Node>,
    final_order: Option<i64>,
    final_groups: Option<u64>,
    labels: HashMap<String, Side>,
    complete: bool,
    refreshed: Option<Instant>,
    pagination: Option<(u64, u64)>,
    pages: HashSet<u64>,
}
impl Event {
    fn new(id: &str) -> Self {
        Self {
            id: id.into(),
            nodes: HashMap::new(),
            final_order: None,
            final_groups: None,
            labels: HashMap::new(),
            complete: false,
            refreshed: None,
            pagination: None,
            pages: HashSet::new(),
        }
    }
    fn classify(&mut self) {
        self.labels = if self.complete && self.final_groups == Some(1) {
            self.final_order
                .map(|order| graph::detect(&self.nodes, order))
                .unwrap_or_default()
        } else {
            HashMap::new()
        };
    }
}
#[derive(Default)]
pub struct Cache {
    events: Mutex<VecDeque<Event>>,
}
fn event<'a>(events: &'a mut VecDeque<Event>, id: &str) -> &'a mut Event {
    let value = events
        .iter()
        .position(|entry| entry.id == id)
        .and_then(|index| events.remove(index))
        .unwrap_or_else(|| Event::new(id));
    if events.len() == MAX_EVENTS {
        events.pop_front();
    }
    events.push_back(value);
    events.back_mut().unwrap()
}
impl Cache {
    pub async fn observe_phases(&self, id: &str, phases: &[&Value]) {
        let scope = phase_scope(phases);
        let mut events = self.events.lock().await;
        let entry = event(&mut events, id);
        let (order, groups) =
            scope.map_or((None, None), |(order, groups)| (Some(order), Some(groups)));
        if (entry.final_order, entry.final_groups) != (order, groups) {
            if entry.final_order.is_some() && entry.final_groups.is_some() {
                entry.complete = false;
            }
            entry.final_order = order;
            entry.final_groups = groups;
            entry.classify();
        }
    }

    pub async fn observe_sets(&self, id: &str, nodes: &[&Value], full_event: bool, page: &Value) {
        let mut events = self.events.lock().await;
        let entry = event(&mut events, id);
        let was_complete = entry.complete;
        let mut changed = false;
        for value in nodes {
            let Some(node) = Node::parse(value) else {
                continue;
            };
            if entry
                .nodes
                .get(&node.id)
                .is_some_and(|saved| saved.same_structure(&node))
            {
                continue;
            }
            changed = true;
            if entry.nodes.len() >= MAX_SETS && !entry.nodes.contains_key(&node.id) {
                entry.complete = false;
                entry.labels.clear();
                return;
            }
            entry.nodes.insert(node.id.clone(), node);
        }
        if changed {
            entry.complete = false;
        }
        if full_event {
            if let (Some(number), Some(size), Some(total)) = (
                page["page"].as_u64(),
                page["perPage"].as_u64(),
                page["totalPages"].as_u64(),
            ) {
                if number == 0 || number > total || size == 0 || total > MAX_SETS as u64 {
                    entry.complete = false;
                    entry.labels.clear();
                    return;
                }
                if number == 1 || entry.pagination != Some((size, total)) {
                    entry.pages.clear();
                }
                entry.pagination = Some((size, total));
                entry.pages.insert(number);
                if total > 0 && total <= MAX_SETS as u64 && entry.pages.len() as u64 == total {
                    entry.complete = true;
                    entry.refreshed = Some(Instant::now());
                }
            }
        }
        if changed || (!was_complete && entry.complete) {
            entry.classify();
        }
    }
    pub async fn cached_label(&self, event_id: &str, set_id: &str) -> Option<&'static str> {
        let events = self.events.lock().await;
        let entry = events.iter().find(|entry| entry.id == event_id)?;
        if !entry.complete || entry.refreshed?.elapsed() >= CACHE_AGE {
            return None;
        }
        entry.labels.get(set_id).copied().map(Side::label)
    }
}

fn phase_scope(phases: &[&Value]) -> Option<(i64, u64)> {
    let latest = phases
        .iter()
        .filter_map(|phase| phase.get("phaseOrder")?.as_i64())
        .max()?;
    let mut finals = phases
        .iter()
        .filter(|phase| phase.get("phaseOrder").and_then(Value::as_i64) == Some(latest));
    let phase = finals.next()?;
    if finals.next().is_some() {
        return None;
    }
    Some((
        latest,
        phase.pointer("/phaseGroups/pageInfo/total")?.as_u64()?,
    ))
}
