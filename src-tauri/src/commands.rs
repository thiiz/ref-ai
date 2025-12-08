use crate::models::{ImageRecord, IndexProgress, IndexStats, SearchResult};
use crate::state::AppState;
use crate::utils::{
    calculate_cosine_similarity, generate_id, is_image_file, save_db_to_disk, save_folders_to_disk,
};
use rayon::prelude::*;
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager, State};
use walkdir::WalkDir;

/// Initialize AI models
#[tauri::command]
pub async fn initialize_models(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    // Check if already initialized
    {
        let model = state.model.lock().unwrap();
        let text_model = state.text_model.lock().unwrap();
        if model.is_some() && text_model.is_some() {
            return Ok(());
        }
    }

    let cache_dir = app.path().app_cache_dir().map_err(|e| e.to_string())?;
    if !cache_dir.exists() {
        std::fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;
    }
    let cache_path = cache_dir.to_string_lossy().to_string();

    let _ = app.emit("model-status", "Initializing Image Model (this may download files)...");
    
    // Initialize Image Model
    let cache_path_clone = cache_path.clone();
    let image_model = tauri::async_runtime::spawn_blocking(move || {
        fastembed::ImageEmbedding::try_new(
            fastembed::ImageInitOptions::new(fastembed::ImageEmbeddingModel::ClipVitB32)
                .with_cache_dir(cache_path_clone.into()),
        )
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
    .map_err(|e| format!("Failed to initialize image model: {}", e))?;

    {
        let mut model = state.model.lock().unwrap();
        *model = Some(image_model);
    }

    let _ = app.emit("model-status", "Initializing Text Model...");

    // Initialize Text Model
    let text_model = tauri::async_runtime::spawn_blocking(move || {
        fastembed::TextEmbedding::try_new(
            fastembed::InitOptions::new(fastembed::EmbeddingModel::ClipVitB32)
                .with_cache_dir(cache_path.into()),
        )
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
    .map_err(|e| format!("Failed to initialize text model: {}", e))?;

    {
        let mut model = state.text_model.lock().unwrap();
        *model = Some(text_model);
    }

    let _ = app.emit("model-status", "Ready");
    Ok(())
}

/// Index all images in a folder with parallel processing
#[tauri::command]
pub async fn index_folder(
    path: String,
    state: State<'_, AppState>,
    app: AppHandle,
) -> Result<usize, String> {
    let folder_path = Path::new(&path);

    if !folder_path.exists() || !folder_path.is_dir() {
        return Err(format!("Invalid folder path: {}", path));
    }

    // Collect all image files in parallel
    let image_files: Vec<_> = WalkDir::new(&path)
        .follow_links(true)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().is_file() && is_image_file(e.path()))
        .map(|e| e.path().to_string_lossy().to_string())
        .collect();

    let total = image_files.len();

    if total == 0 {
        return Ok(0);
    }

    // Emit initial progress
    let _ = app.emit(
        "index-progress",
        IndexProgress {
            current: 0,
            total,
            message: format!("Found {} images to index...", total),
        },
    );

    // Filter out already indexed files
    let new_files: Vec<_> = {
        let indexed_paths = state.indexed_paths.lock().unwrap();
        image_files
            .into_iter()
            .filter(|p| !indexed_paths.contains(p))
            .collect()
    };

    let new_count = new_files.len();

    if new_count == 0 {
        let _ = app.emit(
            "index-progress",
            IndexProgress {
                current: total,
                total,
                message: "All images already indexed!".to_string(),
            },
        );
        return Ok(0);
    }

    // Optimized batch size for better throughput
    let batch_size = 8;
    let processed = Arc::new(AtomicUsize::new(0));


    // Process batches
    for batch in new_files.chunks(batch_size) {
        let batch_paths: Vec<String> = batch.to_vec();

        // Generate embeddings for batch
        let embeddings = {
            let mut model_guard = state.model.lock().unwrap();
            let model = model_guard.as_mut().ok_or("Image model not initialized")?;
            match model.embed(batch_paths.clone(), None) {
                Ok(emb) => emb,
                Err(e) => {
                    eprintln!("Embedding error: {}", e);
                    continue;
                }
            }
        };

        // Create records in parallel
        let records: Vec<ImageRecord> = batch_paths
            .par_iter()
            .zip(embeddings.par_iter())
            .map(|(path, embedding)| ImageRecord {
                id: generate_id(path),
                path: path.clone(),
                embedding: embedding.clone(),
            })
            .collect();

        // Store results
        {
            let mut db = state.db.lock().unwrap();
            let mut indexed_paths = state.indexed_paths.lock().unwrap();

            for record in records {
                indexed_paths.insert(record.path.clone());
                db.push(record);
            }
        }

        let current = processed.fetch_add(batch.len(), Ordering::SeqCst) + batch.len();

        // Emit progress
        let _ = app.emit(
            "index-progress",
            IndexProgress {
                current,
                total: new_count,
                message: format!("Indexing: {}/{}", current, new_count),
            },
        );


    }

    // Final save to disk
    {
        let db = state.db.lock().unwrap();
        save_db_to_disk(&db)?;
    }

    // Add folder to indexed folders
    state.add_indexed_folder(path);
    let folders = state.get_indexed_folders();
    save_folders_to_disk(&folders)?;

    let final_count = processed.load(Ordering::SeqCst);

    // Final progress
    let _ = app.emit(
        "index-progress",
        IndexProgress {
            current: new_count,
            total: new_count,
            message: format!("Indexed {} new images!", final_count),
        },
    );

    Ok(final_count)
}

/// Search images by text query
#[tauri::command]
pub async fn search_by_text(
    query: String,
    limit: Option<usize>,
    folder_filter: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<SearchResult>, String> {
    let limit = limit.unwrap_or(50);

    if query.trim().is_empty() {
        return Ok(Vec::new());
    }

    // Generate text embedding
    let query_embedding = {
        let mut model_guard = state.text_model.lock().unwrap();
        let model = model_guard.as_mut().ok_or("Text model not initialized")?;
        model
            .embed(vec![query], None)
            .map_err(|e| format!("Failed to embed query: {}", e))?
            .pop()
            .ok_or("No embedding generated")?
    };

    // Search in database
    let results = search_by_embedding(&query_embedding, limit, folder_filter.as_ref(), &state);

    Ok(results)
}

/// Search images by another image (visual similarity)
#[tauri::command]
pub async fn search_by_image(
    image_path: String,
    limit: Option<usize>,
    folder_filter: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<SearchResult>, String> {
    let limit = limit.unwrap_or(50);

    let path = Path::new(&image_path);
    if !path.exists() {
        return Err(format!("Image not found: {}", image_path));
    }

    // Generate image embedding
    let query_embedding = {
        let mut model_guard = state.model.lock().unwrap();
        let model = model_guard.as_mut().ok_or("Image model not initialized")?;
        model
            .embed(vec![image_path], None)
            .map_err(|e| format!("Failed to embed image: {}", e))?
            .pop()
            .ok_or("No embedding generated")?
    };

    // Search in database
    let results = search_by_embedding(&query_embedding, limit, folder_filter.as_ref(), &state);

    Ok(results)
}

/// Hybrid search: combine text and image queries
#[tauri::command]
pub async fn search_hybrid(
    text: Option<String>,
    image_path: Option<String>,
    limit: Option<usize>,
    folder_filter: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<SearchResult>, String> {
    let limit = limit.unwrap_or(50);

    let mut embeddings: Vec<Vec<f32>> = Vec::new();

    // Generate text embedding if provided
    if let Some(ref query) = text {
        if !query.trim().is_empty() {
            let mut model_guard = state.text_model.lock().unwrap();
            if let Some(model) = model_guard.as_mut() {
                if let Ok(mut emb) = model.embed(vec![query.clone()], None) {
                    if let Some(e) = emb.pop() {
                        embeddings.push(e);
                    }
                }
            }
        }
    }

    // Generate image embedding if provided
    if let Some(ref path) = image_path {
        if Path::new(path).exists() {
            let mut model_guard = state.model.lock().unwrap();
            if let Some(model) = model_guard.as_mut() {
                if let Ok(mut emb) = model.embed(vec![path.clone()], None) {
                    if let Some(e) = emb.pop() {
                        embeddings.push(e);
                    }
                }
            }
        }
    }

    if embeddings.is_empty() {
        return Ok(Vec::new());
    }

    // Average the embeddings
    let dim = embeddings[0].len();
    let mut combined = vec![0.0f32; dim];

    for emb in &embeddings {
        for (i, val) in emb.iter().enumerate() {
            combined[i] += val;
        }
    }

    let count = embeddings.len() as f32;
    for val in &mut combined {
        *val /= count;
    }

    // Search with combined embedding
    let results = search_by_embedding(&combined, limit, folder_filter.as_ref(), &state);

    Ok(results)
}

/// Get index statistics
#[tauri::command]
pub async fn get_index_stats(state: State<'_, AppState>) -> Result<IndexStats, String> {
    let db = state.db.lock().unwrap();
    let folders = state.get_indexed_folders();

    Ok(IndexStats {
        total_images: db.len(),
        indexed_folders: folders,
    })
}

/// Clear the entire index
#[tauri::command]
pub async fn clear_index(state: State<'_, AppState>) -> Result<(), String> {
    {
        let mut db = state.db.lock().unwrap();
        let mut paths = state.indexed_paths.lock().unwrap();
        let mut folders = state.indexed_folders.lock().unwrap();

        db.clear();
        paths.clear();
        folders.clear();
    }

    // Remove files from disk
    let index_path = crate::utils::get_index_path();
    let folders_path = crate::utils::get_folders_path();

    if index_path.exists() {
        std::fs::remove_file(index_path).ok();
    }

    if folders_path.exists() {
        std::fs::remove_file(folders_path).ok();
    }

    Ok(())
}

/// Remove a specific folder from the index
#[tauri::command]
pub async fn remove_folder(path: String, state: State<'_, AppState>) -> Result<usize, String> {
    // Remove records from database
    let removed_count = state.remove_records_by_folder(&path);

    // Remove folder from indexed folders
    state.remove_indexed_folder(&path);

    // Save updated data to disk
    {
        let db = state.db.lock().unwrap();
        save_db_to_disk(&db)?;
    }

    let folders = state.get_indexed_folders();
    save_folders_to_disk(&folders)?;

    Ok(removed_count)
}

/// Check if the AI models are ready
#[tauri::command]
pub async fn check_model_ready(state: State<'_, AppState>) -> Result<bool, String> {
    let model = state.model.lock().unwrap();
    let text_model = state.text_model.lock().unwrap();
    Ok(model.is_some() && text_model.is_some())
}

/// Show file in the system file explorer
#[tauri::command]
pub async fn show_in_folder(path: String) -> Result<(), String> {
    let file_path = Path::new(&path);
    
    if !file_path.exists() {
        return Err(format!("File not found: {}", path));
    }

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .args(["/select,", &path])
            .spawn()
            .map_err(|e| format!("Failed to open explorer: {}", e))?;
    }

    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .args(["-R", &path])
            .spawn()
            .map_err(|e| format!("Failed to open Finder: {}", e))?;
    }

    #[cfg(target_os = "linux")]
    {
        // Try to get parent directory and open it
        if let Some(parent) = file_path.parent() {
            std::process::Command::new("xdg-open")
                .arg(parent)
                .spawn()
                .map_err(|e| format!("Failed to open file manager: {}", e))?;
        }
    }

    Ok(())
}

/// Open file with the default system application
#[tauri::command]
pub async fn open_file(path: String) -> Result<(), String> {
    let file_path = Path::new(&path);
    
    if !file_path.exists() {
        return Err(format!("File not found: {}", path));
    }

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("cmd")
            .args(["/C", "start", "", &path])
            .spawn()
            .map_err(|e| format!("Failed to open file: {}", e))?;
    }

    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open file: {}", e))?;
    }

    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open file: {}", e))?;
    }

    Ok(())
}

/// Helper function to search by embedding vector
fn search_by_embedding(
    query_embedding: &[f32],
    limit: usize,
    folder_filter: Option<&String>,
    state: &State<AppState>,
) -> Vec<SearchResult> {
    let db = state.db.lock().unwrap();

    let mut results: Vec<SearchResult> = db
        .iter()
        .filter(|record| {
            if let Some(filter) = folder_filter {
                record.path.starts_with(filter)
            } else {
                true
            }
        })
        .map(|record| {
            let score = calculate_cosine_similarity(query_embedding, &record.embedding);
            SearchResult {
                path: record.path.clone(),
                score,
            }
        })
        .collect();

    // Sort by score (highest first)
    results.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap_or(std::cmp::Ordering::Equal));

    // Return top N results
    results.truncate(limit);

    results
}
