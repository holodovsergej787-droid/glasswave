import SwiftUI

private let amRed = Color(red: 0.98, green: 0.14, blue: 0.24)
private let amBackground = Color(red: 0.078, green: 0.078, blue: 0.086)
private let amCard = Color.white.opacity(0.06)
private let scOrange = Color(red: 1.0, green: 0.33, blue: 0.0)

private let demoTracks: [TrackItem] = [
    TrackItem(id: "apple_music:am-1701", provider: .appleMusic, externalId: "am-1701", title: "Midnight Telemetry", artist: "Aurora Vale", album: "Glass Horizons", durationMs: 214000, accentColor: "#2563eb", streamRef: "musickit:catalog:am-1701"),
    TrackItem(id: "soundcloud:sc-9001", provider: .soundCloud, externalId: "sc-9001", title: "Subway Rain (Ambient Edit)", artist: "dj_mira", album: "SoundCloud", durationMs: 185000, accentColor: "#ea580c", streamRef: "soundcloud:track:sc-9001"),
    TrackItem(id: "apple_music:am-1703", provider: .appleMusic, externalId: "am-1703", title: "Afterglow Drive", artist: "Nora & The Echoes", album: "Coastal Tape", durationMs: 242000, accentColor: "#f43f5e", streamRef: "musickit:catalog:am-1703"),
    TrackItem(id: "soundcloud:sc-9002", provider: .soundCloud, externalId: "sc-9002", title: "Velvet Drift (Unreleased Flip)", artist: "koma.wav", album: "Late Night Bootlegs", durationMs: 201000, accentColor: "#c2410c", streamRef: "soundcloud:track:sc-9002")
]

private let demoPlaylists: [HybridPlaylist] = [
    HybridPlaylist(
        id: "pl-night-drive",
        name: "Ночной драйв",
        description: "Apple Music · SoundCloud",
        sourceAppleMusicId: "pl.u-123456",
        isHybrid: true,
        updatedAt: Date(),
        version: 3,
        items: demoTracks.enumerated().map { idx, t in
            PlaylistEntry(itemId: "i-\(idx)", position: idx, addedAt: Date(), track: t)
        }
    ),
    HybridPlaylist(
        id: "pl-focus",
        name: "Фокус",
        description: "Apple Music",
        sourceAppleMusicId: "pl.u-789012",
        isHybrid: false,
        updatedAt: Date(),
        version: 1,
        items: [PlaylistEntry(itemId: "i-f1", position: 0, addedAt: Date(), track: demoTracks[0])]
    )
]

private func coverGradient(for track: TrackItem) -> LinearGradient {
    let colors: [Color] = track.provider == .soundCloud
        ? [Color(red: 0.92, green: 0.35, blue: 0.05), Color(red: 1.0, green: 0.55, blue: 0.15)]
        : [Color(red: 0.25, green: 0.38, blue: 0.95), Color(red: 0.58, green: 0.25, blue: 0.90)]
    return LinearGradient(colors: colors, startPoint: .topLeading, endPoint: .bottomTrailing)
}

struct ContentView: View {
    @StateObject private var player = HybridPlayerController()
    @State private var playlists: [HybridPlaylist] = demoPlaylists
    @State private var selectedPlaylist: HybridPlaylist?
    @State private var showAccountSheet = false

