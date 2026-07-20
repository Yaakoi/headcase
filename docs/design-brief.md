# Brief design — Headcase *(prompt pour un agent design)*

> À coller tel quel à un agent/designer. Il est **autonome** : aucune référence à un design system d'entreprise ou tiers — Headcase est un projet personnel, l'identité doit être 100% originale.

---

Tu es directeur artistique + UI designer pour **Headcase**, un jeu web multijoueur.

## Le jeu (contexte)

Headcase est un jeu de bluff/déduction/négociation, en parties synchrones de ~20-25 min, dans le navigateur (desktop **et** mobile). Le pitch : **les joueurs sont les Voix contradictoires dans la tête d'une même personne (l'Hôte)**. À chaque tour, l'Hôte affronte une **Situation** de sa vie ; les Voix débattent, puis votent en secret (en misant des jetons d'**Influence**) pour décider ce qu'il fait. Chaque décision fait bouger les **Facettes** de l'Hôte — des jauges publiques (ex. Carrière, Amour, Santé mentale…). Chaque Voix a un **objectif caché** sur l'état final. À la fin : révélation des objectifs, score, et un petit **épilogue** narratif drôle.

## Personnalité de marque

**Joyeux, coloré, malicieux, un brin déjanté — mais premium et soigné.** L'énergie d'un party game (type Jackbox) mais avec une direction artistique plus stylée et caractérielle. On veut que ça « fasse jeu qualitatif » au premier coup d'œil : cohérent, léché, expressif. Jamais enfantin-cheap. Le thème « voix dans la tête » invite à des personnages/émotions expressifs et à des couleurs qui incarnent les facettes.

## Objectif

Créer une **identité visuelle originale** + les **maquettes hi-fi** des écrans clés.

## Contraintes

- **Mobile-first** (on joue souvent au téléphone), responsive jusqu'au desktop. Tout doit rester lisible sur petit écran.
- **Texte-first** : cartes-texte et chat au cœur du jeu → typographie et hiérarchie visuelle décisives.
- **Accessibilité** : contrastes AA minimum ; ne jamais coder une information uniquement par la couleur (penser daltonisme) ; tailles de texte confortables.
- **Micro-animations joyeuses** mais légères : feedback de mise, mouvement des jauges, révélation des votes, transition de phase.
- **Cohérence** stricte entre tous les écrans.

## Design system à livrer (from scratch)

- **Palette** : une couleur primaire joyeuse, 2-3 secondaires, neutres, et couleurs sémantiques (succès / alerte / info). Idéalement une couleur d'accent par « Facette » pour les jauges.
- **Typographie** : une display expressive/caractérielle pour les titres et gros chiffres, une famille très lisible pour le corps et le chat.
- **Composants** : boutons, champs de saisie, **carte Situation**, **jauge de Facette**, **module de mise d'Influence** (réserve de jetons + choix ADOPTER/REFUSER, secret), **pastille de Voix/joueur** (avatar + pseudo + indicateur hôte), **timer de phase**, **bulle de chat**, **modale de révélation**, **tableau de scores + épilogue**.
- **Iconographie / style d'illustration** : les Voix, l'Hôte, les facettes. Ton expressif et fun.
- **Motion** : 3-5 principes d'animation.

## Écrans clés à maquetter (hi-fi, desktop + mobile)

1. **Accueil / rejoindre** — pseudo, « Créer un salon », « Rejoindre par code » (code à 4 lettres).
2. **Lobby** — code du salon affiché en grand, liste des Voix en temps réel (hôte marqué), écran de config de l'hôte (influence, nb de situations, mode de révélation, affichage des effets), bouton « Lancer ».
3. **Écran de jeu (le plus important)** — les Facettes (jauges) visibles en permanence, la **carte Situation** en cours au centre (avec ses effets si adopté/refusé), la zone de **débat/chat**, et le **module de mise d'Influence secrète** (ta réserve de jetons restante bien visible).
4. **Révélation** — les mises dévoilées (qui a misé combien, de quel côté), les jauges qui bougent, le résultat adopté/refusé.
5. **Fin de partie** — le tableau des scores, la révélation des objectifs cachés, et l'**épilogue** narratif.

## Livrables

Un mini **design system** (palette, typo, composants, motion) + les **maquettes hi-fi des 5 écrans** en desktop et mobile. Si l'outil le permet, un **artefact HTML/CSS interactif** montrant les composants et un écran de jeu vivant est un plus.

## Rappel IP / confidentialité

Design **100% original et autonome**. Ne réutilise, ne référence et n'importe **aucun** design system, charte graphique, police propriétaire ou asset appartenant à une entreprise. C'est un projet personnel : l'identité doit t'appartenir entièrement.
