use crate::database::Database;
use rusqlite::{OptionalExtension, params};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, BTreeSet};

pub(crate) const HEADER: &str = "x-jabs-eye-position";

#[derive(Clone, Copy, Deserialize)]
pub(crate) struct PixelEyePosition {
    x: f64,
    y: f64,
}

impl PixelEyePosition {
    pub(crate) fn normalize(self, width: u32, height: u32) -> Option<EyePosition> {
        let (width, height) = (f64::from(width), f64::from(height));
        if !(0.0..width).contains(&self.x) || !(0.0..height).contains(&self.y) {
            return None;
        }
        Some(EyePosition {
            x: self.x / width,
            y: self.y / height,
        })
    }
}

#[derive(Clone, Copy, Deserialize, Serialize)]
pub(crate) struct EyePosition {
    x: f64,
    y: f64,
}

impl EyePosition {
    pub(crate) fn header(self) -> String {
        format!("{},{}", self.x, self.y)
    }
}

pub(crate) fn save<'a>(
    database: &Database,
    positions: impl IntoIterator<Item = (&'a str, EyePosition)>,
) -> Result<usize, String> {
    let mut positions = positions.into_iter().peekable();
    if positions.peek().is_none() {
        return Ok(0);
    }
    let storage_error = |_| "Could not save character eye positions.".to_owned();
    let mut connection = database
        .connection
        .lock()
        .map_err(|_| "Local database is unavailable.")?;
    let transaction = connection.transaction().map_err(storage_error)?;
    let mut changed = 0;
    {
        let mut statement = transaction
            .prepare(
                "INSERT INTO artwork_eye_positions (sha256, x, y) VALUES (?1, ?2, ?3)
             ON CONFLICT(sha256) DO UPDATE SET x = excluded.x, y = excluded.y
             WHERE x != excluded.x OR y != excluded.y",
            )
            .map_err(storage_error)?;
        for (hash, point) in positions {
            changed += statement
                .execute(params![hash, point.x, point.y])
                .map_err(storage_error)?;
        }
    }
    transaction.commit().map_err(storage_error)?;
    Ok(changed)
}

pub(crate) fn record_imports<'a>(
    database: &Database,
    game: &str,
    files: impl IntoIterator<Item = (&'a str, &'a str)>,
) -> rusqlite::Result<()> {
    let mut files = files.into_iter().peekable();
    if files.peek().is_none() {
        return Ok(());
    }
    let mut connection = database
        .connection
        .lock()
        .map_err(|_| rusqlite::Error::InvalidQuery)?;
    let transaction = connection.transaction()?;
    {
        let mut insert = transaction.prepare(
            "INSERT OR IGNORE INTO jabs_imported_artwork (game_id, asset_id, sha256) VALUES (?1, ?2, ?3)",
        )?;
        for (asset_id, hash) in files {
            insert.execute(params![game, asset_id, hash])?;
        }
    }
    transaction.commit()
}

pub(crate) fn imported_files(
    database: &Database,
    game: &str,
) -> rusqlite::Result<BTreeMap<String, BTreeSet<String>>> {
    let connection = database
        .connection
        .lock()
        .map_err(|_| rusqlite::Error::InvalidQuery)?;
    let mut statement = connection
        .prepare("SELECT asset_id, sha256 FROM jabs_imported_artwork WHERE game_id = ?1")?;
    let rows = statement.query_map([game], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    })?;
    let mut files = BTreeMap::<_, BTreeSet<_>>::new();
    for row in rows {
        let (asset_id, hash) = row?;
        files.entry(asset_id).or_default().insert(hash);
    }
    Ok(files)
}

pub(crate) fn find(
    database: &Database,
    game: &str,
    asset_id: &str,
    bytes: &[u8],
) -> Option<EyePosition> {
    let hash = format!("{:x}", Sha256::digest(bytes));
    database
        .connection
        .lock()
        .ok()?
        .query_row(
            "SELECT positions.x, positions.y
             FROM artwork_eye_positions AS positions
             JOIN jabs_imported_artwork AS artwork USING (sha256)
             WHERE artwork.game_id = ?1 AND artwork.asset_id = ?2 AND artwork.sha256 = ?3",
            params![game, asset_id, hash],
            |row| {
                Ok(EyePosition {
                    x: row.get(0)?,
                    y: row.get(1)?,
                })
            },
        )
        .optional()
        .ok()
        .flatten()
}
