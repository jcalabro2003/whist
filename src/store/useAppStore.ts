import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import type { Game, Player, Deal, Contract, DealResult, DealFlags } from '../types'
import { computePoints, getTrouRoyalTarget, hasWonNegativeContract } from '../logic/pointsEngine'
import { getDealLineup, getDealPlayers, getNextDealNumber, MAX_PLAYERS, MIN_PLAYERS } from '../logic/dealRotation'

const AVATAR_COLORS = ['#e05252', '#9b5dd4', '#4a9e6b', '#4a7bc4', '#aa6625', '#257e86', '#b64a80']

interface AppStore {
  games: Game[]
  activeGameId: string | null

  // Navigation
  setActiveGame: (gameId: string | null) => void

  // Parties
  createGame: (playerNames: string[], startingScores?: number[]) => Game
  finishGame: (gameId: string) => void
  deleteGame: (gameId: string) => void

  // Donnes
  startNextDeal: (gameId: string) => Deal
  handleSpecialScenario: (gameId: string, contract: Contract) => void;
  setContract: (gameId: string, dealId: string, contract: Contract) => void
  submitResult: (gameId: string, dealId: string, tricksByPlayer: Record<string, number>) => void
  cancelLastDeal: (gameId: string) => void
  setDealFlags: (gameId: string, dealId: string, flags: Partial<DealFlags>) => void

  // Getters
  activeGame: () => Game | null
  getGame: (gameId: string) => Game | undefined
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      games: [],
      activeGameId: null,

      setActiveGame: (gameId) => set({ activeGameId: gameId }),

      // ─────────────────────────────────────────────
      // PARTIES
      // ─────────────────────────────────────────────

