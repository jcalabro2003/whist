import { useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { MIN_PLAYERS, MAX_PLAYERS } from '../../logic/dealRotation'

interface Props {
  onBack: () => void
  onGameCreated: (gameId: string) => void
}

export default function SetupScreen({ onBack, onGameCreated }: Props) {
  const { createGame } = useAppStore()
  const [playerCount, setPlayerCount] = useState(MIN_PLAYERS)
  const [names, setNames] = useState(() => Array<string>(MAX_PLAYERS).fill(''))
  const [startingScores, setStartingScores] = useState(() => Array<string>(MAX_PLAYERS).fill('0'))
  const [errors, setErrors] = useState<string[]>([])
  const activeNames = names.slice(0, playerCount)

  const updateName = (i: number, val: string) => {
    const next = [...names]
    next[i] = val
    setNames(next)
    // Effacer l'erreur
    const nextErr = [...errors]
    nextErr[i] = ''
    setErrors(nextErr)
  }

  const updateStartingScore = (i: number, val: string) => {
    // Autoriser les champs vides ou invalides (traités comme 0 à la validation)
    const next = [...startingScores]
    next[i] = val
    setStartingScores(next)
  }

  const validate = () => {
    const nextErr = activeNames.map(n => (!n.trim() ? 'Nom requis' : ''))
    setErrors(nextErr)
    return nextErr.every(e => !e)
  }

  const handleCreate = () => {
    if (!validate()) return

    // On accepte les champs vides / invalides comme 0
    const parsedScores = startingScores.slice(0, playerCount).map(s => {
      const n = parseInt(s, 10)
      return Number.isFinite(n) ? n : 0
    })

    const game = createGame(activeNames, parsedScores)
    onGameCreated(game.id)
  }

  const placeholders = ['Alice', 'Bob', 'Charlie', 'Dave', 'Eve', 'Frank', 'Gwen']

  return (
    <div className="screen setup-screen">
      <header className="screen-header">
        <button className="btn-back" onClick={onBack}>←</button>
        <h2>Nouvelle partie</h2>
      </header>

      <main className="setup-main">
        <div className="player-count-field">
          <label className="player-label" htmlFor="player-count">Nombre de joueur·euses</label>
          <select id="player-count" value={playerCount} onChange={event => setPlayerCount(Number(event.target.value))}>
            {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, index) => MIN_PLAYERS + index).map(count => (
              <option key={count} value={count}>{count}</option>
            ))}
          </select>
        </div>
        <p className="setup-desc">Entrez les noms dans l'ordre de jeu (sens horaire). Quatre personnes jouent à chaque donne.</p>
        <p className="setup-desc">Vous pouvez également définir des points de départ (avance ou retard) pour chaque joueur·euse.</p>

        <div className="players-form">
          {activeNames.map((name, i) => (
            <div key={i} className="player-input-group">
              <label className="player-label" htmlFor={`player-name-${i}`}>
                <span className="player-number">{i + 1}</span>
                Joueur·euse {i + 1}
              </label>
              <div className="player-inputs">
                <input
                  id={`player-name-${i}`}
                  className={`player-input ${errors[i] ? 'error' : ''}`}
                  type="text"
                  value={name}
                  placeholder={placeholders[i]}
                  onChange={e => updateName(i, e.target.value)}
                  maxLength={20}
                  autoCapitalize="words"
                />
                <input
                  aria-label={`Points de départ du joueur ${i + 1}`}
                  className="player-score-input"
                  type="text"
                  value={startingScores[i]}
                  placeholder="0"
                  onChange={e => updateStartingScore(i, e.target.value)}
                  onFocus={e => e.target.select()}
                  inputMode="numeric"
                />
              </div>
              {errors[i] && <span className="input-error">{errors[i]}</span>}
            </div>
          ))}
        </div>

        <button
          className="btn-primary btn-start"
          onClick={handleCreate}
          disabled={activeNames.some(n => !n.trim())}
        >
          Démarrer la partie
        </button>
      </main>
    </div>
  )
}
