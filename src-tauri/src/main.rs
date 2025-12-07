// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use design_finder::{
    clear_index, get_index_stats, index_folder, load_db_from_disk, load_folders_from_disk,
    search_by_image, search_by_text, search_hybrid, AppState,
};

fn main() {
    // Initialize the CLIP model
    println!("Initializing CLIP model...");
    let model = fastembed::ImageEmbedding::try_new(fastembed::ImageInitOptions::new(
        fastembed::ImageEmbeddingModel::ClipVitB32,
    ))
    .expect("Failed to initialize CLIP model");
    println!("CLIP model initialized!");

    // Create application state
    let state = AppState::new(model);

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
            index_folder,
            search_by_text,
            search_by_image,
            search_hybrid,
            get_index_stats,
            clear_index,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
