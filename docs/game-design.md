# Game Design — Headcase

**Version :** 0.3
**Dernière maj :** 2026-07-08

Document complet : concept, composants, modularité, règles, déroulement d'une partie, paramètres chiffrés. La base de contenu (scénarios, cartes) est dans [contenu.md](./contenu.md).

---

## 1. Concept de base

Vous êtes **les Voix** qui cohabitent dans la tête d'une seule personne : **l'Hôte**. Pas des personnes différentes autour d'une table — les facettes contradictoires d'**un même cerveau**. L'ambition, la flemme, l'orgueil, la trouille, l'envie…

À chaque tour, l'Hôte fait face à une **Situation** de sa vie (un dilemme). Les Voix débattent, puis **votent en secret** avec leur Influence pour décider ce que l'Hôte va faire. Chaque décision déplace les **Facettes** de l'Hôte — des jauges publiques qui décrivent l'état de sa vie (sa carrière, son amour, sa santé mentale…).

Mais chaque Voix poursuit un **Agenda secret** : l'état dans lequel elle veut que la vie de l'Hôte finisse. Toutes tirent la même personne dans des directions incompatibles. À la fin de la partie, on révèle les agendas et on compte les points : la Voix qui a le mieux façonné l'Hôte selon son propre désir l'emporte.

### Le twist qui rend le conflit naturel

Le génie du thème : comme vous êtes **tous dans la même tête**, le conflit d'objectifs cachés a une justification narrative parfaite et *drôle*. Ce n'est pas « des politiciens qui magouillent » — c'est cette petite guerre intérieure que tout le monde connaît (« une partie de moi voulait rester bosser, une autre voulait tout envoyer balader »). Universel, relatable, immédiatement compréhensible, et hilarant à jouer.

---

## 2. Les composants

| Composant | Rôle |
|---|---|
| **L'Hôte** | La personne dont on gère la vie. Pur habillage narratif (« Kevin, 34 ans »). Défini par le scénario. |
| **Les Facettes** | 3 à 5 jauges publiques (échelle 0-10) décrivant la vie de l'Hôte. **Définies par le scénario** → c'est du contenu, pas une constante. |
| **Les Voix** | Les joueurs. Anonymes quant à leur agenda. |
| **Les Situations** | Les cartes-dilemmes (les « décrets »). Chacune, si adoptée ou refusée, déplace des Facettes. Deck lié au scénario. |
| **L'Influence** | La ressource de chaque Voix : une réserve de jetons **limitée et non rechargeable** pour toute la partie. |
| **Les Agendas** | La carte-objectif secrète de chaque Voix. Décrit comment elle marque des points selon l'état final des Facettes. |

---

## 3. La modularité — le cœur de la rejouabilité

**Le set de Facettes n'est pas fixe : c'est du contenu.** Un **scénario** = un Hôte + un set de 3-5 Facettes + un deck de Situations adaptées. Changer de scénario change *entièrement* la partie :

- Une partie, on gère la **carrière, l'amour, la santé mentale, la vie sociale** d'un trentenaire débordé.
- Une autre, on gère les **pulsions, l'ego, la colère, la culpabilité** d'un type au bord de la crise.
- Une autre, on gère la **forme, la motivation, le risque de blessure** d'un futur marathonien.
- Et une autre, complètement barrée, on gère le **niveau au tennis, la régularité du brossage de dents, le rangement de l'appart et la culture générale** de quelqu'un — parce que rien n'oblige les Facettes à être sérieuses.

Les Agendas et les Situations se déclinent pareil. Résultat : **contenu 100% texte, extensible à l'infini, chaque partie potentiellement unique.** (Voir [contenu.md](./contenu.md).)

---

## 4. Règles complètes

### 4.1 Mise en place

1. Le salon choisit un **scénario** (Hôte + Facettes + deck de Situations).
2. Chaque Facette démarre à sa valeur de départ (par défaut **5** sur 10, sauf override du scénario).
3. Chaque Voix reçoit sa **réserve d'Influence** (par défaut **12 jetons**).
4. Chaque Voix pioche **1 carte Agenda** en secret. Certains agendas assignent en plus une **Facette de prédilection** secrète (tirée au hasard).
5. On joue **8 Situations** (tours). Ordre des Situations : pioché aléatoirement dans le deck du scénario.

### 4.2 Un tour (une Situation)

Chaque tour se joue en **phases simultanées** — personne n'attend son tour :

1. **La Situation s'affiche**, avec ses effets « si adoptée » et « si refusée » (les effets sont publics).
2. **Tour — débat + vote simultanés** (chat, timer ~75 s réglable, D-023) : les Voix argumentent, promettent, bluffent **et** misent en même temps. Chaque Voix mise **secrètement** un nombre de jetons (0 à tout son solde) sur **ADOPTER** ou **REFUSER** ; miser 0 = s'abstenir. On voit **qui a voté** (option `revealVoters`), jamais combien ni pour quel camp. Le tour se **résout dès que toutes les Voix ont misé** (ou à la fin du timer) — pas de temps mort.
3. **Résolution** : on totalise les jetons de chaque camp.
   - Si **ADOPTER > REFUSER** → la Situation est adoptée, ses effets « si adoptée » s'appliquent.
   - Sinon (REFUSER ≥ ADOPTER, égalité incluse) → refusée, effets « si refusée » (souvent le statu quo).
