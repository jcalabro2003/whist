import type { Deal, Player } from '../types'

export const MIN_PLAYERS = 4
export const MAX_PLAYERS = 7

const INITIAL_REST_SEATS: Record<number, number[]> = {
  4: [],
  5: [5],
  6: [2, 5],
  7: [2, 4, 6],
}

export function getDealLineup(players: Player[], dealNumber: number) {
  const offset = (dealNumber - 1) % players.length
  const restingIndices = INITIAL_REST_SEATS[players.length].map(seat => (seat - 1 + offset) % players.length)
  return {
    dealerId: players[offset].id,
    participantIds: players.filter((_, index) => !restingIndices.includes(index)).map(player => player.id),
  }
}

export function getDealPlayers(players: Player[], deal: Pick<Deal, 'dealNumber' | 'participantIds'>): Player[] {
  const participantIds = deal.participantIds ?? getDealLineup(players, deal.dealNumber).participantIds
  return players.filter(player => participantIds.includes(player.id))
}

export function getNextDealNumber(deals: Deal[]): number {
  return Math.max(0, ...deals.map(deal => deal.dealNumber)) + 1
}

export function hasBeenPlayed(deal: Deal): boolean {
  return deal.result !== null && deal.contract?.type !== 'tour_de_passe' && deal.contract?.type !== 'jeu_blanc'
}
