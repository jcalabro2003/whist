import { useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { contractLabel } from '../../logic/pointsEngine'
import type { Deal, Scenario,  Modal} from '../../types'
import ContractModal from '../modals/ContractModal'
import ResultModal from '../modals/ResultModal'

interface Props {
  gameId: string
  onBack: () => void
}


export default function GameScreen({ gameId, onBack }: Props) {
  const { getGame, startNextDeal, createRedealWithSameDealer, handleSpecialScenario, cancelLastDeal, finishGame, setDealFlags } = useAppStore()
  const game = getGame(gameId)
  const [modal, setModal] = useState<Modal>({ type: null, scenario: null })
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [showConfirmFinish, setShowConfirmFinish] = useState(false)

  if (!game) return null

  const sortedPlayers = [...game.players].sort(
    (a, b) => (game.scores[b.id] ?? 0) - (game.scores[a.id] ?? 0)
  )

  // Calculer les rangs en tenant compte des égalités
  const playersWithRanks = []
  let currentRank = 1
  let previousScore = null

  for (const player of sortedPlayers) {
    const score = game.scores[player.id] ?? 0
    if (previousScore !== null && score < previousScore) {
      currentRank++
    }
    playersWithRanks.push({ player, rank: currentRank, score })
    previousScore = score
  }

  // Donne courante (la dernière sans résultat)
  const currentDeal = game?.deals.find(d => d.result === null) ?? null
  const completedDeals = game?.deals.filter(d => d.result !== null) ?? []
  const dealer = game?.players.find(p => p.id === currentDeal?.dealerId)
  
  // Croupier de la donne suivante (quand currentDeal === null)
  const nextDealNumber = currentDeal 
    ? currentDeal.dealNumber 
    : (game?.deals.length === 0 ? 1 : Math.max(...game.deals.map(d => d.dealNumber), 0) + 1)
  const nextDealerIndex = (nextDealNumber - 1) % (game?.players.length || 1)
  const nextDealer = game?.players[nextDealerIndex]
  
  const isFinished = game?.status === 'finished'

  const currentDealNumber = currentDeal 
    ? currentDeal.dealNumber 
    : (game?.deals.length === 0 ? 1 : Math.max(...game.deals.map(d => d.dealNumber), 0) + 1)
  const currentDealFlags: string[] = []
  if (currentDeal?.flags.isDoubled) currentDealFlags.push('x2 Doublé')
  if (currentDeal?.flags.isBrimborion) currentDealFlags.push('Brimborion')
  const dealTitle = `Donne ${currentDealNumber}${currentDealFlags.length ? ' ' + currentDealFlags.join(' ') : ''}`

  const handleStartDeal = () => {
    setScenario('passe_trou')
    setModal({ type: 'contract', scenario: 'passe_trou' })
    startNextDeal(gameId)
  }

  const handleCancelLast = () => {
    if (window.confirm('Annuler la dernière donne ?')) {
      cancelLastDeal(gameId)
    }
  }

  return (
    <div className="screen game-screen">
      {/* HEADER */}
      <header className="game-header">
        <button className="btn-back" onClick={onBack}>←</button>
        <span className="game-deal-count">
          Donne {currentDealNumber}
          {currentDeal?.flags.isDoubled && (
            <span className="badge-doubled header-badge">✕2 Doublé</span>
          )}
          {currentDeal?.flags.isBrimborion && (
            <span className="badge-brimborion header-badge">🃏 Brimborion</span>
          )}
        </span>
        <button className="btn-icon" onClick={() => setShowHistory(!showHistory)}>
          {showHistory ? '📋' : '📋'}
        </button>
      </header>

      {/* SCORES */}
      <section className="scores-section">
        {playersWithRanks.map(({ player, rank, score }) => {
          const isDealer = currentDeal?.dealerId === player.id
          const isLeader = rank === 1
          return (
            <div key={player.id} className="score-row" data-rank={rank}>
              {isLeader && <span className="score-trophy" aria-label="Leader">🏆</span>}
              <span className="score-rank">#{rank}</span>
              <span
                className="score-avatar"
                style={{ background: player.avatarColor }}
              >
                {player.name[0].toUpperCase()}
              </span>
              <span className="score-name">
                {player.name}
                {isDealer && <span className="dealer-badge">croupier·ère</span>}
              </span>
              <span className={`score-value ${score > 0 ? 'positive' : score < 0 ? 'negative' : ''}`}>
                {score > 0 ? '+' : ''}{score}
              </span>
            </div>
          )
        })}
      </section>
      {!isFinished && (
        <section className="current-deal-section">
          {currentDeal === null ? (
            <>
              <p className="next-dealer-info">
                {game.deals.length === 0 
                  ? 'Prêt·e à commencer ?' 
                  : <>Prochaine donne : <strong>{nextDealer?.name}</strong> croupier·ère</>
                }
              </p>
              <button className="btn-primary btn-next-deal" onClick={handleStartDeal}>
                {game.deals.length === 0 ? 'Commencer la 1ʳᵉ donne' : 'Donne suivante →'}
              </button>
            </>
          ) : currentDeal.contract === null ? (
            <div className="deal-pending">
              <p className="deal-info">
                <strong>{dealer?.name}</strong> distribue — Donne {currentDeal.dealNumber}
                {currentDeal.flags.isDoubled && (
                  <span className="badge-doubled">✕2 DOUBLÉ</span>
                )}
                {currentDeal.flags.isBrimborion && (
                  <span className="badge-brimborion">🃏 Brimborion</span>
                )}
              </p> {/* le scenario est passé à la page de contrat pour pré-remplissage */}
              {currentDeal.flags.isBrimborion && (
                <p className="deal-hint">
                  Brimborion : distribution 6-5-6 aux 3 autres joueur·ses, la dernière carte revient au croupier.
                  Chacun·e donne 5 cartes à la ou au croupier·ère.
                  Celle-ci ou celui-ci rend ensuite aléatoirement 1 carte par personne.
                </p>
              )}
              <button className="btn-primary" onClick={() => setModal({ type: 'contract', scenario: 'passe_trou' })}>
                Donne suivante →
              </button>
            </div>
          ) : (
            <div className="deal-contracted">
              <div className="deal-contract-info">
                <span className="deal-contract-label">{contractLabel(currentDeal)}</span>
                {currentDeal.flags.isDoubled && <span className="badge-doubled">✕2</span>}
                {currentDeal.flags.isBrimborion && <span className="badge-brimborion">🃏 Brimborion</span>}
              </div>
              <div className="deal-actions">
                <button className="btn-secondary" onClick={() => setModal({ type: 'contract', scenario: 'passe_trou' })}>
                  Modifier
                </button>
                <button className="btn-primary" onClick={() => setModal({ type: 'result', scenario })}>
                  Saisir le résultat
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ACTIONS SECONDAIRES */}
      <section className="secondary-actions">
        {completedDeals.length > 0 && !isFinished && (
          <button className="btn-ghost btn-cancel" onClick={handleCancelLast}>
            ↩ Annuler la dernière donne
          </button>
        )}
        {!isFinished && game.deals.length >= 1 && (
          <button className="btn-ghost btn-finish" onClick={() => setShowConfirmFinish(true)}>
            Terminer la partie
          </button>
        )}
      </section>

      {/* HISTORIQUE */}
      {showHistory && (
        <section className="history-section">
          <h3 className="history-title">Historique des donnes</h3>
          {completedDeals.length === 0 ? (
            <p className="history-empty">Aucune donne terminée</p>
          ) : (
            <div className="history-list">
              {[...completedDeals].reverse().map(deal => (
                <DealHistoryRow key={deal.id} deal={deal} game={game} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* MODALS */}
      {modal.type === 'contract' && currentDeal && (
        <ContractModal
          game={game}
          deal={currentDeal}
          scenario={'passe_trou'}
          onClose={() => setModal({ type: null, scenario: null })}
          setModal={(m, s) => setModal({ type: m, scenario: s })}
          handleSpecialScenario={handleSpecialScenario}
        />
      )}
      {modal.type === 'result' && currentDeal?.contract && (
        <ResultModal
          game={game}
          deal={currentDeal}
          onClose={() => setModal({ type: null, scenario: null })}
        />
      )}

      {/* CONFIRM FINISH */}
      {showConfirmFinish && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Terminer la partie ?</h3>
            <p>La partie sera archivée. Les scores sont définitifs.</p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowConfirmFinish(false)}>
                Annuler
              </button>
              <button className="btn-primary" onClick={() => {
                finishGame(gameId)
                setShowConfirmFinish(false)
              }}>
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function getNegativeOutcomeDisplay(deal: Deal, game: any) {
  if (!deal.contract || !deal.result) return null

  // Trouver les contractants négatifs
  const contractors = game.players.filter((p: any) =>
    deal.contract!.roles[p.id] === 'misere_player'
  )

  if (contractors.length === 0) return null

  // Déterminer le succès pour chaque contractant
  const targetTricks = deal.contract!.type === 'piccolo' ? 1 : 0
  const outcomes = contractors.map((contractor: any) => {
    const tricks = deal.result!.tricksByPlayer[contractor.id] ?? 0
    return deal.contract!.type === 'piccolo' ? tricks === 1 : tricks === 0
  })

  const successCount = outcomes.filter(Boolean).length
  const totalCount = contractors.length

  // Déterminer la couleur globale
  let colorClass = 'neutral'
  console.log('Negative contract outcome', { totalCount, successCount, outcomes })
  if (totalCount === 1) {
    colorClass = outcomes[0] ? 'win' : 'loss'
  } else if (totalCount === 2) {
    if (successCount === 0) colorClass = 'loss'
    else if (successCount === 1) colorClass = 'mixed'
    else colorClass = 'win'
  } else if (totalCount === 3) {
    if (successCount === 0) colorClass = 'loss'
    else if (successCount === 1) colorClass = 'mixed-loss'
    else if (successCount === 2) colorClass = 'mixed-win'
    else colorClass = 'win'
  }

  // Créer les symboles dans l'ordre des contractants
  const symbols = outcomes.map((outcome: boolean) => ({
    icon: outcome ? '✓' : '✗',
    type: outcome ? 'win' : 'loss'
  }))

  return { symbols, colorClass }
}

function DealHistoryRow({ deal, game }: { deal: Deal; game: any }) {
  if (!deal.result || !deal.contract) return null

  const dealer = game.players.find((p: any) => p.id === deal.dealerId)

  // Pour les contrats négatifs, afficher le résultat détaillé par contractant
  const isNegativeContract = ['petite_misere', 'piccolo', 'grande_misere', 'misere_etalee'].includes(deal.contract.type)
  const isSpecialScenario = ['jeu_blanc', 'tour_de_passe'].includes(deal.contract.type)
  const negativeOutcomeDisplay = isNegativeContract ? getNegativeOutcomeDisplay(deal, game) : null

  let colorClass = 'neutral'
  if (isSpecialScenario) {
    colorClass = 'neutral'
  } else if (negativeOutcomeDisplay) {
    colorClass = negativeOutcomeDisplay.colorClass
  } else {
    colorClass = deal.result.success ? 'success' : 'failure'
  }

  return (
    <div className={`history-row ${colorClass}`}>
      <div className="history-row-header">
        <span className="history-deal-num">#{deal.dealNumber}</span>
        {deal.flags.isRedeal && <span className="badge-redeal">🔄 Redonne</span>}
        {deal.flags.isDoubled && !deal.flags.isRedeal && <span className="badge-doubled">✕2</span>}
        {deal.flags.isBrimborion && <span className="badge-brimborion">Brim</span>}
        {dealer && (
          <div className="history-dealer">
            <span className="dealer-badge">c</span>
            <span className="player-chip" style={{ '--color': dealer.avatarColor } as any}>
              {dealer.name}
            </span>
          </div>
        )}
        <span className="history-contract">{contractLabel(deal)}</span>
        {negativeOutcomeDisplay ? (
          <div className="history-negative-outcomes">
            {negativeOutcomeDisplay.symbols.map((symbol: any, index: number) => (
              console.log('Rendering negative outcome symbol', { symbol, index }),
              <span key={index} className={`history-outcome-${symbol.type}`}>
                {symbol.icon}
              </span>
            ))}
          </div>
        ) : isSpecialScenario ? (
          <span className="history-outcome neutral">
            ○
          </span>
        ) : (
          <span className={`history-outcome ${deal.result.success ? 'win' : 'loss'}`}>
            {deal.result.success ? '✓' : '✗'}
          </span>
        )}
      </div>
      <div className="history-deltas">
        {game.players.map((p: any) => {
          const delta = deal.result!.pointsDelta[p.id] ?? 0
          return (
            <span
              key={p.id}
              className={`history-delta ${delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'zero'}`}
            >
              {p.name.split(' ')[0]}: {delta > 0 ? '+' : ''}{delta}
            </span>
          )
        })}
      </div>
    </div>
  )
}
