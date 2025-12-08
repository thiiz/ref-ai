import { useEffect, useCallback, useState } from 'react'
import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { X, FolderOpen, Copy, ExternalLink, Check } from 'lucide-react'

interface ImageModalProps {
    path: string
    score: number
    onClose: () => void
}

export function ImageModal({ path, score, onClose }: ImageModalProps) {
    const [copied, setCopied] = useState(false)
    const imageSrc = convertFileSrc(path)
    const fileName = path.split(/[/\\]/).pop() || 'Image'
    const scorePercent = Math.round(score * 100)

    // Close on Escape key
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose()
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [onClose])

    // Close on backdrop click
    const handleBackdropClick = useCallback(
        (e: React.MouseEvent) => {
            if (e.target === e.currentTarget) {
                onClose()
            }
        },
        [onClose]
    )

    // Open image in default viewer
    const handleOpen = useCallback(async () => {
        try {
            await invoke('open_file', { path })
        } catch (err) {
            console.error('Failed to open image:', err)
        }
    }, [path])

    // Show in file explorer
    const handleShowInFolder = useCallback(async () => {
        try {
            await invoke('show_in_folder', { path })
        } catch (err) {
            console.error('Failed to show in folder:', err)
        }
    }, [path])

    // Copy path to clipboard
    const handleCopyPath = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(path)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
            console.error('Failed to copy path:', err)
        }
    }, [path])

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={handleBackdropClick}
        >
            {/* Close button */}
            <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white bg-zinc-800/80 hover:bg-zinc-700 rounded-full transition-colors z-10"
            >
                <X className="w-6 h-6" />
            </button>

            {/* Image container */}
            <div className="relative max-w-[90vw] max-h-[90vh] flex flex-col items-center">
                <img
                    src={imageSrc}
                    alt={fileName}
                    className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200"
                />

                {/* Action toolbar */}
                <div className="mt-4 flex items-center gap-2">
                    <button
                        onClick={handleOpen}
                        className="flex items-center gap-2 px-4 py-2 bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/30 rounded-full text-sm text-violet-300 hover:text-white transition-all"
                        title="Open in default viewer"
                    >
                        <ExternalLink className="w-4 h-4" />
                        <span>Open</span>
                    </button>
                    <button
                        onClick={handleShowInFolder}
                        className="flex items-center gap-2 px-4 py-2 bg-zinc-800/80 hover:bg-zinc-700 rounded-full text-sm text-zinc-300 hover:text-white transition-all"
                        title="Show in Explorer"
                    >
                        <FolderOpen className="w-4 h-4" />
                        <span>Show in Folder</span>
                    </button>
                    <button
                        onClick={handleCopyPath}
                        className="flex items-center gap-2 px-4 py-2 bg-zinc-800/80 hover:bg-zinc-700 rounded-full text-sm text-zinc-300 hover:text-white transition-all"
                        title="Copy file path"
                    >
                        {copied ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                            <Copy className="w-4 h-4" />
                        )}
                        <span>{copied ? 'Copied!' : 'Copy Path'}</span>
                    </button>
                </div>

                {/* Info bar */}
                <div className="mt-3 flex items-center gap-4 px-4 py-2 bg-zinc-800/80 rounded-full backdrop-blur-sm">
                    <span
                        className="text-sm text-zinc-300 truncate max-w-[300px]"
                        title={fileName}
                    >
                        {fileName}
                    </span>
                    <div className="w-px h-4 bg-zinc-600" />
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-400">Match:</span>
                        <span
                            className={`text-sm font-semibold ${
                                scorePercent >= 80
                                    ? 'text-emerald-400'
                                    : scorePercent >= 60
                                      ? 'text-violet-400'
                                      : scorePercent >= 40
                                        ? 'text-amber-400'
                                        : 'text-zinc-400'
                            }`}
                        >
                            {scorePercent}%
                        </span>
                    </div>
                </div>
            </div>
        </div>
    )
}
