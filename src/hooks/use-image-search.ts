import { useState, useCallback, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

export interface SearchResult {
    path: string
    score: number
}

export interface IndexProgress {
    current: number
    total: number
    message: string
}

export interface IndexStats {
    total_images: number
    indexed_folders: string[]
}

interface LastSearch {
    type: 'text' | 'image' | 'hybrid'
    params: {
        text?: string
        imagePath?: string
        limit?: number
    }
}

export function useImageSearch() {
    const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
    const [lastSearch, setLastSearch] = useState<LastSearch | null>(null)
    const [isIndexing, setIsIndexing] = useState(false)
    const [progress, setProgress] = useState<IndexProgress | null>(null)
    const [stats, setStats] = useState<IndexStats | null>(null)
    const [searchResults, setSearchResults] = useState<SearchResult[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isModelReady, setIsModelReady] = useState(false)

    // Check if model is ready on mount
    useEffect(() => {
        const checkReady = async () => {
            try {
                const ready = await invoke<boolean>('check_model_ready')
                setIsModelReady(ready)
            } catch {
                // If command fails, model is still loading
                setIsModelReady(false)
            }
        }
        checkReady()
    }, [])

    // Listen for progress events
    useEffect(() => {
        const unlisten = listen<IndexProgress>('index-progress', (event) => {
            setProgress(event.payload)
        })

        return () => {
            unlisten.then((fn) => fn())
        }
    }, [])

    // Load initial stats
    useEffect(() => {
        refreshStats()
    }, [])

    // Re-run search when folder changes
    useEffect(() => {
        if (!lastSearch) return

        const reSearch = async () => {
            if (lastSearch.type === 'text' && lastSearch.params.text) {
                await searchByText(
                    lastSearch.params.text,
                    lastSearch.params.limit,
                    false
                )
            } else if (
                lastSearch.type === 'image' &&
                lastSearch.params.imagePath
            ) {
                await searchByImage(
                    lastSearch.params.imagePath,
                    lastSearch.params.limit,
                    false
                )
            } else if (lastSearch.type === 'hybrid') {
                await searchHybrid(
                    lastSearch.params.text,
                    lastSearch.params.imagePath,
                    lastSearch.params.limit,
                    false
                )
            }
        }

        reSearch()
    }, [selectedFolder])

    const refreshStats = useCallback(async () => {
        try {
            const result = await invoke<IndexStats>('get_index_stats')
            setStats(result)
        } catch (err) {
            console.error('Failed to get stats:', err)
        }
    }, [])

    const indexFolder = useCallback(
        async (path: string) => {
            setIsIndexing(true)
            setError(null)
            setProgress({ current: 0, total: 0, message: 'Starting...' })

            try {
                const count = await invoke<number>('index_folder', { path })
                console.log(`Indexed ${count} images`)
                await refreshStats()
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err)
                setError(message)
                throw err
            } finally {
                setIsIndexing(false)
            }
        },
        [refreshStats]
    )

    const searchByText = useCallback(
        async (query: string, limit = 50, updateLastSearch = true) => {
            if (!query.trim()) {
                setSearchResults([])
                if (updateLastSearch) setLastSearch(null)
                return []
            }

            setIsSearching(true)
            setError(null)

            if (updateLastSearch) {
                setLastSearch({
                    type: 'text',
                    params: { text: query, limit }
                })
            }

            try {
                const results = await invoke<SearchResult[]>('search_by_text', {
                    query,
                    limit,
                    folderFilter: selectedFolder
                })
                setSearchResults(results)
                return results
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err)
                setError(message)
                return []
            } finally {
                setIsSearching(false)
            }
        },
        [selectedFolder]
    )

    const searchByImage = useCallback(
        async (imagePath: string, limit = 50, updateLastSearch = true) => {
            setIsSearching(true)
            setError(null)

            if (updateLastSearch) {
                setLastSearch({
                    type: 'image',
                    params: { imagePath, limit }
                })
            }

            try {
                const results = await invoke<SearchResult[]>(
                    'search_by_image',
                    {
                        imagePath,
                        limit,
                        folderFilter: selectedFolder
                    }
                )
                setSearchResults(results)
                return results
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err)
                setError(message)
                return []
            } finally {
                setIsSearching(false)
            }
        },
        [selectedFolder]
    )

    const searchHybrid = useCallback(
        async (
            text?: string,
            imagePath?: string,
            limit = 50,
            updateLastSearch = true
        ) => {
            setIsSearching(true)
            setError(null)

            if (updateLastSearch) {
                setLastSearch({
                    type: 'hybrid',
                    params: { text, imagePath, limit }
                })
            }

            try {
                const results = await invoke<SearchResult[]>('search_hybrid', {
                    text,
                    imagePath,
                    limit,
                    folderFilter: selectedFolder
                })
                setSearchResults(results)
                return results
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err)
                setError(message)
                return []
            } finally {
                setIsSearching(false)
            }
        },
        [selectedFolder]
    )

    const clearIndex = useCallback(async () => {
        try {
            await invoke('clear_index')
            setStats({ total_images: 0, indexed_folders: [] })
            setSearchResults([])
            setLastSearch(null)
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err)
            setError(message)
        }
    }, [])

    const removeFolder = useCallback(
        async (path: string) => {
            try {
                await invoke<number>('remove_folder', { path })
                await refreshStats()
                setSearchResults([])
                setLastSearch(null)
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err)
                setError(message)
            }
        },
        [refreshStats]
    )

    const clearResults = useCallback(() => {
        setSearchResults([])
        setLastSearch(null)
    }, [])

    return {
        // State
        isIndexing,
        isSearching,
        isModelReady,
        progress,
        stats,
        searchResults,
        error,
        selectedFolder,

        // Actions
        setSelectedFolder,
        indexFolder,
        searchByText,
        searchByImage,
        searchHybrid,
        clearIndex,
        removeFolder,
        clearResults,
        refreshStats
    }
}
