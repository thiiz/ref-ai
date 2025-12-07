import { Loader2, Sparkles } from 'lucide-react'

export function ModelLoadingOverlay() {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950">
            <div className="flex flex-col items-center gap-6 p-8 text-center">
                {/* Animated logo */}
                <div className="relative">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center animate-pulse">
                        <Sparkles className="w-10 h-10 text-white" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-zinc-900 flex items-center justify-center border-2 border-zinc-800">
                        <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                    </div>
                </div>

                {/* Loading text */}
                <div>
                    <h2 className="text-xl font-bold text-white mb-2">
                        Loading AI Models
                    </h2>
                    <p className="text-sm text-zinc-400 max-w-sm">
                        Initializing CLIP models for semantic search.
                        <br />
                        <span className="text-zinc-500">
                            This may take a few minutes on first run.
                        </span>
                    </p>
                </div>

                {/* Progress bar */}
                <div className="w-64">
                    <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 animate-loading-bar" />
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes loading-bar {
          0% {
            width: 0%;
            margin-left: 0%;
          }
          50% {
            width: 40%;
            margin-left: 30%;
          }
          100% {
            width: 0%;
            margin-left: 100%;
          }
        }
        .animate-loading-bar {
          animation: loading-bar 1.5s ease-in-out infinite;
        }
      `}</style>
        </div>
    )
}
