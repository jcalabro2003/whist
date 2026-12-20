import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import type { Game, Player, Deal, Contract, DealResult, DealFlags } from '../types'
import { computePoints, recomputeAllScores } from '../logic/pointsEngine'

const AVATAR_COLORS = ['#e05252', '#9b5dd4', '#4a9e6b', '#4a7bc4']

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
  createRedealWithSameDealer: (gameId: string, previousDealerId: string) => Deal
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

        // Le numéro de donne est basé sur le plus grand numéro existant, pas sur le nombre total de deals
        const maxDealNumber = Math.max(...game.deals.map(d => d.dealNumber), 0)
        const dealNumber = maxDealNumber + 1
        // Croupier : rotation dans l'ordre des joueurs
        const dealerIndex = (dealNumber - 1) % game.players.length
        const dealerId = game.players[dealerIndex].id

        // La donne est-elle doublée ? (suite à un tour de passe)
        const lastDeal = game.deals[game.deals.length - 1]
        const isDoubled = lastDeal?.contract?.type === 'tour_de_passe' || lastDeal?.flags.isRedeal
        // Brimborion est maintenant géré dans submitResult quand un trou réussit

        const deal: Deal = {
          id: uuidv4(),
          dealNumber,
          dealerId,
          contract: null,
          result: null,
          flags: {
            isDoubled: false,
            isRedeal: false,
            isBrimborion: false,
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

      createRedealWithSameDealer: (gameId, previousDealerId) => {
        const game = get().games.find(g => g.id === gameId)
        if (!game) throw new Error(`Game ${gameId} not found`)

        const maxDealNumber = Math.max(...game.deals.map(d => d.dealNumber), 0)
        const dealNumber = maxDealNumber + 1
        
        const deal: Deal = {
          id: uuidv4(),
          dealNumber,
          dealerId: previousDealerId,
          contract: null,
          result: null,
          flags: {
            isDoubled: true,
            isRedeal: true,
            isBrimborion: false,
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
        const tricksByPlayer: Record<string, number> = {}
        const pointsDelta: Record<string, number> = {}
        game.players.forEach(p => {
          tricksByPlayer[p.id] = 0
          pointsDelta[p.id] = 0
        })
        const result: DealResult = { tricksByPlayer, pointsDelta, success: false }

        // Définir le contrat et le résultat pour la donne actuelle
        set(state => ({
          games: state.games.map(g =>
            g.id === gameId
              ? {
                  ...g,
                  deals: g.deals.map(d =>
                    d.id === currentDeal.id
                      ? { ...d, contract, result }
                      : d
                  ),
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))

        // Créer une nouvelle donne avec même numéro, même croupier, mais doublée
        const doubledDeal: Deal = {
          id: uuidv4(),
          dealNumber: currentDeal.dealNumber,
          dealerId: currentDeal.dealerId,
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
                  deals: [...g.deals, doubledDeal],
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
                  deals: g.deals.map(d => (d.id === dealId ? { ...d, contract } : d)),
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))
      },

      submitResult: (gameId, dealId, tricksByPlayer) => {
        const game = get().games.find(g => g.id === gameId)
        if (!game) return

        const deal = game.deals.find(d => d.id === dealId)
        if (!deal || !deal.contract) return

        // Calcul des points
        const dealWithTricks: Deal = {
          ...deal,
          result: { tricksByPlayer, pointsDelta: {}, success: false },
        }
        const pointsDelta = computePoints(dealWithTricks, game.players)

        // Succès du contrat (au moins un contractant a atteint sa cible)
        const contractorIds = Object.entries(deal.contract.roles)
          .filter(([, role]) => ['proposant', 'emballeur', 'solo_player', 'trou_holder', 'misere_player'].includes(role))
          .map(([id]) => id)
        const contractorTricks = contractorIds.reduce((sum, id) => sum + (tricksByPlayer[id] ?? 0), 0)
        const success = contractorTricks >= deal.contract.target

        const result: DealResult = { tricksByPlayer, pointsDelta, success }

        // Si c'est un trou (réussi ou raté), créer une donne brimborion suivante
        if (deal.contract.type === 'trou' || deal.contract.type === 'trou_royal') {
          const maxBrimborionNumber = Math.max(...game.deals.map(d => d.dealNumber), 0)
          const dealNumber = maxBrimborionNumber + 1
          // Croupier suivant
          const dealerIndex = (dealNumber - 1) % game.players.length
          const dealerId = game.players[dealerIndex].id

          const brimborionDeal: Deal = {
            id: uuidv4(),
            dealNumber,
            dealerId,
            contract: null,
            result: null,
            flags: {
              isDoubled: false,
              isRedeal: false,
              isBrimborion: true,
            },
          }

          set(state => ({
            games: state.games.map(g =>
              g.id === gameId
                ? {
                    ...g,
                    deals: [...g.deals, brimborionDeal],
                    currentDealIndex: g.deals.length,
                    updatedAt: Date.now(),
                  }
                : g
            ),
          }))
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
                  deals: g.deals.map(d => (d.id === dealId ? { ...d, result } : d)),
                  scores: newScores,
                  updatedAt: Date.now(),
                }
              : g
          ),
        }))
      },

      cancelLastDeal: (gameId) => {
        const game = get().games.find(g => g.id === gameId)
        if (!game || game.deals.length === 0) return

        const removedDeal = game.deals[game.deals.length - 1]
        let newDeals = game.deals.slice(0, -1)

        // Si la dernière donne était une redonne doublée issue d'un Jeu blanc / Tour de passe,
        // supprimer également l'entrée 'jeu_blanc' / 'tour_de_passe' qui la précède.
        const previousDeal = newDeals[newDeals.length - 1]
        if (
          removedDeal.flags.isDoubled &&
          previousDeal?.contract?.type &&
          ['jeu_blanc', 'tour_de_passe'].includes(previousDeal.contract.type) &&
          previousDeal.dealNumber === removedDeal.dealNumber
        ) {
          newDeals = newDeals.slice(0, -1)
        }

        const newScores = recomputeAllScores(newDeals, game.players)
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
      version: 1,
    }
  )
)
