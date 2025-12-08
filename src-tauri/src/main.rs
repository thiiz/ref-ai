// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use design_finder::{load_db_from_disk, load_folders_from_disk, AppState};

fn main() {
    // Initialize the CLIP model
    println!("Initializing CLIP image model...");
    let model = fastembed::ImageEmbedding::try_new(fastembed::ImageInitOptions::new(
        fastembed::ImageEmbeddingModel::ClipVitB32,
    ))
    .expect("Failed to initialize CLIP image model");
    println!("CLIP image model initialized!");

    // Initialize the CLIP text model
    println!("Initializing CLIP text model...");
    let text_model = fastembed::TextEmbedding::try_new(fastembed::InitOptions::new(
        fastembed::EmbeddingModel::ClipVitB32,
    ))
    .expect("Failed to initialize CLIP text model");
    println!("CLIP text model initialized!");

    // Create application state
    let state = AppState::new(model, text_model);

    // Load existing database from disk
    if let Some(records) = load_db_from_disk() {
        println!("Loaded {} images from disk index", records.len());
        state.load_records(records);
    }

    // Load indexed folders
    let folders = load_folders_from_disk();
    for folder in folders {
        state.add_indexed_folder(folder);
    }

    // Build and run the Tauri app
    tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(state)
        .invoke_handler(tauri::generate_handler![
            design_finder::index_folder,
            design_finder::search_by_text,
            design_finder::search_by_image,
            design_finder::search_hybrid,
            design_finder::get_index_stats,
            design_finder::clear_index,
            design_finder::remove_folder,
            design_finder::check_model_ready,
            design_finder::show_in_folder,
            design_finder::open_file,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
