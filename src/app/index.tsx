import './global.css'
import { useState } from 'react'

import AppProvider from '@/app/provider'
import AppRouter from '@/app/router.tsx'
import { SplashScreen } from '@/components/splash-screen'

function App() {
    const [isReady, setIsReady] = useState(false)

    return (
        <AppProvider>
            {isReady ? (
                <AppRouter />
            ) : (
                <SplashScreen onReady={() => setIsReady(true)} />
            )}
        </AppProvider>
    )
}

export default App
