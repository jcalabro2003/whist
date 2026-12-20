import { useEffect, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import type { Game, Deal, Contract, ContractType, Suit, PlayerRole, Scenario } from '../../types'

interface Props {
  game: Game
  deal: Deal
  scenario: Scenario | null
  onClose: () => void
  setModal: (type: 'special_rules' | 'contract' | 'result' | null, scenario: Scenario | null) => void
  handleSpecialScenario?: (gameId: string, contract: Contract) => void;
}

const SUIT_ORDER: Suit[] = ['pique', 'trefle', 'carreau', 'coeur']
const SUIT_LABELS: Record<Suit, string> = { pique: '♠', trefle: '♣', carreau: '♦', coeur: '♥' }
const SUIT_NAMES: Record<Suit, string> = { pique: 'Pique', trefle: 'Trèfle', carreau: 'Carreau', coeur: 'Cœur' }

type ContractGroup = {
  label: string
  contracts: { type: ContractType; label: string; targets?: number[]; hasSuit: boolean; isNegative?: boolean }[]
}

const CONTRACT_GROUPS: ContractGroup[] = [
  {
    label: 'Positifs à deux',
    contracts: [
      { type: 'emballage', label: 'Emballage', targets: [8,9,10,11,12,13], hasSuit: true },
      { type: 'trou', label: 'Trou', targets: [8,9], hasSuit: true },
      { type: 'trou_royal', label: 'Trou Royal', targets: [9], hasSuit: false },
    ],
  },
  {
    label: 'Positifs solo',
    contracts: [
      { type: 'solo', label: 'Solo', targets: [6,7,8], hasSuit: true },
      { type: 'abondance', label: 'Abondance', targets: [9,10,11,12], hasSuit: true },
      { type: 'solo_chelem', label: 'Solo Chelem', targets: [13], hasSuit: true },
    ],
  },
  {
    label: 'Négatifs',
    contracts: [
      { type: 'petite_misere', label: 'Petite Misère', targets: [0], hasSuit: false, isNegative: true },
      { type: 'piccolo', label: 'Piccolo', targets: [1], hasSuit: false, isNegative: true },
      { type: 'grande_misere', label: 'Grande Misère', targets: [0], hasSuit: false, isNegative: true },
      { type: 'misere_etalee', label: 'Misère Étalée', targets: [0], hasSuit: false, isNegative: true },
    ],
  },
  {
    label: 'Autre',
    contracts: [
      { type: 'tour_de_passe', label: 'Tour de passe', targets: [0], hasSuit: false },
      { type: 'jeu_blanc', label: 'Jeu blanc', targets: [0], hasSuit: false },
    ],
  },
]

export default function ContractModal({ game, deal, scenario, onClose, setModal, handleSpecialScenario }: Props) {
  const { setContract, setDealFlags } = useAppStore()
  console.log('ContractModal scenario:', scenario)

  const [step, setStep] = useState<'type' | 'suit' | 'target' | 'roles'>('type')
  const [selectedType, setSelectedType] = useState<ContractType | null>(deal.contract?.type ?? null)
  const [selectedSuit, setSelectedSuit] = useState<Suit | null>(deal.contract?.suit ?? null)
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

  const isContractAllowed = (type: ContractType) => {
    return true // Tous les contrats sont maintenant autorisés
  }

  const getAllowedTargets = (def?: { type: ContractType; targets?: number[] }) => {
    return def?.targets
  }

  const filteredContractGroups = CONTRACT_GROUPS
    .map(group => ({
      ...group,
      contracts: group.contracts.filter(c => isContractAllowed(c.type)),
    }))
    .filter(group => group.contracts.length > 0)

  const selectedContractDef = filteredContractGroups
    .flatMap(g => g.contracts)
    .find(c => c.type === selectedType)

  const allowedTargets = getAllowedTargets(selectedContractDef)

  useEffect(() => {
    if (selectedType && !isContractAllowed(selectedType)) {
      setSelectedType(null)
      setSelectedSuit(null)
      setSelectedTarget(null)
      setSelectedPlayerIds(new Set())
      setStep('type')
    }

    if (selectedType === 'abondance' && selectedTarget !== null && allowedTargets && !allowedTargets.includes(selectedTarget)) {
      setSelectedTarget(null)
      setStep('target')
    }
  }, [scenario, selectedType, selectedTarget, allowedTargets])

  const handleSelectType = (type: ContractType) => {
    setSelectedType(type)
    const def = filteredContractGroups.flatMap(g => g.contracts).find(c => c.type === type)
    if (!def) return

    const targets = getAllowedTargets(def)

    // Special handling for trou_royal: auto-set suit to coeur and target to 9
    if (type === 'trou_royal') {
      setSelectedSuit('coeur')
      setSelectedTarget(9)
      setStep('roles')
      return
    }

    // Special handling for tour_de_passe and jeu_blanc: apply directly without confirmation
    if (type === 'tour_de_passe' || type === 'jeu_blanc') {
      setSelectedSuit(null)
      setSelectedTarget(0)
      setSelectedPlayerIds(new Set())
      // Create and apply contract directly
      const finalRoles: Record<string, PlayerRole> = {}
      game.players.forEach(p => {
        finalRoles[p.id] = 'adversaire'
      })
      const contract: Contract = {
        type,
        suit: null,
        target: 0,
        roles: finalRoles,
      }
      handleSpecialScenario?.(game.id, contract)
      setModal(null, null)
      return
    }

    // Auto-set target si une seule option
    if (targets?.length === 1) {
      setSelectedTarget(targets[0])
    } else {
      setSelectedTarget(null)
    }

    if (def.hasSuit) {
      setStep('suit')
    } else if (targets && targets.length > 1) {
      setStep('target')
    } else {
      setStep('roles')
    }
  }

  const handleSelectSuit = (suit: Suit) => {
    setSelectedSuit(suit)
    if (allowedTargets && allowedTargets.length > 1) {
      setStep('target')
    } else {
      setStep('roles')
    }
  }

  const handleSelectTarget = (target: number) => {
    setSelectedTarget(target)
    setStep('roles')
  }

  // Convertir les joueurs sélectionnés en rôles appropriés
  const convertSelectedPlayersToRoles = (): Record<string, PlayerRole> => {
    const roles: Record<string, PlayerRole> = {}
    game.players.forEach(p => {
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
      suit: selectedSuit,
      target: selectedTarget,
      roles: finalRoles,
    }

    setContract(game.id, deal.id, contract)

    if (selectedType === 'tour_de_passe') {
      setDealFlags(game.id, deal.id, {})
    }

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

  const ROLE_LABELS: Record<PlayerRole, string> = {
    proposant: 'Proposant·e',
    emballeur: 'Emballeur·euse',
    adversaire: 'Adversaire',
    trou_holder: 'Possède les As',
    solo_player: 'Joue solo',
    misere_player: 'Joue la misère',
  }


  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box modal-contract">

        {/* HEADER */}
        <div className="modal-header">
          <button className="btn-back-modal" onClick={() => {
            if (step === 'type') setModal('special_rules', scenario)
            else if (step === 'roles') setStep(selectedContractDef?.hasSuit ? 'suit' : 'type')
            else if (step === 'target') setStep(selectedContractDef?.hasSuit ? 'suit' : 'type')
            else if (step === 'suit') setStep('type')
            else onClose()
          }}>←</button>
          <h3 className="modal-title">
            {step === 'type' && 'Contrat'}
            {step === 'suit' && 'Atout'}
            {step === 'target' && 'Objectif'}
            {step === 'roles' && 'Rôles'}
          </h3>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        {/* STEP: TYPE */}
        {step === 'type' && (
          <div className="modal-content">
            {filteredContractGroups.map(group => (
              <div key={group.label} className="contract-group">
                <p className="contract-group-label">{group.label}</p>
                <div className="contract-type-grid">
                  {group.contracts.map(c => (
                    <button
                      key={c.type}
                      className={`contract-type-btn ${selectedType === c.type ? 'selected' : ''} ${c.isNegative ? 'negative' : ''}`}
                      onClick={() => handleSelectType(c.type)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* STEP: SUIT */}
        {step === 'suit' && (
          <div className="modal-content">
            <p className="step-hint">Choisissez l'atout pour <strong>{selectedContractDef?.label}</strong></p>
            <div className="suit-grid">
              {SUIT_ORDER.map(suit => (
                <button
                  key={suit}
                  className={`suit-btn suit-${suit} ${selectedSuit === suit ? 'selected' : ''}`}
                  onClick={() => handleSelectSuit(suit)}
                >
                  <span className="suit-symbol">{SUIT_LABELS[suit]}</span>
                  <span className="suit-name">{SUIT_NAMES[suit]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP: TARGET */}
        {step === 'target' && allowedTargets && (
          <div className="modal-content">
            <p className="step-hint">Nombre de plis annoncés</p>
            <div className="target-grid">
              {allowedTargets.map(t => (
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
              {selectedSuit && ` — ${SUIT_LABELS[selectedSuit as Suit]}`}
              {selectedTarget !== null && selectedContractDef?.targets && selectedContractDef.targets.length > 1
                && ` à ${selectedTarget}`}
            </p>

            {selectedType && !['tour_de_passe', 'jeu_blanc'].includes(selectedType) && (
              <>
                <p className="roles-count-label">{getCountLabel()}</p>
                <div className="players-selection-list">
                  {game.players.map(player => (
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
