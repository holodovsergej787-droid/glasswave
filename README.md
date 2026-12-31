# GlassWave

Единый музыкальный клиент, объединяющий **Apple Music** и **SoundCloud** в одном приложении с гибридными плейлистами, стеклянным интерфейсом и синхронизацией между ПК и iPhone.

## Архитектура (Вариант B: Rust Core + Native)

```
glasswave/
├── crates/
│   ├── core/          # Общее ядро на Rust (модели, очередь, SQLite, логика синка, адаптеры)
│   └── sync-server/   # Лёгкий self-hosted сервер синхронизации (Axum + JSON/SQLite)
└── apps/
    ├── desktop/       # ПК-клиент: Tauri 2.0 + React/TypeScript (стеклянный UI)
    └── ios/           # iPhone-клиент: нативный SwiftUI + MusicKit + мост к Rust Core (UniFFI)
```

## Почему именно так
- **Apple Music** требует DRM-плеер (`MusicKit` на iPhone, `MusicKit JS` на ПК), поэтому аудиопоток играет нативный движок, а не чистый Rust.
- **SoundCloud** играет через официальные авторизованные потоки (без рекламы при наличии подписки Go/Go+ на аккаунте пользователя).
- **Смешанные плейлисты** хранятся локально в SQLite (в `glasswave-core`) и синхронизируются между устройствами как список ссылок `{ provider, external_id, metadata, position }`.

## Быстрый старт

### 1. Проверка Rust-ядра и тестов
```powershell
cargo test -p glasswave-core
cargo run -p glasswave-sync-server
```

### 2. Десктоп-интерфейс (превью в браузере)
```powershell
cd apps/desktop
npm.cmd install
npm.cmd run dev
```

### 3. iPhone (на macOS с Xcode)
Инструкции по сборке `XCFramework` из `crates/core` и запуску SwiftUI-приложения находятся в [apps/ios/README.md](apps/ios/README.md).
