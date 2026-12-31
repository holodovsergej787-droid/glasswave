use chrono::{DateTime, Utc};
use rusqlite::{params, Connection};
use thiserror::Error;
use uuid::Uuid;

use crate::models::{Playlist, PlaylistItem, Provider, Track};

#[derive(Debug, Error)]
pub enum StoreError {
    #[error("SQLite error: {0}")]
    Db(#[from] rusqlite::Error),
    #[error("Invalid provider value: {0}")]
    InvalidProvider(String),
    #[error("Playlist not found: {0}")]
    PlaylistNotFound(String),
    #[error("Invalid timestamp: {0}")]
    InvalidTimestamp(String),
}

pub struct PlaylistStore {
    conn: Connection,
}

impl PlaylistStore {
    pub fn open(path: &str) -> Result<Self, StoreError> {
        let conn = Connection::open(path)?;
        let store = Self { conn };
        store.init()?;
        Ok(store)
    }

    pub fn open_in_memory() -> Result<Self, StoreError> {
        let conn = Connection::open_in_memory()?;
        let store = Self { conn };
        store.init()?;
        Ok(store)
    }

    fn init(&self) -> Result<(), StoreError> {
        self.conn.execute_batch(
            "
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS playlists (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                source_apple_music_id TEXT,
                is_hybrid INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                version INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS tracks (
                id TEXT PRIMARY KEY,
                provider TEXT NOT NULL,
                external_id TEXT NOT NULL,
                title TEXT NOT NULL,
                artist TEXT NOT NULL,
                album TEXT,
                duration_ms INTEGER NOT NULL,
                artwork_url TEXT,
                accent_color TEXT,
                stream_ref TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS playlist_items (
                item_id TEXT PRIMARY KEY,
                playlist_id TEXT NOT NULL,
                track_id TEXT NOT NULL,
                position INTEGER NOT NULL,
                added_at TEXT NOT NULL,
                FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
                FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
            );
            ",
        )?;
        Ok(())
    }

    pub fn create_playlist(
        &self,
        name: &str,
        description: Option<&str>,
        source_apple_music_id: Option<&str>,
    ) -> Result<Playlist, StoreError> {
        let id = Uuid::new_v4().to_string();
        let now = Utc::now();
        self.conn.execute(
            "INSERT INTO playlists (id, name, description, source_apple_music_id, is_hybrid, updated_at, version)
             VALUES (?1, ?2, ?3, ?4, 0, ?5, 1)",
            params![id, name, description, source_apple_music_id, now.to_rfc3339()],
        )?;
        Ok(Playlist {
            id,
            name: name.to_string(),
            description: description.map(ToOwned::to_owned),
            source_apple_music_id: source_apple_music_id.map(ToOwned::to_owned),
            is_hybrid: false,
            updated_at: now,
            version: 1,
            items: Vec::new(),
        })
    }

    pub fn upsert_track(&self, track: &Track) -> Result<(), StoreError> {
        self.conn.execute(
            "INSERT INTO tracks (id, provider, external_id, title, artist, album, duration_ms, artwork_url, accent_color, stream_ref)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
             ON CONFLICT(id) DO UPDATE SET
                title = excluded.title,
                artist = excluded.artist,
                album = excluded.album,
                duration_ms = excluded.duration_ms,
                artwork_url = excluded.artwork_url,
                accent_color = excluded.accent_color,
                stream_ref = excluded.stream_ref",
            params![
                track.id,
                track.provider.as_str(),
                track.external_id,
                track.title,
                track.artist,
                track.album,
                track.duration_ms as i64,
                track.artwork_url,
                track.accent_color,
                track.stream_ref
            ],
        )?;
        Ok(())
    }

    pub fn add_track_to_playlist(
        &self,
        playlist_id: &str,
        track: &Track,
    ) -> Result<Playlist, StoreError> {
        self.upsert_track(track)?;

        let next_pos: i64 = self.conn.query_row(
            "SELECT COALESCE(MAX(position) + 1, 0) FROM playlist_items WHERE playlist_id = ?1",
            params![playlist_id],
            |row| row.get(0),
        )?;

        let item_id = Uuid::new_v4().to_string();
        let now = Utc::now();
        self.conn.execute(
            "INSERT INTO playlist_items (item_id, playlist_id, track_id, position, added_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![item_id, playlist_id, track.id, next_pos, now.to_rfc3339()],
        )?;

        self.refresh_playlist_meta(playlist_id)?;
        self.get_playlist(playlist_id)
    }

    pub fn remove_item_from_playlist(
        &self,
        playlist_id: &str,
        item_id: &str,
    ) -> Result<Playlist, StoreError> {
        self.conn.execute(
            "DELETE FROM playlist_items WHERE playlist_id = ?1 AND item_id = ?2",
            params![playlist_id, item_id],
        )?;
        self.compact_positions(playlist_id)?;
        self.refresh_playlist_meta(playlist_id)?;
        self.get_playlist(playlist_id)
    }

    pub fn move_item(
        &self,
        playlist_id: &str,
        item_id: &str,
        new_position: usize,
    ) -> Result<Playlist, StoreError> {
        let mut stmt = self.conn.prepare(
            "SELECT item_id FROM playlist_items WHERE playlist_id = ?1 ORDER BY position ASC",
        )?;
        let mut ids: Vec<String> = stmt
            .query_map(params![playlist_id], |row| row.get(0))?
            .collect::<Result<_, _>>()?;

        if let Some(old_idx) = ids.iter().position(|id| id == item_id) {
            let moved = ids.remove(old_idx);
            let target = new_position.min(ids.len());
            ids.insert(target, moved);

            for (pos, id) in ids.iter().enumerate() {
                self.conn.execute(
                    "UPDATE playlist_items SET position = ?1 WHERE item_id = ?2",
                    params![pos as i64, id],
                )?;
            }
            self.refresh_playlist_meta(playlist_id)?;
        }

        self.get_playlist(playlist_id)
    }

    pub fn upsert_playlist_from_sync(&self, playlist: &Playlist) -> Result<(), StoreError> {
        let local_version: Option<i64> = self
            .conn
            .query_row(
                "SELECT version FROM playlists WHERE id = ?1",
                params![playlist.id],
                |row| row.get(0),
            )
            .ok();

        if let Some(v) = local_version {
            if (v as u64) >= playlist.version {
                return Ok(());
            }
        }

        self.conn.execute(
            "INSERT INTO playlists (id, name, description, source_apple_music_id, is_hybrid, updated_at, version)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
             ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                description = excluded.description,
                source_apple_music_id = excluded.source_apple_music_id,
                is_hybrid = excluded.is_hybrid,
                updated_at = excluded.updated_at,
                version = excluded.version",
            params![
                playlist.id,
                playlist.name,
                playlist.description,
                playlist.source_apple_music_id,
                playlist.is_hybrid as i64,
                playlist.updated_at.to_rfc3339(),
                playlist.version as i64
            ],
        )?;

        self.conn.execute(
            "DELETE FROM playlist_items WHERE playlist_id = ?1",
            params![playlist.id],
        )?;

        for item in &playlist.items {
            self.upsert_track(&item.track)?;
            self.conn.execute(
                "INSERT INTO playlist_items (item_id, playlist_id, track_id, position, added_at)
                 VALUES (?1, ?2, ?3, ?4, ?5)",
                params![
                    item.item_id,
                    playlist.id,
                    item.track.id,
                    item.position as i64,
                    item.added_at.to_rfc3339()
                ],
            )?;
        }

        Ok(())
    }

    pub fn list_playlists(&self) -> Result<Vec<Playlist>, StoreError> {
        let mut stmt = self
            .conn
            .prepare("SELECT id FROM playlists ORDER BY updated_at DESC")?;
        let ids: Vec<String> = stmt
            .query_map([], |row| row.get(0))?
            .collect::<Result<_, _>>()?;

        ids.into_iter().map(|id| self.get_playlist(&id)).collect()
    }

    pub fn get_playlist(&self, playlist_id: &str) -> Result<Playlist, StoreError> {
        let row = self.conn.query_row(
            "SELECT id, name, description, source_apple_music_id, is_hybrid, updated_at, version
             FROM playlists WHERE id = ?1",
            params![playlist_id],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    row.get::<_, Option<String>>(2)?,
                    row.get::<_, Option<String>>(3)?,
                    row.get::<_, i64>(4)? != 0,
                    row.get::<_, String>(5)?,
                    row.get::<_, i64>(6)? as u64,
                ))
            },
        );

