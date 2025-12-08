import { useState, useCallback } from 'react'
import { open, ask } from '@tauri-apps/plugin-dialog'
import {
    FolderOpen,
    Loader2,
    AlertCircle,
    Trash2,
    ImageIcon,
    X
} from 'lucide-react'
import { IndexStats, IndexProgress } from '@/hooks/use-image-search'

interface SetupViewProps {
    stats: IndexStats | null
    isIndexing: boolean
    progress: IndexProgress | null
    onIndexFolder: (path: string) => Promise<void>
    onClearIndex: () => Promise<void>
    onRemoveFolder: (path: string) => Promise<void>
}

export function SetupView({
    stats,
    isIndexing,
    progress,
    onIndexFolder,
    onClearIndex,
    onRemoveFolder
}: SetupViewProps) {
    const [error, setError] = useState<string | null>(null)
    const [removingFolder, setRemovingFolder] = useState<string | null>(null)

    const handleRemoveFolder = useCallback(
        async (folder: string) => {
            const confirmed = await ask(
                `Remove "${folder.split(/[/\\]/).pop()}" from index?`,
                {
                    title: 'Remove Folder',
                    kind: 'warning',
                    okLabel: 'Remove',
                    cancelLabel: 'Cancel'
                }
            )

            if (confirmed) {
                setRemovingFolder(folder)
                try {
                    await onRemoveFolder(folder)
                } finally {
                    setRemovingFolder(null)
                }
            }
        },
        [onRemoveFolder]
    )

    const handleSelectFolder = useCallback(async () => {
        try {
            const selected = await open({
                directory: true,
                multiple: false,
                title: 'Select Image Folder'
            })

            if (selected) {
                await onIndexFolder(selected as string)
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        }
    }, [onIndexFolder])

    const handleClearIndex = useCallback(async () => {
        const confirmed = await ask(
            'Are you sure you want to clear the entire index?',
            {
                title: 'Clear Index',
                kind: 'warning',
                okLabel: 'Clear All',
                cancelLabel: 'Cancel'
            }
        )

        if (confirmed) {
            await onClearIndex()
        }
    }, [onClearIndex])

    const progressPercent =
        progress && progress.total > 0
            ? Math.round((progress.current / progress.total) * 100)
            : 0

    return (
        <div className="p-6 bg-zinc-900/50 rounded-2xl border border-zinc-800">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-500/20 flex items-center justify-center">
                        <ImageIcon className="w-5 h-5 text-violet-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-white">
                            Image Index
                        </h2>
                        <p className="text-sm text-zinc-400">
                            {stats?.total_images ?? 0} images indexed
                        </p>
                    </div>
                </div>

                {stats && stats.total_images > 0 && (
                    <button
                        onClick={handleClearIndex}
                        className="p-2 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                        title="Clear Index"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                )}
            </div>

            {stats && stats.indexed_folders.length > 0 && (
                <div className="mb-4 p-3 bg-zinc-800/50 rounded-lg">
                    <p className="text-xs text-zinc-500 mb-2">
                        Indexed folders:
                    </p>
                    <div className="space-y-2">
                        {stats.indexed_folders.map((folder, i) => (
                            <div
                                key={i}
                                className="flex items-center gap-2 group"
                            >
                                <p
                                    className="text-xs text-zinc-400 truncate flex-1"
                                    title={folder}
                                >
                                    {folder}
                                </p>
                                <button
                                    onClick={() => handleRemoveFolder(folder)}
                                    disabled={
                                        isIndexing || removingFolder === folder
                                    }
                                    className="p-1 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
                                    title="Remove folder"
                                >
                                    {removingFolder === folder ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                        <X className="w-3 h-3" />
                                    )}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {isIndexing && progress && (
                <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm text-zinc-400">
                            {progress.message}
                        </p>
                        <span className="text-sm text-violet-400">
                            {progressPercent}%
                        </span>
                    </div>
                    <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </div>
            )}

            {error && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                    <p className="text-sm text-red-400">{error}</p>
                </div>
            )}

            <button
                onClick={handleSelectFolder}
                disabled={isIndexing}
                className="w-full py-3 px-4 bg-violet-500 hover:bg-violet-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
                {isIndexing ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Indexing...
                    </>
                ) : (
                    <>
                        <FolderOpen className="w-4 h-4" />
                        Add Folder
                    </>
                )}
            </button>
        </div>
    )
}
