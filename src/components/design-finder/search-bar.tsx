import { useState, useCallback, useRef, useEffect } from 'react'
import { open } from '@tauri-apps/plugin-dialog'
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'
import { Search, Image, X, Loader2, Sparkles, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'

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
            if (
                event.payload.type === 'over' ||
                event.payload.type === 'enter'
            ) {
                setIsDragging(true)
            } else if (event.payload.type === 'drop') {
                setIsDragging(false)
                const paths = event.payload.paths
                const imagePath = paths.find((p) => isImageFile(p))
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
    }, [query, referenceImage])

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
            className={cn(
                'relative w-full transition-all duration-200',
                isDragging && 'scale-[1.02]'
            )}
        >
            {/* Drag overlay */}
            {isDragging && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/80 backdrop-blur-sm border-2 border-dashed border-primary rounded-lg">
                    <div className="flex items-center gap-2 text-primary">
                        <Upload className="w-5 h-5" />
                        <span className="text-sm font-medium">
                            Drop image to search
                        </span>
                    </div>
                </div>
            )}

            <div className="relative group">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {isSearching ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Search className="w-4 h-4" />
                    )}
                </div>

                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by description..."
                    disabled={disabled}
                    className="w-full pl-9 pr-24 py-2 bg-muted/50 hover:bg-muted/80 focus:bg-background border border-transparent focus:border-ring rounded-lg text-sm transition-all outline-none placeholder:text-muted-foreground/70"
                />

                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {/* Clear Button */}
                    {(query || referenceImage) && (
                        <button
                            onClick={handleClearAll}
                            className="p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}

                    {/* Image Search Button */}
                    <button
                        onClick={handleSelectReferenceImage}
                        disabled={disabled}
                        className={cn(
                            'p-1.5 rounded-md transition-colors',
                            referenceImage
                                ? 'bg-primary/10 text-primary'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                        )}
                        title="Search by Image"
                    >
                        <Image className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Reference Image Indicator */}
            {referenceImage && (
                <div className="absolute top-full left-0 mt-2 flex items-center gap-2 px-3 py-1.5 bg-background border border-border rounded-full shadow-sm animate-in fade-in slide-in-from-top-1 z-20">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs text-foreground truncate max-w-[200px]">
                        {referenceImage.split(/[/\\]/).pop()}
                    </span>
                    <button
                        onClick={handleClearReference}
                        className="ml-1 p-0.5 text-muted-foreground hover:text-destructive transition-colors"
                    >
                        <X className="w-3 h-3" />
                    </button>
                </div>
            )}
        </div>
    )
}
