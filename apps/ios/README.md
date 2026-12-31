# GlassWave iOS (SwiftUI + MusicKit + Rust Core)

Нативное iOS-приложение с эффектом матового стекла (`.ultraThinMaterial` / Liquid Glass), нативным `MusicKit` для Apple Music и `AVPlayer` для авторизованных потоков SoundCloud.

## Требования
- macOS с Xcode 16+
- Аккаунт **Apple Developer (\$99/год)** для включения capability **MusicKit** и установки на iPhone (TestFlight / AltStore / Xcode)

## Подключение Rust-ядра (`crates/core`)
```bash
# На macOS
rustup target add aarch64-apple-ios aarch64-apple-ios-sim
cargo build -p glasswave-core --release --target aarch64-apple-ios
cargo build -p glasswave-core --release --target aarch64-apple-ios-sim
```
Далее соберите `GlassWaveCore.xcframework` через `xcodebuild -create-xcframework` (или `uniffi-bindgen`) и подключите его к Xcode-проекту вместе с файлами из `Sources/`.

## Структура
- `Sources/GlassWaveApp.swift` — точка входа
- `Sources/Models.swift` — модели, синхронные с `crates/core/src/models.rs`
- `Sources/HybridPlayerController.swift` — единый плеер (`MusicKit` + `AVPlayer`)
- `Sources/SyncClient.swift` — синхронизация плейлистов с `glasswave-sync-server`
- `Sources/ContentView.swift` — стеклянный UI со смешанными плейлистами
