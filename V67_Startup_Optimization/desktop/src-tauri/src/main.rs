#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use tauri::{Manager, WebviewWindow, WebviewWindowBuilder};
use std::sync::atomic::{AtomicBool, Ordering};
static STARTED: AtomicBool = AtomicBool::new(false);
fn reveal(main: &WebviewWindow) {
    if let Some(splash) = main.app_handle().get_webview_window("startup") {
        if splash.is_maximized().unwrap_or(false) { let _ = main.maximize(); }
        if main.show().is_ok() { let _ = main.set_focus(); let _ = splash.destroy(); }
    }
}
fn start_main(handle: tauri::AppHandle) {
    if STARTED.swap(true, Ordering::SeqCst) { return; }
    let ui = handle.clone();
    let _ = handle.run_on_main_thread(move || {
        let config = ui.config().app.windows.iter().find(|w| w.label == "main");
        let result = config.ok_or_else(|| "Missing main window configuration".to_string())
            .and_then(|c| WebviewWindowBuilder::from_config(&ui, c).map_err(|e| e.to_string()))
            .and_then(|b| b.build().map_err(|e| e.to_string()));
        if result.is_err() {
            if let Some(splash) = ui.get_webview_window("startup") {
                let _ = splash.eval("document.querySelector('span').textContent='Unable to start. Close and reopen the app.';document.querySelector('.track').style.display='none';");
            }
            return;
        }
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_secs(25));
            let app = ui.clone();
            let _ = ui.run_on_main_thread(move || {
                if let Some(main) = app.get_webview_window("main") { reveal(&main); }
            });
        });
    });
}
fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_secs(3));
                start_main(handle);
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "startup" && matches!(event, tauri::WindowEvent::CloseRequested { .. }) { window.app_handle().exit(0); }
        })
        .on_page_load(|webview, payload| {
            if !matches!(payload.event(), tauri::webview::PageLoadEvent::Finished) { return; }
            if webview.label() == "startup" {
                let handle = webview.app_handle().clone();
                std::thread::spawn(move || {
                    // Allow the local splash a brief opportunity to paint before creating WebView #2.
                    std::thread::sleep(std::time::Duration::from_millis(100));
                    start_main(handle);
                });
            } else if webview.label() == "main" {
                let handle = webview.app_handle().clone();
                let ui = handle.clone();
                let _ = handle.run_on_main_thread(move || {
                    if let Some(main) = ui.get_webview_window("main") { reveal(&main); }
                });
            }
        })
        .run(tauri::generate_context!()).expect("Marks Tracker failed to start");
}
