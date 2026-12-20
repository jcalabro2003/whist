// ============================================================
// TABLES DE POINTS — extraites des règles Whist V14.03
// Structure : [tricksWon] -> { ctrt: points contractant, adv: points adversaire }
// Pour les contrats négatifs, voir computeNegativePoints()
// ============================================================

// Emballage : points du contractant (Ctrt) selon les plis remportés
// La ligne 13 plis correspond au bonus grand chelem
export const EMBALLAGE_TABLE: Record<number, Record<number, number>> = {
  8:  { 0:-21, 1:-19, 2:-17, 3:-15, 4:-13, 5:-11, 6:-9, 7:-7, 8:5,  9:7,  10:9,  11:11, 12:13, 13:20 },
  9:  { 0:-23, 1:-21, 2:-19, 3:-17, 4:-15, 5:-13, 6:-11, 7:-9, 8:-7, 9:5,  10:7,  11:9,  12:11, 13:18 },
  10: { 0:-25, 1:-23, 2:-21, 3:-19, 4:-17, 5:-15, 6:-13, 7:-11, 8:-9, 9:-7, 10:5, 11:7,  12:9,  13:16 },
  11: { 0:-27, 1:-25, 2:-23, 3:-21, 4:-19, 5:-17, 6:-15, 7:-13, 8:-11, 9:-9, 10:-7, 11:5, 12:7,  13:14 },
  12: { 0:-29, 1:-27, 2:-25, 3:-23, 4:-21, 5:-19, 6:-17, 7:-15, 8:-13, 9:-11, 10:-9, 11:-7, 12:5, 13:12 },
  13: { 0:-31, 1:-29, 2:-27, 3:-25, 4:-23, 5:-21, 6:-19, 7:-17, 8:-15, 9:-13, 10:-11, 11:-9, 12:-7, 13:10 },
}

// Adversaires Emballage : symétrique (Adv = -Ctrt sauf ligne 13)
// Adv reçoit le signe opposé du Ctrt sauf pour 13 plis (cas spécial +10 chacun)

// Trou 8 et Trou 9 : fixe peu importe les plis (sauf si capot)
export const TROU_TABLE: Record<number, Record<number, number>> = {
  8:  { 0:-16, 1:-16, 2:-16, 3:-16, 4:-16, 5:-16, 6:-16, 7:-16, 8:16,  9:16,  10:16,  11:16, 12:16, 13:30 },
  9:  { 0:-16, 1:-16, 2:-16, 3:-16, 4:-16, 5:-16, 6:-16, 7:-16, 8:-16,  9:16,  10:16,  11:16, 12:16, 13:30 }
}

// Solo
export const SOLO_TABLE: Record<number, Record<number, number>> = {
  6: { 0:-33, 1:-30, 2:-27, 3:-24, 4:-21, 5:-18, 6:15, 7:21, 8:27, 9:27, 10:27, 11:27, 12:27, 13:27 },
  7: { 0:-36, 1:-33, 2:-30, 3:-27, 4:-24, 5:-21, 6:-18, 7:15, 8:21, 9:21, 10:21, 11:21, 12:21, 13:21 },
  8: { 0:-39, 1:-36, 2:-33, 3:-30, 4:-27, 5:-24, 6:-21, 7:-18, 8:15, 9:15, 10:15, 11:15, 12:15,	13:15 },
}
// Adversaires Solo : Adv = -(Ctrt / 3) arrondi (chaque adversaire paie 1/3)
// Solo 6: adv = -5 si gagné (3x-5 = -15 = +15 pour le solo)
// Points adversaire solo : Ctrt positif -> chaque adv paie Ctrt/3
// Points adversaire solo : Ctrt négatif -> chaque adv gagne |Ctrt|/3

// Abondance
export const ABONDANCE_TABLE: Record<number, Record<number, number>> = {
  9:  { 0:-30, 1:-30, 2:-30, 3:-30, 4:-30, 5:-30, 6:-30, 7:-30, 8:-30, 9:30, 10:30, 11:30, 12:30, 13:30 },
  10: { 0:-45, 1:-45, 2:-45, 3:-45, 4:-45, 5:-45, 6:-45, 7:-45, 8:-45, 9:-45, 10:45, 11:45, 12:45, 13:45 },
  11: { 0:-60, 1:-60, 2:-60, 3:-60, 4:-60, 5:-60, 6:-60, 7:-60, 8:-60, 9:-60, 10:-60, 11:60, 12:60, 13:60 },
  12: { 0:-75, 1:-75, 2:-75, 3:-75, 4:-75, 5:-75, 6:-75, 7:-75, 8:-75, 9:-75, 10:-75, 11:-75, 12:75, 13:75 },
}
// Adversaires Abondance: chaque adv = -(Ctrt / 3)
// Abondance 9: adv = -10 si gagné, +10 si perdu

// Solo Chelem
export const SOLO_CHELEM_TABLE: Record<number, Record<number, number>> = {
  13: { 0:-90, 1:-90, 2:-90, 3:-90, 4:-90, 5:-90, 6:-90, 7:-90, 8:-90, 9:-90, 10:-90, 11:-90, 12:-90, 13:90 }
}
// D'après la table: Ctrt = +90 si 13 plis, -90 sinon. Adv = -90 si gagné (répartis entre 3 adversaires... à confirmer logique)
// La table indique: 0 pli -> Ctrt:-90, Adv:+90 (par adversaire)

// Contrats négatifs
export const NEGATIVE_TABLE = {
  petite_misere: { base: 18 },  // 0 sur 12 (carte écartée)
  piccolo:       { base: 24 },  // 1 sur 13
  grande_misere: { base: 36 },  // 0 sur 13
  misere_etalee: { base: 48 },  // 0 sur 13, cartes visibles
}
// Logique de distribution pour N joueurs qui jouent le même contrat négatif:
// Voir computeNegativePoints() dans pointsEngine.ts
