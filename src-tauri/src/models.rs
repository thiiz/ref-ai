use serde::{Deserialize, Serialize};

/// Represents an indexed image with its embedding vector
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ImageRecord {
    /// Unique identifier (hash of file path)
    pub id: String,
    /// Absolute file path on disk
    pub path: String,
    /// CLIP embedding vector (512 dimensions for ViT-B/32)
    pub embedding: Vec<f32>,
}

/// Search result returned to the frontend
#[derive(Serialize, Clone, Debug)]
pub struct SearchResult {
    /// File path of the image
    pub path: String,
    /// Similarity score (0.0 to 1.0, higher is more similar)
    pub score: f32,
}

/// Progress event for indexing operations
#[derive(Serialize, Clone, Debug)]
pub struct IndexProgress {
    /// Current number of processed images
    pub current: usize,
    /// Total number of images to process
    pub total: usize,
    /// Current status message
    pub message: String,
}

/// Statistics about the index
#[derive(Serialize, Clone, Debug)]
pub struct IndexStats {
    /// Total number of indexed images
    pub total_images: usize,
    /// List of indexed folder paths
    pub indexed_folders: Vec<String>,
}
