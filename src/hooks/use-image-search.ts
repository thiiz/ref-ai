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

export function useImageSearch() {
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

    const searchByText = useCallback(async (query: string, limit = 50) => {
        if (!query.trim()) {
            setSearchResults([])
            return []
        }

        setIsSearching(true)
        setError(null)

        try {
            const results = await invoke<SearchResult[]>('search_by_text', {
                query,
                limit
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
    }, [])

    const searchByImage = useCallback(async (imagePath: string, limit = 50) => {
        setIsSearching(true)
        setError(null)

        try {
            const results = await invoke<SearchResult[]>('search_by_image', {
                imagePath,
                limit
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
    }, [])

    const searchHybrid = useCallback(
        async (text?: string, imagePath?: string, limit = 50) => {
            setIsSearching(true)
            setError(null)

            try {
                const results = await invoke<SearchResult[]>('search_hybrid', {
                    text,
                    imagePath,
                    limit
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
        []
    )

    const clearIndex = useCallback(async () => {
        try {
            await invoke('clear_index')
            setStats({ total_images: 0, indexed_folders: [] })
            setSearchResults([])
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
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err)
                setError(message)
            }
        },
        [refreshStats]
    )

    const clearResults = useCallback(() => {
        setSearchResults([])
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

        // Actions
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
