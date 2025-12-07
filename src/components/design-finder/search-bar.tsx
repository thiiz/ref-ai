import { useState, useCallback, useRef, useEffect } from 'react'
import { open } from '@tauri-apps/plugin-dialog'
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'
import { Search, Image, X, Loader2, Sparkles, Upload } from 'lucide-react'

interface SearchBarProps {
    onSearchText: (query: string) => Promise<void>
    onSearchImage: (imagePath: string) => Promise<void>
    onSearchHybrid: (text?: string, imagePath?: string) => Promise<void>
    onClear: () => void
    isSearching: boolean
    disabled?: boolean
}

// Supported image extensions
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp']

function isImageFile(path: string): boolean {
    const ext = path.split('.').pop()?.toLowerCase() || ''
    return IMAGE_EXTENSIONS.includes(ext)
}

export function SearchBar({
    onSearchText,
    onSearchImage,
    onSearchHybrid,
    onClear,
    isSearching,
    disabled = false
}: SearchBarProps) {
    const [query, setQuery] = useState('')
    const [referenceImage, setReferenceImage] = useState<string | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const debounceRef = useRef<NodeJS.Timeout | null>(null)

    // Listen for Tauri file drop events
    useEffect(() => {
        const webview = getCurrentWebviewWindow()

        const unlistenPromise = webview.onDragDropEvent((event) => {
            console.log('Drag drop event:', event.payload.type, event.payload)

            if (
                event.payload.type === 'over' ||
                event.payload.type === 'enter'
            ) {
                setIsDragging(true)
            } else if (event.payload.type === 'drop') {
                setIsDragging(false)
                // Get the first dropped image file
                const paths = event.payload.paths
                console.log('Dropped paths:', paths)
                const imagePath = paths.find((p) => isImageFile(p))
                console.log('Image path found:', imagePath)
                if (imagePath) {
                    setReferenceImage(imagePath)
                }
            } else if (event.payload.type === 'leave') {
                setIsDragging(false)
            }
        })

        return () => {
            unlistenPromise.then((unlisten) => unlisten())
        }
    }, [])

    // Debounced text search
    const isFirstRender = useRef(true)

    useEffect(() => {
        // Skip the first render to avoid calling onClear on mount
        if (isFirstRender.current) {
            isFirstRender.current = false
            return
        }

        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        if (!query.trim() && !referenceImage) {
            onClear()
            return
        }

        debounceRef.current = setTimeout(() => {
            if (query.trim() && referenceImage) {
                onSearchHybrid(query, referenceImage)
            } else if (query.trim()) {
                onSearchText(query)
            } else if (referenceImage) {
                onSearchImage(referenceImage)
            }
        }, 300)

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current)
            }
        }
    }, [query, referenceImage]) // Only depend on data, not callbacks

    const handleSelectReferenceImage = useCallback(async () => {
        try {
            const selected = await open({
                filters: [
                    {
                        name: 'Images',
                        extensions: IMAGE_EXTENSIONS
                    }
                ],
                multiple: false,
                title: 'Select Reference Image'
            })

            if (selected) {
                setReferenceImage(selected as string)
            }
        } catch (err) {
            console.error('Failed to select image:', err)
        }
    }, [])

    const handleClearReference = useCallback(() => {
        setReferenceImage(null)
    }, [])

    const handleClearAll = useCallback(() => {
        setQuery('')
        setReferenceImage(null)
        onClear()
    }, [onClear])

    return (
        <div
            className={`space-y-3 relative transition-all duration-200 ${isDragging ? 'ring-2 ring-violet-500 ring-offset-2 ring-offset-zinc-950 rounded-2xl' : ''}`}
        >
            {/* Drag overlay */}
            {isDragging && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-violet-500/10 border-2 border-dashed border-violet-500 rounded-2xl backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-2 text-violet-400">
                        <Upload className="w-8 h-8" />
                        <span className="text-sm font-medium">
                            Drop image to search
                        </span>
                    </div>
                </div>
            )}

            {/* Text search input */}
            <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">
                    {isSearching ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                        <Search className="w-5 h-5" />
                    )}
                </div>
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Describe what you're looking for..."
                    disabled={disabled}
                    className="w-full pl-12 pr-12 py-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/20 transition-all disabled:opacity-50"
                />
                {(query || referenceImage) && (
                    <button
                        onClick={handleClearAll}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* Reference image / Hybrid search */}
            <div className="flex items-center gap-3">
                {referenceImage ? (
                    <div className="flex-1 flex items-center gap-3 p-3 bg-violet-500/10 border border-violet-500/30 rounded-xl">
                        <Sparkles className="w-4 h-4 text-violet-400" />
                        <span className="text-sm text-violet-300 truncate flex-1">
                            {referenceImage.split(/[/\\]/).pop()}
                        </span>
                        <button
                            onClick={handleClearReference}
                            className="text-violet-400 hover:text-white transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={handleSelectReferenceImage}
                        disabled={disabled}
                        className="flex items-center gap-2 px-4 py-2 bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-700 rounded-xl text-sm text-zinc-400 hover:text-white transition-all disabled:opacity-50"
                    >
                        <Image className="w-4 h-4" />
                        <span>Search by image</span>
                    </button>
                )}

                {query && referenceImage && (
                    <div className="px-3 py-1 bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 border border-violet-500/30 rounded-full">
                        <span className="text-xs text-violet-300">
                            Hybrid Search
                        </span>
                    </div>
                )}
            </div>
        </div>
    )
}
