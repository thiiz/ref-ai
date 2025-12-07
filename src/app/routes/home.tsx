import { useState, useCallback } from 'react'
import { useImageSearch } from '@/hooks/use-image-search'
import {
    SetupView,
    SearchBar,
    Gallery,
    ModelLoadingOverlay
} from '@/components/design-finder'
import { Sparkles, Settings } from 'lucide-react'

export function HomePage() {
    const {
        isIndexing,
        isSearching,
        isModelReady,
        progress,
        stats,
        searchResults,
        error,
        indexFolder,
        searchByText,
        searchByImage,
        searchHybrid,
        clearIndex,
        removeFolder,
        clearResults
    } = useImageSearch()

    const [showSettings, setShowSettings] = useState(false)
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
        <div className="min-h-screen bg-zinc-950 text-white">
            {/* Header */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-zinc-950/80 border-b border-zinc-800/50">
                <div className="max-w-7xl mx-auto px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                                <Sparkles className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                                    Design Finder
                                </h1>
                                <p className="text-xs text-zinc-500">
                                    Semantic Image Search
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={() => setShowSettings(!showSettings)}
                            className={`p-2 rounded-lg transition-colors ${showSettings ? 'bg-violet-500/20 text-violet-400' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                        >
                            <Settings className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-8">
                {/* Setup Panel (collapsible) */}
                {(showSettings || !hasImages) && (
                    <div className="mb-8">
                        <SetupView
                            stats={stats}
                            isIndexing={isIndexing}
                            progress={progress}
                            onIndexFolder={indexFolder}
                            onClearIndex={clearIndex}
                            onRemoveFolder={removeFolder}
                        />
                    </div>
                )}

                {/* Search Bar */}
                {hasImages && (
                    <div className="mb-8">
                        <SearchBar
                            onSearchText={handleSearchText}
                            onSearchImage={handleSearchImage}
                            onSearchHybrid={handleSearchHybrid}
                            onClear={handleClearResults}
                            isSearching={isSearching}
                            disabled={isIndexing}
                        />
                    </div>
                )}

                {/* Error display */}
                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                        <p className="text-sm text-red-400">{error}</p>
                    </div>
                )}

                {/* Gallery */}
                {hasImages && (
                    <Gallery
                        results={searchResults}
                        isSearching={isSearching}
                        hasSearched={hasSearched}
                    />
                )}

                {/* No images indexed state */}
                {!hasImages && !showSettings && (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 flex items-center justify-center mb-6">
                            <Sparkles className="w-10 h-10 text-violet-400" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-3">
                            Welcome to Design Finder
                        </h2>
                        <p className="text-zinc-400 max-w-md mb-6">
                            Index your image folders and search using natural
                            language descriptions or reference images.
                        </p>
                    </div>
                )}
            </main>
        </div>
    )
}

// Necessary for react router to lazy load.
export const Component = HomePage
