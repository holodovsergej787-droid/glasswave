import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Cloud,
  Compass,
  Disc3,
  Home,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  User,
  Volume2,
  X,
} from "lucide-react";
import { CATALOG, INITIAL_ACCOUNTS, INITIAL_PLAYLISTS } from "./data/seed";
import type { Playlist, Track } from "./types";

type ViewMode = "home" | "browse" | "playlist";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

function formatTotalMinutes(items: Playlist["items"]): string {
  const totalMs = items.reduce((sum, i) => sum + i.track.duration_ms, 0);
  return `${Math.max(1, Math.round(totalMs / 60000))} мин`;
}

export default function App() {
  const [playlists, setPlaylists] = useState<Playlist[]>(INITIAL_PLAYLISTS);
  const [view, setView] = useState<ViewMode>("playlist");
  const [activeId, setActiveId] = useState<string>(INITIAL_PLAYLISTS[0].id);
  const [query, setQuery] = useState("");
  const [currentTrack, setCurrentTrack] = useState<Track>(INITIAL_PLAYLISTS[0].items[0].track);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(48_000);
  const [volume, setVolume] = useState(80);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [syncMessage, setSyncMessage] = useState("Синхронизировано");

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
        (t.album ?? "").toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!isPlaying) return;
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

  function openPlaylist(id: string) {
    setActiveId(id);
    setView("playlist");
  }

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
  }

  function handleRemoveItem(itemId: string) {
    updatePlaylist(activePlaylist.id, (pl) => ({
      ...pl,
      items: pl.items
        .filter((i) => i.item_id !== itemId)
        .map((i, idx) => ({ ...i, position: idx })),
    }));
  }

  function handleCreatePlaylist() {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name: `Новый плейлист ${playlists.length + 1}`,
      description: "Apple Music и SoundCloud",
      is_hybrid: false,
      updated_at: new Date().toISOString(),
      version: 1,
      items: [],
    };
    setPlaylists((prev) => [...prev, newPl]);
    setActiveId(newPl.id);
    setView("playlist");
  }

  function playTrack(track: Track) {
    if (currentTrack.id === track.id) {
      setIsPlaying((p) => !p);
      return;
    }
    setCurrentTrack(track);
    setPositionMs(0);
    setIsPlaying(true);
  }

  function playRelative(offset: number) {
    const list = activePlaylist.items.length ? activePlaylist.items.map((i) => i.track) : CATALOG;
    const idx = list.findIndex((t) => t.id === currentTrack.id);
    const nextIdx =
      idx === -1 ? 0 : (idx + offset + list.length) % list.length;
    setCurrentTrack(list[nextIdx]);
    setPositionMs(0);
    setIsPlaying(true);
  }

  async function handleSync() {
    setSyncMessage("Синхронизация…");
    try {
      const res = await fetch("http://127.0.0.1:8787/sync/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_id: "desktop",
          synced_at: new Date().toISOString(),
          playlists,
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (Array.isArray(data.playlists)) setPlaylists(data.playlists);
      setSyncMessage("Синхронизировано");
    } catch {
      setSyncMessage("Локально (сервер недоступен)");
    }
  }

  const progressPct = Math.min(100, (positionMs / currentTrack.duration_ms) * 100);
  const mosaicCovers = activePlaylist.items.slice(0, 4).map((i) => i.track.accent_color);
  while (mosaicCovers.length < 4) {
    mosaicCovers.push("linear-gradient(135deg, #27272a, #18181b)");
  }

  return (
    <div className="am-shell">
      {/* Left Sidebar (macOS Apple Music 1:1) */}
      <aside className="am-sidebar">
        <div className="am-search-box">
          <Search size={14} color="rgba(255,255,255,0.5)" />
          <input
            placeholder="Поиск"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim()) setView("browse");
            }}
          />
        </div>

        <div className="am-sidebar-scroll">
          <nav className="am-nav-group">
            <button
              className={`am-nav-item ${view === "home" ? "active" : ""}`}
              onClick={() => setView("home")}
            >
              <Home size={16} />
              <span className="am-nav-label">Главная</span>
            </button>
            <button
              className={`am-nav-item ${view === "browse" ? "active" : ""}`}
              onClick={() => setView("browse")}
            >
              <Compass size={16} />
              <span className="am-nav-label">Обзор</span>
            </button>
          </nav>

          <div className="am-nav-group">
            <div className="am-nav-header">
              <span>Медиатека</span>
            </div>
            <button className="am-nav-item" onClick={() => setView("home")}>
              <Clock size={16} />
              <span className="am-nav-label">Недавно добавленные</span>
            </button>
            <button className="am-nav-item" onClick={() => setView("browse")}>
              <User size={16} />
              <span className="am-nav-label">Артисты</span>
            </button>
            <button className="am-nav-item" onClick={() => setView("browse")}>
              <Disc3 size={16} />
              <span className="am-nav-label">Альбомы</span>
            </button>
            <button className="am-nav-item" onClick={() => setView("browse")}>
              <Music size={16} />
              <span className="am-nav-label">Песни</span>
            </button>
          </div>

          <div className="am-nav-group">
            <div className="am-nav-header">
              <span>Плейлисты</span>
              <button className="am-nav-add" onClick={handleCreatePlaylist} title="Новый плейлист">
                <Plus size={14} />
              </button>
            </div>
            {playlists.map((pl) => (
              <button
                key={pl.id}
                className={`am-nav-item ${view === "playlist" && pl.id === activePlaylist.id ? "active" : ""}`}
                onClick={() => openPlaylist(pl.id)}
              >
                <div
                  className="am-pl-thumb-sm"
                  style={{
                    background:
                      pl.items[0]?.track.accent_color ?? "linear-gradient(135deg, #3f3f46, #27272a)",
                  }}
                >
                  <ListMusic size={12} />
                </div>
                <span className="am-nav-label">{pl.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="am-account-footer" onClick={() => setShowAccount(true)}>
          <div className="am-avatar">A</div>
          <div className="am-account-info">
            <div className="am-account-name">Аккаунты</div>
            <div className="am-account-sub">Apple Music · SoundCloud</div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="am-main">
        {/* Top Glass Transport Bar */}
        <header className="am-topbar">
          <div className="am-transport">
            <button
              className={`am-tbtn ${shuffle ? "active" : ""}`}
              onClick={() => setShuffle((s) => !s)}
              title="Перемешать"
            >
              <Shuffle size={15} />
            </button>
            <button className="am-tbtn" onClick={() => playRelative(-1)} title="Назад">
              <SkipBack size={16} fill="currentColor" />
            </button>
            <button
              className="am-tbtn"
              onClick={() => setIsPlaying((p) => !p)}
              title={isPlaying ? "Пауза" : "Воспроизвести"}
            >
              {isPlaying ? (
                <Pause size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" />
              )}
            </button>
            <button className="am-tbtn" onClick={() => playRelative(1)} title="Вперёд">
              <SkipForward size={16} fill="currentColor" />
            </button>
            <button
              className={`am-tbtn ${repeat ? "active" : ""}`}
              onClick={() => setRepeat((r) => !r)}
              title="Повтор"
            >
              <Repeat size={15} />
            </button>
          </div>

          <div className="am-lcd">
            <div className="am-lcd-art" style={{ background: currentTrack.accent_color }}>
              {currentTrack.provider === "soundcloud" ? <Cloud size={16} /> : <Music size={15} />}
            </div>
            <div className="am-lcd-body">
              <div className="am-lcd-title">{currentTrack.title}</div>
              <div className="am-lcd-sub">
                <span
                  className="am-source-dot"
                  style={{
                    background: currentTrack.provider === "soundcloud" ? "#ff5500" : "#fa243c",
                  }}
                />
                <span>
                  {currentTrack.artist} — {currentTrack.album ?? "Сингл"}
                </span>
              </div>
              <div className="am-lcd-progress">
                <div className="am-lcd-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </div>

          <div className="am-top-right">
            <div className="am-volume">
              <Volume2 size={15} />
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
              />
            </div>
            <button
              className={`am-tbtn ${showQueue ? "active" : ""}`}
              onClick={() => setShowQueue((q) => !q)}
              title="Очередь"
            >
              <ListMusic size={16} />
            </button>
          </div>
        </header>

        {/* Scrollable View */}
        <div className="am-scroll">
          {view === "playlist" && (
            <>
              <div
                className="am-playlist-backdrop"
                style={{
                  background:
                    activePlaylist.items[0]?.track.accent_color ??
                    "linear-gradient(135deg, #27272a, #141416)",
                }}
              />
              <div className="am-page">
                <section className="am-hero">
                  <div className="am-hero-art">
                    <div className="am-hero-mosaic">
                      {mosaicCovers.map((bg, i) => (
                        <div key={i} style={{ background: bg }} />
                      ))}
                    </div>
                  </div>
                  <div className="am-hero-meta">
                    <h1 className="am-hero-title">{activePlaylist.name}</h1>
                    <div className="am-hero-sub">
                      {activePlaylist.is_hybrid ? "Apple Music · SoundCloud" : "Apple Music"}
                    </div>
                    <div className="am-hero-desc">
                      {activePlaylist.items.length} трек. · {formatTotalMinutes(activePlaylist.items)}
                    </div>
                    <div className="am-hero-actions">
                      <button
                        className="am-btn-play"
                        onClick={() => {
                          if (activePlaylist.items[0]) playTrack(activePlaylist.items[0].track);
                        }}
                      >
                        <Play size={14} fill="currentColor" /> Воспроизвести
                      </button>
                      <button className="am-btn-ghost" onClick={() => setView("browse")}>
                        <Plus size={14} /> Добавить трек
                      </button>
                    </div>
                  </div>
                </section>

                <div className="am-table-header">
                  <div>Песня</div>
                  <div>Артист</div>
                  <div>Альбом</div>
                  <div style={{ textAlign: "right" }}>Время</div>
                </div>

                <div>
                  {activePlaylist.items.map((item) => {
                    const active = currentTrack.id === item.track.id;
                    return (
                      <div className={`am-row ${active ? "playing" : ""}`} key={item.item_id}>
                        <div className="am-row-song">
                          <button
                            className="am-row-art"
                            style={{ background: item.track.accent_color }}
                            onClick={() => playTrack(item.track)}
                          >
                            <div className="am-row-art-overlay">
                              {active && isPlaying ? (
                                <Pause size={15} fill="currentColor" />
                              ) : (
                                <Play size={15} fill="currentColor" />
                              )}
                            </div>
                          </button>
                          <div className="am-row-title-wrap">
                            <span className="am-row-title">{item.track.title}</span>
                            {item.track.provider === "soundcloud" && (
                              <Cloud
                                size={13}
                                className="am-sc-icon"
                                aria-label="SoundCloud"
                              />
                            )}
                          </div>
                        </div>
                        <div className="am-cell-muted">{item.track.artist}</div>
                        <div className="am-cell-muted">{item.track.album ?? "—"}</div>
                        <div className="am-cell-time">
                          <button
                            className="am-row-action"
                            onClick={() => handleRemoveItem(item.item_id)}
                            title="Убрать из плейлиста"
                          >
                            <Trash2 size={13} />
                          </button>
                          <span>{formatDuration(item.track.duration_ms)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {view === "home" && (
            <div className="am-page">
              <h2 className="am-section-title">Недавние плейлисты</h2>
              <div className="am-card-grid">
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    className="am-album-card"
                    onClick={() => openPlaylist(pl.id)}
                  >
                    <div className="am-album-cover">
                      <div className="am-hero-mosaic">
                        {[0, 1, 2, 3].map((i) => (
                          <div
                            key={i}
                            style={{
                              background:
                                pl.items[i]?.track.accent_color ??
                                "linear-gradient(135deg, #27272a, #18181b)",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="am-album-title">{pl.name}</div>
                    <div className="am-album-artist">
                      {pl.items.length} трек. · {pl.is_hybrid ? "Apple Music + SoundCloud" : "Apple Music"}
                    </div>
                  </button>
                ))}
              </div>

              <h2 className="am-section-title">Рекомендовано для вас</h2>
              <div className="am-card-grid">
                {CATALOG.map((track) => (
                  <button key={track.id} className="am-album-card" onClick={() => playTrack(track)}>
                    <div className="am-album-cover" style={{ background: track.accent_color }}>
                      {track.provider === "soundcloud" ? (
                        <Cloud size={38} color="rgba(255,255,255,0.85)" />
                      ) : (
                        <Music size={34} color="rgba(255,255,255,0.85)" />
                      )}
                    </div>
                    <div className="am-album-title">{track.title}</div>
                    <div className="am-album-artist">
                      {track.provider === "soundcloud" && (
                        <Cloud size={11} className="am-sc-icon" />
                      )}
                      {track.artist}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {view === "browse" && (
            <div className="am-page">
              <h2 className="am-section-title">
                {query.trim() ? `Результаты: «${query}»` : "Обзор · Apple Music и SoundCloud"}
              </h2>
              <div className="am-table-header">
                <div>Песня</div>
                <div>Артист</div>
                <div>Альбом</div>
                <div style={{ textAlign: "right" }}>В «{activePlaylist.name}»</div>
              </div>
              <div>
                {filteredCatalog.map((track) => {
                  const active = currentTrack.id === track.id;
                  return (
                    <div className={`am-row ${active ? "playing" : ""}`} key={track.id}>
                      <div className="am-row-song">
                        <button
                          className="am-row-art"
                          style={{ background: track.accent_color }}
                          onClick={() => playTrack(track)}
                        >
                          <div className="am-row-art-overlay">
                            {active && isPlaying ? (
                              <Pause size={15} fill="currentColor" />
                            ) : (
                              <Play size={15} fill="currentColor" />
                            )}
                          </div>
                        </button>
                        <div className="am-row-title-wrap">
                          <span className="am-row-title">{track.title}</span>
                          {track.provider === "soundcloud" && (
                            <Cloud size={13} className="am-sc-icon" />
                          )}
                        </div>
                      </div>
                      <div className="am-cell-muted">{track.artist}</div>
                      <div className="am-cell-muted">{track.album ?? "—"}</div>
                      <div className="am-cell-time">
                        <button
                          className="am-row-action"
                          style={{ opacity: 1 }}
                          onClick={() => handleAddTrack(track)}
                          title={`Добавить в «${activePlaylist.name}»`}
                        >
                          <Plus size={15} />
                        </button>
                        <span>{formatDuration(track.duration_ms)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Queue Drawer */}
        {showQueue && (
          <aside className="am-queue-drawer">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 13 }}>Далее в очереди</strong>
              <button className="am-tbtn" onClick={() => setShowQueue(false)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
              {activePlaylist.items.map((item) => (
                <div
                  key={item.item_id}
                  className="am-queue-item"
                  onClick={() => playTrack(item.track)}
                >
                  <div
                    className="am-row-art"
                    style={{ width: 34, height: 34, background: item.track.accent_color }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        color: currentTrack.id === item.track.id ? "#fa243c" : "#fff",
                      }}
                    >
                      {item.track.title}
                    </div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
                      {item.track.artist}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>

      {/* Minimal Accounts & Sync Modal */}
      {showAccount && (
        <div className="am-modal-backdrop" onClick={() => setShowAccount(false)}>
          <div className="am-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 15 }}>Сервисы и синхронизация</strong>
              <button className="am-tbtn" onClick={() => setShowAccount(false)}>
                <X size={16} />
              </button>
            </div>
            {INITIAL_ACCOUNTS.map((acc) => (
              <div className="am-modal-row" key={acc.provider}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {acc.provider === "apple_music" ? (
                    <Music size={17} color="#fa243c" />
                  ) : (
                    <Cloud size={17} color="#ff5500" />
                  )}
                  <span style={{ fontSize: 13.5, fontWeight: 500 }}>{acc.display_name}</span>
                </div>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.55)" }}>
                  {acc.subscription_tier}
                </span>
              </div>
            ))}
            <button
              className="am-btn-ghost"
              style={{ justifyContent: "center" }}
              onClick={handleSync}
            >
              <RefreshCw size={14} /> {syncMessage}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
