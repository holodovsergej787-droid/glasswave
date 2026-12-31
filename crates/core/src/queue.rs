use crate::models::{PlaybackSnapshot, RepeatMode, Track};

/// Unified playback queue that seamlessly mixes Apple Music and SoundCloud tracks.
///
/// Actual audio decoding/DRM playback happens in platform adapters:
/// - Desktop: MusicKit JS (Apple Music) + HTMLAudio/HLS (SoundCloud)
/// - iOS: Native MusicKit `ApplicationMusicPlayer` + `AVPlayer`
#[derive(Debug, Clone)]
pub struct UnifiedQueue {
    items: Vec<Track>,
    current_index: Option<usize>,
    is_playing: bool,
    position_ms: u64,
    volume_percent: u8,
    shuffle: bool,
    repeat: RepeatMode,
}

impl Default for UnifiedQueue {
    fn default() -> Self {
        Self {
            items: Vec::new(),
            current_index: None,
            is_playing: false,
            position_ms: 0,
            volume_percent: 80,
            shuffle: false,
            repeat: RepeatMode::Off,
        }
    }
}

impl UnifiedQueue {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn load(&mut self, tracks: Vec<Track>, start_index: usize) -> Option<&Track> {
        self.items = tracks;
        if self.items.is_empty() {
            self.current_index = None;
            self.is_playing = false;
            self.position_ms = 0;
            return None;
        }
        let idx = start_index.min(self.items.len() - 1);
        self.current_index = Some(idx);
        self.position_ms = 0;
        self.is_playing = true;
        self.items.get(idx)
    }

    pub fn enqueue(&mut self, track: Track) {
        self.items.push(track);
        if self.current_index.is_none() {
            self.current_index = Some(0);
        }
    }

    pub fn enqueue_next(&mut self, track: Track) {
        match self.current_index {
            Some(idx) => {
                let insert_at = (idx + 1).min(self.items.len());
                self.items.insert(insert_at, track);
            }
            None => {
                self.items.push(track);
                self.current_index = Some(0);
            }
        }
    }

    pub fn remove_at(&mut self, index: usize) -> Option<Track> {
        if index >= self.items.len() {
            return None;
        }
        let removed = self.items.remove(index);
        if self.items.is_empty() {
            self.current_index = None;
            self.is_playing = false;
            self.position_ms = 0;
        } else if let Some(current) = self.current_index {
            if index < current {
                self.current_index = Some(current - 1);
            } else if index == current {
                self.current_index = Some(current.min(self.items.len() - 1));
                self.position_ms = 0;
            }
        }
        Some(removed)
    }

    pub fn current(&self) -> Option<&Track> {
        self.current_index.and_then(|idx| self.items.get(idx))
    }

    pub fn next(&mut self) -> Option<&Track> {
        if self.items.is_empty() {
            return None;
        }
        let next_idx = match (self.current_index, self.repeat) {
            (Some(idx), RepeatMode::One) => idx,
            (Some(idx), RepeatMode::All) => (idx + 1) % self.items.len(),
            (Some(idx), RepeatMode::Off) if idx + 1 < self.items.len() => idx + 1,
            (Some(_), RepeatMode::Off) => {
                self.is_playing = false;
                return None;
            }
            (None, _) => 0,
        };
        self.current_index = Some(next_idx);
        self.position_ms = 0;
        self.is_playing = true;
        self.items.get(next_idx)
    }

    pub fn previous(&mut self) -> Option<&Track> {
        if self.items.is_empty() {
            return None;
        }
        if self.position_ms > 3_000 {
            self.position_ms = 0;
            return self.current();
        }
        let prev_idx = match (self.current_index, self.repeat) {
            (Some(0), RepeatMode::All) => self.items.len() - 1,
            (Some(0), _) => 0,
            (Some(idx), _) => idx - 1,
            (None, _) => 0,
        };
        self.current_index = Some(prev_idx);
        self.position_ms = 0;
        self.is_playing = true;
        self.items.get(prev_idx)
    }

    pub fn set_playing(&mut self, playing: bool) {
        if self.current_index.is_some() {
            self.is_playing = playing;
        }
    }

    pub fn seek(&mut self, position_ms: u64) {
        if let Some(track) = self.current() {
            self.position_ms = position_ms.min(track.duration_ms);
        }
    }

    pub fn set_volume(&mut self, volume_percent: u8) {
        self.volume_percent = volume_percent.min(100);
    }

    pub fn toggle_shuffle(&mut self) -> bool {
        self.shuffle = !self.shuffle;
        self.shuffle
    }

    pub fn cycle_repeat(&mut self) -> RepeatMode {
        self.repeat = match self.repeat {
            RepeatMode::Off => RepeatMode::All,
            RepeatMode::All => RepeatMode::One,
            RepeatMode::One => RepeatMode::Off,
        };
        self.repeat
    }

    pub fn snapshot(&self) -> PlaybackSnapshot {
        PlaybackSnapshot {
            current_track: self.current().cloned(),
            is_playing: self.is_playing,
            position_ms: self.position_ms,
            volume_percent: self.volume_percent,
            shuffle: self.shuffle,
            repeat: self.repeat,
            queue: self.items.clone(),
            current_index: self.current_index,
        }
    }
}
