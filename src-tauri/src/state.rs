use crate::models::ImageRecord;
use fastembed::{ImageEmbedding, TextEmbedding};
use std::collections::HashSet;
use std::sync::Mutex;

/// Application state managed by Tauri
/// Contains the model, database, and tracking for indexed paths
pub struct AppState {
    /// Vector database holding all indexed images
    pub db: Mutex<Vec<ImageRecord>>,
    /// CLIP model for generating embeddings
    pub model: Mutex<ImageEmbedding>,
    /// CLIP model for generating text embeddings
    pub text_model: Mutex<TextEmbedding>,
    /// Set of already indexed file paths to avoid duplicates
    pub indexed_paths: Mutex<HashSet<String>>,
    /// Set of indexed folder roots
    pub indexed_folders: Mutex<HashSet<String>>,
}

impl AppState {
    /// Create a new AppState with initialized model and empty database
    pub fn new(model: ImageEmbedding, text_model: TextEmbedding) -> Self {
        Self {
            db: Mutex::new(Vec::new()),
            model: Mutex::new(model),
            text_model: Mutex::new(text_model),
            indexed_paths: Mutex::new(HashSet::new()),
            indexed_folders: Mutex::new(HashSet::new()),
        }
    }

    /// Load existing database from records
    pub fn load_records(&self, records: Vec<ImageRecord>) {
        let mut db = self.db.lock().unwrap();
        let mut paths = self.indexed_paths.lock().unwrap();

        for record in records {
            paths.insert(record.path.clone());
            db.push(record);
        }
    }

    /// Add a folder to the indexed folders set
    pub fn add_indexed_folder(&self, folder: String) {
        let mut folders = self.indexed_folders.lock().unwrap();
        folders.insert(folder);
    }

    /// Get all indexed folders
    pub fn get_indexed_folders(&self) -> Vec<String> {
        let folders = self.indexed_folders.lock().unwrap();
        folders.iter().cloned().collect()
    }
}
