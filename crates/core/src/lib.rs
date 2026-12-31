pub mod models;
pub mod providers;
pub mod queue;
pub mod store;
pub mod sync;

pub use models::{PlaybackSnapshot, Playlist, PlaylistItem, Provider, ProviderAccount, RepeatMode, Track};
pub use providers::{sample_catalog, MusicProviderAdapter};
pub use queue::UnifiedQueue;
pub use store::{PlaylistStore, StoreError};
pub use sync::{merge_playlists, SyncSnapshot};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hybrid_playlist_marks_mixed_providers() {
        let store = PlaylistStore::open_in_memory().expect("in-memory sqlite");
        let catalog = sample_catalog();
        let am_track = catalog
            .iter()
            .find(|t| t.provider == Provider::AppleMusic)
            .unwrap();
        let sc_track = catalog
            .iter()
            .find(|t| t.provider == Provider::SoundCloud)
            .unwrap();

        let pl = store
            .create_playlist("Night Drive", Some("Imported from Apple Music"), Some("pl.u-123"))
            .unwrap();
        assert!(!pl.is_hybrid);

        let pl = store.add_track_to_playlist(&pl.id, am_track).unwrap();
        assert!(!pl.is_hybrid);
        assert_eq!(pl.items.len(), 1);

        let pl = store.add_track_to_playlist(&pl.id, sc_track).unwrap();
        assert!(pl.is_hybrid);
        assert_eq!(pl.items.len(), 2);
        assert_eq!(pl.items[0].position, 0);
        assert_eq!(pl.items[1].position, 1);

        // Move SoundCloud track to position 0
        let sc_item_id = pl.items[1].item_id.clone();
        let pl = store.move_item(&pl.id, &sc_item_id, 0).unwrap();
        assert_eq!(pl.items[0].track.provider, Provider::SoundCloud);
        assert_eq!(pl.items[1].track.provider, Provider::AppleMusic);
    }

    #[test]
    fn unified_queue_switches_across_providers() {
        let catalog = sample_catalog();
        let am = catalog[0].clone();
        let sc = catalog[3].clone();

        let mut queue = UnifiedQueue::new();
        queue.load(vec![am.clone(), sc.clone()], 0);
        assert_eq!(queue.current().unwrap().provider, Provider::AppleMusic);

        queue.next();
        assert_eq!(queue.current().unwrap().provider, Provider::SoundCloud);

        queue.seek(1_000);
        queue.previous();
        assert_eq!(queue.current().unwrap().id, am.id);
    }

    #[test]
    fn sync_merge_prefers_higher_version() {
        let store = PlaylistStore::open_in_memory().unwrap();
        let catalog = sample_catalog();
        let local_pl = store.create_playlist("Gym", None, None).unwrap();
        let mut remote_pl = local_pl.clone();
        remote_pl.version = local_pl.version + 2;
        remote_pl.name = "Gym + SoundCloud".into();
        let _ = store.add_track_to_playlist(&local_pl.id, &catalog[0]);

        let merged = merge_playlists(&[local_pl], &[remote_pl]);
        assert_eq!(merged.len(), 1);
        assert_eq!(merged[0].name, "Gym + SoundCloud");
    }
}
