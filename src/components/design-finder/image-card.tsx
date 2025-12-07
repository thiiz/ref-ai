import { useState, useCallback } from 'react'
import { convertFileSrc } from '@tauri-apps/api/core'
import { ImageOff } from 'lucide-react'

interface ImageCardProps {
    path: string
    score: number
    onClick: () => void
    index: number
}

export function ImageCard({ path, score, onClick, index }: ImageCardProps) {
    const [loaded, setLoaded] = useState(false)
    const [error, setError] = useState(false)

    const imageSrc = convertFileSrc(path)
    const fileName = path.split(/[/\\]/).pop() || 'Image'
    const scorePercent = Math.round(score * 100)

    const handleLoad = useCallback(() => {
        setLoaded(true)
    }, [])

    const handleError = useCallback(() => {
        setError(true)
        setLoaded(true)
    }, [])

    return (
        <div
            className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer bg-zinc-900 border border-zinc-800 hover:border-violet-500/50 transition-all duration-300"
            onClick={onClick}
            style={{
                animationDelay: `${index * 50}ms`
            }}
        >
            {/* Loading skeleton */}
            {!loaded && (
                <div className="absolute inset-0 bg-zinc-800 animate-pulse" />
            )}

            {/* Image */}
            {!error ? (
                <img
                    src={imageSrc}
                    alt={fileName}
                    onLoad={handleLoad}
                    onError={handleError}
                    className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 ${loaded ? 'opacity-100' : 'opacity-0'}`}
                    loading="lazy"
                />
            ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                    <ImageOff className="w-8 h-8 text-zinc-700" />
                </div>
            )}

            {/* Hover overlay with score */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="absolute bottom-0 left-0 right-0 p-3">
                    {/* Similarity score */}
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-zinc-400">Match</span>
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

                    {/* Score bar */}
                    <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                            className={`h-full transition-all duration-500 ${
                                scorePercent >= 80
                                    ? 'bg-emerald-500'
                                    : scorePercent >= 60
                                      ? 'bg-violet-500'
                                      : scorePercent >= 40
                                        ? 'bg-amber-500'
                                        : 'bg-zinc-500'
                            }`}
                            style={{ width: `${scorePercent}%` }}
                        />
                    </div>

                    {/* File name */}
                    <p
                        className="mt-2 text-xs text-zinc-400 truncate"
                        title={fileName}
                    >
                        {fileName}
                    </p>
                </div>
            </div>

            {/* Top score badge */}
            {scorePercent >= 90 && (
                <div className="absolute top-2 right-2 px-2 py-0.5 bg-emerald-500/90 rounded-full">
                    <span className="text-xs font-medium text-white">
                        Top Match
                    </span>
                </div>
            )}
        </div>
    )
}
