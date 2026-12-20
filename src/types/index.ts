export type Suit = 'pique' | 'trefle' | 'carreau' | 'coeur'

export type ContractType =
  | 'emballage'
  | 'solo'
  | 'abondance'
  | 'solo_chelem'
  | 'petite_misere'
  | 'piccolo'
  | 'grande_misere'
  | 'misere_etalee'
  | 'trou'
  | 'trou_royal'
  | 'tour_de_passe'
  | 'jeu_blanc'

export type PlayerRole =
  | 'proposant'
  | 'emballeur'
  | 'adversaire'
  | 'trou_holder'
  | 'solo_player'
  | 'misere_player'

export type Scenario = 'passe_trou' | 'trou' | 'jeu_blanc' | 'tour_de_passe'

export type Modal = { 
  type: 'special_rules' | 'contract' | 'result' | null; 
  scenario: Scenario | null 
}

export interface Player {
  id: string
  name: string
  avatarColor: string
}

export interface Contract {
  type: ContractType
  suit: Suit | null
  target: number
  roles: Record<string, PlayerRole>
}

export interface DealResult {
  tricksByPlayer: Record<string, number>
  pointsDelta: Record<string, number>
  success: boolean // le contrat est-il réussi
}

export interface DealFlags {
  isDoubled: boolean
  isRedeal: boolean
  isBrimborion: boolean
}

export interface Deal {
  id: string
  dealNumber: number
  dealerId: string
  participantIds?: string[] // Absent des parties à quatre sauvegardées avant la tournante.
  contract: Contract | null
  result: DealResult | null
  flags: DealFlags
}

export interface Game {
  id: string
  createdAt: number
  updatedAt: number
  players: Player[]
  deals: Deal[]
  currentDealIndex: number
  status: 'ongoing' | 'finished'
  scores: Record<string, number>
}

// Pour l'UI : résumé d'une donne dans l'historique
export interface DealSummary {
  dealNumber: number
  contractLabel: string
  contractorNames: string[]
  pointsDeltas: Record<string, number>
  success: boolean
}
