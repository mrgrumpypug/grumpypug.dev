#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{LogicalSize, Manager, PhysicalPosition, WebviewWindow};

#[tauri::command]
fn capture_annotation(app: tauri::AppHandle, enabled: bool) -> Result<(), String> {
    let canvas = app.get_webview_window("overlay-canvas").ok_or("Canvas unavailable")?;
    canvas.set_ignore_cursor_events(!enabled).map_err(|error| error.to_string())?;
    if enabled {
        if let Err(error) = canvas.set_focus() {
            let _ = canvas.set_ignore_cursor_events(true);
            return Err(error.to_string());
        }
    } else if let Some(hud) = app.get_webview_window("overlay-hud") {
        hud.set_focus().map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn compact_hud(window: WebviewWindow, compact: bool) -> Result<(), String> {
    if window.label() == "overlay-hud" {
        let (width, height) = if compact { (252, 112) } else { (336, 352) };
        window.set_size(LogicalSize::new(width, height)).map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn drag_hud(window: WebviewWindow) -> Result<(), String> {
    if window.label() == "overlay-hud" {
        window.start_dragging().map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn quit_overlay(app: tauri::AppHandle) {
    app.exit(0);
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![capture_annotation, compact_hud, drag_hud, quit_overlay])
        .setup(|app| {
            let canvas = app.get_webview_window("overlay-canvas").ok_or("Missing canvas")?;
            let hud = app.get_webview_window("overlay-hud").ok_or("Missing guide")?;
            if let Some(monitor) = canvas.primary_monitor()? {
                canvas.set_position(*monitor.position())?;
                canvas.set_size(*monitor.size())?;
                let hud_size = hud.outer_size()?;
                let margin = (24.0 * monitor.scale_factor()).round() as i32;
                let x = monitor.position().x + monitor.size().width as i32 - hud_size.width as i32 - margin;
                hud.set_position(PhysicalPosition::new(x.max(monitor.position().x), monitor.position().y + margin))?;
            }
            canvas.set_ignore_cursor_events(true)?;
            canvas.show()?;
            hud.show()?;
            hud.set_focus()?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "overlay-hud" && matches!(event, tauri::WindowEvent::Destroyed) {
                window.app_handle().exit(0);
            }
        })
        .run(tauri::generate_context!())
        .expect("Could not start grumpypug overlay");
}
