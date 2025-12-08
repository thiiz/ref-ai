import { useState, useCallback } from 'react'
import { useImageSearch } from '@/hooks/use-image-search'
import {
    SearchBar,
    Gallery,
    ModelLoadingOverlay
} from '@/components/design-finder'
import { Sparkles } from 'lucide-react'
import { AppLayout } from '@/components/layout/app-layout'
import { Sidebar } from '@/components/layout/sidebar'

export function HomePage() {
    const {
        isIndexing,
        isSearching,
        isModelReady,
        progress,
        stats,
        searchResults,
        error,
        selectedFolder,
        setSelectedFolder,
        indexFolder,
        searchByText,
        searchByImage,
        searchHybrid,
        clearIndex,
        removeFolder,
        clearResults
    } = useImageSearch()

    const [hasSearched, setHasSearched] = useState(false)

    const handleSearchText = useCallback(
        async (query: string) => {
            setHasSearched(true)
            await searchByText(query)
        },
        [searchByText]
    )

    const handleSearchImage = useCallback(
        async (path: string) => {
            setHasSearched(true)
            await searchByImage(path)
        },
        [searchByImage]
    )

    const handleSearchHybrid = useCallback(
        async (text?: string, imagePath?: string) => {
            setHasSearched(true)
            await searchHybrid(text, imagePath)
        },
        [searchHybrid]
    )

    const handleClearResults = useCallback(() => {
        setHasSearched(false)
        clearResults()
    }, [clearResults])

    const hasImages = stats && stats.total_images > 0

    // Show loading overlay while model is initializing
    if (!isModelReady) {
        return <ModelLoadingOverlay />
    }

    return (
        <AppLayout
            sidebar={
                <Sidebar
                    stats={stats}
                    isIndexing={isIndexing}
                    progress={progress}
                    selectedFolder={selectedFolder}
                    onSelectFolder={setSelectedFolder}
                    onIndexFolder={indexFolder}
                    onClearIndex={clearIndex}
                    onRemoveFolder={removeFolder}
                />
            }
        >
            <div className="flex flex-col h-full">
                {/* Top Bar / Search Area */}
                <div className="flex-none px-6 py-4 border-b border-border bg-background/80 backdrop-blur-md z-10">
                    <div className="max-w-3xl mx-auto w-full">
                        <SearchBar
                            onSearchText={handleSearchText}
                            onSearchImage={handleSearchImage}
                            onSearchHybrid={handleSearchHybrid}
                            onClear={handleClearResults}
                            isSearching={isSearching}
                            disabled={isIndexing || !hasImages}
                        />
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto p-6">
                    <div className="max-w-7xl mx-auto h-full">
                        {/* Error display */}
                        {error && (
                            <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-xl">
                                <p className="text-sm text-destructive">
                                    {error}
                                </p>
                            </div>
                        )}

                        {/* Gallery */}
                        {hasImages ? (
                            <Gallery
                                results={searchResults}
                                isSearching={isSearching}
                                hasSearched={hasSearched}
                            />
                        ) : (
                            /* Empty State */
                            <div className="h-full flex flex-col items-center justify-center text-center -mt-10">
                                <div className="w-24 h-24 rounded-3xl bg-secondary flex items-center justify-center mb-6 shadow-sm">
                                    <Sparkles className="w-10 h-10 text-primary/20" />
                                </div>
                                <h2 className="text-2xl font-semibold text-foreground mb-3 tracking-tight">
                                    No Images Indexed
                                </h2>
                                <p className="text-muted-foreground max-w-sm mb-8 leading-relaxed">
                                    Add a folder from the sidebar to start
                                    indexing your design collection.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    )
}

// Necessary for react router to lazy load.
export const Component = HomePage