    var body: some View {
        NavigationStack {
            ZStack(alignment: .bottom) {
                amBackground.ignoresSafeArea()

                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        HStack {
                            Text("Медиатека")
                                .font(.system(size: 32, weight: .bold))
                                .foregroundStyle(.white)
                            Spacer()
                            Button {
                                showAccountSheet = true
                            } label: {
                                Image(systemName: "person.crop.circle.fill")
                                    .font(.system(size: 28))
                                    .foregroundStyle(.white.opacity(0.85))
                            }
                        }
                        .padding(.horizontal)
                        .padding(.top, 8)

                        VStack(spacing: 1) {
                            ForEach(playlists) { playlist in
                                Button {
                                    selectedPlaylist = playlist
                                } label: {
                                    HStack(spacing: 14) {
                                        RoundedRectangle(cornerRadius: 8)
                                            .fill(playlist.items.first.map { coverGradient(for: $0.track) } ?? LinearGradient(colors: [.gray.opacity(0.3)], startPoint: .top, endPoint: .bottom))
                                            .frame(width: 52, height: 52)
                                            .overlay(
                                                Image(systemName: "music.note.list")
                                                    .foregroundStyle(.white.opacity(0.9))
                                            )

                                        VStack(alignment: .leading, spacing: 3) {
                                            Text(playlist.name)
                                                .font(.system(size: 16, weight: .semibold))
                                                .foregroundStyle(.white)
                                            Text(playlist.isHybrid ? "Apple Music · SoundCloud · \(playlist.items.count) трек." : "Apple Music · \(playlist.items.count) трек.")
                                                .font(.system(size: 13))
                                                .foregroundStyle(.white.opacity(0.55))
                                        }
                                        Spacer()
                                        Image(systemName: "chevron.right")
                                            .font(.caption.weight(.semibold))
                                            .foregroundStyle(.white.opacity(0.3))
                                    }
                                    .padding(.horizontal)
                                    .padding(.vertical, 10)
                                }
                                Divider()
                                    .background(.white.opacity(0.08))
                                    .padding(.leading, 82)
                            }
                        }

                        VStack(alignment: .leading, spacing: 12) {
                            Text("Недавно добавленные")
                                .font(.system(size: 20, weight: .bold))
                                .foregroundStyle(.white)
                                .padding(.horizontal)

                            LazyVGrid(columns: [GridItem(.flexible(), spacing: 14), GridItem(.flexible(), spacing: 14)], spacing: 16) {
                                ForEach(demoTracks) { track in
                                    Button {
                                        Task { await player.play(track) }
                                    } label: {
                                        VStack(alignment: .leading, spacing: 6) {
                                            RoundedRectangle(cornerRadius: 12)
                                                .fill(coverGradient(for: track))
                                                .aspectRatio(1, contentMode: .fit)
                                                .overlay(
                                                    Image(systemName: track.provider == .soundCloud ? "cloud.fill" : "music.note")
                                                        .font(.system(size: 32))
                                                        .foregroundStyle(.white.opacity(0.85))
                                                )
                                            Text(track.title)
                                                .font(.system(size: 14, weight: .medium))
                                                .foregroundStyle(.white)
                                                .lineLimit(1)
                                            HStack(spacing: 4) {
                                                if track.provider == .soundCloud {
                                                    Image(systemName: "cloud.fill")
                                                        .font(.system(size: 10))
                                                        .foregroundStyle(scOrange)
                                                }
                                                Text(track.artist)
                                                    .font(.system(size: 12))
                                                    .foregroundStyle(.white.opacity(0.55))
                                                    .lineLimit(1)
                                            }
                                        }
                                    }
                                }
                            }
                            .padding(.horizontal)
                        }
                    }
                    .padding(.bottom, 100)
                }

                if let track = player.currentTrack {
                    miniPlayer(track)
                        .padding(.horizontal, 12)
                        .padding(.bottom, 10)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(amBackground.ignoresSafeArea())
            .navigationDestination(item: $selectedPlaylist) { playlist in
                PlaylistDetailView(playlist: playlist, player: player)
            }
            .sheet(isPresented: $showAccountSheet) {
                AccountSheetView(player: player)
            }
        }
        .preferredColorScheme(.dark)
        .onAppear {
            if player.currentTrack == nil {
                player.currentTrack = demoTracks.first
            }
        }
        .onOpenURL { url in
            guard url.scheme == "glasswave",
                  let comps = URLComponents(url: url, resolvingAgainstBaseURL: false) else {
                return
            }
            let provider = comps.queryItems?.first(where: { $0.name == "provider" })?.value
            let status = comps.queryItems?.first(where: { $0.name == "status" })?.value
            if status == "connected" {
                if provider == "apple_music" {
                    player.appleMusicAuthorized = true
                    player.statusMessage = "Apple Music подключён"
                } else if provider == "soundcloud" {
                    player.soundCloudAuthorized = true
                    player.statusMessage = "SoundCloud подключён"
                }
            }
        }
    }

    private func miniPlayer(_ track: TrackItem) -> some View {
        HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 7)
                .fill(coverGradient(for: track))
                .frame(width: 40, height: 40)
                .overlay(
                    Image(systemName: track.provider == .soundCloud ? "cloud.fill" : "music.note")
                        .font(.system(size: 15))
                        .foregroundStyle(.white)
                )
            VStack(alignment: .leading, spacing: 1) {
                Text(track.title)
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(.white)
                    .lineLimit(1)
                Text(track.artist)
                    .font(.system(size: 12))
                    .foregroundStyle(.white.opacity(0.6))
                    .lineLimit(1)
            }
            Spacer()
            Button {
                player.togglePlayPause()
            } label: {
                Image(systemName: player.isPlaying ? "pause.fill" : "play.fill")
                    .font(.system(size: 19))
                    .foregroundStyle(.white)
                    .padding(8)
            }
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 16))
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(.white.opacity(0.12), lineWidth: 0.5)
        )
    }
}

private struct PlaylistDetailView: View {
    let playlist: HybridPlaylist
    @ObservedObject var player: HybridPlayerController