      createGame: (playerNames, startingScores = []) => {
        if (playerNames.length < MIN_PLAYERS || playerNames.length > MAX_PLAYERS) {
          throw new Error('Une partie doit compter de 4 à 7 joueurs.')
        }
        const players: Player[] = playerNames.map((name, i) => ({
          id: uuidv4(),
          name: name.trim(),
          avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
        }))

        const scores: Record<string, number> = {}
        players.forEach((p, i) => (scores[p.id] = startingScores[i] ?? 0))

        const game: Game = {
          id: uuidv4(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          players,
          deals: [],
          currentDealIndex: 0,
          status: 'ongoing',
          scores,
        }

        set(state => ({ games: [game, ...state.games], activeGameId: game.id }))
        return game
      },

      finishGame: (gameId) => {
        set(state => ({
          games: state.games.map(g =>
            g.id === gameId ? { ...g, status: 'finished', updatedAt: Date.now() } : g
          ),
        }))
      },

      deleteGame: (gameId) => {
        set(state => ({
          games: state.games.filter(g => g.id !== gameId),
          activeGameId: state.activeGameId === gameId ? null : state.activeGameId,
        }))
      },

      // ─────────────────────────────────────────────
      // DONNES
      // ─────────────────────────────────────────────

      startNextDeal: (gameId) => {
        const game = get().games.find(g => g.id === gameId)
        if (!game) throw new Error(`Game ${gameId} not found`)
        const pendingDeal = game.deals.find(deal => deal.result === null)
        if (pendingDeal) return pendingDeal
        const dealNumber = getNextDealNumber(game.deals)

        const lastDeal = game.deals[game.deals.length - 1]
        const lastContractType = lastDeal?.contract?.type

        const deal: Deal = {
          id: uuidv4(),
          dealNumber,
          ...getDealLineup(game.players, dealNumber),
          contract: null,
          result: null,
          flags: {
            isDoubled: false,
            isRedeal: false,
            isBrimborion: lastContractType === 'trou' || lastContractType === 'trou_royal',
          },
        }

        set(state => ({
          games: state.games.map(g =>
            g.id === gameId
              ? {
                  ...g,
                  deals: [...g.deals, deal],
                  currentDealIndex: g.deals.length,
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))

        return deal
      },

      handleSpecialScenario: (gameId, contract) => {
        const game = get().games.find(g => g.id === gameId)
        if (!game) throw new Error(`Game ${gameId} not found`)

        const currentDeal = game.deals.find(d => d.result === null)
        if (!currentDeal) throw new Error('No current deal found')

        // Créer un résultat automatique (la donne n'est pas jouée)
        const participantIds = getDealPlayers(game.players, currentDeal).map(player => player.id)
        const noPoints = Object.fromEntries(participantIds.map(id => [id, 0]))
        const roles = Object.fromEntries(participantIds.map(id => [id, 'adversaire' as const]))
        const result: DealResult = { tricksByPlayer: noPoints, pointsDelta: noPoints, success: false }

        // Créer une nouvelle donne avec même numéro, même croupier, mais doublée
        const doubledDeal: Deal = {
          id: uuidv4(),
          dealNumber: currentDeal.dealNumber,
          dealerId: currentDeal.dealerId,
          participantIds,
          contract: null,
          result: null,
          flags: {
            isDoubled: true,
            isRedeal: false,
            isBrimborion: false,
          },
        }

        set(state => ({
          games: state.games.map(g =>
            g.id === gameId
              ? {
                  ...g,
                  deals: [
                    ...g.deals.map(d => d.id === currentDeal.id ? { ...d, contract: { ...contract, roles }, result } : d),
                    doubledDeal,
                  ],
                  currentDealIndex: g.deals.length,
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))
      },

      setContract: (gameId, dealId, contract) => {
        set(state => ({
          games: state.games.map(g =>
            g.id === gameId
              ? {
                  ...g,
                  deals: g.deals.map(d => {
                    if (d.id !== dealId) return d
                    const roles = Object.fromEntries(
                      getDealPlayers(g.players, d).map(({ id }) => [id, contract.roles[id] ?? 'adversaire'])
                    )
                    return { ...d, contract: { ...contract, roles } }
                  }),
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))
      },

      submitResult: (gameId, dealId, submittedTricks) => {
        const game = get().games.find(g => g.id === gameId)
        if (!game) return

        const deal = game.deals.find(d => d.id === dealId)
        if (!deal || !deal.contract || deal.result) return

        const contract = deal.contract
        const players = getDealPlayers(game.players, deal)
        const tricksByPlayer = Object.fromEntries(players.map(({ id }) => [id, submittedTricks[id] ?? 0]))
        const dealWithTricks: Deal = {
          ...deal,
          result: { tricksByPlayer, pointsDelta: {}, success: false },
        }
        const pointsDelta = computePoints(dealWithTricks, players)

        const entries = players.map(({ id }) => [id, contract.roles[id]] as const)
        const negativeIds = entries.filter(([, role]) => role === 'misere_player').map(([id]) => id)
        const contractorIds = entries
          .filter(([, role]) => ['proposant', 'emballeur', 'solo_player', 'trou_holder'].includes(role))
          .map(([id]) => id)
        const contractorTricks = contractorIds.reduce((sum, id) => sum + (tricksByPlayer[id] ?? 0), 0)
        const success = negativeIds.length > 0
          ? negativeIds.some(id => hasWonNegativeContract(dealWithTricks, id))
          : contractorTricks >= contract.target

        const result: DealResult = { tricksByPlayer, pointsDelta, success }
        const deals = game.deals.map(d => (d.id === dealId ? { ...d, result } : d))

        // Si c'est un trou (réussi ou raté), créer une donne brimborion suivante
        if (contract.type === 'trou' || contract.type === 'trou_royal') {
          const dealNumber = deal.dealNumber + 1
          const brimborionDeal: Deal = {
            id: uuidv4(),
            dealNumber,
            ...getDealLineup(game.players, dealNumber),
            contract: null,
            result: null,
            flags: {
              isDoubled: false,
              isRedeal: false,
              isBrimborion: true,
            },
          }

          deals.push(brimborionDeal)
        }

        // Mise à jour des scores cumulés
        const newScores = { ...game.scores }
        for (const [playerId, pts] of Object.entries(pointsDelta)) {
          newScores[playerId] = (newScores[playerId] ?? 0) + pts
        }

        set(state => ({
          games: state.games.map(g =>
            g.id === gameId
              ? {
                  ...g,
                  deals,
                  currentDealIndex: deals.length - 1,
                  scores: newScores,
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))
      },

      cancelLastDeal: (gameId) => {
        const game = get().games.find(g => g.id === gameId)
        if (!game) return

        const lastCompleted = [...game.deals].reverse().find(deal => deal.result !== null)
        if (!lastCompleted) return

        // Une donne et ses redonnes portent le même numéro.
        const firstRemovedIndex = game.deals.findIndex(deal => deal.dealNumber === lastCompleted.dealNumber)
        const removedDeals = game.deals.slice(firstRemovedIndex)
        const newDeals = game.deals.slice(0, firstRemovedIndex)
        const firstRemovedDeal = removedDeals[0]
        if (firstRemovedDeal.flags.isBrimborion) {
          newDeals.push({ ...firstRemovedDeal, contract: null, result: null })
        }

        // Retirer seulement les points attribués, pour conserver les scores de départ.
        const newScores = { ...game.scores }
        for (const deal of removedDeals) {
          if (!deal.result) continue
          for (const [playerId, points] of Object.entries(deal.result.pointsDelta)) {
            newScores[playerId] = (newScores[playerId] ?? 0) - points
          }
        }
        const newCurrentDealIndex = Math.max(0, newDeals.length - 1)

        set(state => ({
          games: state.games.map(g =>
            g.id === gameId
              ? {
                  ...g,
                  deals: newDeals,
                  scores: newScores,
                  currentDealIndex: newCurrentDealIndex,
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))
      },

      setDealFlags: (gameId, dealId, flags) => {
        set(state => ({
          games: state.games.map(g =>
            g.id === gameId
              ? {
                  ...g,
                  deals: g.deals.map(d =>
                    d.id === dealId ? { ...d, flags: { ...d.flags, ...flags } } : d
                  ),
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))
      },

      // ─────────────────────────────────────────────
      // GETTERS
      // ─────────────────────────────────────────────

      activeGame: () => {
        const { games, activeGameId } = get()
        return games.find(g => g.id === activeGameId) ?? null
      },

      getGame: (gameId) => {
        return get().games.find(g => g.id === gameId)
      },
    }),
    {
      name: 'whist-storage', // clé localStorage
      version: 2,
      partialize: ({ games, activeGameId }) => ({ games, activeGameId }),
      migrate: (persistedState, version) => {
        const state = persistedState as Pick<AppStore, 'games' | 'activeGameId'>
        if (version >= 2) return state
        return {
          ...state,
          games: state.games.map(game => ({
            ...game,
            deals: game.deals.map(deal => {
              const { contract } = deal
              if (deal.result || contract?.type !== 'trou_royal' || !contract.suit) return deal
              return { ...deal, contract: { ...contract, target: getTrouRoyalTarget(contract.suit) } }
            }),
          })),
        }
      },
    }
  )
)
