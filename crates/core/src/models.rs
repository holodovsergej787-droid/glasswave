use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

/// Supported music streaming providers.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Provider {
    AppleMusic,
    SoundCloud,
}

impl Provider {
    pub fn as_str(&self) -> &'static str {
        match self {
            Provider::AppleMusic => "apple_music",
            Provider::SoundCloud => "soundcloud",
        }
    }

    pub fn from_str_lossy(value: &str) -> Option<Self> {
        match value {
            "apple_music" => Some(Provider::AppleMusic),
            "soundcloud" => Some(Provider::SoundCloud),
            _ => None,
        }
    }
}

/// Normalized track representation shared across Apple Music and SoundCloud.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Track {
    /// Local stable ID formatted as `<provider>:<external_id>`.
    pub id: String,
    pub provider: Provider,
    pub external_id: String,
    pub title: String,
    pub artist: String,
    pub album: Option<String>,
    pub duration_ms: u64,
    pub artwork_url: Option<String>,
    /// Optional dominant hex color for ambient glassmorphism glow.
    pub accent_color: Option<String>,
    /// Stream URI hint (MusicKit catalog ID for Apple Music, API stream ref for SoundCloud).
    pub stream_ref: String,
}

impl Track {
    pub fn make_id(provider: Provider, external_id: &str) -> String {
        format!("{}:{}", provider.as_str(), external_id)
    }
}

/// An entry inside a unified/hybrid playlist.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PlaylistItem {
    pub item_id: String,
    pub position: usize,
    pub added_at: DateTime<Utc>,
    pub track: Track,
}

/// A hybrid playlist that can freely mix Apple Music and SoundCloud tracks.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Playlist {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    /// If imported from an Apple Music playlist, stores the source playlist ID.
    pub source_apple_music_id: Option<String>,
    pub is_hybrid: bool,
    pub updated_at: DateTime<Utc>,
    pub version: u64,
    pub items: Vec<PlaylistItem>,
}

/// Connection/auth status for each provider.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ProviderAccount {
    pub provider: Provider,
    pub connected: bool,
    pub display_name: Option<String>,
    pub subscription_tier: Option<String>,
    pub ad_free: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RepeatMode {
    Off,
    All,
    One,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PlaybackSnapshot {
    pub current_track: Option<Track>,
    pub is_playing: bool,
    pub position_ms: u64,
    pub volume_percent: u8,
    pub shuffle: bool,
    pub repeat: RepeatMode,
    pub queue: Vec<Track>,
    pub current_index: Option<usize>,
}
