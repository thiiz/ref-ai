import { useState, useEffect } from 'react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { Minus, Square, X, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

export function TitleBar() {
    const [isMaximized, setIsMaximized] = useState(false)
    const appWindow = getCurrentWindow()

    useEffect(() => {
        const updateState = async () => {
            setIsMaximized(await appWindow.isMaximized())
        }

        updateState()

        // Listen for resize events to update maximized state
        const unlisten = appWindow.listen('tauri://resize', updateState)

        return () => {
            unlisten.then((f) => f())
        }
    }, [])

    const minimize = () => appWindow.minimize()
    const toggleMaximize = async () => {
        await appWindow.toggleMaximize()
        setIsMaximized(await appWindow.isMaximized())
    }
    const close = () => appWindow.close()

    return (
        <div
            data-tauri-drag-region
            className="fixed top-0 left-0 right-0 h-10 flex items-center justify-between px-4 z-50 select-none"
        >
            {/* Left side - Window Controls (Mac style, but on Windows we usually put them on right, 
                but user asked for 'custom window buttons' and 'mac native style'. 
                Mac puts them on left. I will put them on left for Mac style.) 
            */}
            <div className="flex items-center gap-2 group">
                <button
                    onClick={close}
                    className="w-3 h-3 rounded-full bg-[#FF5F57] hover:bg-[#FF5F57]/80 flex items-center justify-center text-black/50 opacity-60 group-hover:opacity-100 transition-opacity"
                >
                    <X className="w-2 h-2 opacity-0 group-hover:opacity-100" />
                </button>
                <button
                    onClick={minimize}
                    className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:bg-[#FEBC2E]/80 flex items-center justify-center text-black/50 opacity-60 group-hover:opacity-100 transition-opacity"
                >
                    <Minus className="w-2 h-2 opacity-0 group-hover:opacity-100" />
                </button>
                <button
                    onClick={toggleMaximize}
                    className="w-3 h-3 rounded-full bg-[#28C840] hover:bg-[#28C840]/80 flex items-center justify-center text-black/50 opacity-60 group-hover:opacity-100 transition-opacity"
                >
                    {isMaximized ? (
                        <Copy className="w-2 h-2 opacity-0 group-hover:opacity-100 rotate-90" />
                    ) : (
                        <Square className="w-2 h-2 opacity-0 group-hover:opacity-100 fill-current" />
                    )}
                </button>
            </div>

            {/* Title - Optional */}
            <div className="text-xs font-medium text-white/30 pointer-events-none">
                Design Finder
            </div>

            {/* Right side spacer to balance */}
            <div className="w-16" />
        </div>
    )
}