        let (id, name, description, source_apple_music_id, is_hybrid, updated_at_str, version) =
            match row {
                Ok(v) => v,
                Err(rusqlite::Error::QueryReturnedNoRows) => {
                    return Err(StoreError::PlaylistNotFound(playlist_id.to_string()));
                }
                Err(e) => return Err(StoreError::Db(e)),
            };

        let updated_at = DateTime::parse_from_rfc3339(&updated_at_str)
            .map(|dt| dt.with_timezone(&Utc))
            .map_err(|_| StoreError::InvalidTimestamp(updated_at_str))?;

        let mut stmt = self.conn.prepare(
            "SELECT
                pi.item_id, pi.position, pi.added_at,
                t.id, t.provider, t.external_id, t.title, t.artist,
                t.album, t.duration_ms, t.artwork_url, t.accent_color, t.stream_ref
             FROM playlist_items pi
             JOIN tracks t ON t.id = pi.track_id
             WHERE pi.playlist_id = ?1
             ORDER BY pi.position ASC",
        )?;

        let items = stmt
            .query_map(params![playlist_id], |row| {
                let provider_str: String = row.get(4)?;
                let added_at_str: String = row.get(2)?;
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, i64>(1)? as usize,
                    added_at_str,
                    row.get::<_, String>(3)?,
                    provider_str,
                    row.get::<_, String>(5)?,
                    row.get::<_, String>(6)?,
                    row.get::<_, String>(7)?,
                    row.get::<_, Option<String>>(8)?,
                    row.get::<_, i64>(9)? as u64,
                    row.get::<_, Option<String>>(10)?,
                    row.get::<_, Option<String>>(11)?,
                    row.get::<_, String>(12)?,
                ))
            })?
            .collect::<Result<Vec<_>, _>>()?
            .into_iter()
            .map(
                |(
                    item_id,
                    position,
                    added_at_str,
                    track_id,
                    provider_str,
                    external_id,
                    title,
                    artist,
                    album,
                    duration_ms,
                    artwork_url,
                    accent_color,
                    stream_ref,
                )| {
                    let provider = Provider::from_str_lossy(&provider_str)
                        .ok_or_else(|| StoreError::InvalidProvider(provider_str.clone()))?;
                    let added_at = DateTime::parse_from_rfc3339(&added_at_str)
                        .map(|dt| dt.with_timezone(&Utc))
                        .map_err(|_| StoreError::InvalidTimestamp(added_at_str))?;

                    Ok(PlaylistItem {
                        item_id,
                        position,
                        added_at,
                        track: Track {
                            id: track_id,
                            provider,
                            external_id,
                            title,
                            artist,
                            album,
                            duration_ms,
                            artwork_url,
                            accent_color,
                            stream_ref,
                        },
                    })
                },
            )
            .collect::<Result<Vec<_>, StoreError>>()?;

        Ok(Playlist {
            id,
            name,
            description,
            source_apple_music_id,
            is_hybrid,
            updated_at,
            version,
            items,
        })
    }

    fn compact_positions(&self, playlist_id: &str) -> Result<(), StoreError> {
        let mut stmt = self.conn.prepare(
            "SELECT item_id FROM playlist_items WHERE playlist_id = ?1 ORDER BY position ASC",
        )?;
        let ids: Vec<String> = stmt
            .query_map(params![playlist_id], |row| row.get(0))?
            .collect::<Result<_, _>>()?;

        for (pos, id) in ids.iter().enumerate() {
            self.conn.execute(
                "UPDATE playlist_items SET position = ?1 WHERE item_id = ?2",
                params![pos as i64, id],
            )?;
        }
        Ok(())
    }

    fn refresh_playlist_meta(&self, playlist_id: &str) -> Result<(), StoreError> {
        let distinct_providers: i64 = self.conn.query_row(
            "SELECT COUNT(DISTINCT t.provider)
             FROM playlist_items pi
             JOIN tracks t ON t.id = pi.track_id
             WHERE pi.playlist_id = ?1",
            params![playlist_id],
            |row| row.get(0),
        )?;

        let is_hybrid = distinct_providers > 1;
        let now = Utc::now().to_rfc3339();
        self.conn.execute(
            "UPDATE playlists
             SET is_hybrid = ?1, updated_at = ?2, version = version + 1
             WHERE id = ?3",
            params![is_hybrid as i64, now, playlist_id],
        )?;
        Ok(())
    }
}
