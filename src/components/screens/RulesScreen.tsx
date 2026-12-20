import { useMemo } from 'react'

interface Props {
  onBack: () => void
}

const rulesMarkdown = `## Aperçu


- **4 personnes**, chacune jouant pour elle-même.
- Pas d’**équipe** fixe, alliances variant à chaque donne.
- Gain ou perte de **points** à chaque donne
- **Gagnant·e** : personne avec le plus de points à la fin.


## Distribution des cartes


- **Première donne** : distribution des cartes pour trier sa main (ni enchère, ni jeu).
- **Autres donnes** : cartes rassemblées (pas de mélange), coupées, puis redistribuées.
- Cartes distribuées par **4, 5 puis 4**.
- **Croupier·ère** : chacun·e remplit à son tour le rôle de croupier·ère.
- **Personne commençant** : la ou le joueur·se à gauche de la ou du croupier·ère.
- **Jeu blanc** : si aucune figure (As, Roi, Dame et Valet) dans le jeu d'au moins une personne, redonne par le ou la même croupier·ère (points doublés et cartes triées avant la redonne par chaque personne afin de refaire un jeu).
- **Maldonne** : si la distribution est mal faite, redonne par le ou la même croupier·ère (points non doublés et cartes triées avant la redonne par chaque personne afin de refaire un jeu).
- **Brimborion** : après une donne où *Trou* remporte les enchères, distribution en 6-5-6 aux 3 autres joueur·ses, la dernière carte est pour la ou le croupier·ère.
  Chacun·e donne 5 cartes à la ou au croupier·ère.
  Celle-ci ou celui-ci rend ensuite aléatoirement 1 carte par personne.


## Précisions de jeu


- ***Whist = Silence*** : Pendant toute la durée d’une donne (de la distribution jusqu’au dernier pli), il est strictement interdit de parler de la partie en cours ou de donner une quelconque information sur celle-ci. Une pénalité de 12 points (-9 pour la personne sanctionnée, +3 pour les autres) peut être appliquée à la personne ayant parlé, sur décision des trois autres joueur·ses. Le jeu se poursuit ensuite normalement. La personne lésée peut demander l’annulation de la donne si les paroles compromettent clairement sa réussite. En cas de récidive, l’exclusion de la table peut être demandée ; la personne exclue reçoit alors 0 point de jeu pour l’ensemble du ou des tours disputés à cette table.
  Permis : *Quel est l'atout ?*, *Combien doit-on encore faire de plis ?*, etc.
  Non permis : *Le 9 est bon*, *Le pli est déjà à nous*, *Il reste 3 atouts*, etc.
- **Carte à jouer** : On doit toujours jouer une carte de la même couleur que la carte qui a été rentrée.
  Si cela n'est pas possible, n'importe quelle carte peut être jouée. Couper (jouer un atout) n’est pas obligatoire.
- **Carte posée** : Toute carte face visible touchant la table est considérée comme jouée et ne peut plus être modifiée. La seule exception à cette règle est si une personne se rend compte qu'elle n'a pas suivi la couleur demandée alors qu'elle pouvait le faire.
- **Ordre des cartes** : l'As est la carte la plus élevée, suivi du Roi, de la Dame, du Valet et ainsi de suite jusqu'au 2.
- **Gagnant·e du pli** : le pli est remporté par la carte la plus haute de la couleur rentrée, ou par la plus haute d’atout si au moins un atout a été joué.
- **Résultat fixé** : Dès que le résultat du jeu est fixe, le jeu est terminé.
  Cela se produit généralement lorsqu'une personne n'a que des atouts alors que les autres n'en ont plus. Dans ce cas, il n'est pas nécessaire de jouer le reste des plis.
- **Consultation** : À tout moment, le dernier pli effectué peut être consulté par n’importe qui.
- **Points** : La somme totale de tous les points doit toujours être égale à zéro.
- **Surplis** : Avec certains contrats, il est possible de gagner des points par surpli.
- **Tournées** : Lorsqu'un joueur remporte un plis avec un As, celui-ci est invité à mettre une tournée lorsque les autres cartes du pli sont les 2, 3 et 4 de la couleur de l'As, une tournée de spéciales lorsque ces autres cartes sont le Roi, la Dame et le Valet.


## Enchères (détermination du contrat)


- **Règle générale** :
  chaque enchère doit être plus haute que l'enchère la plus élevée à ce moment (ou équivalente pour une misère emballée).
- **Passe Trou** :
  Avant même le début des enchères, chaque personne doit annoncer *Passe Trou* si elle possède moins de 3 as.
  Si une personne possède 3 ou 4 as, elle est obligée d’annoncer ***Trou*** avant le début de l'enchère.
- **Personne commençant** :
  le joueur à gauche de la ou du croupier·ère puis dans le sens des aiguilles d'une montre.
- **Attente** :
  au premier tour, le ou la premier·ère annonceur·se peut attendre.
  Dans ce cas, iel ne pourra plus qu'emballer une des autres personnes au tour suivant, sinon passer.
- **Contrat équivalent** :
  si deux contrats sont de valeur équivalente, l'atout détermine le contrat le plus élevé
- **Ordre des valeurs de l'atout** :
  Coeur, Carreau, Trèfle puis Pique
- Une fois **lié·e à un atout**, on ne peut que continuer à enchérir dans cet atout.
  Être lié·e à un atout veut dire que le joueur annonce grand chelem, abondance, solo, a emballé ou a été emballé mais que sa ou son partenaire passe.
  Annoncer un contrat négatif n’est ensuite plus possible.
  Simplement proposer un atout ne lie pas à un atout.
  Une fois **lié·e aux contrats négatifs** (Misères et Piccolo), renchérir n’est possible que dans ces contrats.
- **Passer** :
  Si une personne passe, elle ne pourra plus participer aux enchères.
- **Tour de passe** :
  Si toutes les personnes passent, les cartes sont récupérées et distribuées à nouveau par le ou la même croupier·ère.
  Les points de la prochaine donne sont doublés (pas plus que doublés si redonne)


## Contrats possibles


- **Proposition et Emballage**
  Étapes :
  Tour d’annonce :
  Nombre de plis : minimum 8 à 13 sur 13 à deux
  Atout : déterminé par le contrat
  Personne entrant : gauche de la ou du croupier·ère
  1. Proposition d'un atout (qui n’est pas encore proposé).
    Contraintes :
    - Minimum un autre personne doit pouvoir encore emballer
    - Minimum une carte de l’atout
    - Maximum 1 proposition par personne par enchère.
  2. Emballer un atout proposé. Cette personne devient l'oratrice de l'équipe pour les enchères. Elle a la possibilité d'annoncer **Passe Parole**. Dans ce cas, c'est l’annonceur·se qui a le choix de poursuivre ou non les enchères, mais une seule fois. Il est donc important d'annoncer directement si on souhaite monter de davantage qu'un pli. Comme le ou la proposant·e lorsque l’emballeur·se passe, l’emballeur·se peut continuer en solo si la ou le proposant·se passe lors d’un passe parole.
    Contraintes :
    - Maximum une personne qui emballe par atout proposé
    - Minimum une carte de l’atout
  - Proposition : 1er tour
  - Emballage : qu’importe tant que pas lié·e à un atout
- **Solo, Abondance et Solo Chelem**
  Gagner seul·e des plis avec l'atout de son choix.
  Annoncer un solo n'est possible que dans un atout que la personne a déjà proposé, à moins qu'il ne reste plus d'autres personnes pour emballer l'atout.
  Tour d’annonce :
  Nombre de plis :
  Atout : déterminé par le contrat
  Personne entrant :
  - Solo : qu’importe (tant que l’atout proposé n’est plus emballable ou qu'il n’a pas été emballé)
  - Abondance : 1er tour
  - Solo Chelem : 1er tour (ou à la suite d’une annonce Abondance)
  - Solo : minimum 6 à 8 sur 13 seul·e
  - Abondance : minimum 9 à 12 sur 13 seul·e
  - Solo Chelem : exactement 13 sur 13 seul·e
  - Solo : gauche de la ou du croupier·ère
  - Abondance et Solo Chelem : gagnant·e des enchères
- **Petite Misère, Piccolo, Grande Misère et Misère Étalée**
  Ce sont les **contrats négatifs**.
  L’objectif est de prendre 0 ou 1 pli en fonction du contrat. Plusieurs personnes peuvent jouer le même contrat en même temps (chacune pour soi).
  Pour la Petite Misère, avant la partie, chaque personne doit écarter une carte de son choix qui ne sera pas jouée.
  Avec la Misère Étalée, la personne doit mettre ses cartes sur table dès le contrat déterminé.
  Tour d’annonce : qu’importe (tant que pas lié·e à un atout)
  Nombre de plis :
  Atout : aucun
  Personne entrant : gauche de la ou du croupier·ère
  - Petite Misère : exactement 0 sur 12 seul·e(s)
  - Piccolo : exactement 1 sur 13 seul·e(s)
  - Grande Misère et Misère Étalée : exactement 0 sur 13 seul·e(s)
- **Trou et Trou Royal**
  La personne avec 3 (Trou) ou 4 (Trou Royal) As est emballée par la personne avec le dernier as (Trou) ou la plus haute de cœur qu’il lui manque (Trou Royal).
  L’emballeur·se choisit l’atout qui détermine le contrat, 8 plis pour la couleur de son As (Trou) ou Cœur (Trou Royal) et 9 plis pour un autre atout.
  Personne n'est obligé·e de jouer le trou.
  Chacun·e peut toujours renchérir au dessus du Trou.
  Tour d’annonce : Avant les enchères
  Nombre de plis : minimum 8 ou 9 sur 13 à deux (en fonction de l’atout)
  Atout : déterminé par le contrat
  Personne entrant : emballeur·se


## Échelle des contrats


Du contrat de valeur la plus basse à la plus haute :


- Emballage à 8
- Solo à 6
- Emballage à 9
- Solo à 7
- Emballage à 10
- Petite Misère
- Solo à 8
- Emballage à 11
- Emballage à 12
- Piccolo
- Emballage à 13
- Abondance à 9
Trou
- Grande Misère
- Abondance à 10
- Abondance à 11
- Misère Étalée
- Abondance à 12
- Solo Chelem


## Les points


Les tableaux suivants reprennent les points en fonction des contrats.
 Il est à noter que la colonne reprennant le nombre de plis représentent le nombre de plis remportés par la ou les personnes ayant remporté les enchères.
 Les colonnes *Ctrt* reprennent les points remportés en conséquence par la ou les personnes ayant remporté les enchères.
 Les points remportés par la ou les personnes n'ayant pas remporté les enchères sont repris par les colonnes *Adv.*.
 Pour les contrats négatifs, plusieurs personnes peuvent remporter les enchères, les colonnes *Ctrt G* et *Ctrt P* reprennent respectivement les points remportés par ces personnes en fonction de la réussite de leur contrat.


|         | Emba. 8 | Emba. 9 | Emba. 10 | Emba. 11 | Emba. 12 | Emba. 13 | Trou 8 | Trou 9 |      |      |      |      |      |      |      |      |
| ------- | ------- | ------- | -------- | -------- | -------- | -------- | ------ | ------ | ---- | ---- | ---- | ---- | ---- | ---- | ---- | ---- |
|         | Ctrt    | Adv.    | Ctrt     | Adv.     | Ctrt     | Adv.     | Ctrt   | Adv.   | Ctrt | Adv. | Ctrt | Adv. | Ctrt | Adv. | Ctrt | Adv. |
| 0 pli   | -21     | +21     | -23      | +23      | -25      | +25      | -27    | +27    | -29  | +29  | -31  | +31  | -16  | +16  | -16  | +16  |
| 1 pli   | -19     | +19     | -21      | +21      | -23      | +23      | -25    | +25    | -27  | +27  | -29  | +29  | -16  | +16  | -16  | +16  |
| 2 plis  | -17     | +17     | -19      | +19      | -21      | +21      | -23    | +23    | -25  | +25  | -27  | +27  | -16  | +16  | -16  | +16  |
| 3 plis  | -15     | +15     | -17      | +17      | -19      | +19      | -21    | +21    | -23  | +23  | -25  | +25  | -16  | +16  | -16  | +16  |
| 4 plis  | -13     | +13     | -15      | +15      | -17      | +17      | -19    | +19    | -21  | +21  | -23  | +23  | -16  | +16  | -16  | +16  |
| 5 plis  | -11     | +11     | -13      | +13      | -15      | +15      | -17    | +17    | -19  | +19  | -21  | +21  | -16  | +16  | -16  | +16  |
| 6 plis  | -9      | +9      | -11      | +11      | -13      | +13      | -15    | +15    | -17  | +17  | -19  | +19  | -16  | +16  | -16  | +16  |
| 7 plis  | -7      | +7      | -9       | +9       | -11      | +11      | -13    | +13    | -15  | +15  | -17  | +17  | -16  | +16  | -16  | +16  |
| 8 plis  | +5      | -5      | -7       | +7       | -9       | +9       | -11    | +11    | -13  | +13  | -15  | +15  | +16  | -16  | -16  | +16  |
| 9 plis  | +7      | -7      | +5       | -5       | -7       | +7       | -9     | +9     | -11  | +11  | -13  | +13  | +16  | -16  | +16  | -16  |
| 10 plis | +9      | -9      | +7       | -7       | +5       | -5       | -7     | +7     | -9   | +9   | -11  | +11  | +16  | -16  | +16  | -16  |
| 11 plis | +11     | -11     | +9       | -9       | +7       | -7       | +5     | -5     | -7   | +7   | -9   | +9   | +16  | -16  | +16  | -16  |
| 12 plis | +13     | -13     | +11      | -11      | +9       | -9       | +7     | -7     | +5   | -5   | -7   | +7   | +16  | -16  | +16  | -16  |
| 13 plis | +20     | -20     | +18      | -18      | +16      | -16      | +14    | -14    | +12  | -12  | +5   | -10  | +30  | -30  | +30  | -30  |


|         | Solo 6 | Solo 7 | Solo 8 | Abon. 9 | Abon. 10 | Abon. 11 | Abon. 12 | S. Chelem |      |      |      |      |      |      |      |      |
| ------- | ------ | ------ | ------ | ------- | -------- | -------- | -------- | --------- | ---- | ---- | ---- | ---- | ---- | ---- | ---- | ---- |
|         | Ctrt   | Adv.   | Ctrt   | Adv.    | Ctrt     | Adv.     | Ctrt     | Adv.      | Ctrt | Adv. | Ctrt | Adv. | Ctrt | Adv. | Ctrt | Adv. |
| 0 pli   | -33    | +11    | -36    | +12     | -39      | +13      | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 1 pli   | -30    | +10    | -33    | +11     | -36      | +12      | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 2 plis  | -27    | +9     | -30    | +10     | -33      | +11      | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 3 plis  | -24    | +8     | -27    | +9      | -30      | +10      | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 4 plis  | -21    | +7     | -24    | +8      | -27      | +9       | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 5 plis  | -18    | +6     | -21    | +7      | -24      | +8       | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 6 plis  | +15    | -5     | -18    | +6      | -21      | +7       | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 7 plis  | +21    | -7     | +15    | -5      | -18      | +6       | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 8 plis  | +27    | -9     | +21    | -7      | +15      | -5       | -30      | +10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 9 plis  | +27    | -9     | +21    | -7      | +15      | -5       | +30      | -10       | -45  | +15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 10 plis | +27    | -9     | +21    | -7      | +15      | -5       | +30      | -10       | +45  | -15  | -60  | +20  | -75  | +25  | -90  | +30  |
| 11 plis | +27    | -9     | +21    | -7      | +15      | -5       | +30      | -10       | +45  | -15  | +60  | -20  | -75  | +25  | -90  | +30  |
| 12 plis | +27    | -9     | +21    | -7      | +15      | -5       | +30      | -10       | +45  | -15  | +60  | -20  | +75  | -25  | -90  | +30  |
| 13 plis | +27    | -9     | +21    | -7      | +15      | -5       | +30      | -10       | +45  | -15  | +60  | -20  | +75  | -25  | +90  | -30  |


|              |     Petite Misère      |         Piccolo        |      Grande Misère     |      Misère Étalée     |
| ------------ | ------ | -------| -----|------- | -------|----- | ------ | ------ | ---- | ------ | ------ | ---- |
|              | Ctrt G | Ctrt P | Adv. | Ctrt G | Ctrt P | Adv. | Ctrt G | Ctrt P | Adv. | Ctrt G | Ctrt P | Adv. |
| 1 jou/0 gagn | /      | -18    | +6   | /      | -24    | +8   | /      | -36    | +12  | /      | -48    | +16  |
| 1 jou/1 gagn | +18    | /      | -6   | +24    | /      | -8   | +36    | /      | -12  | +48    | /      | -16  |
| 2 jou/0 gagn | /      | -12    | +12  | /      | -16    | +16  | /      | -24    | +24  | /      | -32    | +32  |
| 2 jou/1 gagn | +24    | -24    | +0   | +32    | -32    | +0   | +48    | -48    | +0   | +64    | -64    | +0   |
| 2 jou/2 gagn | +12    | /      | -12  | +16    | /      | -16  | +24    | /      | -24  | +32    | /      | -32  |
| 3 jou/0 gagn | /      | -6     | +18  | /      | -8     | +24  | /      | -12    | +36  | /      | -16    | +48  |
| 3 jou/1 gagn | +30    | -18    | +6   | +40    | -24    | +8   | +60    | -36    | +12  | +80    | -48    | +16  |
| 3 jou/2 gagn | +18    | -30    | -6   | +24    | -40    | -8   | +36    | -60    | -12  | +48    | -80    | -16  |
| 3 jou/3 gagn | +6     | /      | -18  | +8     | /      | -24  | +12    | /      | -36  | +16    | /      | -48  |
## Format du tournoi


Un nombre de participant·es multiple de 4 est possible.


### Qualifications


4 tours seront joués par chaque participant·e.
 1 tour correspond à 4 donnes.
 La composition des tables change (tirage aléatoire) au début de chaque nouveau tour qui commence avec un score vierge pour chacun·e.
 Un classement de toutes les personnes est établi sur base de tous les résultats.
 À la fin de chaque tour, des points de résultat sont attribués selon le classement à la table :
 3 points pour la ou le premier·ère, 2 pour la ou le deuxième, 1 pour la ou le troisième et 0 pour la ou le dernier·ère.
 En cas d’égalité, les points correspondants sont répartis entre les personnes concernées.
 Les points de résultat sont ensuite cumulés pour chacun·e afin d'établir le classement.
 En cas d’égalité de points de résultat, le départage se fait sur le cumul des points de jeu obtenus sur l’ensemble des tours.
 8 ou 16 personnes sont qualifiées pour la suite, selon le nombre total de participant·es.


Dans l'exemple ci-dessous, la personne A finit ses qualifications (après 4 tours) avec 4,5 points de résultat (0,5+2+1+1) et -32 points de jeu (-20-6-4-2).


| Tour 1 | Tour 2 | Tour 3 | Tour 4 |     |     |     |     |     |     |     |     |
| ------ | ------ | ------ | ------ | --- | --- | --- | --- | --- | --- | --- | --- |
| C      | 20     | 2,5    | F      | 54  | 3   | H   | 14  | 3   | J   | 34  | 3   |
| D      | 20     | 2,5    | A      | -6  | 2   | I   | 4   | 2   | K   | 2   | 2   |
| A      | -20    | 0,5    | E      | -24 | 0,5 | A   | -4  | 1   | A   | -2  | 1   |
| B      | -20    | 0,5    | G      | -24 | 0,5 | G   | -14 | 0   | L   | -34 | 0   |


*Joueur·se, points de jeu et points de résultat pour chaque tour*


### Tableau final


Les qualifié·es seront réparti·es en tables de 4 et joueront 2 tours pour les éventuels quarts et les demies tandis qu'il n'y aura 4 tours pour la finale.
 La répartition du premier tour (quarts ou demies en fonction du nombre de participant·es) sera faite en fonction du classement des qualifications.
 Les 4 ou 2 premières personnes (respectivement si quarts ou demies) seront distribuées aléatoirement entre les différentes tables, même chose pour les 4 ou 2 suivantes et ainsi de suite.
 La répartition des phases suivantes se fera de la même manière mais en fonction des classements cumulés depuis le début (expliqué ci-dessous).
 À la fin de chaque phase, 2 personnes seront qualifiées par table à la fin des 2 tours de chaque phase (quarts, demies et finale) sur base des points de jeu cumulés.
 Afin de réduire le facteur chance, chaque joueur·se commence une phase (quarts, demies ou finale) avec un bonus correspondant à la moitié des points de jeu accumulés lors de la phase précédente (respectivement qualifications, quarts ou demies).
 La ou le gagnant·e à la fin des 2 tours de la finale est désigné·e grand·e gagnant·e du tournoi.
 En cas d'égalité à la fin d'une phase qui ne permet pas de désigner le top 2 (top 1 en finale), une donne est refaite (et ce jusqu'à obtention du top recherché).
 Une personne initialement classée 4e au moment de l’égalité peut donc encore se qualifier si elle remporte les donnes de départage.


## Auteur

Romain Bervoets`

