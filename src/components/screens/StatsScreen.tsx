import { useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { computeAllStats, type PlayerStats } from '../../logic/statistics'

interface Props {
  onBack: () => void
}

export default function StatsScreen({ onBack }: Props) {
  const { games } = useAppStore()
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null)

  const allStats = computeAllStats(games)
    .filter(s => s.gamesPlayed > 0)
    .sort((a, b) => b.totalScore - a.totalScore)

  const selected = allStats.find(s => s.playerId === selectedPlayer) ?? allStats[0] ?? null

  if (allStats.length === 0) {
    return (
      <div className="screen stats-screen">
        <header className="screen-header">
          <button className="btn-back" onClick={onBack}>←</button>
          <h2>Statistiques</h2>
        </header>
        <div className="empty-state" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
          <p>Aucune partie terminée.</p>
          <p>Les stats apparaîtront ici après vos premières parties !</p>
        </div>
      </div>
    )
  }

  return (
    <div className="screen stats-screen">
      <header className="screen-header">
        <button className="btn-back" onClick={onBack}>←</button>
        <h2>Statistiques</h2>
      </header>

      <div className="stats-main">

        {/* Sélecteur de joueur·euse */}
        <div className="stats-player-selector">
          {allStats.map((s, i) => (
            <button
              key={s.playerId}
              className={`stats-player-btn ${(selectedPlayer ?? allStats[0]?.playerId) === s.playerId ? 'selected' : ''}`}
              onClick={() => setSelectedPlayer(s.playerId)}
            >
              <span className="stats-rank">#{i + 1}</span>
              {s.playerName}
            </button>
          ))}
        </div>

        {selected && <PlayerStatsView stats={selected} />}
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, accent }: {
  label: string
  value: string | number
  sub?: string
  accent?: boolean
}) {
  return (
    <div className={`stat-card ${accent ? 'accent' : ''}`}>
      <span className="stat-card-value">{value}</span>
      <span className="stat-card-label">{label}</span>
      {sub && <span className="stat-card-sub">{sub}</span>}
    </div>
  )
}

function PlayerStatsView({ stats }: { stats: PlayerStats }) {
  const [showBreakdown, setShowBreakdown] = useState(false)

  const breakdownEntries = Object.entries(stats.contractBreakdown)
    .sort((a, b) => b[1].played - a[1].played)

  return (
    <div className="player-stats">

      {/* Nom + résumé */}
      <div className="player-stats-header">
        <h3 className="player-stats-name">{stats.playerName}</h3>
        <p className="player-stats-sub">
          {stats.gamesPlayed} partie{stats.gamesPlayed > 1 ? 's' : ''} jouée{stats.gamesPlayed > 1 ? 's' : ''}
          {stats.gamesWon > 0 && ` · ${stats.gamesWon} victoire${stats.gamesWon > 1 ? 's' : ''}`}
        </p>
      </div>

      {/* Grille principale */}
      <div className="stats-grid">
        <StatCard
          label="Score total"
          value={stats.totalScore > 0 ? `+${stats.totalScore}` : stats.totalScore}
          accent={stats.totalScore > 0}
        />
        <StatCard
          label="Moy. / donne"
          value={stats.averageScorePerDeal > 0 ? `+${stats.averageScorePerDeal}` : stats.averageScorePerDeal}
        />
        <StatCard
          label="Contrats joués"
          value={stats.dealsAsContractor}
          sub={`${stats.contractsWon}W / ${stats.contractsLost}L`}
        />
        <StatCard
          label="Taux de réussite"
          value={`${stats.winRate}%`}
          accent={stats.winRate >= 60}
        />
        <StatCard
          label="Meilleure donne"
          value={stats.bestDeal > 0 ? `+${stats.bestDeal}` : '—'}
          accent={stats.bestDeal > 0}
        />
        <StatCard
          label="Pire donne"
          value={stats.worstDeal < 0 ? stats.worstDeal : '—'}
        />
      </div>

      {/* Séries */}
      {stats.dealsAsContractor > 0 && (
        <div className="stats-streaks">
          <div className="streak-item">
            <span className="streak-label">Série en cours</span>
            <span className={`streak-value ${stats.currentStreak > 0 ? 'active' : ''}`}>
              {stats.currentStreak > 0 ? `🔥 ${stats.currentStreak}` : '—'}
            </span>
          </div>
          <div className="streak-divider" />
          <div className="streak-item">
            <span className="streak-label">Meilleure série</span>
            <span className="streak-value">
              {stats.bestStreak > 0 ? `⭐ ${stats.bestStreak}` : '—'}
            </span>
          </div>
        </div>
      )}

      {/* Contrat favori */}
      {stats.favoriteContract && (
        <div className="stats-favorite">
          <span className="stats-favorite-label">Contrat favori</span>
          <span className="stats-favorite-value">
            {stats.favoriteContract}
            <span className="stats-favorite-count">
              ({stats.contractBreakdown[stats.favoriteContract]?.played}×)
            </span>
          </span>
        </div>
      )}

      {/* Breakdown par contrat */}
      {breakdownEntries.length > 0 && (
        <div className="stats-breakdown">
          <button
            className="breakdown-toggle"
            onClick={() => setShowBreakdown(!showBreakdown)}
          >
            Détail par contrat {showBreakdown ? '▲' : '▼'}
          </button>
          {showBreakdown && (
            <div className="breakdown-list">
              {breakdownEntries.map(([label, data]) => {
                const wr = Math.round((data.won / data.played) * 100)
                return (
                  <div key={label} className="breakdown-row">
                    <span className="breakdown-contract">{label}</span>
                    <div className="breakdown-bar-wrap">
                      <div
                        className="breakdown-bar"
                        style={{ width: `${wr}%` }}
                      />
                    </div>
                    <span className="breakdown-stats">
                      {data.won}/{data.played} ({wr}%)
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
