# Contenu — Headcase

**Version :** 0.2
**Dernière maj :** 2026-07-08

Base de contenu jouable. Règles dans [game-design.md](./game-design.md). **Source de vérité du contenu implémenté : `packages/shared/src/content.ts`** — ce doc donne la vue d'ensemble ; les tableaux ci-dessous datent de la conception initiale et le code a pris de l'avance (voir §6).

## État implémenté (2026-07-08)

- **3 scénarios fixes** : « La Semaine de Kevin » (16 situations, les 12 ci-dessous + 4 loufoques : iguane Jean-Claude, mème à la DRH, cours d'impro, fausse angine), « **Le Quotidien Absurde** » (Jean-Mi, 41 ans — 🎾 Tennis / 🦷 Dents / 🧹 Rangement / 📚 Culture G, 12 situations) et « **Le Récital du Siècle** » (Gérard, 52 ans, pianiste — 🖐️ Doigts / 😬 Stress / 🗣️ Langues / 🎩 Prestige, 12 situations). Chacun avec ses épilogues.
- **18 agendas** : les 12 ci-dessous + Le Tout-ou-rien (prédilection à 0 ou 10), Le Jaloux (écart entre 2 prédilections), L'Astrologue (facettes paires), Le Coach (points > 7), Le Vautour (points < 3), Le Superstitieux (facettes à 7 exactement).
- **Moteur « Méli-mélo »** (§6) : scénario généré aléatoirement.

---

## 1. Scénario complet — « La Semaine de Kevin »

**L'Hôte :** Kevin, 34 ans. Une semaine qui va décider de pas mal de choses.

**Facettes** (échelle 0-10, départ 5) :

| Facette | Ce qu'elle représente |
|---|---|
| 💼 **Carrière** | Réussite pro, reconnaissance, avancement |
| 🍻 **Vie sociale** | Amis, sorties, appartenance |
| 🧠 **Santé mentale** | Énergie, sérénité, absence de burnout |
| ❤️ **Amour** | Vie sentimentale, lien avec son crush |

### Deck de Situations (12 cartes)

Format : **effet si ADOPTÉ** / *effet si REFUSÉ*. Rappel : ADOPTER l'emporte s'il totalise plus de jetons d'influence que REFUSER.

| # | Situation | Si ADOPTÉ | Si REFUSÉ |
|---|---|---|---|
| 1 | Rester tard pour finir le dossier du boss | Carrière +2, Santé −1, Vie sociale −1 | *Carrière −1* |
| 2 | Dire oui à l'apéro surprise de ce soir | Vie sociale +2, Santé +1, Carrière −1 | *Vie sociale −1* |
| 3 | Envoyer enfin un message à son crush | Amour +2, Santé −1 | *Amour −1* |
| 4 | Se lever à 6h pour reprendre le sport | Santé +2, Vie sociale −1 | *—* |
| 5 | Répondre sèchement au collègue relou | Santé +1, Carrière −2 | *Santé −1* |
| 6 | Accepter la promotion (plus de responsabilités) | Carrière +3, Santé −2, Amour −1 | *Carrière −1* |
| 7 | Annuler le date pour boucler un projet | Carrière +1, Amour −2 | *Amour +1, Carrière −1* |
| 8 | Commander à manger avec les potes plutôt que cuisiner sain | Vie sociale +1, Carrière +1, Santé −1 | *Santé +1* |
| 9 | Poster une story un peu trop perso à 2h du mat | Vie sociale +1, Amour −1, Santé −1 | *—* |
| 10 | Faire une déclaration en public au mariage de sa cousine | Amour +3, Santé −2 | *Amour −1, Santé +1* |
| 11 | Poser une semaine de congé imprévue | Santé +3, Carrière −2 | *Santé −1* |
| 12 | Rester au lit et ghoster tout le monde aujourd'hui | Santé +2, Vie sociale −2, Carrière −1 | *—* |

On tire **8 des 12** au hasard par partie → déjà de la variété d'une partie à l'autre. Les tradeoffs (chaque « oui » fait mal quelque part) sont ce qui crée le conflit de votes.

---

## 2. Teasers d'autres scénarios (à développer)

Pour montrer la modularité — mêmes règles, ambiance radicalement différente :

**« Le Démon Intérieur »** — Hôte au bord de la crise. Facettes : **Pulsion, Ego, Colère, Culpabilité**. Situations du type *« Envoyer LE message qu'il ne faut pas »*, *« Claquer la porte de la réunion »*.

**« Objectif Marathon »** — un futur coureur. Facettes : **Forme, Motivation, Vie sociale, Risque de blessure**. Ex. : *« Courir 30 km sous la pluie »* → Forme +2, Risque +2, Motivation −1.

**« Le Quotidien Absurde »** *(le mode barré)* — Facettes : **Niveau au tennis, Régularité du brossage de dents, Rangement de l'appart, Culture générale**. Ex. : *« Regarder un documentaire au lieu d'aller au tennis »* → Culture G +2, Niveau tennis −1, Rangement −1. Preuve que les Facettes n'ont **aucune** obligation d'être sérieuses — c'est là que le jeu peut devenir culte.

**« Ado en crise »** — Facettes : **Rébellion, Notes, Popularité, Relation avec les parents**.

> Chaque scénario = un paquet (Hôte + facettes + ~12 Situations). Objectif MVP : **3-4 scénarios** au lancement.

---

## 3. Cartes Agenda (jeu de base, ~12)

Chaque Agenda est **autonome** : il dit exactement comment il marque des points. Certains assignent au setup une **Facette de prédilection** secrète (tirée au hasard parmi les facettes du scénario) — noté « [Facette X] ».

| Agenda | Score |
|---|---|
| **L'Obsédé** | +1 pt par point final de **[Facette X]** |
| **Le Perfectionniste** | +25 pts si **[Facette X]** finit à 10, sinon 0 (tout ou rien) |
| **Le Saboteur** | +2 pts par point **sous 5** de **[Facette X]** (tu veux la couler) |
| **L'Ange gardien** | +2 pts par point **au-dessus de 5** de **[Facette X]** |
| **Le Duo** | +2 pts par point de la **somme** de **[Facette X] + [Facette Y]** |
| **Le Grand Équilibre** | +20 pts si **aucune** facette n'est < 3 ni > 8 à la fin, sinon 0 (le zen) |
| **L'Extrémiste** | +12 pts si au moins une facette finit à 10 **et** +12 si au moins une finit à 0 |
| **Le Chaotique** | +2 pts par point d'**écart** entre la facette la plus haute et la plus basse |
| **Le Nostalgique** | +6 pts par facette qui finit **exactement à 5** (que rien ne change !) |
| **Le Fantôme** | +2 pts par **jeton d'Influence non dépensé** à la fin (le manipulateur discret) |
| **Le Médiocre** | +5 pts par facette qui finit dans la fourchette **4-6** (vive la tiédeur) |
| **Le Flambeur** | +30 pts si tu as dépensé **tous** tes jetons avant la dernière Situation, sinon 0 |

Ce mélange garantit des **tensions non alignées** : deux joueurs veulent la même facette haute, un troisième la veut basse, un quatrième se fiche des facettes et joue sur l'influence. Personne ne peut deviner d'emblée qui veut quoi.

### Exemple de tirage (partie « Kevin », 5 Voix)

- Voix 1 : *L'Obsédé* [Carrière]
- Voix 2 : *L'Ange gardien* [Santé mentale]
- Voix 3 : *Le Saboteur* [Amour] (veut que Kevin reste seul et malheureux en amour)
- Voix 4 : *Le Fantôme* (se fiche de tout, veut finir riche en influence)
- Voix 5 : *Le Grand Équilibre* (veut que Kevin s'en sorte à peu près partout)

→ On voit déjà les alliances et frictions naturelles émerger : 1 et 2 s'affrontent sur la promotion, 3 sabote toute romance, 4 économise et vend son vote au plus offrant, 5 tempère les extrêmes.

---

## 4. Épilogues (flavor de fin, exemples)

Générés selon l'état final des Facettes de « Kevin ». But : faire rire et donner le mot de la fin.

- **Carrière ≥ 8 & Santé ≤ 3** → *« Kevin décroche le poste de ses rêves… qu'il occupera depuis son lit, en arrêt maladie. »*
- **Amour ≥ 8 & Carrière ≤ 3** → *« Kevin a trouvé l'amour. Son patron, lui, ne l'a pas retrouvé lundi matin. »*
- **Toutes les facettes entre 4 et 6** → *« Une semaine parfaitement médiocre. Kevin ne s'en souviendra pas. Le Médiocre, si. »*
- **Vie sociale ≥ 8 & Santé ≤ 3** → *« Kevin est l'âme de toutes les soirées. Il dort trois heures par nuit. »*
- **Toutes ≤ 3** → *« Kevin envisage sérieusement de tout plaquer pour élever des chèvres. Le Saboteur exulte. »*

Chaque scénario aura sa petite table d'épilogues — contenu léger, gros rendement comique.

---

## 5. Objectif de contenu pour le MVP

- **3-4 scénarios** complets (dont « Kevin » et un mode barré type « Quotidien Absurde »).
- **~12 Situations par scénario** (on en tire 8/partie).
- **~12 Agendas** de base (ci-dessus), extensibles.
- **~6 épilogues par scénario.**

C'est peu à produire (du texte), et immédiatement extensible ensuite manche par manche. La rejouabilité initiale vient surtout de la combinatoire agendas × tirage de situations × scénarios.

---

## 6. Moteur « Méli-mélo » — scénario généré (2026-07-08)

Le mode qui **mélange tout** : à chaque partie, l'Hôte est tiré au sort et **4 Facettes sont piochées dans un pool global** (14 au lancement : Carrière 💼, Amour ❤️, Vie sociale 🍻, Santé mentale 🧠, Niveau au tennis 🎾, Stress 😬, Souplesse des doigts 🖐️, Langues parlées 🗣️, Longueur de cheveux 💇, Skills de développeur 💻, Timidité 😳, Talent en cuisine 🍳, Karma 🔮, Culture générale 📚). Exemples de tirages : « carrière / amour / tennis / stress », « tennis / souplesse / amour / timidité »…

**Comment les Situations s'adaptent** : chaque Facette du pool porte ses propres mini-Situations (3 chacune). Une Situation portable = un titre + un **effet principal sur sa facette** (± fort) + des **effets secondaires abstraits** (« −1 sur une autre jauge ») **recâblés au tirage** vers les facettes réellement en jeu. L'absurde des combinaisons (« Défier Gérard au tennis » → Longueur de cheveux −1) est assumé : c'est le ton du jeu. Le deck d'une partie = l'union des Situations des 4 facettes tirées (~12).

**Épilogues génériques** : générés au tirage à partir des labels réels (une règle par paire « facette au sommet ≥ 8 / facette effondrée ≤ 2 », + tout-réussi / tout-en-ruine / tout-médiocre + fallback).

Ajouter une facette au pool = un objet dans `FACETTE_POOL` (`content.ts`) avec 3 Situations — elle entre automatiquement dans la rotation. Les Agendas fonctionnent sans modification (ils scorent sur l'état final, quel que soit le tirage).