const renderMarkdown = (md: string) => {
  const escapeHtml = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const inline = (text: string) =>
    escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')

  const lines = md.split('\n')
  let html = ''
  let inList = false
  let tableRows: string[] = []

  const closeList = () => {
    if (inList) {
      html += '</ul>'
      inList = false
    }
  }

  const renderTable = (rows: string[]) => {
    if (rows.length < 2) return
    const isHeaderSeparator = (row: string) => row.trim().match(/^\|[\s\-\|:]+\|$/)
    let hasHeader = rows.length > 1 && isHeaderSeparator(rows[1])
    let tableHtml = '<table class="rules-table">'
    if (hasHeader) {
      tableHtml += '<thead><tr>'
      const cells = rows[0].split('|').slice(1, -1).map(c => c.trim())
      cells.forEach(cell => tableHtml += `<th>${inline(cell)}</th>`)
      tableHtml += '</tr></thead><tbody>'
      for (let i = 2; i < rows.length; i++) {
        tableHtml += '<tr>'
        const cells = rows[i].split('|').slice(1, -1).map(c => c.trim())
        cells.forEach(cell => tableHtml += `<td>${inline(cell)}</td>`)
        tableHtml += '</tr>'
      }
      tableHtml += '</tbody>'
    } else {
      tableHtml += '<tbody>'
      rows.forEach(row => {
        tableHtml += '<tr>'
        const cells = row.split('|').slice(1, -1).map(c => c.trim())
        cells.forEach(cell => tableHtml += `<td>${inline(cell)}</td>`)
        tableHtml += '</tr>'
      })
      tableHtml += '</tbody>'
    }
    tableHtml += '</table>'
    html += `<div class="rules-table-wrapper">${tableHtml}</div>`
  }

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const line = rawLine.trimEnd()
    if (!line.trim()) {
      closeList()
      if (tableRows.length > 0) {
        renderTable(tableRows)
        tableRows = []
      } else {
        html += '<p class="rules-para"></p>'
      }
      continue
    }

    if (line.trim().startsWith('|')) {
      closeList()
      tableRows.push(line)
      continue
    } else {
      if (tableRows.length > 0) {
        renderTable(tableRows)
        tableRows = []
      }
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/)
    if (headingMatch) {
      closeList()
      const level = Math.min(6, headingMatch[1].length)
      html += `<h${level} class="rules-h${level}">${inline(headingMatch[2])}</h${level}>`
      continue
    }

    const listMatch = line.match(/^[-*+]\s+(.*)$/)
    if (listMatch) {
      if (!inList) {
        inList = true
        html += '<ul class="rules-list">'
      }
      html += `<li class="rules-li">${inline(listMatch[1])}</li>`
      continue
    }

    closeList()
    html += `<p class="rules-para">${inline(line)}</p>`
  }

  closeList()
  if (tableRows.length > 0) {
    renderTable(tableRows)
  }
  return html
}

export default function RulesScreen({ onBack }: Props) {
  const rulesHtml = useMemo(() => renderMarkdown(rulesMarkdown), [])

  return (
    <div className="screen rules-screen">
      <header className="screen-header">
        <button className="btn-back" onClick={onBack}>←</button>
        <h2>Règles du jeu</h2>
      </header>

      <main className="rules-main">
        <div className="rules-content" dangerouslySetInnerHTML={{ __html: rulesHtml }} />
      </main>
    </div>
  )
}