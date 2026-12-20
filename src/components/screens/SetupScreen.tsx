import { useState } from 'react'
import { useAppStore } from '../../store/useAppStore'

interface Props {
  onBack: () => void
  onGameCreated: (gameId: string) => void
}

export default function SetupScreen({ onBack, onGameCreated }: Props) {
  const { createGame } = useAppStore()
  const [names, setNames] = useState(['', '', '', ''])
  const [startingScores, setStartingScores] = useState(['0', '0', '0', '0'])
  const [errors, setErrors] = useState<string[]>(['', '', '', ''])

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
    const nextErr = names.map(n => (!n.trim() ? 'Nom requis' : ''))
    setErrors(nextErr)
    return nextErr.every(e => !e)
  }

  const handleCreate = () => {
    if (!validate()) return

    // On accepte les champs vides / invalides comme 0
    const parsedScores = startingScores.map(s => {
      const n = parseInt(s, 10)
      return Number.isFinite(n) ? n : 0
    })

    const game = createGame(names, parsedScores)
    onGameCreated(game.id)
  }

  const placeholders = ['Alice', 'Bob', 'Charlie', 'Diana']

  return (
    <div className="screen setup-screen">
      <header className="screen-header">
        <button className="btn-back" onClick={onBack}>←</button>
        <h2>Nouvelle partie</h2>
      </header>

      <main className="setup-main">
        <p className="setup-desc">Entrez les noms des 4 joueur·euses dans l'ordre de jeu (sens horaire).</p>
        <p className="setup-desc">Vous pouvez également définir des points de départ (avance ou retard) pour chaque joueur·euse.</p>

        <div className="players-form">
          {names.map((name, i) => (
            <div key={i} className="player-input-group">
              <label className="player-label">
                <span className="player-number">{i + 1}</span>
                Joueur·euse {i + 1}
              </label>
              <div className="player-inputs">
                <input
                  className={`player-input ${errors[i] ? 'error' : ''}`}
                  type="text"
                  value={name}
                  placeholder={placeholders[i]}
                  onChange={e => updateName(i, e.target.value)}
                  maxLength={20}
                  autoCapitalize="words"
                />
                <input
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
          disabled={names.some(n => !n.trim())}
        >
          Démarrer la partie
        </button>
      </main>
    </div>
  )
}
