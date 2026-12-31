export type Provider = "apple_music" | "soundcloud";

export interface Track {
  id: string;
  provider: Provider;
  external_id: string;
  title: string;
  artist: string;
  album?: string;
  duration_ms: number;
  accent_color: string;
  stream_ref: string;
}

export interface PlaylistItem {
  item_id: string;
  position: number;
  added_at: string;
  track: Track;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  source_apple_music_id?: string;
  is_hybrid: boolean;
  updated_at: string;
  version: number;
  items: PlaylistItem[];
}

export interface ProviderAccount {
  provider: Provider;
  connected: boolean;
  display_name?: string;
  subscription_tier?: string;
  ad_free: boolean;
}
