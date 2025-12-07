use crate::models::ImageRecord;
use std::collections::hash_map::DefaultHasher;
use std::fs;
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};

/// Supported image file extensions
const IMAGE_EXTENSIONS: &[&str] = &["jpg", "jpeg", "png", "webp", "gif", "bmp"];

/// Calculate cosine similarity between two vectors
/// Returns a value between -1.0 and 1.0 (1.0 = identical)
pub fn calculate_cosine_similarity(a: &[f32], b: &[f32]) -> f32 {
    if a.len() != b.len() || a.is_empty() {
        return 0.0;
    }

    let dot_product: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
    let magnitude_a: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
    let magnitude_b: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();

    if magnitude_a == 0.0 || magnitude_b == 0.0 {
        return 0.0;
    }

    dot_product / (magnitude_a * magnitude_b)
}

/// Get the application data directory for storing the index
pub fn get_data_dir() -> PathBuf {
    let data_dir = dirs::data_local_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("design-finder");

    // Create directory if it doesn't exist
    fs::create_dir_all(&data_dir).ok();

    data_dir
}

/// Get the path to the index file
pub fn get_index_path() -> PathBuf {
    get_data_dir().join("index.bin")
}

/// Get the path to the folders file
pub fn get_folders_path() -> PathBuf {
    get_data_dir().join("folders.json")
}

/// Load the database from disk
pub fn load_db_from_disk() -> Option<Vec<ImageRecord>> {
    let path = get_index_path();

    if !path.exists() {
        return None;
    }

    match fs::read(&path) {
        Ok(data) => match bincode::deserialize(&data) {
            Ok(records) => Some(records),
            Err(e) => {
                eprintln!("Failed to deserialize index: {}", e);
                None
            }
        },
        Err(e) => {
            eprintln!("Failed to read index file: {}", e);
            None
        }
    }
}

/// Save the database to disk
pub fn save_db_to_disk(records: &[ImageRecord]) -> Result<(), String> {
    let path = get_index_path();

    let data = bincode::serialize(records).map_err(|e| format!("Serialization error: {}", e))?;

    fs::write(&path, data).map_err(|e| format!("Write error: {}", e))?;

    Ok(())
}

/// Load indexed folders from disk
pub fn load_folders_from_disk() -> Vec<String> {
    let path = get_folders_path();

    if !path.exists() {
        return Vec::new();
    }

    match fs::read_to_string(&path) {
        Ok(data) => serde_json::from_str(&data).unwrap_or_default(),
        Err(_) => Vec::new(),
    }
}

/// Save indexed folders to disk
pub fn save_folders_to_disk(folders: &[String]) -> Result<(), String> {
    let path = get_folders_path();
    let data = serde_json::to_string(folders).map_err(|e| format!("JSON error: {}", e))?;
    fs::write(&path, data).map_err(|e| format!("Write error: {}", e))?;
    Ok(())
}

/// Check if a file is a supported image
pub fn is_image_file(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| IMAGE_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}

/// Generate a unique ID for a file path
pub fn generate_id(path: &str) -> String {
    let mut hasher = DefaultHasher::new();
    path.hash(&mut hasher);
    format!("{:x}", hasher.finish())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cosine_similarity_identical() {
        let a = vec![1.0, 0.0, 0.0];
        let b = vec![1.0, 0.0, 0.0];
        assert!((calculate_cosine_similarity(&a, &b) - 1.0).abs() < 0.0001);
    }

    #[test]
    fn test_cosine_similarity_orthogonal() {
        let a = vec![1.0, 0.0, 0.0];
        let b = vec![0.0, 1.0, 0.0];
        assert!((calculate_cosine_similarity(&a, &b)).abs() < 0.0001);
    }

    #[test]
    fn test_is_image_file() {
        assert!(is_image_file(Path::new("test.jpg")));
        assert!(is_image_file(Path::new("test.PNG")));
        assert!(!is_image_file(Path::new("test.txt")));
    }
}
