use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

use crate::models::Playlist;

/// Payload exchanged between PC, iPhone, and `glasswave-sync-server`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncSnapshot {
    pub device_id: String,
    pub synced_at: DateTime<Utc>,
    pub playlists: Vec<Playlist>,
}

/// Last-Write-Wins merge helper based on playlist `version` and `updated_at`.
pub fn merge_playlists(local: &[Playlist], remote: &[Playlist]) -> Vec<Playlist> {
    use std::collections::HashMap;

    let mut by_id: HashMap<&str, Playlist> = HashMap::new();
    for p in local {
        by_id.insert(p.id.as_str(), p.clone());
    }

    for r in remote {
        match by_id.get(r.id.as_str()) {
            Some(l) if l.version > r.version => continue,
            Some(l) if l.version == r.version && l.updated_at >= r.updated_at => continue,
            _ => {
                by_id.insert(r.id.as_str(), r.clone());
            }
        }
    }

    let mut merged: Vec<Playlist> = by_id.into_values().collect();
    merged.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    merged
}
