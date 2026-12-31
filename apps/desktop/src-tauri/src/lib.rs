use glasswave_core::{sample_catalog, Track};

#[tauri::command]
fn get_demo_catalog() -> Vec<Track> {
    sample_catalog()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![get_demo_catalog])
        .run(tauri::generate_context!())
        .expect("error while running GlassWave");
}
