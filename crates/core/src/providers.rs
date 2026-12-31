use crate::models::{Provider, ProviderAccount, Track};

/// Contract for Apple Music and SoundCloud integrations.
///
/// On desktop (Tauri) and iOS (SwiftUI), real auth tokens are injected by:
/// - Apple Music: MusicKit JS (desktop) / native `MusicKit` (iOS)
/// - SoundCloud: OAuth 2.1 Authorization Code + PKCE
pub trait MusicProviderAdapter {
    fn provider(&self) -> Provider;
    fn account_status(&self) -> ProviderAccount;
    fn search_tracks(&self, query: &str) -> Vec<Track>;
}

/// Seed demo tracks so the desktop and iOS apps are immediately testable without API keys.
pub fn sample_catalog() -> Vec<Track> {
    vec![
        Track {
            id: Track::make_id(Provider::AppleMusic, "am-1701"),
            provider: Provider::AppleMusic,
            external_id: "am-1701".into(),
            title: "Midnight Telemetry".into(),
            artist: "Aurora Vale".into(),
            album: Some("Glass Horizons".into()),
            duration_ms: 214_000,
            artwork_url: None,
            accent_color: Some("#4f8cff".into()),
            stream_ref: "musickit:catalog:am-1701".into(),
        },
        Track {
            id: Track::make_id(Provider::AppleMusic, "am-1702"),
            provider: Provider::AppleMusic,
            external_id: "am-1702".into(),
            title: "Silver Static".into(),
            artist: "Kairo Lin".into(),
            album: Some("Refraction".into()),
            duration_ms: 196_000,
            artwork_url: None,
            accent_color: Some("#7c5cff".into()),
            stream_ref: "musickit:catalog:am-1702".into(),
        },
        Track {
            id: Track::make_id(Provider::AppleMusic, "am-1703"),
            provider: Provider::AppleMusic,
            external_id: "am-1703".into(),
            title: "Afterglow Drive".into(),
            artist: "Nora & The Echoes".into(),
            album: Some("Coastal Tape".into()),
            duration_ms: 242_000,
            artwork_url: None,
            accent_color: Some("#ff5c8a".into()),
            stream_ref: "musickit:catalog:am-1703".into(),
        },
        Track {
            id: Track::make_id(Provider::SoundCloud, "sc-9001"),
            provider: Provider::SoundCloud,
            external_id: "sc-9001".into(),
            title: "Subway Rain (Ambient Edit)".into(),
            artist: "dj_mira".into(),
            album: Some("SoundCloud Exclusive".into()),
            duration_ms: 185_000,
            artwork_url: None,
            accent_color: Some("#ff7a18".into()),
            stream_ref: "soundcloud:track:sc-9001".into(),
        },
        Track {
            id: Track::make_id(Provider::SoundCloud, "sc-9002"),
            provider: Provider::SoundCloud,
            external_id: "sc-9002".into(),
            title: "Velvet Drift (Unreleased Flip)".into(),
            artist: "koma.wav".into(),
            album: Some("Late Night Bootlegs".into()),
            duration_ms: 201_000,
            artwork_url: None,
            accent_color: Some("#ff5500".into()),
            stream_ref: "soundcloud:track:sc-9002".into(),
        },
        Track {
            id: Track::make_id(Provider::SoundCloud, "sc-9003"),
            provider: Provider::SoundCloud,
            external_id: "sc-9003".into(),
            title: "Neon Fog 04".into(),
            artist: "seventyseven".into(),
            album: Some("Lo-Fi Sketches".into()),
            duration_ms: 168_000,
            artwork_url: None,
            accent_color: Some("#00d2a8".into()),
            stream_ref: "soundcloud:track:sc-9003".into(),
        },
    ]
}
