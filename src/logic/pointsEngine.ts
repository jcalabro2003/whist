import type { Deal, Player } from '../types'
import {
  EMBALLAGE_TABLE,
  TROU_TABLE,
  SOLO_TABLE,
  ABONDANCE_TABLE,
  SOLO_CHELEM_TABLE,
  NEGATIVE_TABLE,
} from './pointsTables'

/**
 * Calcule les deltas de points pour une donne terminée.
 * Retourne un objet { playerId: delta } dont la somme est toujours 0.
 */
export function computePoints(deal: Deal, players: Player[]): Record<string, number> {


  if (!deal.contract || !deal.result) {
    throw new Error('La donne doit avoir un contrat et un résultat')
  }

  const { contract, result, flags } = deal
  const { type, target, roles } = contract
  const { tricksByPlayer } = result


  const playerIds = players.map(p => p.id)
  let delta: Record<string, number> = {}
  playerIds.forEach(id => (delta[id] = 0))


  const contractorIds = playerIds.filter(
  id => roles[id] === 'proposant' || roles[id] === 'emballeur' || roles[id] === 'solo_player')

  const adversaryIds = playerIds.filter(id => roles[id] === 'adversaire')

  const contractorTricks = contractorIds.reduce((sum, id) => sum + (tricksByPlayer[id] ?? 0), 0)

  // -----------------------------------------------
  // EMBALLAGE (8 à 13)
  // -----------------------------------------------
  if (type === 'emballage') {

    const table = EMBALLAGE_TABLE[target]

    const ctrtPoints = table[contractorTricks]

    // Distribution : les contractants gagnent/perdent, les adversaires se partagent l'inverse
    const AdvPoints = -ctrtPoints


    contractorIds.forEach(id => (delta[id] = ctrtPoints))
    adversaryIds.forEach(id => (delta[id] = AdvPoints))

  }

  // -----------------------------------------------
  // TROU / TROU ROYAL (8 ou 9 plis, à deux)
  // -----------------------------------------------
  else if (type === 'trou' || type === 'trou_royal') {


    const table = TROU_TABLE[target]

    const ctrtPoints = table[contractorTricks]

    // Distribution : les contractants gagnent/perdent, les adversaires se partagent l'inverse
    const AdvPoints = -ctrtPoints


    contractorIds.forEach(id => (delta[id] = ctrtPoints))
    adversaryIds.forEach(id => (delta[id] = AdvPoints))

  }

  // -----------------------------------------------
  // SOLO (6 à 8)
  // -----------------------------------------------
  else if (type === 'solo') {

    const table = SOLO_TABLE[target]

    const ctrtPoints = table[contractorTricks]

    contractorIds.forEach(id => (delta[id] = ctrtPoints))
    const perAdv = Math.round(-ctrtPoints / adversaryIds.length)
    adversaryIds.forEach(id => (delta[id] = perAdv))

  }

  // -----------------------------------------------
  // ABONDANCE (9 à 12)
  // -----------------------------------------------
  else if (type === 'abondance') {

    const table = ABONDANCE_TABLE[target]

    const ctrtPoints = table[contractorTricks]

    contractorIds.forEach(id => (delta[id] = ctrtPoints))
    const perAdv = Math.round(-ctrtPoints / adversaryIds.length)
    adversaryIds.forEach(id => (delta[id] = perAdv))

  }

  // -----------------------------------------------
  // SOLO CHELEM (exactement 13 plis)
  // -----------------------------------------------
  else if (type === 'solo_chelem') {

    const table = SOLO_CHELEM_TABLE[target]

    const ctrtPoints = table[contractorTricks]

    contractorIds.forEach(id => (delta[id] = ctrtPoints))
    const perAdv = Math.round(-ctrtPoints / adversaryIds.length)
    adversaryIds.forEach(id => (delta[id] = perAdv))
  }
  // -----------------------------------------------
  // CONTRATS NÉGATIFS (Petite Misère, Piccolo, Grande Misère, Misère Étalée)
  // -----------------------------------------------
  else if (['petite_misere', 'piccolo', 'grande_misere', 'misere_etalee'].includes(type)) {
    delta = computeNegativePoints(deal, players)
  }

  // -----------------------------------------------
  // TOUR DE PASSE / JEU BLANC (pas de points, mais la prochaine donne est doublée)
  // -----------------------------------------------
  else if (type === 'tour_de_passe' || type === 'jeu_blanc') {
    playerIds.forEach(id => (delta[id] = 0))
  }

  // Appliquer le doublement si nécessaire
  if (flags.isDoubled) {
    playerIds.forEach(id => (delta[id] = delta[id] * 2))
  }

  // Assertion : la somme doit être 0
  const sum = playerIds.reduce((s, id) => s + delta[id], 0)
  if (Math.abs(sum) > 1) {
    console.warn(`⚠️ Somme des points = ${sum} (devrait être 0)`, delta)
  }

  return delta
}

/**
 * Logique spéciale pour les contrats négatifs.
 * Plusieurs joueurs peuvent jouer le même contrat simultanément.
 *
 * Tables extraites des règles (base = points par contrat) :
 * Petite Misère: 18 | Piccolo: 24 | Grande Misère: 36 | Misère Étalée: 48
 *
 * Résultats (N joueurs, M gagnants) selon la table officielle :
 * 1 joueur :
 *   - Gagné  : +base pour le joueur, -base/3 pour chaque adversaire
 *   - Perdu  : -base pour le joueur, +base/3 pour chaque adversaire
 * 2 joueurs :
 *   - 0 gagnant : chacun -base*2/3, adv commun +base*2/3 chacun... (voir table)
 *   - 1 gagnant : gagnant +base*4/3, perdant -base*4/3... 
 *   - 2 gagnants: chacun +base*2/3, adv -base*2/3
 * 3 joueurs :
 *   - Voir table complète dans les règles
 */