4. **Dépense** : **tous les jetons misés sont consommés**, quel que soit le camp gagnant. On ne les récupère pas.
5. **Révélation des mises** : selon le mode choisi par le salon (§7.1) — *nominatif* (qui a misé quoi, défaut), *totaux par camp*, ou *rien du tout* (secret intégral). En nominatif, c'est ce qui **nourrit la déduction** : les mises trahissent peu à peu les agendas.
6. Les Facettes sont mises à jour publiquement. Tour suivant.

> Note (D-023) : débat et vote étaient deux phases séparées à l'origine ; désormais **fusionnés en un seul tour** (on discute et on mise en même temps) — plus dynamique, zéro temps mort.

### 4.3 Fin de partie et score

Après la 8e Situation :

1. Chaque Voix révèle son Agenda.
2. Chaque Agenda est une **formule autonome** qui donne un score selon l'état final des Facettes (et parfois l'Influence restante). Voir [contenu.md](./contenu.md).
3. **La Voix avec le score le plus haut gagne.** Égalité → départage par l'Influence non dépensée ; toujours à égalité → victoire partagée.
4. **Épilogue** : le jeu génère une petite fin narrative selon l'état final des Facettes (« Kevin finit la semaine promu, mais célibataire et au bord du burnout »). Pur flavor, mais c'est le moment qui fait rire et raconter la partie.

---

## 5. Pourquoi une seule règle profonde suffit

Toute la profondeur vient de **l'Influence limitée** (12 jetons, 8 votes). C'est la seule mécanique à apprendre, et elle génère :

- **Gestion de ressource** : tu ne peux pas peser sur tous les votes. Lesquels valent que tu claques gros ?
- **Bluff de réserve** : personne ne connaît ton solde. Faire croire qu'on est à sec, puis frapper au dernier tour.
- **Camouflage d'agenda** : voter contre son propre intérêt sur une Situation mineure pour brouiller les pistes.
- **Coalitions fragiles** : deux Voix qui poolent leurs jetons écrasent un vote — mais l'engagement est secret, alors qui tiendra parole ?
- **Timing** : garder ses jetons pour les Situations décisives quand les autres sont à sec.
- **Déduction** : « il a mis 6 jetons pour qu'il accepte la promotion → il veut la Carrière au max → controns-le. »

Une règle, mille parties. Explicable en 60 secondes.

---

## 6. Format

- **Joueurs :** 4 à 6, idéal 5. Scale jusqu'à 8 (ajuster la réserve d'influence, cf. §7).
- **Durée :** 20-25 min (8 Situations).
- **Support :** navigateur, salon privé + code à rejoindre, sans compte, mobile-friendly.
- **Communication :** texte-first (chat intégré). Vocal = « amène ton Discord », pas d'infra vocale à coder.

---

## 7. Paramètres chiffrés (valeurs de départ, à calibrer en test)

| Paramètre | Valeur par défaut | Notes |
|---|---|---|
| Échelle des Facettes | 0 à 10 | bornée (ne descend pas sous 0, ne monte pas au-dessus de 10) |
| Valeur de départ des Facettes | 5 | overridable par scénario |
| Nombre de Facettes | 3 à 5 | 4 recommandé au MVP |
| Réserve d'Influence / Voix | **12** (4-6 joueurs) / **14** (7-8 joueurs) | défaut conseillé, modifiable par le salon (§7.1) |
| Nombre de Situations / partie | 8 | mode court 6 / long 10-12 en option |
| Durée du tour (débat+vote) | 75 s | ajustable ; se termine dès que tous ont voté (D-023) |
| Amplitude des effets de Situation | ±1 à ±3 par Facette | garde les jauges mobiles sur 8 tours |

### 7.1 Paramètres réglables par le salon

Le créateur du salon peut ajuster la partie. On affiche des **valeurs par défaut conseillées** pour que ça reste plug-and-play (un débutant lance sans rien toucher).

- **Réserve d'influence** : défaut **12** (4-6 joueurs) / **14** (7-8). Réglable.
- **Nombre de Situations** : défaut **8**. Mode court 6 / long 10-12.
- **Mode de révélation des votes** *(change radicalement le feeling du jeu)* :
  - **Nominatif** *(défaut)* — on voit qui a misé combien et de quel côté. Le plus déductif.
  - **Totaux seuls** — on ne voit que le total par camp, pas qui. Plus de bluff, moins de lecture.
  - **Secret intégral** — on ne voit que le résultat (adopté/refusé) et les Facettes bouger ; aucune info sur les mises. Mode chaos / bluff pur.
