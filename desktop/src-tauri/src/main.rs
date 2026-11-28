#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use tauri::{Manager, WebviewWindow};
fn reveal(main: &WebviewWindow) {
    if let Some(splash) = main.app_handle().get_webview_window("startup") {
        if splash.is_maximized().unwrap_or(false) { let _ = main.maximize(); }
        if main.show().is_ok() { let _ = main.set_focus(); let _ = splash.destroy(); }
    }
}
fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_secs(25));
                let ui = handle.clone();
                let _ = handle.run_on_main_thread(move || {
                    if let Some(main) = ui.get_webview_window("main") { reveal(&main); }
                });
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "startup" && matches!(event, tauri::WindowEvent::CloseRequested { .. }) { window.app_handle().exit(0); }
        })
        .on_page_load(|webview, payload| {
            if webview.label() == "main" && matches!(payload.event(), tauri::webview::PageLoadEvent::Finished) {
                let handle = webview.app_handle().clone();
                let ui = handle.clone();
                let _ = handle.run_on_main_thread(move || {
                    if let Some(main) = ui.get_webview_window("main") { reveal(&main); }
                });
            }
        })
        .run(tauri::generate_context!()).expect("Marks Tracker failed to start");
}
