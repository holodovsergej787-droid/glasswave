import Foundation

enum MusicProvider: String, Codable, Hashable {
    case appleMusic = "apple_music"
    case soundCloud = "soundcloud"
}

struct TrackItem: Identifiable, Codable, Equatable {
    let id: String
    let provider: MusicProvider
    let externalId: String
    let title: String
    let artist: String
    let album: String?
    let durationMs: UInt64
    let accentColor: String?
    let streamRef: String

    enum CodingKeys: String, CodingKey {
        case id, provider, title, artist, album
        case externalId = "external_id"
        case durationMs = "duration_ms"
        case accentColor = "accent_color"
        case streamRef = "stream_ref"
    }
}

struct PlaylistEntry: Identifiable, Codable, Equatable {
    var id: String { itemId }
    let itemId: String
    let position: Int
    let addedAt: Date
    let track: TrackItem

    enum CodingKeys: String, CodingKey {
        case position, track
        case itemId = "item_id"
        case addedAt = "added_at"
    }
}

struct HybridPlaylist: Identifiable, Codable, Equatable {
    let id: String
    var name: String
    var description: String?
    var sourceAppleMusicId: String?
    var isHybrid: Bool
    var updatedAt: Date
    var version: UInt64
    var items: [PlaylistEntry]

    enum CodingKeys: String, CodingKey {
        case id, name, description, version, items
        case sourceAppleMusicId = "source_apple_music_id"
        case isHybrid = "is_hybrid"
        case updatedAt = "updated_at"
    }
}

struct SyncSnapshotPayload: Codable {
    let deviceId: String
    let syncedAt: Date
    let playlists: [HybridPlaylist]

    enum CodingKeys: String, CodingKey {
        case playlists
        case deviceId = "device_id"
        case syncedAt = "synced_at"
    }
}
