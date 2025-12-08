import { useState, useCallback } from 'react'
import { SearchResult } from '@/hooks/use-image-search'
import { ImageCard } from './image-card'
import { ImageModal } from './image-modal'
import { ImagePlus, Search } from 'lucide-react'

interface GalleryProps {
    results: SearchResult[]
    isSearching: boolean
    hasSearched: boolean
}

export function Gallery({ results, isSearching, hasSearched }: GalleryProps) {
    const [selectedImage, setSelectedImage] = useState<SearchResult | null>(
        null
    )

    const handleImageClick = useCallback((result: SearchResult) => {
        setSelectedImage(result)
    }, [])

    const handleCloseModal = useCallback(() => {
        setSelectedImage(null)
    }, [])

    // No search yet - show empty state
    if (!hasSearched && results.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                    <Search className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">
                    Start Searching
                </h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                    Type a description or select a reference image to find
                    similar images in your indexed folders.
                </p>
            </div>
        )
    }

    // Search completed but no results
    if (hasSearched && results.length === 0 && !isSearching) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                    <ImagePlus className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">
                    No matches found
                </h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                    Try a different search query or index more folders.
                </p>
            </div>
        )
    }

    return (
        <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 pb-10">
                {results.map((result, index) => (
                    <ImageCard
                        key={result.path}
                        path={result.path}
                        score={result.score}
                        onClick={() => handleImageClick(result)}
                        index={index}
                    />
                ))}
            </div>

            {/* Image Modal */}
            {selectedImage && (
                <ImageModal
                    path={selectedImage.path}
                    score={selectedImage.score}
                    onClose={handleCloseModal}
                />
            )}
        </>
    )
}
