import { useState } from 'react'
import type { Game, Scenario} from '../../types'

interface Props {
  game: Game
  dealNumber: number
  dealerName: string
  scenario: Scenario | null
  onConfirm: (scenario: Scenario) => void
  setScenario: (scenario: Scenario | null) => void
  onClose: () => void
}


export default function SpecialRulesModal({ game, dealNumber, dealerName, scenario, onConfirm, onClose, setScenario }: Props) {
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(scenario)

  const scenarios = [
    {
      id: 'passe_trou' as Scenario,
      title: 'Passe Trou',
      description: 'Jeu normal - Aucun·e joueur·euse n\'a 3+ as ou jeu blanc',
      icon: '🎴',
    },
    {
      id: 'trou' as Scenario,
      title: 'Trou',
      description: 'Un·e joueur·euse possède 3 ou 4 as (Trou / Trou Royal)',
      icon: '🃏',
    },
    {
      id: 'jeu_blanc' as Scenario,
      title: 'Jeu Blanc',
      description: 'Un·e joueur·euse n\'a aucune figure (Roi, Dame, Valet)',
      icon: '🔄',
    },
    {
      id: 'tour_de_passe' as Scenario,
      title: 'Tour de Passe',
      description: 'Toutes les personnes ont passé à la donne précédente',
      icon: '↺',
    },
  ]

  const handleScenarioSelect = (scenario: Scenario) => {
    setSelectedScenario(scenario)
    setScenario(scenario)
    onConfirm(scenario)
  }


  return (
    <div className="modal-overlay">
      <div className="modal-box modal-special">

        <div className="modal-header">
          <button className="btn-back-modal" onClick={() => {
            if (selectedScenario) {
              setSelectedScenario(null);
              onClose();
            } else {
              onClose();
            }
          }}>←</button>
          <h3 className="modal-title">
            Donne {dealNumber} — Règles spéciales
          </h3>
          <button className="btn-close-modal" onClick={onClose}>✕</button>
        </div>

        <div className="modal-content">
            <>
              <p className="step-hint">
                Quelle situation s'applique à cette donne ?
              </p>

              <div className="scenario-grid">
                {scenarios.map(scenario => (
                  <button
                    key={scenario.id}
                    className={`scenario-btn ${selectedScenario === scenario.id ? 'selected' : ''}`}
                    onClick={() => handleScenarioSelect(scenario.id)}
                  >
                    <span className="scenario-icon">{scenario.icon}</span>
                    <div className="scenario-content">
                      <strong className="scenario-title">{scenario.title}</strong>
                      <p className="scenario-desc">{scenario.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </>
        </div>
      </div>
    </div>
  )
}
