import Foundation

/// Syncs hybrid playlists with `glasswave-sync-server` running on your PC or cloud host.
final class SyncClient {
    let baseURL: URL
    private let decoder: JSONDecoder = {
        let d = JSONDecoder()
        d.dateDecodingStrategy = .iso8601
        return d
    }()
    private let encoder: JSONEncoder = {
        let e = JSONEncoder()
        e.dateEncodingStrategy = .iso8601
        return e
    }()

    init(baseURL: URL) {
        self.baseURL = baseURL
    }

    func push(playlists: [HybridPlaylist], deviceId: String) async throws -> [HybridPlaylist] {
        var req = URLRequest(url: baseURL.appendingPathComponent("sync/push"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let payload = SyncSnapshotPayload(
            deviceId: deviceId,
            syncedAt: Date(),
            playlists: playlists
        )
        req.httpBody = try encoder.encode(payload)

        let (data, _) = try await URLSession.shared.data(for: req)
        let response = try decoder.decode(SyncSnapshotPayload.self, from: data)
        return response.playlists
    }
}
