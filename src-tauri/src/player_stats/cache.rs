use super::{PlayerStats, StatsContext, queries};
use crate::{
    local_server::secure_json,
    runtime::RuntimeState,
    startgg_placements::{TournamentLogo, tournament_image_urls},
};
use axum::{
    body::Body,
    extract::{Path, State},
    http::{StatusCode, header},
    response::{IntoResponse, Response},
};
use futures_util::{
    FutureExt,
    future::{BoxFuture, Shared},
};
use jabs_startgg_client::{ApiError, api_error};
use serde_json::{Value, json};
use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

use tokio::sync::{Mutex as AsyncMutex, Semaphore};

type Pending = Shared<BoxFuture<'static, Result<PlayerStats, ApiError>>>;
struct Entry {
    context: StatsContext,
    completed_set: Option<String>,
    pending: Pending,
    at: Instant,
}
struct Logo {
    source: TournamentLogo,
    pending: Arc<AsyncMutex<()>>,
    image: Option<(String, Vec<u8>)>,
}
#[derive(Default)]
struct CacheState {
    entries: VecDeque<Entry>,
    event: Option<(String, Value)>,
    epoch: u64,
}
pub struct StatsCache {
    state: Mutex<CacheState>,
    logos: Mutex<VecDeque<Logo>>,
    image_load: Semaphore,
}

impl Default for StatsCache {
    fn default() -> Self {
        Self {
            state: Mutex::default(),
            logos: Mutex::default(),
            image_load: Semaphore::new(4),
        }
    }
}

impl StatsCache {
    pub fn invalidate_images(&self) {
        if let Ok(mut logos) = self.logos.lock() {
            for logo in logos.iter_mut() {
                logo.image = None;
            }
        }
        self.invalidate();
    }
    pub fn invalidate(&self) {
        let mut state = self.state.lock().expect("Stats cache poisoned");
        state.epoch += 1;
        state.entries.clear();
        state.event = None;
    }

    // Both OBS sources can use the event that arrived with the selected set.
    pub fn remember_event(&self, event: Option<&Value>) {
        let Some(event) = event else { return };
        let Some(id) = event.get("id").and_then(crate::startgg::normalized_id) else { return };
        if event.pointer("/videogame/id").and_then(crate::startgg::normalized_id).is_some()
            && event.pointer("/tournament/id").and_then(crate::startgg::normalized_id).is_some()
            && event.pointer("/tournament/name").and_then(Value::as_str).is_some()
        {
            self.state.lock().expect("Stats cache poisoned").event = Some((id, event.clone()));
        }
    }

    pub(super) fn event(&self, id: &str) -> Option<Value> {
        let state = self.state.lock().expect("Stats cache poisoned");
        let (saved_id, event) = state.event.as_ref()?;
        (id == saved_id).then(|| event.clone())
    }

    pub async fn load(
        &self,
        runtime: Arc<RuntimeState>,
        context: StatsContext,
        completed_set: Option<String>,
    ) -> Result<PlayerStats, ApiError> {
        self.load_retrying(context.clone(), completed_set.as_deref(), || {
            let runtime = runtime.clone();
            let request_context = context.clone();
            let completed_set = completed_set.clone();
            async move { super::load(&runtime, request_context, completed_set.as_deref()).await }
                .boxed()
                .shared()
        })
        .await
    }

    // A score report can invalidate a lookup while an OBS source is loading.
    async fn load_retrying(
        &self,
        context: StatsContext,
        completed_set: Option<&str>,
        mut fetch: impl FnMut() -> Pending,
    ) -> Result<PlayerStats, ApiError> {
        match self
            .load_with(context.clone(), completed_set, &mut fetch)
            .await
        {
            Err(error) if error.code == "stats-changed" => {
                self.load_with(context, completed_set, fetch).await
            }
            result => result,
        }
    }

    async fn load_with(
        &self,
        context: StatsContext,
        completed_set: Option<&str>,
        fetch: impl FnOnce() -> Pending,
    ) -> Result<PlayerStats, ApiError> {
        let (pending, epoch) = {
            let mut state = self.state.lock().expect("Stats cache poisoned");
            if let Some(index) = state.entries.iter().position(|entry| {
                entry.context == context
                    && entry.completed_set.as_deref() == completed_set
                    && (entry.pending.peek().is_none()
                        || entry.at.elapsed() < Duration::from_secs(60))
            }) {
                let entry = state.entries.remove(index).unwrap();
                let pending = entry.pending.clone();
                state.entries.push_back(entry);
                (pending, state.epoch)
            } else {
                state.entries.retain(|entry| entry.context != context);
                let pending = fetch();
                state.entries.push_back(Entry {
                    context,
                    completed_set: completed_set.map(str::to_owned),
                    pending: pending.clone(),
                    at: Instant::now(),
                });
                while state.entries.len() > 16 {
                    state.entries.pop_front();
                }
                (pending, state.epoch)
            }
        };
        let result = pending.await;
        // Invalidation already cleared the old entries. Other callers may have
        // started or completed the replacement lookup by now.
        if self.state.lock().expect("Stats cache poisoned").epoch != epoch {
            return Err(api_error(
                "The tournament results changed. Refresh Player Stats.",
                "stats-changed",
            ));
        }
        result
    }

