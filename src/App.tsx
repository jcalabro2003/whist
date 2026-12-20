import { useState } from 'react'
import { useAppStore } from './store/useAppStore'
import HomeScreen from './components/screens/HomeScreen'
import GameScreen from './components/screens/GameScreen'
import SetupScreen from './components/screens/SetupScreen'
import StatsScreen from './components/screens/StatsScreen'
import RulesScreen from './components/screens/RulesScreen'

type Screen = 'home' | 'setup' | 'game' | 'stats' | 'rules'

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const { activeGameId, setActiveGame } = useAppStore()

  const navigate = (to: Screen, gameId?: string) => {
    if (gameId) setActiveGame(gameId)
    setScreen(to)
  }

  return (
    <div className="app-root">
      {screen === 'home' && (
        <HomeScreen
          onNewGame={() => navigate('setup')}
          onOpenGame={(id) => navigate('game', id)}
          onStats={() => navigate('stats')}
          onRules={() => navigate('rules')}
        />
      )}
      {screen === 'setup' && (
        <SetupScreen
          onBack={() => navigate('home')}
          onGameCreated={(id) => navigate('game', id)}
        />
      )}
      {screen === 'game' && activeGameId && (
        <GameScreen
          gameId={activeGameId}
          onBack={() => navigate('home')}
        />
      )}
      {screen === 'stats' && (
        <StatsScreen onBack={() => navigate('home')} />
      )}
      {screen === 'rules' && (
        <RulesScreen onBack={() => navigate('home')} />
      )}
    </div>
  )
}
