import { useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import type { Deal, Contract, ContractType, Player, PlayerRole } from '../../types'

interface Props {
  gameId: string
  players: Player[]
  deal: Deal
  onClose: () => void
  handleSpecialScenario: (gameId: string, contract: Contract) => void
}

type ContractGroup = {
  label: string
  contracts: { type: ContractType; label: string; targets: number[]; isNegative?: boolean }[]
}

const CONTRACT_GROUPS: ContractGroup[] = [
  {
    label: 'Positifs à deux',
    contracts: [
      { type: 'emballage', label: 'Emballage', targets: [8,9,10,11,12,13] },
      { type: 'trou', label: 'Trou', targets: [8,9] },
      { type: 'trou_royal', label: 'Trou Royal', targets: [8,9] },
    ],
  },
  {
    label: 'Positifs solo',
    contracts: [
      { type: 'solo', label: 'Solo', targets: [6,7,8] },
      { type: 'abondance', label: 'Abondance', targets: [9,10,11,12] },
      { type: 'solo_chelem', label: 'Solo Chelem', targets: [13] },
    ],
  },
  {
    label: 'Négatifs',
    contracts: [
      { type: 'petite_misere', label: 'Petite Misère', targets: [0], isNegative: true },
      { type: 'piccolo', label: 'Piccolo', targets: [1], isNegative: true },
      { type: 'grande_misere', label: 'Grande Misère', targets: [0], isNegative: true },
      { type: 'misere_etalee', label: 'Misère Étalée', targets: [0], isNegative: true },
    ],
  },
  {
    label: 'Autre',
    contracts: [
      { type: 'tour_de_passe', label: 'Tour de passe', targets: [0] },
      { type: 'jeu_blanc', label: 'Jeu blanc', targets: [0] },
    ],
  },
]

const CONTRACTS = CONTRACT_GROUPS.flatMap(group => group.contracts)

export default function ContractModal({ gameId, players, deal, onClose, handleSpecialScenario }: Props) {
  const setContract = useAppStore(state => state.setContract)
  const [step, setStep] = useState<'type' | 'target' | 'roles'>('type')
  const [selectedType, setSelectedType] = useState<ContractType | null>(deal.contract?.type ?? null)
  const [selectedTarget, setSelectedTarget] = useState<number | null>(deal.contract?.target ?? null)
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<Set<string>>(() => {
    // Récupérer les joueurs du contrat existant si présent
    if (!deal.contract) return new Set()
    const ids = new Set<string>()
    Object.entries(deal.contract.roles).forEach(([playerId, role]) => {
      if (role !== 'adversaire') ids.add(playerId)
    })
    return ids
  })

  const selectedContractDef = CONTRACTS.find(contract => contract.type === selectedType)
  const needsTarget = (selectedContractDef?.targets.length ?? 0) > 1

  const handleSelectType = ({ type, targets }: typeof CONTRACTS[number]) => {
    // Special handling for tour_de_passe and jeu_blanc: apply directly without confirmation
    if (type === 'tour_de_passe' || type === 'jeu_blanc') {
      const finalRoles: Record<string, PlayerRole> = {}
      players.forEach(p => {
        finalRoles[p.id] = 'adversaire'
      })
      const contract: Contract = {
        type,
        suit: null,
        target: 0,
        roles: finalRoles,
      }
      handleSpecialScenario(gameId, contract)
      onClose()
      return
    }

    setSelectedType(type)
    if (targets.length === 1) setSelectedTarget(targets[0])
    else if (selectedType !== type) setSelectedTarget(null)
    setStep(targets.length > 1 ? 'target' : 'roles')
  }

  const handleSelectTarget = (target: number) => {
    setSelectedTarget(target)
    setStep('roles')
  }

  // Convertir les joueurs sélectionnés en rôles appropriés
  const convertSelectedPlayersToRoles = (): Record<string, PlayerRole> => {
    const roles: Record<string, PlayerRole> = {}
    players.forEach(p => {
      if (!selectedPlayerIds.has(p.id)) {
        roles[p.id] = 'adversaire'
      } else if (['emballage', 'trou', 'trou_royal'].includes(selectedType || '')) {
        roles[p.id] = 'proposant'
      } else if (['solo', 'abondance', 'solo_chelem'].includes(selectedType || '')) {
        roles[p.id] = 'solo_player'
      } else if (['petite_misere', 'piccolo', 'grande_misere', 'misere_etalee'].includes(selectedType || '')) {
        roles[p.id] = 'misere_player'
      }
    })
    return roles
  }

  // Gérer la sélection/déselection d'un joueur avec auto-correction
  const handlePlayerToggle = (playerId: string) => {
    const newSelected = new Set(selectedPlayerIds)
    
    if (newSelected.has(playerId)) {
      // Déselection simple
      newSelected.delete(playerId)
    } else {
      // Selection avec auto-correction
      if (['emballage', 'trou', 'trou_royal'].includes(selectedType || '')) {
        // Exactement 2 joueurs
        if (newSelected.size >= 2) {
          const firstPlayer = Array.from(newSelected)[0]
          if (firstPlayer) {
            newSelected.delete(firstPlayer)
          }
        }
        newSelected.add(playerId)
      } else if (['solo', 'abondance', 'solo_chelem'].includes(selectedType || '')) {
        // Exactement 1 joueur
        newSelected.clear()
        newSelected.add(playerId)
      } else if (['petite_misere', 'piccolo', 'grande_misere', 'misere_etalee'].includes(selectedType || '')) {
        // Entre 1 et 3 joueurs - auto-déselect le plus ancien si on dépasse 3
        if (newSelected.size >= 3) {
          const firstPlayer = Array.from(newSelected)[0]
          if (firstPlayer) {
            newSelected.delete(firstPlayer)
          }
        }
        newSelected.add(playerId)
      }
    }
    
    setSelectedPlayerIds(newSelected)
  }

  const validateRoles = () => {
    if (!selectedType) return false

    if (selectedType === 'tour_de_passe' || selectedType === 'jeu_blanc') {
      return true
    }

    if (['emballage', 'trou', 'trou_royal'].includes(selectedType)) {
      return selectedPlayerIds.size === 2
    }

    if (['solo', 'abondance', 'solo_chelem'].includes(selectedType)) {
      return selectedPlayerIds.size === 1
    }

    if (['petite_misere', 'piccolo', 'grande_misere', 'misere_etalee'].includes(selectedType)) {
      return selectedPlayerIds.size >= 1 && selectedPlayerIds.size <= 3
    }

    return false
  }

  const rolesValid = validateRoles()

  const handleConfirm = () => {
    if (!selectedType || selectedTarget === null) return
    if (!rolesValid) return

    const finalRoles = convertSelectedPlayersToRoles()

    const contract: Contract = {
      type: selectedType,
      suit: deal.contract?.type === selectedType && deal.contract.target === selectedTarget
        ? deal.contract.suit
        : null,
      target: selectedTarget,
      roles: finalRoles,
    }

    setContract(gameId, deal.id, contract)

    onClose()
  }

  const getCountLabel = () => {
    if (['emballage', 'trou', 'trou_royal'].includes(selectedType || '')) {
      return `Sélectionner 2 joueuses ou joueurs (${selectedPlayerIds.size}/2)`
    } else if (['solo', 'abondance', 'solo_chelem'].includes(selectedType || '')) {
      return `Sélectionner 1 joueuse ou joueur (${selectedPlayerIds.size}/1)`
    } else if (['petite_misere', 'piccolo', 'grande_misere', 'misere_etalee'].includes(selectedType || '')) {
      return `Sélectionner 1 à 3 joueuses ou joueurs (${selectedPlayerIds.size}/3)`
    }
    return ''
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box modal-contract">

        {/* HEADER */}
        <div className="modal-header">
          <button className="btn-back-modal" onClick={() => {
            if (step === 'type') onClose()
            else setStep(step === 'roles' && needsTarget ? 'target' : 'type')
          }}>←</button>
          <h3 className="modal-title">
            {step === 'type' && 'Contrat'}
            {step === 'target' && 'Objectif'}
            {step === 'roles' && 'Rôles'}
          </h3>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        {/* STEP: TYPE */}
        {step === 'type' && (
          <div className="modal-content">
            {CONTRACT_GROUPS.map(group => (
              <div key={group.label} className="contract-group">
                <p className="contract-group-label">{group.label}</p>
                <div className="contract-type-grid">
                  {group.contracts.map(c => (
                    <button
                      key={c.type}
                      className={`contract-type-btn ${selectedType === c.type ? 'selected' : ''} ${c.isNegative ? 'negative' : ''}`}
                      onClick={() => handleSelectType(c)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* STEP: TARGET */}
        {step === 'target' && selectedContractDef && (
          <div className="modal-content">
            <p className="step-hint">Nombre de plis annoncés</p>
            <div className="target-grid">
              {selectedContractDef.targets.map(t => (
                <button
                  key={t}
                  className={`target-btn ${selectedTarget === t ? 'selected' : ''}`}
                  onClick={() => handleSelectTarget(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP: ROLES */}
        {step === 'roles' && (
          <div className="modal-content">
            <p className="step-hint">
              {selectedContractDef?.label}
              {selectedTarget !== null && needsTarget && ` à ${selectedTarget}`}
            </p>

            {selectedType && !['tour_de_passe', 'jeu_blanc'].includes(selectedType) && (
              <>
                <p className="roles-count-label">{getCountLabel()}</p>
                <div className="players-selection-list">
                  {players.map(player => (
                    <button
                      key={player.id}
                      className={`player-selection-btn ${selectedPlayerIds.has(player.id) ? 'selected' : ''}`}
                      onClick={() => handlePlayerToggle(player.id)}
                    >
                      <span
                        className="player-avatar"
                        style={{ background: player.avatarColor }}
                      >
                        {player.name[0].toUpperCase()}
                      </span>
                      <span className="player-name">{player.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              className="btn-primary btn-confirm"
              onClick={handleConfirm}
              disabled={!rolesValid}
            >
              Confirmer le contrat
            </button>
            {!rolesValid && (
              <p className="form-error">{getCountLabel()} requis avant de confirmer.</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
