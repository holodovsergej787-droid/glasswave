# Tauri 2.0 Integration (Desktop Wrapper)

Чтобы упаковать `apps/desktop` в нативное окно с прозрачностью / эффектом стекла (Mica / Acrylic на Windows, Vibrancy на macOS) и подключить `glasswave-core`:

1. Установите Tauri CLI:
   ```powershell
   npm.cmd install -D @tauri-apps/cli
   ```
2. Инициализируйте `src-tauri`:
   ```powershell
   npx tauri init
   ```
3. В `src-tauri/Cargo.toml` добавьте зависимость:
   ```toml
   glasswave-core = { path = "../../../crates/core" }
   ```
4. Подключите `MusicKit JS` (Apple Music) и OAuth-поток SoundCloud через Tauri commands — вся очередь и SQLite-хранилище уже готовы в `glasswave-core`.
