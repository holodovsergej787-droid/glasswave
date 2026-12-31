import Foundation
import AVFoundation
import MusicKit

/// Switches playback safely between native Apple Music (MusicKit)
/// and authorized SoundCloud audio streams (AVPlayer).
@MainActor
final class HybridPlayerController: ObservableObject {
    @Published var currentTrack: TrackItem?
    @Published var isPlaying = false
    @Published var appleMusicAuthorized = false
    @Published var soundCloudAuthorized = false
    @Published var statusMessage: String?

    private let applePlayer = ApplicationMusicPlayer.shared
    private let soundCloudPlayer = AVPlayer()

    /// Checks whether the installed app bundle actually contains a provisioning profile
    /// with MusicKit capability hints. Calling `MusicAuthorization.request()` on an
    /// unsigned/sideloaded IPA without MusicKit entitlement crashes iOS with SIGABRT.
    var supportsNativeMusicKit: Bool {
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let data = try? Data(contentsOf: url),
              let content = String(data: data, encoding: .isoLatin1) else {
            return false
        }
        return content.contains("music-user-token") || content.contains("musickit")
    }

    func requestAppleMusicAccess() async {
        guard supportsNativeMusicKit else {
            statusMessage = "Эта сборка без подписи MusicKit (unsigned IPA). Для реального входа в Apple Music подпишите приложение с capability MusicKit. Пока включён демо-режим."
            return
        }

        let status = await MusicAuthorization.request()
        appleMusicAuthorized = (status == .authorized)
        statusMessage = appleMusicAuthorized
            ? "Apple Music подключён"
            : "Доступ к Apple Music не предоставлен"
    }

    func signInSoundCloudDemo() {
        soundCloudAuthorized = true
        statusMessage = "SoundCloud подключён (демо)"
    }

    func play(_ track: TrackItem) async {
        currentTrack = track

        switch track.provider {
        case .appleMusic:
            soundCloudPlayer.pause()
            if appleMusicAuthorized && supportsNativeMusicKit {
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
                        return
                    }
                } catch {
                    statusMessage = "Не удалось запустить трек Apple Music"
                }
            }
            // Preview toggle when running unsigned without DRM entitlement
            isPlaying = true

        case .soundCloud:
            applePlayer.pause()
            if let url = URL(string: track.streamRef), url.scheme == "https" {
                let item = AVPlayerItem(url: url)
                soundCloudPlayer.replaceCurrentItem(with: item)
                soundCloudPlayer.play()
            }
            isPlaying = true
        }
    }

    func togglePlayPause() {
        guard let currentTrack else { return }
        if isPlaying {
            switch currentTrack.provider {
            case .appleMusic:
                if appleMusicAuthorized { applePlayer.pause() }
            case .soundCloud:
                soundCloudPlayer.pause()
            }
            isPlaying = false
        } else {
            switch currentTrack.provider {
            case .appleMusic:
                if appleMusicAuthorized {
                    Task { try? await applePlayer.play() }
                }
            case .soundCloud:
                soundCloudPlayer.play()
            }
            isPlaying = true
        }
    }
}