- **Affichage des effets des Situations** :
  - **Visibles** *(défaut)* — on connaît les effets « si adopté / si refusé ».
  - **Cachés** — on ignore les effets exacts, il faut les deviner ou les apprendre à ses dépens. Ajoute une couche de déduction sur les cartes elles-mêmes et beaucoup d'incertitude.
- **Départage** : à l'influence restante, puis **victoire partagée** assumée si toujours à égalité.
- **Mode équipe** *(2 Voix = même Agenda)* : prévu en **V2**, pas au MVP. Gardé en tête.

Tous les autres paramètres (échelles, timer, amplitude des effets) restent réglables. Rien de hardcodé.

### 7.2 Options « piment » (D-020) — variantes activables, vanilla par défaut

Cinq modules optionnels par-dessus le moteur, à cocher indépendamment dans les paramètres du salon (tout éteint = jeu de base) :

- **🦸 Pouvoirs uniques** : chaque Voix reçoit en secret un pouvoir à usage unique — *L'Espion* (voir la mise en cours d'une Voix), *Le Parrain* (mise ×2 sans surcoût), *Le Veto* (annuler une Situation, mises rendues), *Le Radin* (récupérer sa mise après révélation). La question « quand va-t-il claquer son pouvoir ? » crée une tension continue.
- **⚡ Tours spéciaux** : une **Crise** (effets ×2, en 2e moitié — le climax qu'on attend en économisant) et un **Coup de tête** (pas de débat, vote éclair en 15 s).
- **🎯 Objectif commun** : un objectif public bonus (« facette X finit ≥ 8 → +8 pts pour tous ») — des coalitions ouvertes se négocient dans le chat, les agendas manœuvrent derrière.
- **💸 Consolation** : le camp perdant récupère 1 jeton — les fins de partie restent disputées.
- **🔀 Échange d'agendas** : à mi-partie, chaque Voix hérite de la mission de sa voisine. Relance la paranoïa quand la déduction devient confortable.

À calibrer au playtest (M4) ; combinables librement, mode « tout à fond » assumé comme chaos festif.

---

## 8. Déroulement illustré (exemple, scénario « La Semaine de Kevin »)

> Facettes : Carrière, Vie sociale, Santé mentale, Amour — toutes à 5. 5 Voix, 12 jetons chacune.

**Tour 3 — Situation : « Accepter la promotion (plus de responsabilités) ».**
Effets si adopté : Carrière +3, Santé mentale −2, Amour −1.

- *Débat :* la Voix A pousse (« c'est une opportunité en or ! »). La Voix C freine (« il va craquer »). En réalité, A a l'agenda *L'Ambitieux* (veut la Carrière au max) et C a *L'Ange gardien* (veut la Santé mentale haute) — mais personne ne l'a dit.
- *Vote secret :* A mise 5 sur ADOPTER, B mise 2 sur ADOPTER, D mise 1 ADOPTER. C mise 4 sur REFUSER, E mise 1 REFUSER.
- *Résolution :* ADOPTER 8 vs REFUSER 5 → **adopté.** Carrière 5→8, Santé 5→3, Amour 5→4.
- *Révélation des mises :* tout le monde voit que A a lâché 5 jetons. Suspicion : « A veut clairement la Carrière. » A n'a plus que 7 jetons — et vient de se griller.

C'est exactement ce tissu de décisions publiques + intentions cachées qui fait le sel de chaque partie.

---

## 9. Notes de design & anti-pièges

- **Courbe d'apprentissage** : une seule mécanique (influence limitée), effets de Situation affichés en clair, jauges visibles. Pas de chaîne de rôles à la Secret Hitler. Onboarding en une partie.
- **Thème** : universel, non clivant, drôle. Aucun sujet réel sensible.
- **Anti-répétition** : la variété vient des scénarios (facettes différentes), des decks de Situations, et des agendas. Le MVP doit livrer assez de contenu pour que 5-10 parties d'affilée restent fraîches (cf. objectif de contenu dans [contenu.md](./contenu.md)).
- **Anti-temps mort** : phases simultanées, tout le monde vote à chaque tour. Aucune élimination.
- **Lisibilité de la déduction** : la révélation des mises après chaque vote est essentielle — c'est la source d'information vérifiable. À ne pas retirer.

---

## 10. Questions ouvertes / à trancher

- **Titre définitif** — shortlist de jeux de mots « head » en cours (cf. decisions log).
- Agendas : proportion d'agendas universels vs à Facette assignée (à calibrer en test).
- Choix de la stack technique (prochain gros sujet, au passage au prototype).

*Tranché :* paramètres réglables par le salon + défauts conseillés (D-007) · trois modes de révélation (D-008) · affichage des effets configurable (D-009) · mode équipe repoussé en V2 (D-010) · départage influence puis victoire partagée (D-005).
