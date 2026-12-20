# 🃏 Whist — Gestionnaire de parties

Application PWA pour gérer les parties de Whist en temps réel.

## Démarrage rapide

Utilisez Node.js 22 ou une version supérieure. Avec nvm, lancez `nvm install` puis `nvm use` dans le dossier du projet.

```bash
npm install
npm run dev
```

L'app tourne sur http://localhost:5173

## Build et déploiement

```bash
npm run build
```

Le dossier `dist/` est généré. Pour déployer sur **Vercel** :

1. Crée un compte sur [vercel.com](https://vercel.com)
2. `npm i -g vercel`
3. `vercel` dans le dossier du projet
4. Partage le lien à tes amis !

## Installation sur téléphone

### iPhone (Safari)
1. Ouvre le lien dans Safari
2. Tape l'icône de partage ↑
3. "Sur l'écran d'accueil"

### Android (Chrome)
1. Ouvre le lien dans Chrome
2. Menu ⋮ → "Ajouter à l'écran d'accueil"

## Structure du projet

```
src/
├── types/          # Types TypeScript (Game, Deal, Contract...)
├── logic/
│   ├── pointsTables.ts   # Tables de points officielles
│   └── pointsEngine.ts   # Calcul des points
├── store/
│   └── useAppStore.ts    # État global Zustand + persistance localStorage
└── components/
    ├── screens/
    │   ├── HomeScreen.tsx    # Accueil / liste des parties
    │   ├── SetupScreen.tsx   # Création de partie
    │   └── GameScreen.tsx    # Écran principal en jeu
    └── modals/
        ├── ContractModal.tsx # Saisie du contrat (wizard)
        └── ResultModal.tsx   # Saisie du résultat + preview points
```

## Règles implémentées

- ✅ Tous les contrats (Emballage 8-13, Solo 6-8, Abondance 9-12, Solo Chelem)
- ✅ Contrats négatifs (Petite Misère, Piccolo, Grande Misère, Misère Étalée)
- ✅ Trou et Trou Royal
- ✅ Tour de passe (donne suivante doublée)
- ✅ Tables de points officielles
- ✅ Vérification somme = 0
- ✅ Sauvegarde automatique (localStorage)
- ✅ Annulation de la dernière donne
- ✅ Historique des donnes

## Prochaines features

- [ ] Règles spéciales : Passe Trou, Brimborion, Jeu blanc
- [ ] Migration vers les stores (React Native / Expo)
- [ ] Statistiques par joueur
- [ ] Export PDF de la partie
