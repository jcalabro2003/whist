import type { Game, ContractType } from '../types'
import { hasWonNegativeContract } from './pointsEngine'
import { hasBeenPlayed } from './dealRotation'

export interface PlayerStats {
  playerId: string
  playerName: string

  // Général
  gamesPlayed: number
  gamesWon: number        // parti avec le score le plus élevé
  totalScore: number
  averageScorePerDeal: number

  // Contrats joués (en tant que contractant)
  dealsAsContractor: number
  contractsWon: number
  contractsLost: number
  winRate: number         // %

  // Contrats favoris
  favoriteContract: string | null
  contractBreakdown: Record<string, { played: number; won: number }>

  // Scores
  bestDeal: number        // meilleur gain en une donne
  worstDeal: number       // pire perte en une donne
  biggestWin: number      // meilleur score final dans une partie

  // Séries
  currentStreak: number   // série en cours (contrats gagnés consécutifs)
  bestStreak: number      // meilleure série
}

export type ContractLabel = string

function getContractShortLabel(type: ContractType): string {
  const labels: Partial<Record<ContractType, string>> = {
    emballage: 'Emballage',
    solo: 'Solo',
    abondance: 'Abondance',
    solo_chelem: 'Solo Chelem',
    petite_misere: 'Petite Misère',
    piccolo: 'Piccolo',
    grande_misere: 'Grande Misère',
    misere_etalee: 'Misère Étalée',
    trou: 'Trou',
    trou_royal: 'Trou Royal',
  }
  return labels[type] ?? type
}

const CONTRACTOR_ROLES = new Set([
  'proposant', 'emballeur', 'solo_player', 'trou_holder', 'misere_player'
])

function normalizePlayerName(name: string): string {
  return name.trim().toLowerCase()
}

/**
 * Calcule les stats d'un joueur sur l'ensemble de ses parties.
 */
export function computePlayerStats(
  playerId: string,
  playerName: string,
  games: Game[]
): PlayerStats {
  let gamesPlayed = 0
  let gamesWon = 0
  let totalScore = 0
  let totalDeals = 0
  let dealsAsContractor = 0
  let contractsWon = 0
  let contractsLost = 0
  let bestDeal = 0
  let worstDeal = 0
  let biggestWin = 0
  let currentStreak = 0
  let bestStreak = 0
  const contractBreakdown: Record<string, { played: number; won: number }> = {}

  // Pour les séries, on collecte tous les résultats en tant que contractant dans l'ordre
  const contractorResults: boolean[] = []
  const playerNameKey = normalizePlayerName(playerName)

  for (const game of [...games].sort((a, b) => a.createdAt - b.createdAt)) {
    const player = game.players.find(p => p.id === playerId)
      ?? game.players.find(p => normalizePlayerName(p.name) === playerNameKey)
    if (!player) continue

    gamesPlayed++
    const gameScore = game.scores[player.id] ?? 0
    totalScore += gameScore
    if (gameScore > biggestWin) biggestWin = gameScore

    // Est-ce que ce joueur a le score le plus élevé ?
    const maxScore = Math.max(...game.players.map(p => game.scores[p.id] ?? 0))
    if (gameScore === maxScore && gameScore > 0) gamesWon++

    // Analyser chaque donne
    for (const deal of game.deals) {
      if (!deal.result || !hasBeenPlayed(deal) || deal.participantIds?.includes(player.id) === false) continue
      totalDeals++
      if (!deal.contract) continue

      const delta = deal.result.pointsDelta[player.id] ?? 0
      if (delta > bestDeal) bestDeal = delta
      if (delta < worstDeal) worstDeal = delta

      // Était-il contractant ?
      const role = deal.contract.roles[player.id]
      if (role && CONTRACTOR_ROLES.has(role)) {
        dealsAsContractor++
        const won = role === 'misere_player'
          ? hasWonNegativeContract(deal, player.id)
          : deal.result.success
        if (won) contractsWon++
        else contractsLost++
        contractorResults.push(won)

        // Breakdown par type
        const label = getContractShortLabel(deal.contract.type)
        if (!contractBreakdown[label]) contractBreakdown[label] = { played: 0, won: 0 }
        contractBreakdown[label].played++
        if (won) contractBreakdown[label].won++
      }
    }
  }

  // Calcul des séries
  let tempStreak = 0
  for (const won of contractorResults) {
    if (won) {
      tempStreak++
      if (tempStreak > bestStreak) bestStreak = tempStreak
    } else {
      tempStreak = 0
    }
  }
  // Série en cours = à partir de la fin
  currentStreak = 0
  for (let i = contractorResults.length - 1; i >= 0; i--) {
    if (contractorResults[i]) currentStreak++
    else break
  }

  // Contrat favori = le plus joué
  let favoriteContract: string | null = null
  let maxPlayed = 0
  for (const [label, data] of Object.entries(contractBreakdown)) {
    if (data.played > maxPlayed) {
      maxPlayed = data.played
      favoriteContract = label
    }
  }

  const averageScorePerDeal = totalDeals > 0
    ? Math.round((totalScore / totalDeals) * 10) / 10
    : 0

  const winRate = dealsAsContractor > 0
    ? Math.round((contractsWon / dealsAsContractor) * 100)
    : 0

  return {
    playerId,
    playerName,
    gamesPlayed,
    gamesWon,
    totalScore,
    averageScorePerDeal,
    dealsAsContractor,
    contractsWon,
    contractsLost,
    winRate,
    favoriteContract,
    contractBreakdown,
    bestDeal,
    worstDeal,
    biggestWin,
    currentStreak,
    bestStreak,
  }
}

/**
 * Trouve tous les joueurs uniques à travers toutes les parties
 * et calcule leurs stats.
 */
export function computeAllStats(games: Game[]): PlayerStats[] {
  // Collecter tous les joueurs uniques par nom (clé = nom normalisé)
  const playerMap = new Map<string, { id: string; name: string }>()

  for (const game of games) {
    for (const player of game.players) {
      const key = normalizePlayerName(player.name)
      if (!playerMap.has(key)) {
        playerMap.set(key, { id: player.id, name: player.name })
      }
    }
  }

  return Array.from(playerMap.values()).map(({ id, name }) =>
    computePlayerStats(id, name, games)
  )
}
