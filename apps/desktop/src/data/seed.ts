import type { Playlist, ProviderAccount, Track } from "../types";

function makeCoverArt(bg1: string, bg2: string, accent: string, title: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512' viewBox='0 0 512 512'>
    <defs>
      <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='${bg1}'/>
        <stop offset='100%' stop-color='${bg2}'/>
      </linearGradient>
      <radialGradient id='r' cx='72%' cy='28%' r='58%'>
        <stop offset='0%' stop-color='${accent}' stop-opacity='0.85'/>
        <stop offset='100%' stop-color='${accent}' stop-opacity='0'/>
      </radialGradient>
    </defs>
    <rect width='512' height='512' fill='url(%23g)'/>
    <rect width='512' height='512' fill='url(%23r)'/>
    <circle cx='256' cy='256' r='148' fill='none' stroke='rgba(255,255,255,0.16)' stroke-width='2'/>
    <circle cx='256' cy='256' r='96' fill='rgba(255,255,255,0.08)'/>
    <text x='36' y='468' fill='rgba(255,255,255,0.88)' font-family='-apple-system,SF Pro Display,Helvetica,sans-serif' font-size='34' font-weight='700' letter-spacing='-1'>${title}</text>
  </svg>`;
  return `url("data:image/svg+xml,${svg.replace(/\n\s*/g, "")}") center/cover no-repeat`;
}

export const CATALOG: Track[] = [
  {
    id: "apple_music:am-1701",
    provider: "apple_music",
    external_id: "am-1701",
    title: "Midnight Telemetry",
    artist: "Aurora Vale",
    album: "Glass Horizons",
    duration_ms: 214000,
    accent_color: makeCoverArt("#0f172a", "#1e3a8a", "#38bdf8", "HORIZONS"),
    stream_ref: "musickit:catalog:am-1701",
  },
  {
    id: "apple_music:am-1702",
    provider: "apple_music",
    external_id: "am-1702",
    title: "Silver Static",
    artist: "Kairo Lin",
    album: "Refraction",
    duration_ms: 196000,
    accent_color: makeCoverArt("#1e1b4b", "#581c87", "#c084fc", "REFRACT"),
    stream_ref: "musickit:catalog:am-1702",
  },
  {
    id: "apple_music:am-1703",
    provider: "apple_music",
    external_id: "am-1703",
    title: "Afterglow Drive",
    artist: "Nora & The Echoes",
    album: "Coastal Tape",
    duration_ms: 242000,
    accent_color: makeCoverArt("#4c0519", "#9f1239", "#fb7185", "AFTERGLOW"),
    stream_ref: "musickit:catalog:am-1703",
  },
  {
    id: "soundcloud:sc-9001",
    provider: "soundcloud",
    external_id: "sc-9001",
    title: "Subway Rain (Ambient Edit)",
    artist: "dj_mira",
    album: "SoundCloud",
    duration_ms: 185000,
    accent_color: makeCoverArt("#431407", "#9a3412", "#fb923c", "SUBWAY"),
    stream_ref: "soundcloud:track:sc-9001",
  },
  {
    id: "soundcloud:sc-9002",
    provider: "soundcloud",
    external_id: "sc-9002",
    title: "Velvet Drift (Unreleased Flip)",
    artist: "koma.wav",
    album: "Late Night Bootlegs",
    duration_ms: 201000,
    accent_color: makeCoverArt("#1c1917", "#c2410c", "#f97316", "VELVET"),
    stream_ref: "soundcloud:track:sc-9002",
  },
  {
    id: "soundcloud:sc-9003",
    provider: "soundcloud",
    external_id: "sc-9003",
    title: "Neon Fog 04",
    artist: "seventyseven",
    album: "Lo-Fi Sketches",
    duration_ms: 168000,
    accent_color: makeCoverArt("#042f2e", "#0f766e", "#2dd4bf", "NEON FOG"),
    stream_ref: "soundcloud:track:sc-9003",
  },
];

export const INITIAL_ACCOUNTS: ProviderAccount[] = [
  {
    provider: "apple_music",
    connected: false,
    display_name: "Apple Music",
    subscription_tier: "Не выполнен вход",
    ad_free: true,
  },
  {
    provider: "soundcloud",
    connected: false,
    display_name: "SoundCloud",
    subscription_tier: "Не выполнен вход",
    ad_free: true,
  },
];

export const INITIAL_PLAYLISTS: Playlist[] = [
  {
    id: "pl-night-drive",
    name: "Ночной драйв",
    description: "Треки из Apple Music и SoundCloud в одном плейлисте",
    source_apple_music_id: "pl.u-123456",
    is_hybrid: true,
    updated_at: new Date().toISOString(),
    version: 3,
    items: [
      { item_id: "i-1", position: 0, added_at: new Date().toISOString(), track: CATALOG[0] },
      { item_id: "i-2", position: 1, added_at: new Date().toISOString(), track: CATALOG[3] },
      { item_id: "i-3", position: 2, added_at: new Date().toISOString(), track: CATALOG[2] },
      { item_id: "i-4", position: 3, added_at: new Date().toISOString(), track: CATALOG[4] },
    ],
  },
  {
    id: "pl-focus",
    name: "Фокус",
    description: "Спокойная электроника и инструменталы",
    source_apple_music_id: "pl.u-789012",
    is_hybrid: false,
    updated_at: new Date().toISOString(),
    version: 1,
    items: [
      { item_id: "i-5", position: 0, added_at: new Date().toISOString(), track: CATALOG[1] },
      { item_id: "i-6", position: 1, added_at: new Date().toISOString(), track: CATALOG[5] },
    ],
  },
];
