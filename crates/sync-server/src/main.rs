use std::sync::{Arc, Mutex};

use axum::{
    extract::State,
    http::StatusCode,
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;
use glasswave_core::{merge_playlists, Playlist, SyncSnapshot};
use serde::Serialize;

#[derive(Clone, Default)]
struct AppState {
    playlists: Arc<Mutex<Vec<Playlist>>>,
}

#[derive(Serialize)]
struct HealthResponse {
    status: &'static str,
    service: &'static str,
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: "glasswave-sync-server",
    })
}

async fn pull_snapshot(State(state): State<AppState>) -> Result<Json<SyncSnapshot>, StatusCode> {
    let playlists = state
        .playlists
        .lock()
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .clone();

    Ok(Json(SyncSnapshot {
        device_id: "server".into(),
        synced_at: Utc::now(),
        playlists,
    }))
}

async fn push_snapshot(
    State(state): State<AppState>,
    Json(payload): Json<SyncSnapshot>,
) -> Result<Json<SyncSnapshot>, StatusCode> {
    let mut guard = state
        .playlists
        .lock()
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let merged = merge_playlists(&guard, &payload.playlists);
    *guard = merged.clone();

    Ok(Json(SyncSnapshot {
        device_id: "server".into(),
        synced_at: Utc::now(),
        playlists: merged,
    }))
}

#[tokio::main]
async fn main() {
    let state = AppState::default();

    let app = Router::new()
        .route("/health", get(health))
        .route("/sync/pull", get(pull_snapshot))
        .route("/sync/push", post(push_snapshot))
        .with_state(state);

    let addr = "0.0.0.0:8787";
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("bind sync server port 8787");
    println!("GlassWave sync server listening on http://{addr}");
    axum::serve(listener, app).await.expect("serve sync server");
}
