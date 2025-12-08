import { ReactNode } from 'react'
import { TitleBar } from './title-bar'

interface AppLayoutProps {
    children: ReactNode
    sidebar: ReactNode
}

export function AppLayout({ children, sidebar }: AppLayoutProps) {
    return (
        <div className="relative flex h-screen w-full overflow-hidden bg-transparent text-foreground">
            <TitleBar />

            {/* Sidebar Container */}
            <div className="flex-none z-40 pt-10 bg-sidebar border-r border-sidebar-border h-full">
                {sidebar}
            </div>

            {/* Main Content Container */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative pt-10 bg-background/50 backdrop-blur-xl h-full">
                {children}
            </div>
        </div>
    )
}