    var body: some View {
        ZStack {
            amBackground.ignoresSafeArea()
            ScrollView {
                VStack(spacing: 18) {
                    RoundedRectangle(cornerRadius: 16)
                        .fill(playlist.items.first.map { coverGradient(for: $0.track) } ?? LinearGradient(colors: [.gray.opacity(0.3)], startPoint: .top, endPoint: .bottom))
                        .frame(width: 210, height: 210)
                        .overlay(Image(systemName: "music.note.list").font(.system(size: 56)).foregroundStyle(.white.opacity(0.85)))
                        .shadow(color: .black.opacity(0.45), radius: 22, y: 12)

                    VStack(spacing: 4) {
                        Text(playlist.name)
                            .font(.system(size: 24, weight: .bold))
                            .foregroundStyle(.white)
                        Text(playlist.isHybrid ? "Apple Music · SoundCloud" : "Apple Music")
                            .font(.system(size: 15, weight: .medium))
                            .foregroundStyle(amRed)
                    }

                    Button {
                        if let first = playlist.items.first?.track {
                            Task { await player.play(first) }
                        }
                    } label: {
                        Label("Воспроизвести", systemImage: "play.fill")
                            .font(.system(size: 15, weight: .semibold))
                            .foregroundStyle(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(amRed, in: RoundedRectangle(cornerRadius: 12))
                    }
                    .padding(.horizontal, 24)

                    VStack(spacing: 0) {
                        ForEach(playlist.items) { entry in
                            Button {
                                Task { await player.play(entry.track) }
                            } label: {
                                HStack(spacing: 12) {
                                    RoundedRectangle(cornerRadius: 6)
                                        .fill(coverGradient(for: entry.track))
                                        .frame(width: 44, height: 44)
                                    VStack(alignment: .leading, spacing: 2) {
                                        HStack(spacing: 5) {
                                            Text(entry.track.title)
                                                .font(.system(size: 15, weight: .medium))
                                                .foregroundStyle(player.currentTrack?.id == entry.track.id ? amRed : .white)
                                                .lineLimit(1)
                                            if entry.track.provider == .soundCloud {
                                                Image(systemName: "cloud.fill")
                                                    .font(.system(size: 11))
                                                    .foregroundStyle(scOrange)
                                            }
                                        }
                                        Text(entry.track.artist)
                                            .font(.system(size: 13))
                                            .foregroundStyle(.white.opacity(0.55))
                                            .lineLimit(1)
                                    }
                                    Spacer()
                                }
                                .padding(.horizontal)
                                .padding(.vertical, 8)
                            }
                            Divider()
                                .background(.white.opacity(0.07))
                                .padding(.leading, 72)
                        }
                    }
                }
                .padding(.top, 12)
                .padding(.bottom, 100)
            }
        }
        .navigationBarTitleDisplayMode(.inline)
    }
}

private struct AccountSheetView: View {
    @ObservedObject var player: HybridPlayerController
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ZStack {
                amBackground.ignoresSafeArea()
                VStack(spacing: 14) {
                    Link(destination: URL(string: "http://127.0.0.1:8787/auth/apple")!) {
                        HStack {
                            Image(systemName: "music.note")
                                .foregroundStyle(amRed)
                            Text("Войти в Apple Music через сайт")
                                .foregroundStyle(.white)
                            Spacer()
                            Text(player.appleMusicAuthorized ? "Подключён" : "Открыть")
                                .font(.caption)
                                .foregroundStyle(.white.opacity(0.55))
                        }
                        .padding()
                        .background(amCard, in: RoundedRectangle(cornerRadius: 14))
                    }

                    Link(destination: URL(string: "http://127.0.0.1:8787/auth/soundcloud")!) {
                        HStack {
                            Image(systemName: "cloud.fill")
                                .foregroundStyle(scOrange)
                            Text("Войти в SoundCloud через сайт")
                                .foregroundStyle(.white)
                            Spacer()
                            Text(player.soundCloudAuthorized ? "Подключён" : "Открыть")
                                .font(.caption)
                                .foregroundStyle(.white.opacity(0.55))
                        }
                        .padding()
                        .background(amCard, in: RoundedRectangle(cornerRadius: 14))
                    }

                    if let msg = player.statusMessage {
                        Text(msg)
                            .font(.footnote)
                            .foregroundStyle(.white.opacity(0.75))
                            .multilineTextAlignment(.center)
                            .padding(.top, 8)
                    }

                    Spacer()
                }
                .padding()
            }
            .navigationTitle("Аккаунты")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Готово") { dismiss() }
                }
            }
        }
        .preferredColorScheme(.dark)
    }
}

extension HybridPlaylist: Hashable {
    func hash(into hasher: inout Hasher) {
        hasher.combine(id)
    }
}
