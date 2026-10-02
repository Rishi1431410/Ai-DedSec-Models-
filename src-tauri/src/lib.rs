// src-tauri/src/lib.rs
// DedSec AI Native Core Engine

use tauri::Manager;

#[tauri::command]
fn check_system_readiness() -> Result<String, String> {
    Ok("DedSec AI Native Core Runtime v1.0.0 Online".into())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_os::init())
        .invoke_handler(tauri::generate_handler![check_system_readiness])
        .setup(|app| {
            #[cfg(debug_assertions)]
            {
                let window = app.get_webview_window("main");
                if let Some(w) = window {
                    let _ = w.set_title("DedSec AI - Sovereign Operating System");
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running DedSec AI native application");
}
