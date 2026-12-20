import { useState, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { computePoints, contractLabel } from '../../logic/pointsEngine'
import type { Deal, Player } from '../../types'

interface Props {
  gameId: string
  players: Player[]
  deal: Deal
  onClose: () => void
}

type SpecialOutcome = 'success' | 'failure' | 'capot'
type NegativeOutcome = 'success' | 'failure'

// Utilitaires pour déterminer le type de contrat
function getContractType(deal: Deal) {
  const contract = deal.contract
  if (!contract) return 'unknown'

  if (contract.type === 'emballage' || contract.type === 'solo') return 'simplified'
  if (['abondance', 'solo_chelem', 'trou', 'trou_royal'].includes(contract.type)) return 'special'
  if (['petite_misere', 'piccolo', 'grande_misere', 'misere_etalee'].includes(contract.type)) return 'negative'
  return 'detailed'
}

// Utilitaires pour obtenir les contractants
function getContractors(players: Player[], deal: Deal) {
  if (!deal.contract) return []
  return players.filter(p => {
    const role = deal.contract!.roles[p.id] ?? 'adversaire'
    return ['proposant', 'emballeur', 'solo_player', 'trou_holder', 'misere_player', 'piccolo_player'].includes(role)
  })
}

// Calcul des plis pour les contrats simplifiés (emballage, solo)
function calculateSimplifiedTricks(players: Player[], deal: Deal, contractorTricks: number): Record<string, number> {
  if (!deal.contract) throw new Error('Contract required for simplified tricks calculation')
  const result: Record<string, number> = {}
  const opponentTricks = 13 - contractorTricks

  if (deal.contract!.type === 'emballage') {
    // Répartir équitablement les plis entre les membres de l'équipe
    const teamMembers = players.filter(p => {
      const role = deal.contract!.roles[p.id] ?? 'adversaire'
      return role === 'proposant' || role === 'emballeur'
    })

    players.forEach(p => {
      const role = deal.contract!.roles[p.id] ?? 'adversaire'
      if (role === 'proposant' || role === 'emballeur') {
        const tricksPerPlayer = Math.floor(contractorTricks / teamMembers.length)
        const extraTricks = contractorTricks % teamMembers.length
        const playerIndex = teamMembers.findIndex(m => m.id === p.id)
        result[p.id] = tricksPerPlayer + (playerIndex < extraTricks ? 1 : 0)
      } else {
        result[p.id] = opponentTricks
      }
    })
  } else if (deal.contract!.type === 'solo') {
    players.forEach(p => {
      const role = deal.contract!.roles[p.id] ?? 'adversaire'
      result[p.id] = role === 'solo_player' ? contractorTricks : opponentTricks
    })
  }

  return result
}

// Calcul des plis pour les contrats spéciaux (trou, abondance, etc.)
function calculateSpecialTricks(players: Player[], deal: Deal, outcome: SpecialOutcome): Record<string, number> {
  if (!deal.contract) throw new Error('Contract required for special tricks calculation')
  const result: Record<string, number> = {}
  const target = deal.contract!.target

  // Déterminer le nombre total de plis des contractants selon le résultat
  let totalContractorTricks = 0
  if (outcome === 'success') totalContractorTricks = target
  else if (outcome === 'failure') totalContractorTricks = target - 1
  else if (outcome === 'capot') totalContractorTricks = 13

  // Pour trou et trou_royal, répartir entre l'équipe
  if (deal.contract!.type === 'trou' || deal.contract!.type === 'trou_royal') {
    const teamMembers = players.filter(p => {
      const role = deal.contract!.roles[p.id] ?? 'adversaire'
      return role === 'proposant' || role === 'emballeur'
    })

    players.forEach(p => {
      const role = deal.contract!.roles[p.id] ?? 'adversaire'
      if (role === 'proposant' || role === 'emballeur') {
        const tricksPerPlayer = Math.floor(totalContractorTricks / teamMembers.length)
        const extraTricks = totalContractorTricks % teamMembers.length
        const playerIndex = teamMembers.findIndex(m => m.id === p.id)
        result[p.id] = tricksPerPlayer + (playerIndex < extraTricks ? 1 : 0)
      } else {
        result[p.id] = 0 // Adversaires ne gagnent rien dans les contrats spéciaux
      }
    })
  } else {
    // Pour les autres contrats spéciaux (abondance, solo_chelem)
    players.forEach(p => {
      const role = deal.contract!.roles[p.id] ?? 'adversaire'
      const isContractor = ['proposant', 'emballeur', 'solo_player', 'trou_holder'].includes(role)
      result[p.id] = isContractor ? totalContractorTricks : 0
    })
  }

  return result
}

// Calcul des plis pour les contrats négatifs (misère, piccolo)
function calculateNegativeTricks(players: Player[], deal: Deal, outcomes: Record<string, NegativeOutcome>): Record<string, number> {
  if (!deal.contract) throw new Error('Contract required for negative tricks calculation')
  const result: Record<string, number> = {}
  const contractType = deal.contract!.type

  // Calcul des plis pour chaque contractant selon son résultat
  players.forEach(p => {
    const role = deal.contract!.roles[p.id] ?? 'adversaire'
    const isContractor = ['misere_player', 'piccolo_player'].includes(role)

    if (isContractor) {
      const outcome = outcomes[p.id]
      if (!outcome) {
        result[p.id] = 0 // Pas encore décidé
        return
      }

      // Logique selon le type de contrat négatif
      if (['petite_misere', 'grande_misere', 'misere_etalee'].includes(contractType)) {
        result[p.id] = outcome === 'success' ? 0 : 1
      } else if (contractType === 'piccolo') {
        result[p.id] = outcome === 'success' ? 1 : 0
      } else {
        result[p.id] = 0
      }
    } else {
      result[p.id] = 0 // Les adversaires auront le reste calculé plus tard
    }
  })

  // Les adversaires obtiennent le reste des plis
  const contractorTricks = Object.values(result).reduce((sum, tricks) => sum + tricks, 0)
  const opponentTricks = 13 - contractorTricks

  players.forEach(p => {
    const role = deal.contract?.roles[p.id] ?? 'adversaire'
    const isContractor = ['misere_player', 'piccolo_player'].includes(role)
    if (!isContractor) {
      result[p.id] = opponentTricks
    }
  })

  return result
}

// Calcul du total des plis pour validation
function calculateTotalTricks(
  contractType: string,
  contractorTricks: number,
  specialOutcome: SpecialOutcome | null,
  target: number,
  detailedTricks: Record<string, number>,
  negativeOutcomes: Record<string, NegativeOutcome>
): number {
  if (contractType === 'simplified') {
    return 13 // Toujours 13 pour les contrats simplifiés
  }
  if (contractType === 'special') {
    if (!specialOutcome) return 0
    if (specialOutcome === 'success') return target
    if (specialOutcome === 'failure') return target - 1
    if (specialOutcome === 'capot') return 13
    return 0
  }
  if (contractType === 'negative') {
    return 13 // Les contrats négatifs font toujours 13 plis au total
  }
  return Object.values(detailedTricks).reduce((sum, tricks) => sum + tricks, 0)
}

export default function ResultModal({ gameId, players, deal, onClose }: Props) {
  const { submitResult } = useAppStore()

  // Déterminer le type de contrat
  const contractType = getContractType(deal)

  // États selon le type de contrat
  // - Pour les contrats simplifiés (emballage/solo), on préremplit avec la cible du contrat
  const defaultContractorTricks = (deal.contract?.type === 'emballage' || deal.contract?.type === 'solo')
    ? deal.contract.target
    : 0

  const [contractorTricks, setContractorTricks] = useState(defaultContractorTricks)
  const [specialOutcome, setSpecialOutcome] = useState<SpecialOutcome | null>(null)
  const [negativeOutcomes, setNegativeOutcomes] = useState<Record<string, NegativeOutcome>>(() => {
    const init: Record<string, NegativeOutcome> = {}
    // Initialiser avec undefined pour chaque contractant négatif
    players.forEach(p => {
      const role = deal.contract?.roles[p.id] ?? 'adversaire'
      if (['misere_player', 'piccolo_player'].includes(role)) {
        init[p.id] = undefined as any // Pas encore décidé
      }
    })
    return init
  })
  const [detailedTricks, setDetailedTricks] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {}
    players.forEach(p => (init[p.id] = 0))
    return init
  })

  // Calcul du total des plis pour validation
  const totalTricks = calculateTotalTricks(
    contractType,
    contractorTricks,
    specialOutcome,
    deal.contract?.target ?? 0,
    detailedTricks,
    negativeOutcomes
  )

  // Validation selon le type de contrat
  const isValid = contractType === 'special'
    ? specialOutcome !== null
    : contractType === 'negative'
    ? Object.values(negativeOutcomes).every(outcome => outcome !== undefined)
    : totalTricks === 13

  // Gestionnaires d'événements
  const updateContractorTricks = (delta: number) => {
    setContractorTricks(prev => Math.max(0, Math.min(13, prev + delta)))
  }

  const updateDetailedTricks = (playerId: string, delta: number) => {
    setDetailedTricks(prev => {
      const next = { ...prev }
      next[playerId] = Math.max(0, Math.min(13, (next[playerId] ?? 0) + delta))
      return next
    })
  }

  const updateNegativeOutcome = (playerId: string, outcome: NegativeOutcome) => {
    setNegativeOutcomes(prev => ({
      ...prev,
      [playerId]: outcome
    }))
  }

  // Calcul des plis par joueur
  const tricksByPlayer = useMemo(() => {
    if (contractType === 'simplified') {
      return calculateSimplifiedTricks(players, deal, contractorTricks)
    }
    if (contractType === 'special' && specialOutcome) {
      return calculateSpecialTricks(players, deal, specialOutcome)
    }
    if (contractType === 'negative') {
      return calculateNegativeTricks(players, deal, negativeOutcomes)
    }
    return detailedTricks
  }, [contractType, contractorTricks, specialOutcome, negativeOutcomes, detailedTricks, players, deal])

  // Prévisualisation des points
  const preview = useMemo(() => {
    if (!isValid || !deal.contract) return null
    try {
      const dealWithResult = {
        ...deal,
        result: { tricksByPlayer, pointsDelta: {}, success: false },
      }
      return computePoints(dealWithResult, players)
    } catch {
      return null
    }
  }, [tricksByPlayer, isValid, deal, players])

  // Soumission du résultat
  const handleSubmit = () => {
    if (!isValid) return
    submitResult(gameId, deal.id, tricksByPlayer)
    onClose()
  }

  // Rendu des avatars des contractants
  const contractors = getContractors(players, deal)
  const renderContractorAvatars = () => {
    const needsTeamDisplay = ['emballage', 'trou', 'trou_royal'].includes(deal.contract?.type || '')

    if (needsTeamDisplay) {
      return (
        <div className="emballage-avatars">
          {contractors.map((contractor, index) => (
            <span
              key={contractor.id}
              className="contractor-avatar-single emballage-avatar"
              style={{
                background: contractor.avatarColor,
                zIndex: contractors.length - index,
                marginLeft: index > 0 ? '-8px' : '0'
              }}
            >
              {contractor.name[0]}
            </span>
          ))}
        </div>
      )
    }

    if (contractors.length === 1) {
      return (
        <span
          className="contractor-avatar-single"
          style={{ background: contractors[0].avatarColor }}
        >
          {contractors[0].name[0]}
        </span>
      )
    }

    return <span className="contractor-avatar-group">👥</span>
  }

  // Rendu de l'input selon le type de contrat
  const renderInput = () => {
    if (contractType === 'special') {
      return (
        <div className="outcome-buttons-compact">
          <button
            className={`outcome-btn-compact ${specialOutcome === 'success' ? 'selected' : ''}`}
            onClick={() => setSpecialOutcome('success')}
          >
            Réussi
          </button>
          <button
            className={`outcome-btn-compact ${specialOutcome === 'failure' ? 'selected' : ''}`}
            onClick={() => setSpecialOutcome('failure')}
          >
            Raté
          </button>
          {['trou', 'trou_royal'].includes(deal.contract?.type || '') && (
            <button
              className={`outcome-btn-compact ${specialOutcome === 'capot' ? 'selected' : ''}`}
              onClick={() => setSpecialOutcome('capot')}
            >
              Capot
            </button>
          )}
        </div>
      )
    }

    if (contractType === 'simplified') {
      return (
        <div className="tricks-counter">
          <button
            className="tricks-btn tricks-minus"
            onClick={() => updateContractorTricks(-1)}
            disabled={contractorTricks === 0}
          >−</button>
          <span className="tricks-value">{contractorTricks}</span>
          <button
            className="tricks-btn tricks-plus"
            onClick={() => updateContractorTricks(1)}
            disabled={contractorTricks >= 13}
          >+</button>
        </div>
      )
    }

    // Contrats détaillés - un compteur par joueur
    return (
      <div className="detailed-tricks">
        {players.map(player => (
          <div key={player.id} className="player-tricks-row">
            <span className="player-name">{player.name}</span>
            <div className="tricks-counter">
              <button
                className="tricks-btn tricks-minus"
                onClick={() => updateDetailedTricks(player.id, -1)}
                disabled={detailedTricks[player.id] === 0}
              >−</button>
              <span className="tricks-value">{detailedTricks[player.id]}</span>
              <button
                className="tricks-btn tricks-plus"
                onClick={() => updateDetailedTricks(player.id, 1)}
                disabled={detailedTricks[player.id] >= 13}
              >+</button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box modal-result">
        <div className="modal-header">
          <button className="btn-back-modal" onClick={onClose}>←</button>
          <h3 className="modal-title">Résultat</h3>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <div className="modal-content">
          <p className="result-contract-label">{contractLabel(deal)}</p>

          {/* Ligne unique pour les contractants (pour simplified et special) */}
          {(contractType === 'simplified' || contractType === 'special') && (
            <div className="contractor-input-row">
              <div className="contractor-info">
                <div className="contractor-avatars">
                  {renderContractorAvatars()}
                </div>
                <div className="contractor-details">
                  <div className="contractor-names" style={{ color: 'white' }}>
                    {['emballage', 'trou', 'trou_royal'].includes(deal.contract?.type || '')
                      ? contractors.map((p, idx) => (
                          <div key={p.id}>{p.name}</div>
                        ))
                      : contractors.map(p => p.name).join(' + ')
                    }
                  </div>
                  <span className="contractor-role">
                    {deal.contract?.type === 'emballage' || ['trou', 'trou_royal'].includes(deal.contract?.type || '')
                      ? 'Équipe contractante'
                      : contractors.length === 1
                      ? roleLabel(deal.contract?.roles[contractors[0].id] ?? 'adversaire')
                      : 'Équipe contractante'
                    }
                  </span>
                </div>
              </div>
              <div className="contractor-input">
                {renderInput()}
              </div>
            </div>
          )}

          {/* Lignes individuelles pour les contrats négatifs */}
          {contractType === 'negative' && (
            <div className="negative-contractors-section">
              <h4 className="input-section-title">Résultats individuels</h4>
              <div className="negative-outcomes">
                {contractors.map(contractor => (
                  <div key={contractor.id} className="contractor-input-row">
                    <div className="contractor-info">
                      <div className="contractor-avatars">
                        <span
                          className="contractor-avatar-single"
                          style={{ background: contractor.avatarColor }}
                        >
                          {contractor.name[0]}
                        </span>
                      </div>
                      <div className="contractor-details">
                        <span className="contractor-names" style={{ color: 'white' }}>
                          {contractor.name}
                        </span>
                        <span className="contractor-role">
                          {roleLabel(deal.contract?.roles[contractor.id] ?? 'adversaire')}
                        </span>
                      </div>
                    </div>
                    <div className="contractor-input">
                      <div className="outcome-buttons-compact">
                        <button
                          className={`outcome-btn-compact ${negativeOutcomes[contractor.id] === 'success' ? 'selected' : ''}`}
                          onClick={() => updateNegativeOutcome(contractor.id, 'success')}
                        >
                          {['petite_misere', 'grande_misere', 'misere_etalee'].includes(deal.contract?.type || '') ? 'Réussie' : 'Réussi'}
                        </button>
                        <button
                          className={`outcome-btn-compact ${negativeOutcomes[contractor.id] === 'failure' ? 'selected' : ''}`}
                          onClick={() => updateNegativeOutcome(contractor.id, 'failure')}
                        >
                          {['petite_misere', 'grande_misere', 'misere_etalee'].includes(deal.contract?.type || '') ? 'Ratée' : 'Raté'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Input détaillé pour les contrats normaux */}
          {contractType === 'detailed' && (
            <div className="detailed-input-section">
              <h4 className="input-section-title">Répartition des plis</h4>
              {renderInput()}
            </div>
          )}


          {/* Prévisualisation des points */}
          {preview && (
            <div className="points-preview">
              <p className="preview-title">Points de la donne</p>
              <div className="preview-list">
                {players.map(player => {
                  const delta = preview[player.id] ?? 0
                  return (
                    <div key={player.id} className="preview-row">
                      <span className="preview-name">{player.name}</span>
                      <span className={`preview-delta ${delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'zero'}`}>
                        {delta > 0 ? '+' : ''}{delta}
                      </span>
                    </div>
                  )
                })}
              </div>
              {deal.flags.isDoubled && (
                <p className="preview-doubled">✕ 2 — Donne doublée !</p>
              )}
            </div>
          )}

          <button
            className="btn-primary btn-confirm"
            onClick={handleSubmit}
            disabled={!isValid}
          >
            {!isValid
              ? contractType === 'special'
                ? 'Choisissez un résultat'
                : `Encore ${13 - totalTricks} pli${13 - totalTricks > 1 ? 's' : ''} à saisir`
              : 'Valider le résultat'
            }
          </button>
        </div>
      </div>
    </div>
  )
}

function roleLabel(role: string): string {
  const labels: Record<string, string> = {
    proposant: 'Preneur·euse',
    emballeur: 'Emballeur·euse',
    adversaire: 'Adversaire',
    trou_holder: 'Trou',
    solo_player: 'Solo',
    misere_player: 'Misère',
  }
  return labels[role] ?? role
}