    pub fn register_logo(&self, source: &TournamentLogo) {
        let mut logos = self.logos.lock().expect("Stats logos poisoned");
        let logo = logos
            .iter()
            .position(|logo| logo.source.logo_asset_id == source.logo_asset_id)
            .and_then(|index| logos.remove(index))
            .unwrap_or_else(|| Logo {
                source: source.clone(),
                pending: Arc::default(),
                image: None,
            });
        logos.push_back(logo);
        if logos.len() > 64 {
            logos.pop_front();
        }
    }

    async fn image(&self, runtime: &RuntimeState, id: &str) -> Option<(String, Vec<u8>)> {
        let pending = self
            .logos
            .lock()
            .ok()?
            .iter()
            .find(|logo| logo.source.logo_asset_id == id)?
            .pending
            .clone();
        let _guard = pending.lock().await;
        let epoch = self.state.lock().ok()?.epoch;
        let (source, cached) = self
            .logos
            .lock()
            .ok()?
            .iter()
            .find(|logo| logo.source.logo_asset_id == id)
            .map(|logo| (logo.source.clone(), logo.image.clone()))?;
        if let Some(image) = cached {
            return Some(image);
        }

        let _permit = self.image_load.acquire().await.ok()?;
        let image = load_tournament_logo(
            source.urls,
            || async {
                let Some(event_id) = source.event_id else {
                    return vec![];
                };
                let response = crate::startgg::request::<Value>(
                    runtime,
                    queries::PLACEMENT_LOGO_FALLBACK,
                    json!({ "eventId": event_id }),
                )
                .await;
                response
                    .ok()
                    .and_then(|data| data.pointer("/event/tournament").map(tournament_image_urls))
                    .unwrap_or_default()
            },
            |url| async move { runtime.startgg.tournament_image(&url).await.ok() },
        )
        .await?;
        {
            let state = self.state.lock().ok()?;
            if state.epoch != epoch {
                // A refresh can invalidate the cache while the image is in flight.
                return Some(image);
            }
            let mut logos = self.logos.lock().ok()?;
            if let Some(logo) = logos
                .iter_mut()
                .find(|logo| logo.source.logo_asset_id == id)
            {
                logo.image = Some(image.clone());
            }
            let mut total: usize = logos
                .iter()
                .filter_map(|logo| logo.image.as_ref())
                .map(|(_, bytes)| bytes.len())
                .sum();
            for logo in logos.iter_mut() {
                if total <= 24 * 1024 * 1024 {
                    break;
                }
                if let Some((_, bytes)) = logo.image.take() {
                    total -= bytes.len();
                }
            }
        }
        Some(image)
    }
}

async fn load_tournament_logo<F, L>(
    profile_urls: Vec<String>,
    fallback_urls: impl FnOnce() -> L,
    mut fetch: impl FnMut(String) -> F,
) -> Option<(String, Vec<u8>)>
where
    F: Future<Output = Option<(String, Vec<u8>)>>,
    L: Future<Output = Vec<String>>,
{
    if let Some(image) = first_usable_logo(profile_urls.iter().cloned(), &mut fetch).await {
        return Some(image);
    }
    let alternatives = fallback_urls()
        .await
        .into_iter()
        .filter(|url| !profile_urls.contains(url));
    first_usable_logo(alternatives, fetch).await
}

