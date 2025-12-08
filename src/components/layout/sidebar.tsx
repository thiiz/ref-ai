import { useCallback, useState } from 'react'
import { FolderOpen, Layers, Plus, X, Loader2 } from 'lucide-react'
import { IndexStats, IndexProgress } from '@/hooks/use-image-search'
import { ask, open } from '@tauri-apps/plugin-dialog'
import { cn } from '@/lib/utils'
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger
} from '@/components/ui/tooltip'

interface SidebarProps {
    stats: IndexStats | null
    isIndexing: boolean
    progress: IndexProgress | null
    selectedFolder: string | null
    onSelectFolder: (folder: string | null) => void
    onIndexFolder: (path: string) => Promise<void>
    onClearIndex: () => Promise<void>
    onRemoveFolder: (path: string) => Promise<void>
    className?: string
}

export function Sidebar({
    stats,
    isIndexing,
    progress,
    selectedFolder,
    onSelectFolder,
    onIndexFolder,
    onClearIndex,
    onRemoveFolder,
    className
}: SidebarProps) {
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
        if (isIndexing) return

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
            console.error(err)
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
        <aside
            className={cn(
                'w-[260px] flex flex-col h-full text-sidebar-foreground',
                className
            )}
        >
            {/* Navigation */}
            <div className="flex-1 overflow-y-auto py-2 px-3 space-y-6">
                {/* Library Section */}
                <div>
                    <h3 className="px-2 text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        Library
                    </h3>
                    <nav className="space-y-0.5">
                        <button
                            onClick={() => onSelectFolder(null)}
                            className={cn(
                                'w-full flex items-center gap-2 px-2 py-1.5 text-sm font-medium rounded-md transition-colors',
                                selectedFolder === null
                                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50'
                            )}
                        >
                            <Layers className="w-4 h-4" />
                            All Images
                            <span className="ml-auto text-xs text-muted-foreground">
                                {stats?.total_images ?? 0}
                            </span>
                        </button>
                    </nav>
                </div>

                {/* Folders Section */}
                <div>
                    <div className="flex items-center justify-between px-2 mb-2">
                        <h3 className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                            Folders
                        </h3>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <span tabIndex={isIndexing ? 0 : -1}>
                                        <button
                                            onClick={handleSelectFolder}
                                            disabled={isIndexing}
                                            className="text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                        </button>
                                    </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                    {isIndexing
                                        ? 'Indexing in progress...'
                                        : 'Add Folder'}
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>

                    <div className="space-y-0.5">
                        {stats?.indexed_folders.map((folder, i) => (
                            <div
                                key={i}
                                onClick={() => onSelectFolder(folder)}
                                className={cn(
                                    'group flex items-center gap-2 px-2 py-1.5 text-sm rounded-md transition-colors cursor-pointer',
                                    selectedFolder === folder
                                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                        : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                                )}
                            >
                                <FolderOpen className="w-4 h-4 text-muted-foreground" />
                                <span
                                    className="truncate flex-1 text-xs"
                                    title={folder}
                                >
                                    {folder.split(/[/\\]/).pop()}
                                </span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        handleRemoveFolder(folder)
                                    }}
                                    disabled={
                                        isIndexing || removingFolder === folder
                                    }
                                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-destructive/10 hover:text-destructive rounded transition-all"
                                >
                                    {removingFolder === folder ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                        <X className="w-3 h-3" />
                                    )}
                                </button>
                            </div>
                        ))}

                        {(!stats?.indexed_folders ||
                            stats.indexed_folders.length === 0) && (
                            <div className="px-2 py-4 text-center">
                                <p className="text-xs text-muted-foreground mb-2">
                                    No folders indexed
                                </p>
                                <button
                                    onClick={handleSelectFolder}
                                    disabled={isIndexing}
                                    className="text-xs text-primary hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed"
                                >
                                    {isIndexing
                                        ? 'Indexing in progress...'
                                        : 'Add your first folder'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer / Status */}
            <div className="p-3 border-t border-sidebar-border bg-sidebar/50">
                {isIndexing ? (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">
                                Indexing...
                            </span>
                            <span className="font-medium">
                                {progressPercent}%
                            </span>
                        </div>
                        <div className="h-1 bg-sidebar-border rounded-full overflow-hidden">
                            <div
                                className="h-full bg-primary transition-all duration-300"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                        <p className="text-[10px] text-muted-foreground truncate">
                            {progress?.message}
                        </p>
                    </div>
                ) : (
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground">
                            v0.1.0
                        </span>
                        {stats && stats.total_images > 0 && (
                            <button
                                onClick={handleClearIndex}
                                className="text-[10px] text-muted-foreground hover:text-destructive transition-colors"
                            >
                                Clear Index
                            </button>
                        )}
                    </div>
                )}
            </div>
        </aside>
    )
}
