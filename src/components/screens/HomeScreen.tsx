import { useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { hasBeenPlayed } from '../../logic/dealRotation'
import type { Game } from '../../types'

interface Props {
  onNewGame: () => void
  onOpenGame: (gameId: string) => void
  onStats: () => void
  onRules: () => void
}

function formatDate(ts: number) {
  return new Intl.DateTimeFormat('fr-BE', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  }).format(new Date(ts))
}

function GameCard({ game, onOpen }: { game: Game; onOpen: () => void }) {
  const dealsDone = game.deals.filter(hasBeenPlayed).length
  const maxScore = Math.max(...game.players.map(p => game.scores[p.id] ?? 0))
  const leaders = game.players.filter(p => (game.scores[p.id] ?? 0) === maxScore)

  // Si tous les joueurs sont à égalité, on n'affiche rien.
  const leaderLabel =
    leaders.length > 0 && leaders.length < game.players.length
      ? leaders.map(p => p.name).join(', ')
      : null

  return (
    <button className="game-card" onClick={onOpen}>
      <div className="game-card-header">
        <span className="game-card-status" data-status={game.status}>
          {game.status === 'ongoing' ? 'En cours' : 'Terminée'}
        </span>
        <span className="game-card-date">{formatDate(game.updatedAt)}</span>
      </div>
      <div className="game-card-players">
        {game.players.map(p => (
          <span key={p.id} className="player-chip" style={{ '--color': p.avatarColor } as any}>
            {p.name}
          </span>
        ))}
      </div>
      <div className="game-card-footer">
        <span className="game-card-deals">{dealsDone} donne{dealsDone > 1 ? 's' : ''}</span>
        {leaderLabel && (
          <span className="game-card-leader">
            🏆 {leaderLabel} ({maxScore > 0 ? '+' : ''}{maxScore})
          </span>
        )}
      </div>
    </button>
  )
}

export default function HomeScreen({ onNewGame, onOpenGame, onStats, onRules }: Props) {
  const { games, deleteGame } = useAppStore()
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const ongoing = games.filter(g => g.status === 'ongoing')
  const finished = games.filter(g => g.status === 'finished')

  const handleConfirmDelete = () => {
    if (deleteTarget) {
      deleteGame(deleteTarget)
      setDeleteTarget(null)
    }
  }

  const handleCancelDelete = () => setDeleteTarget(null)

  return (
    <>
      <div className="screen home-screen">
        <header className="home-header">
          <div className="home-logo">
            <span className="suits">♠♣♦♥</span>
            <h1>Whist</h1>
          </div>
          <p className="home-subtitle">Gestionnaire de parties</p>
        </header>

        <main className="home-main">
          <div className="home-actions">
            <button className="btn-primary btn-new-game" onClick={onNewGame}>
              + Nouvelle partie
            </button>
            <div className="home-secondary-actions">
              <button className="btn-secondary btn-stats" onClick={onStats} title="Statistiques">
                📊
              </button>
              <button className="btn-secondary btn-rules" onClick={onRules} title="Règles du jeu">
                📖
              </button>
            </div>
          </div>

          {ongoing.length > 0 && (
            <section className="games-section">
              <h2 className="section-title">Parties en cours</h2>
              <div className="games-list">
                {ongoing.map(g => (
                  <GameCard key={g.id} game={g} onOpen={() => onOpenGame(g.id)} />
                ))}
              </div>
            </section>
          )}

          {finished.length > 0 && (
            <section className="games-section">
              <h2 className="section-title">Historique</h2>
              <div className="games-list">
                {finished.map(g => (
                  <div key={g.id} className="game-card-wrapper">
                    <GameCard game={g} onOpen={() => onOpenGame(g.id)} />
                    <button
                      className="btn-delete"
                      onClick={(e) => { e.stopPropagation(); setDeleteTarget(g.id) }}
                      title="Supprimer"
                    >✕</button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {games.length === 0 && (
            <div className="empty-state">
              <p>Aucune partie pour le moment.</p>
              <p>Lance une nouvelle partie pour commencer !</p>
            </div>
          )}
        </main>

        {/* CONFIRM DELETE */}
        {deleteTarget && (
          <div className="modal-overlay">
            <div className="modal-box">
              <h3>Supprimer cette partie ?</h3>
              <p>Cette action est irréversible. Voulez-vous vraiment supprimer cette partie ?</p>
              <div className="modal-actions">
                <button className="btn-secondary" onClick={handleCancelDelete}>
                  Annuler
                </button>
                <button className="btn-primary" onClick={handleConfirmDelete}>
                  Supprimer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="app-footer">© Julien Calabro</footer>
    </>
  )
}
