import Foundation
import AVFoundation
import MusicKit

/// Switches playback seamlessly between native Apple Music (MusicKit)
/// and authorized SoundCloud audio streams (AVPlayer).
@MainActor
final class HybridPlayerController: ObservableObject {
    @Published var currentTrack: TrackItem?
    @Published var isPlaying = false
    @Published var appleMusicAuthorized = false
    @Published var soundCloudAuthorized = false

    private let applePlayer = ApplicationMusicPlayer.shared
    private let soundCloudPlayer = AVPlayer()

    func requestAppleMusicAccess() async {
        let status = await MusicAuthorization.request()
        appleMusicAuthorized = (status == .authorized)
    }

    func play(_ track: TrackItem) async {
        currentTrack = track

        switch track.provider {
        case .appleMusic:
            soundCloudPlayer.pause()
            do {
                let request = MusicCatalogResourceRequest<Song>(
                    matching: \.id,
                    equalTo: MusicItemID(track.externalId)
                )
                let response = try await request.response()
                if let song = response.items.first {
                    applePlayer.queue = [song]
                    try await applePlayer.play()
                    isPlaying = true
                }
            } catch {
                isPlaying = false
            }

        case .soundCloud:
            applePlayer.pause()
            // Replace with authorized stream URL resolved via SoundCloud OAuth session.
            guard let url = URL(string: track.streamRef), url.scheme == "https" else {
                isPlaying = false
                return
            }
            let item = AVPlayerItem(url: url)
            soundCloudPlayer.replaceCurrentItem(with: item)
            soundCloudPlayer.play()
            isPlaying = true
        }
    }

    func togglePlayPause() {
        guard let currentTrack else { return }
        if isPlaying {
            switch currentTrack.provider {
            case .appleMusic: applePlayer.pause()
            case .soundCloud: soundCloudPlayer.pause()
            }
            isPlaying = false
        } else {
            switch currentTrack.provider {
            case .appleMusic:
                Task { try? await applePlayer.play() }
            case .soundCloud:
                soundCloudPlayer.play()
            }
            isPlaying = true
        }
    }
}
