use std::{
    env,
    sync::{Arc, Mutex},
};

use axum::{
    extract::{Query, State},
    http::StatusCode,
    response::{Html, IntoResponse, Redirect},
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;
use glasswave_core::{merge_playlists, Playlist, SyncSnapshot};
use serde::{Deserialize, Serialize};

#[derive(Clone)]
struct AppState {
    playlists: Arc<Mutex<Vec<Playlist>>>,
    apple_dev_token: Option<String>,
    sc_client_id: Option<String>,
    public_base_url: String,
}

#[derive(Serialize)]
struct HealthResponse {
    status: &'static str,
    service: &'static str,
}

#[derive(Deserialize)]
struct OAuthCallbackQuery {
    code: Option<String>,
    error: Option<String>,
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: "glasswave-sync-server",
    })
}

/// Simple browser login page for Apple Music.
/// Opens Apple ID / MusicKit authorization and redirects back to `glasswave://auth/callback`.
async fn auth_apple(State(state): State<AppState>) -> impl IntoResponse {
    let Some(dev_token) = state.apple_dev_token else {
        return Html(
            r#"<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>GlassWave — Apple Music</title>
<style>body{background:#141416;color:#f5f5f7;font-family:-apple-system,sans-serif;display:grid;place-items:center;height:100vh;margin:0}
.card{max-width:420px;padding:28px;border-radius:16px;background:#232325;border:1px solid rgba(255,255,255,.1);text-align:center}
a{display:inline-block;margin-top:16px;padding:10px 20px;border-radius:8px;background:#fa2d48;color:#fff;text-decoration:none;font-weight:600}</style></head>
<body><div class="card"><h2>Вход в Apple Music</h2>
<p>Сервер ещё не настроен переменной <code>APPLE_MUSIC_DEVELOPER_TOKEN</code>.</p>
<a href="glasswave://auth/callback?provider=apple_music&status=pending">Вернуться в GlassWave</a>
</div></body></html>"#
                .to_string(),
        );
    };

    let html = format!(
        r#"<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>GlassWave — Apple Music</title>
<script src="https://js-cdn.music.apple.com/musickit/v3/musickit.js"></script>
<style>body{{background:#141416;color:#f5f5f7;font-family:-apple-system,sans-serif;display:grid;place-items:center;height:100vh;margin:0}}
.card{{max-width:400px;padding:28px;border-radius:16px;background:#232325;border:1px solid rgba(255,255,255,.1);text-align:center}}
button{{margin-top:16px;padding:10px 22px;border:none;border-radius:8px;background:#fa2d48;color:#fff;font-size:15px;font-weight:600;cursor:pointer}}</style></head>
<body><div class="card"><h2>Apple Music</h2><p id="msg">Нажмите кнопку, чтобы войти через Apple ID и вернуться в приложение.</p>
<button id="btn">Войти в Apple Music</button></div>
<script>
document.getElementById('btn').onclick = async () => {{
  try {{
    const music = await MusicKit.configure({{ developerToken: {token:?}, app: {{ name: 'GlassWave', build: '0.1.0' }} }});
    const userToken = await music.authorize();
    window.location.href = 'glasswave://auth/callback?provider=apple_music&status=connected&token=' + encodeURIComponent(userToken);
  }} catch (e) {{
    document.getElementById('msg').textContent = 'Ошибка: ' + (e.message || e);
  }}
}};
</script></body></html>"#,
        token = dev_token
    );
    Html(html)
}

/// Redirects user directly to SoundCloud OAuth login page.
async fn auth_soundcloud(State(state): State<AppState>) -> impl IntoResponse {
    let Some(client_id) = state.sc_client_id else {
        return Redirect::temporary("glasswave://auth/callback?provider=soundcloud&status=pending")
            .into_response();
    };

    let redirect_uri = format!("{}/auth/soundcloud/callback", state.public_base_url);
    let url = format!(
        "https://secure.soundcloud.com/authorize?client_id={}&redirect_uri={}&response_type=code",
        client_id, redirect_uri
    );
    Redirect::temporary(&url).into_response()
}

/// Receives SoundCloud OAuth redirect and bounces straight back into the GlassWave app.
async fn auth_soundcloud_callback(Query(q): Query<OAuthCallbackQuery>) -> impl IntoResponse {
    if let Some(err) = q.error {
        return Redirect::temporary(&format!(
            "glasswave://auth/callback?provider=soundcloud&status=error&error={err}"
        ));
    }
    let code = q.code.unwrap_or_default();
    Redirect::temporary(&format!(
        "glasswave://auth/callback?provider=soundcloud&status=connected&code={code}"
    ))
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
    let state = AppState {
        playlists: Arc::new(Mutex::new(Vec::new())),
        apple_dev_token: env::var("APPLE_MUSIC_DEVELOPER_TOKEN").ok(),
        sc_client_id: env::var("SOUNDCLOUD_CLIENT_ID").ok(),
        public_base_url: env::var("PUBLIC_BASE_URL")
            .unwrap_or_else(|_| "http://127.0.0.1:8787".into()),
    };

    let app = Router::new()
        .route("/health", get(health))
        .route("/auth/apple", get(auth_apple))
        .route("/auth/soundcloud", get(auth_soundcloud))
        .route("/auth/soundcloud/callback", get(auth_soundcloud_callback))
        .route("/sync/pull", get(pull_snapshot))
        .route("/sync/push", post(push_snapshot))
        .with_state(state);

    let addr = "0.0.0.0:8787";
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("bind sync server port 8787");
    println!("GlassWave sync & auth server listening on http://{addr}");
    axum::serve(listener, app).await.expect("serve sync server");
}
