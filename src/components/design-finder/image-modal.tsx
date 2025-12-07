import { useEffect, useCallback } from 'react'
import { convertFileSrc } from '@tauri-apps/api/core'
import { X } from 'lucide-react'

interface ImageModalProps {
    path: string
    score: number
    onClose: () => void
}

export function ImageModal({ path, score, onClose }: ImageModalProps) {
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
                    className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200"
                />

                {/* Info bar */}
                <div className="mt-4 flex items-center gap-4 px-4 py-2 bg-zinc-800/80 rounded-full backdrop-blur-sm">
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
