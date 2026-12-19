// Only one background request per launch. Keep both snapshots immutable so
// existing readers can finish using the old catalog during a refresh.
use serde::{Deserialize, Serialize};
use std::{
    collections::{HashMap, HashSet},
    io::{Read, Write},
    path::Path,
    sync::{LazyLock, OnceLock},
    time::Duration,
};
use unicode_normalization::{UnicodeNormalization, char::is_combining_mark};

const URL: &str = "https://ranram.github.io/JABS/rosters/v1.json";
const LIMIT: usize = 256 * 1024;
static INITIAL: OnceLock<Catalog> = OnceLock::new();
static UPDATE: OnceLock<Catalog> = OnceLock::new();
static FINISHED: LazyLock<tokio::sync::watch::Sender<bool>> =
    LazyLock::new(|| tokio::sync::watch::channel(false).0);

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct Catalog {
    schema: u32,
    version: u64,
    pub rosters: HashMap<String, Vec<String>>,
    pub aliases: HashMap<String, HashMap<String, String>>,
}

pub(crate) fn normalize(value: &str) -> String {
    value
        .replace('&', " and ")
        .nfkd()
        .filter(|c| !is_combining_mark(*c) && c.is_alphanumeric())
        .flat_map(char::to_lowercase)
        .collect()
}

pub(crate) fn canonical(game: &str, raw: &str) -> Option<&'static str> {
    let catalog = current();
    let key = normalize(raw);
    let names = catalog.rosters.get(game)?;
    names
        .iter()
        .find(|name| normalize(name) == key)
        .or_else(|| catalog.aliases.get(game)?.get(&key))
        .map(String::as_str)
}

fn bundled() -> Catalog {
    Catalog {
        schema: 1,
        version: 0,
        rosters: serde_json::from_str(super::ROSTER_JSON).expect("bundled character rosters"),
        aliases: serde_json::from_str(super::ALIASES_JSON).expect("bundled character aliases"),
    }
}

pub(crate) fn current() -> &'static Catalog {
    UPDATE.get().unwrap_or_else(|| INITIAL.get_or_init(bundled))
}

pub(crate) async fn snapshot(wait: bool) -> &'static Catalog {
    if wait {
        let mut done = FINISHED.subscribe();
        let _ = tokio::time::timeout(Duration::from_secs(8), done.wait_for(|ready| *ready)).await;
    }
    current()
}

fn decode(bytes: &[u8], base: &Catalog) -> Option<Catalog> {
    if bytes.len() > LIMIT {
        return None;
    }
    let mut next: Catalog = serde_json::from_slice(bytes).ok()?;
    if next.schema != 1 || next.version <= base.version || next.version > 9_007_199_254_740_991 {
        return None;
    }
    // A newer app may support more games. Never turn a filename catalog into
    // a managed roster, or remove a canonical name used by a saved selection.
    next.rosters
        .retain(|game, _| base.rosters.contains_key(game));
    next.aliases
        .retain(|game, _| base.rosters.contains_key(game));
    for (game, existing) in &base.rosters {
        let names = next.rosters.get(game)?;
        let aliases = next.aliases.get(game)?;
        if names.len() > 512 || aliases.len() > 2048 || !existing.iter().all(|n| names.contains(n))
        {
            return None;
        }
        let mut keys = HashSet::new();
        for name in names {
            let key = normalize(name);
            if key.is_empty()
                || name.len() > 100
                || name.trim() != name
                || name.contains(['/', '\\'])
                || name.chars().any(char::is_control)
                || !keys.insert(key)
            {
                return None;
            }
        }
        for (alias, target) in aliases {
            if alias.is_empty()
                || alias.len() > 180
                || normalize(alias) != *alias
                || keys.contains(alias)
                || !names.contains(target)
            {
                return None;
            }
        }
    }
    Some(next)
}

async fn download() -> Option<Vec<u8>> {
    let client = reqwest::Client::builder()
        .https_only(true)
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(6))
        .build()
        .ok()?;
    let mut response = client.get(URL).send().await.ok()?;
    if response.status() != reqwest::StatusCode::OK
        || response.content_length().is_some_and(|n| n > LIMIT as u64)
    {
        return None;
    }
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await.ok()? {
        if chunk.len() > LIMIT - bytes.len() {
            return None;
        }
        bytes.extend_from_slice(&chunk);
    }
    Some(bytes)
}

fn persist(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let mut file =
        tempfile::NamedTempFile::new_in(path.parent().ok_or(std::io::ErrorKind::InvalidInput)?)?;
    file.write_all(bytes)?;
    file.as_file().sync_all()?;
    file.persist(path).map_err(|e| e.error)?;
    Ok(())
}

pub(crate) fn start(directory: &Path) {
    let path = directory.join("character-rosters-v1.json");
    INITIAL.get_or_init(|| {
        let base = bundled();
        let mut bytes = Vec::new();
        std::fs::File::open(&path)
            .ok()
            .and_then(|file| file.take((LIMIT + 1) as u64).read_to_end(&mut bytes).ok())
            .and_then(|_| decode(&bytes, &base))
            .unwrap_or(base)
    });
    tauri::async_runtime::spawn(async move {
        if let Some(bytes) = download().await {
            if let Some(next) = decode(&bytes, current()) {
                let _ = UPDATE.set(next);
                let _ = persist(&path, &bytes);
            }
        }
        FINISHED.send_replace(true);
    });
}
