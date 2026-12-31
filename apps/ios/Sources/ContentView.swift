import SwiftUI

struct ContentView: View {
    @StateObject private var player = HybridPlayerController()
    @State private var playlists: [HybridPlaylist] = []

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [
                    Color(red: 0.05, green: 0.08, blue: 0.16),
                    Color(red: 0.14, green: 0.09, blue: 0.22),
                    Color(red: 0.18, green: 0.09, blue: 0.05)
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            VStack(spacing: 16) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("GlassWave")
                            .font(.largeTitle.bold())
                            .foregroundStyle(.white)
                        Text("Apple Music × SoundCloud")
                            .font(.subheadline)
                            .foregroundStyle(.white.opacity(0.65))
                    }
                    Spacer()
                    Button("Войти") {
                        Task { await player.requestAppleMusicAccess() }
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(.ultraThinMaterial, in: Capsule())
                    .foregroundStyle(.white)
                }
                .padding(.horizontal)

                ScrollView {
                    VStack(spacing: 12) {
                        ForEach(playlists) { playlist in
                            VStack(alignment: .leading, spacing: 6) {
                                HStack {
                                    Text(playlist.name)
                                        .font(.headline)
                                        .foregroundStyle(.white)
                                    Spacer()
                                    if playlist.isHybrid {
                                        Text("Mix")
                                            .font(.caption2.bold())
                                            .padding(.horizontal, 8)
                                            .padding(.vertical, 3)
                                            .background(.white.opacity(0.18), in: Capsule())
                                            .foregroundStyle(.white)
                                    }
                                }
                                Text("\(playlist.items.count) треков · v\(playlist.version)")
                                    .font(.caption)
                                    .foregroundStyle(.white.opacity(0.65))
                            }
                            .padding()
                            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20))
                        }
                    }
                    .padding(.horizontal)
                }

                Spacer()

                if let track = player.currentTrack {
                    HStack(spacing: 12) {
                        Circle()
                            .fill(track.provider == .appleMusic ? Color.pink : Color.orange)
                            .frame(width: 40, height: 40)
                            .overlay(
                                Image(systemName: track.provider == .appleMusic ? "music.note" : "cloud.fill")
                                    .foregroundStyle(.white)
                            )
                        VStack(alignment: .leading) {
                            Text(track.title)
                                .font(.subheadline.bold())
                                .foregroundStyle(.white)
                            Text(track.artist)
                                .font(.caption)
                                .foregroundStyle(.white.opacity(0.65))
                        }
                        Spacer()
                        Button {
                            player.togglePlayPause()
                        } label: {
                            Image(systemName: player.isPlaying ? "pause.fill" : "play.fill")
                                .foregroundStyle(.white)
                                .padding(10)
                        }
                    }
                    .padding()
                    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 24))
                    .padding(.horizontal)
                    .padding(.bottom, 8)
                }
            }
        }
    }
}
