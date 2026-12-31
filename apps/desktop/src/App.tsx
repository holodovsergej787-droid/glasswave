import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  Disc3,
  Music2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Waves,
} from "lucide-react";
import { CATALOG, INITIAL_ACCOUNTS, INITIAL_PLAYLISTS } from "./data/seed";
import type { Playlist, Provider, Track } from "./types";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

function ProviderBadge({ provider }: { provider: Provider }) {
  return provider === "apple_music" ? (
    <span className="badge badge-apple">
      <Music2 size={10} /> Apple Music
    </span>
  ) : (
    <span className="badge badge-sc">
      <Cloud size={10} /> SoundCloud
    </span>
  );
}

export default function App() {
  const [playlists, setPlaylists] = useState<Playlist[]>(INITIAL_PLAYLISTS);
  const [activeId, setActiveId] = useState<string>(INITIAL_PLAYLISTS[0].id);
  const [query, setQuery] = useState("");
  const [accounts] = useState(INITIAL_ACCOUNTS);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(INITIAL_PLAYLISTS[0].items[0].track);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(42_000);
  const [syncText, setSyncText] = useState("Синхронизировано · ПК ↔ iPhone");

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activeId) ?? playlists[0],
    [playlists, activeId]
  );

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CATALOG;
    return CATALOG.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.provider.includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const timer = window.setInterval(() => {
      setPositionMs((prev) => {
        if (prev + 1000 >= currentTrack.duration_ms) {
          playRelative(1);
          return 0;
        }
        return prev + 1000;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, currentTrack, activePlaylist]);

  function updatePlaylist(playlistId: string, updater: (pl: Playlist) => Playlist) {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const next = updater(pl);
        const providers = new Set(next.items.map((item) => item.track.provider));
        return {
          ...next,
          is_hybrid: providers.size > 1,
          updated_at: new Date().toISOString(),
          version: pl.version + 1,
        };
      })
    );
  }

  function handleAddTrack(track: Track) {
    updatePlaylist(activePlaylist.id, (pl) => ({
      ...pl,
      items: [
        ...pl.items,
        {
          item_id: `item-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          position: pl.items.length,
          added_at: new Date().toISOString(),
          track,
        },
      ],
    }));
    setSyncText("Есть несинхронизированные изменения…");
  }

  function handleRemoveItem(itemId: string) {
    updatePlaylist(activePlaylist.id, (pl) => ({
      ...pl,
      items: pl.items
        .filter((i) => i.item_id !== itemId)
        .map((i, idx) => ({ ...i, position: idx })),
    }));
  }

  function handleMoveItem(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= activePlaylist.items.length) return;
    updatePlaylist(activePlaylist.id, (pl) => {
      const next = [...pl.items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...pl, items: next.map((i, idx) => ({ ...i, position: idx })) };
    });
  }

  function handleCreatePlaylist() {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name: `Микс #${playlists.length + 1}`,
      description: "Гибридный плейлист Apple Music + SoundCloud",
      is_hybrid: false,
      updated_at: new Date().toISOString(),
      version: 1,
      items: [],
    };
    setPlaylists((prev) => [newPl, ...prev]);
    setActiveId(newPl.id);
  }

  function playTrack(track: Track) {
    if (currentTrack?.id === track.id) {
      setIsPlaying((p) => !p);
      return;
    }
    setCurrentTrack(track);
    setPositionMs(0);
    setIsPlaying(true);
  }

  function playRelative(offset: number) {
    if (!activePlaylist.items.length) return;
    const idx = activePlaylist.items.findIndex((i) => i.track.id === currentTrack?.id);
    const nextIdx =
      idx === -1
        ? 0
        : (idx + offset + activePlaylist.items.length) % activePlaylist.items.length;
    setCurrentTrack(activePlaylist.items[nextIdx].track);
    setPositionMs(0);
    setIsPlaying(true);
  }

  async function handleSync() {
    setSyncText("Синхронизация с сервером…");
    try {
      const res = await fetch("http://127.0.0.1:8787/sync/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_id: "desktop-demo",
          synced_at: new Date().toISOString(),
          playlists,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data.playlists)) {
        setPlaylists(data.playlists);
      }
      setSyncText("Синхронизировано через sync-server");
    } catch {
      setSyncText("Офлайн-режим (локальное сохранение)");
    }
  }

  const progressPct = currentTrack
    ? Math.min(100, (positionMs / currentTrack.duration_ms) * 100)
    : 0;

  return (
    <div className="app-shell">
      <div
        className="ambient-orb"
        style={{ backgroundColor: currentTrack?.accent_color ?? "#4f8cff" }}
      />

      <div className="workspace">
        <aside className="glass-panel sidebar">
          <div className="brand">
            <div className="brand-mark">
              <Waves size={18} color="#fff" />
            </div>
            <div>
              <div className="brand-title">GlassWave</div>
              <div className="brand-sub">Apple Music × SoundCloud</div>
            </div>
          </div>

          <div className="section-label">
            <span>Плейлисты</span>
            <button
              className="icon-btn"
              title="Новый плейлист"
              onClick={handleCreatePlaylist}
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="playlist-list">
            {playlists.map((pl) => (
              <button
                key={pl.id}
                className={`playlist-nav-item ${pl.id === activePlaylist.id ? "active" : ""}`}
                onClick={() => setActiveId(pl.id)}
              >
                <div className="playlist-nav-row">
                  <span className="playlist-nav-name">{pl.name}</span>
                  {pl.is_hybrid && <span className="badge badge-hybrid">Mix</span>}
                </div>
                <span className="playlist-nav-meta">
                  {pl.items.length} трек. · v{pl.version}
                </span>
              </button>
            ))}
          </div>

          <div className="accounts-card">
            {accounts.map((acc) => (
              <div className="account-row" key={acc.provider}>
                <ProviderBadge provider={acc.provider} />
                <span style={{ color: acc.ad_free ? "#6ef2b8" : "#ffd166" }}>
                  {acc.ad_free ? "Без рекламы" : "Нужна подписка"}
                </span>
              </div>
            ))}
          </div>
        </aside>

        <main className="glass-panel main-panel">
          <div className="main-header">
            <div>
              <div className="playlist-title">
                {activePlaylist.name}
                {activePlaylist.is_hybrid && <span className="badge badge-hybrid">Гибридный</span>}
              </div>
              <div className="playlist-desc">
                {activePlaylist.description ?? "Смешивайте треки из обоих сервисов в одной очереди"}
              </div>
            </div>
            <div className="header-actions">
              <button className="pill-btn" onClick={handleSync}>
                <RefreshCw size={14} /> Синхронизировать
              </button>
              <button
                className="pill-btn primary"
                onClick={() => {
                  if (activePlaylist.items[0]) {
                    playTrack(activePlaylist.items[0].track);
                  }
                }}
              >
                <Play size={14} /> Слушать всё
              </button>
            </div>
          </div>

          <div className="search-bar">
            <Search size={15} color="rgba(255,255,255,0.55)" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти трек в Apple Music или SoundCloud и добавить в плейлист…"
            />
          </div>

          <div className="content-grid">
            <section className="list-card">
              <div className="list-card-header">
                <span>Треки в плейлисте ({activePlaylist.items.length})</span>
                <span>Единая очередь</span>
              </div>
              <div className="track-scroll">
                {activePlaylist.items.length === 0 ? (
                  <div style={{ padding: 20, color: "rgba(255,255,255,0.5)", fontSize: 13 }}>
                    Плейлист пока пуст — добавьте треки из каталога справа.
                  </div>
                ) : (
                  activePlaylist.items.map((item, idx) => {
                    const active = currentTrack?.id === item.track.id;
                    return (
                      <div className={`track-row ${active ? "playing" : ""}`} key={item.item_id}>
                        <button
                          className="cover-dot"
                          style={{ background: item.track.accent_color }}
                          onClick={() => playTrack(item.track)}
                          title="Воспроизвести"
                        >
                          {active && isPlaying ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                        <div className="track-meta">
                          <div className="track-title">{item.track.title}</div>
                          <div className="track-artist">{item.track.artist}</div>
                        </div>
                        <ProviderBadge provider={item.track.provider} />
                        <div className="track-actions">
                          <span className="duration">{formatDuration(item.track.duration_ms)}</span>
                          <button
                            className="icon-btn"
                            title="Выше"
                            onClick={() => handleMoveItem(idx, -1)}
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            className="icon-btn"
                            title="Ниже"
                            onClick={() => handleMoveItem(idx, 1)}
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            className="icon-btn"
                            title="Убрать"
                            onClick={() => handleRemoveItem(item.item_id)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            <section className="list-card">
              <div className="list-card-header">
                <span>Каталог (демо)</span>
                <span>Apple Music + SoundCloud</span>
              </div>
              <div className="track-scroll">
                {filteredCatalog.map((track) => (
                  <div className="track-row" key={track.id}>
                    <button
                      className="cover-dot"
                      style={{ background: track.accent_color }}
                      onClick={() => playTrack(track)}
                    >
                      <Disc3 size={15} />
                    </button>
                    <div className="track-meta">
                      <div className="track-title">{track.title}</div>
                      <div className="track-artist">{track.artist}</div>
                    </div>
                    <ProviderBadge provider={track.provider} />
                    <button
                      className="pill-btn"
                      style={{ padding: "5px 10px", fontSize: 11.5 }}
                      onClick={() => handleAddTrack(track)}
                    >
                      <Plus size={12} /> В плейлист
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </main>
      </div>

      <footer className="glass-panel player-bar">
        <div className="now-playing">
          {currentTrack && (
            <>
              <div
                className="cover-dot"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: currentTrack.accent_color,
                  cursor: "default",
                }}
              >
                {currentTrack.provider === "apple_music" ? (
                  <Music2 size={18} />
                ) : (
                  <Cloud size={18} />
                )}
              </div>
              <div className="track-meta">
                <div className="track-title">{currentTrack.title}</div>
                <div className="track-artist">
                  {currentTrack.artist} ·{" "}
                  {currentTrack.provider === "apple_music" ? "MusicKit JS" : "SoundCloud Stream"}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="player-controls">
          <div className="control-buttons">
            <button className="icon-btn" onClick={() => playRelative(-1)} title="Предыдущий">
              <SkipBack size={14} />
            </button>
            <button
              className="play-fab"
              onClick={() => setIsPlaying((p) => !p)}
              title={isPlaying ? "Пауза" : "Воспроизвести"}
            >
              {isPlaying ? <Pause size={17} /> : <Play size={17} style={{ marginLeft: 2 }} />}
            </button>
            <button className="icon-btn" onClick={() => playRelative(1)} title="Следующий">
              <SkipForward size={14} />
            </button>
          </div>
          <div className="progress-row">
            <span>{formatDuration(positionMs)}</span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <span>{currentTrack ? formatDuration(currentTrack.duration_ms) : "0:00"}</span>
          </div>
        </div>

        <div className="sync-status">
          <RefreshCw size={13} />
          <span>{syncText}</span>
        </div>
      </footer>
    </div>
  );
}