async fn first_usable_logo<F: Future<Output = Option<(String, Vec<u8>)>>>(
    urls: impl IntoIterator<Item = String>,
    mut fetch: impl FnMut(String) -> F,
) -> Option<(String, Vec<u8>)> {
    for url in urls {
        if let Some(image) = fetch(url).await
            && crate::catalogs::valid_raster_bytes(&image.1, &image.0)
        {
            return Some(image);
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    fn stats(context: StatsContext) -> PlayerStats {
        PlayerStats {
            context,
            tournament_name: "Tournament".into(),
            placements: vec![],
            run: vec![],
            run_scope: "tournament",
            run_complete: true,
            placements_error: None,
            run_error: None,
        }
    }

    #[tokio::test]
    async fn looks_up_alternatives_only_when_the_profile_logo_is_unusable_or_missing() {
        for (profile, usable, expected) in [
            (Some("profile"), true, vec!["profile"]),
            (Some("profile"), false, vec!["profile", "lookup", "banner"]),
            (None, false, vec!["lookup", "banner"]),
        ] {
            let attempted = std::cell::RefCell::new(vec![]);
            let image = load_tournament_logo(
                profile.map(str::to_owned).into_iter().collect(),
                || {
                    attempted.borrow_mut().push("lookup".into());
                    std::future::ready(vec!["banner".into()])
                },
                |url| {
                    let bytes = if url == "profile" && !usable {
                        b"not a PNG".to_vec()
                    } else {
                        b"\x89PNG\r\n\x1a\n".to_vec()
                    };
                    attempted.borrow_mut().push(url);
                    std::future::ready(Some(("image/png".into(), bytes)))
                },
            )
            .await;
            assert_eq!(attempted.into_inner(), expected);
            assert_eq!(image.unwrap().1, b"\x89PNG\r\n\x1a\n");
        }
    }

    #[test]
    fn only_reuses_complete_metadata_from_the_matching_event() {
        let cache = StatsCache::default();
        let event = json!({"id": 12, "videogame": {"id": 34}, "tournament": {"id": 56, "name": "League"}});
        cache.remember_event(Some(&event));
        assert_eq!(cache.event("12"), Some(event));
        cache.remember_event(Some(&json!({"id": 13, "tournament": {"name": "Other"}})));
        assert!(cache.event("13").is_none());
        cache.invalidate();
        assert!(cache.event("12").is_none());
    }

    #[tokio::test]
    async fn shares_lookups_and_rejects_pre_report_results() {
        let cache = StatsCache::default();
        let context = StatsContext {
            event_id: Some("1".into()),
            game_id: "2".into(),
            player_id: Some("3".into()),
            entrant_id: "4".into(),
        };
        let calls = AtomicUsize::new(0);
        let fetch = || {
            calls.fetch_add(1, Ordering::Relaxed);
            let context = context.clone();
            async move {
                tokio::task::yield_now().await;
                Ok(stats(context))
            }
            .boxed()
            .shared()
        };
        let (one, two) = tokio::join!(
            cache.load_with(context.clone(), None, fetch),
            cache.load_with(context.clone(), None, fetch)
        );
        assert!(one.is_ok() && two.is_ok());
        assert_eq!(calls.load(Ordering::Relaxed), 1);
        cache.load_with(context.clone(), None, fetch).await.unwrap();
        assert_eq!(calls.load(Ordering::Relaxed), 1);
        cache.invalidate();
        let (release, wait) = tokio::sync::oneshot::channel();
        let request_context = context.clone();
        let pending = cache.load_with(context, None, || {
            async move {
                wait.await.unwrap();
                Ok(stats(request_context))
            }
            .boxed()
            .shared()
        });
        let invalidation = async {
            tokio::task::yield_now().await;
            cache.invalidate();
            release.send(()).unwrap();
        };
        let (result, _) = tokio::join!(pending, invalidation);
        assert_eq!(result.err().unwrap().code, "stats-changed");
    }

    #[tokio::test]
    async fn retries_once_when_a_report_invalidates_a_lookup() {
        let cache = StatsCache::default();
        let context = StatsContext {
            event_id: Some("1".into()),
            game_id: "2".into(),
            player_id: Some("3".into()),
            entrant_id: "4".into(),
        };
        let calls = AtomicUsize::new(0);
        let (release, wait) = tokio::sync::oneshot::channel();
        let mut wait_for_invalidation = Some(wait);
        let load = cache.load_retrying(context.clone(), None, || {
            calls.fetch_add(1, Ordering::Relaxed);
            let snapshot = stats(context.clone());
            let wait = wait_for_invalidation.take();
            async move {
                if let Some(wait) = wait {
                    wait.await.unwrap();
                }
                Ok(snapshot)
            }
            .boxed()
            .shared()
        });
        let invalidation = async {
            cache.invalidate();
            release.send(()).unwrap();
        };
        let second_load = cache.load_retrying(context.clone(), None, || {
            panic!("Both callers must share the initial and replacement lookups")
        });
        let (first, second, ()) = tokio::join!(biased; load, second_load, invalidation);
        assert!(first.is_ok() && second.is_ok());
        assert_eq!(calls.load(Ordering::Relaxed), 2);
    }
}

pub async fn logo(State(runtime): State<Arc<RuntimeState>>, Path(id): Path<String>) -> Response {
    match runtime.player_stats.image(&runtime, &id).await {
        Some((mime, bytes)) => secure_json(
            (
                [
                    (header::CONTENT_TYPE, mime),
                    (header::CACHE_CONTROL, "private, max-age=60".into()),
                ],
                Body::from(bytes),
            )
                .into_response(),
        ),
        None => secure_json(StatusCode::NOT_FOUND),
    }
}
