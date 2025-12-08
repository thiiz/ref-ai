import { useEffect, useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { Loader2 } from 'lucide-react'

export function SplashScreen({ onReady }: { onReady: () => void }) {
    const [status, setStatus] = useState('Starting...')

    useEffect(() => {
        const init = async () => {
            const unlisten = await listen<string>('model-status', (event) => {
                setStatus(event.payload)
            })

            try {
                await invoke('initialize_models')
                onReady()
            } catch (error) {
                setStatus(`Error: ${error}`)
                console.error('Initialization error:', error)
            }

            return () => {
                unlisten()
            }
        }

        // Small delay to ensure UI renders before heavy lifting
        const timer = setTimeout(init, 100)
        return () => clearTimeout(timer)
    }, [onReady])

    return (
        <div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background text-foreground select-none"
            data-tauri-drag-region
        >
            <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-500">
                <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-white/5 border border-white/10 shadow-2xl backdrop-blur-xl">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                </div>
                <div className="flex flex-col items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-b from-white to-white/50 bg-clip-text text-transparent">
                        RefAI
                    </h1>
                    <p className="text-sm text-muted-foreground animate-pulse font-medium">
                        {status}
                    </p>
                </div>
            </div>
        </div>
    )
}
