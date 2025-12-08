import { Loader2, Sparkles } from 'lucide-react'

export function ModelLoadingOverlay() {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-6 p-8 text-center">
                {/* Animated logo */}
                <div className="relative">
                    <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center animate-pulse">
                        <Sparkles className="w-10 h-10 text-primary-foreground" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-background flex items-center justify-center border-2 border-border">
                        <Loader2 className="w-4 h-4 text-primary animate-spin" />
                    </div>
                </div>

                {/* Loading text */}
                <div>
                    <h2 className="text-xl font-bold text-foreground mb-2">
                        Loading AI Models
                    </h2>
                    <p className="text-sm text-muted-foreground max-w-sm">
                        Initializing CLIP models for semantic search.
                        <br />
                        <span className="text-muted-foreground/70">
                            This may take a few minutes on first run.
                        </span>
                    </p>
                </div>

                {/* Progress bar */}
                <div className="w-64">
                    <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary animate-loading-bar" />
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
