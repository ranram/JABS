use rusqlite::{Connection, OpenFlags, params_from_iter, types::Value};
use std::{collections::HashSet, path::Path};

use super::{Parts, Result};
use crate::database::Database;

const SETTINGS: &[&str] = &[
    "app_state",
    "broadcast_surfaces",
    "versus_character_defaults",
    "top_eight_character_framing",
];
const PLAYERS: &[&str] = &["players", "player_aliases", "player_games"];
const DATABASE: &[&str] = &[
    "match_history",
    "match_notes",
    "player_scoreboard_photos",
    "player_versus_media",
    "set_overrides",
    "recent_tournaments",
    "artwork_eye_positions",
    "jabs_imported_artwork",
];

pub(super) fn snapshot(database: &Database, path: &Path, parts: Parts) -> Result<()> {
    let path_text = path.to_str().ok_or("Invalid backup path.")?;
    {
        let connection = database
            .connection
            .lock()
            .map_err(|_| "The database is busy.")?;
        connection.execute("VACUUM INTO ?1", [path_text])?;
    }
    let copy = Connection::open(path)?;
    copy.execute_batch("PRAGMA foreign_keys = OFF; PRAGMA secure_delete = ON;")?;
    let mut tables = copy.prepare(
        "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
    )?;
    let names = tables
        .query_map([], |row| row.get::<_, String>(0))?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    drop(tables);
    let keep = selected_tables(parts, true);
    for name in names {
        if !keep.contains(&name.as_str()) {
            // SQLite table names can contain quotes.
            let name = name.replace('"', "\"\"");
            copy.execute_batch(&format!("DROP TABLE \"{name}\""))?;
        }
    }
    copy.execute_batch("VACUUM")?;
    Ok(())
}

fn selected_tables(parts: Parts, same_edition: bool) -> Vec<&'static str> {
    let mut tables = Vec::new();
    if parts.settings && same_edition {
        tables.extend_from_slice(SETTINGS);
    }
    if parts.database {
        tables.extend_from_slice(PLAYERS);
        if same_edition {
            tables.extend_from_slice(DATABASE);
        }
    }
    tables
}

fn open_backup(path: &Path) -> Result<Connection> {
    let source = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    source.execute_batch("PRAGMA trusted_schema = OFF; PRAGMA query_only = ON;")?;
    Ok(source)
}

pub(super) fn validate(path: &Path, parts: Parts, same_edition: bool) -> Result<()> {
    let source = open_backup(path)?;
    let integrity: String = source.query_row("PRAGMA quick_check(1)", [], |row| row.get(0))?;
    if integrity != "ok" {
        return Err("The SQLite copy in this backup is damaged.".into());
    }
    for table in selected_tables(parts, same_edition) {
        let ordinary: bool = source.query_row(
            "SELECT EXISTS (SELECT 1 FROM pragma_table_list WHERE name = ?1 AND type = 'table')",
            [table],
            |row| row.get(0),
        )?;
        if !ordinary && !matches!(table,"match_history"|"match_notes") {
            return Err("A database table required by this restore is missing.".into());
        }
    }
    Ok(())
}

pub(super) fn restore(
    database: &Database,
    path: &Path,
    parts: Parts,
    same_edition: bool,
    apply_assets: impl FnOnce() -> Result<()>,
) -> Result<()> {
    let tables = selected_tables(parts, same_edition);
    let source = open_backup(path)?;
    let mut connection = database
        .connection
        .lock()
        .map_err(|_| "The database is busy.")?;
    let transaction = connection.transaction()?;
    if same_edition {
        for table in tables.iter().rev() {
            transaction.execute(&format!("DELETE FROM {table}"), [])?;
        }
    }
    let mut imported = HashSet::new();
    for table in tables {
        // Older backups predate match history.
        if matches!(table,"match_history"|"match_notes") && !source.table_exists(None, table)? {
            continue;
        }
        let metadata = transaction.prepare(&format!("SELECT * FROM {table} LIMIT 0"))?;
        let columns = metadata
            .column_names()
            .map(|name| format!("\"{}\"", name.replace('"', "\"\"")))
            .collect::<Vec<_>>();
        let column_count = columns.len();
        let columns = columns.join(", ");
        let placeholders = vec!["?"; column_count].join(", ");
        let mut read = source.prepare(&format!("SELECT {columns} FROM {table}"))?;
        let insert = if same_edition {
            "INSERT"
        } else {
            "INSERT OR IGNORE"
        };
        let mut write = transaction.prepare(&format!(
            "{insert} INTO {table} ({columns}) VALUES ({placeholders})"
        ))?;
        let mut rows = read.query([])?;
        while let Some(row) = rows.next()? {
            let values = (0..column_count)
                .map(|index| row.get::<_, Value>(index))
                .collect::<rusqlite::Result<Vec<_>>>()?;
            if same_edition {
                write.execute(params_from_iter(values))?;
            } else {
                // Keep existing profiles and their defaults on cross-edition restores.
                let id: String = row.get(0)?;
                if table == "players" {
                    if write.execute(params_from_iter(values))? == 1 {
                        imported.insert(id);
                    }
                } else if imported.contains(&id) {
                    write.execute(params_from_iter(values))?;
                }
            }
        }
    }
    apply_assets()?;
    transaction.commit()?;
    Ok(())
}