function computeNegativePoints(deal: Deal, players: Player[]): Record<string, number> {


  const { contract, result } = deal
  if (!contract || !result) return {}

  const playerIds = players.map(p => p.id)
  const delta: Record<string, number> = {}
  playerIds.forEach(id => (delta[id] = 0))


  const typeKey = contract.type as keyof typeof NEGATIVE_TABLE
  const base = NEGATIVE_TABLE[typeKey].base


  // Joueurs qui jouent le contrat négatif
  const miserePlayerIds = playerIds.filter(id => contract.roles[id] === 'misere_player')
  const adversaryIds = playerIds.filter(id => !miserePlayerIds.includes(id))

  // Objectif de plis pour le succès
  const targetTricks = contract.type === 'piccolo' ? 1 : 0

  // Déterminer qui a gagné parmi les joueurs misère
  const winners = miserePlayerIds.filter(id => {
    const tricks = result.tricksByPlayer[id] ?? 0
    return contract.type === 'piccolo' ? tricks === 1 : tricks === 0
  })
  const losers = miserePlayerIds.filter(id => !winners.includes(id))


  const N = miserePlayerIds.length // nombre de joueurs misère
  const M = winners.length // nombre de gagnants


  // Application de la table officielle
  if (N === 1) {
    const [playerId] = miserePlayerIds
    if (M === 1) {
      // Gagné
      delta[playerId] = base
      adversaryIds.forEach(id => (delta[id] = -Math.round(base / adversaryIds.length)))
    } else {
      // Perdu
      delta[playerId] = -base
      adversaryIds.forEach(id => (delta[id] = Math.round(base / adversaryIds.length)))
    }
  } else if (N === 2) {
    if (M === 0) {
      // 2 joueurs, 0 gagnants : chacun perd base*2/3 (~base*0.67)
      miserePlayerIds.forEach(id => (delta[id] = -Math.round((base * 2) / 3)))
      adversaryIds.forEach(id => (delta[id] = Math.round((base * 2) / 3)))
    } else if (M === 1) {
      // 2 joueurs, 1 gagnant
      winners.forEach(id => (delta[id] = Math.round((base * 4) / 3)))
      losers.forEach(id => (delta[id] = -Math.round((base * 4) / 3)))
      adversaryIds.forEach(id => (delta[id] = 0))
    } else {
      // 2 joueurs, 2 gagnants
      miserePlayerIds.forEach(id => (delta[id] = Math.round((base * 2) / 3)))
      adversaryIds.forEach(id => (delta[id] = -Math.round((base * 2) /3)))
    }
  } else if (N === 3) {
    if (M === 0) {
      miserePlayerIds.forEach(id => (delta[id] = -Math.round(base / 3)))
      adversaryIds.forEach(id => (delta[id] = Math.round(base)))
    } else if (M === 1) {
      winners.forEach(id => (delta[id] = Math.round((base * 5) / 3)))
      losers.forEach(id => (delta[id] = -Math.round(base)))
      adversaryIds.forEach(id => (delta[id] = Math.round(base / 3)))
    } else if (M === 2) {
      winners.forEach(id => (delta[id] = Math.round(base)))
      losers.forEach(id => (delta[id] = -Math.round((base * 5) / 3)))
      adversaryIds.forEach(id => (delta[id] = -Math.round(base / 3)))
    } else {
      // 3 gagnants
      miserePlayerIds.forEach(id => (delta[id] = Math.round(base / 3)))
      adversaryIds.forEach(id => (delta[id] = -base))
    }
  }

  return delta
}

/**
 * Recalcule les scores cumulés depuis zéro à partir de l'historique des donnes.
 * Utile pour la reprise après une correction.
 */
export function recomputeAllScores(
  deals: Deal[],
  players: Player[]
): Record<string, number> {

  const scores: Record<string, number> = {}
  players.forEach(p => (scores[p.id] = 0))

  for (const deal of deals) {
    if (deal.result?.pointsDelta) {
      for (const [playerId, pts] of Object.entries(deal.result.pointsDelta)) {
        scores[playerId] = (scores[playerId] ?? 0) + pts
      }
    } else {
    }
  }

  return scores
}

/**
 * Génère un label lisible pour un contrat.
 */
export function contractLabel(deal: Deal): string {
  if (!deal.contract) return '—'
  const { type, target, suit } = deal.contract
  const suitLabel: Record<string, string> = {
    coeur: '♥', carreau: '♦', trefle: '♣', pique: '♠',
  }
  const s = suit ? ` ${suitLabel[suit]}` : ''

  switch (type) {
    case 'emballage': return `Emballage ${target}${s}`
    case 'solo': return `Solo ${target}${s}`
    case 'abondance': return `Abondance ${target}${s}`
    case 'solo_chelem': return `Solo Chelem${s}`
    case 'petite_misere': return 'Petite Misère'
    case 'piccolo': return `Piccolo`
    case 'grande_misere': return 'Grande Misère'
    case 'misere_etalee': return 'Misère Étalée'
    case 'trou': return `Trou ${target}${s}`
    case 'trou_royal': return `Trou Royal ${target}${s}`
    case 'tour_de_passe': return 'Tour de passe'
    case 'jeu_blanc': return 'Jeu blanc'
    default: return '—'
  }
}
