# Technique — Headcase

**Version :** 0.5
**Dernière maj :** 2026-07-08

Stack, architecture, périmètre du prototype MVP et roadmap. Reco motivée + décisions à confirmer avec toi.

---

## 1. Contraintes techniques (issues du game design)

- **Navigateur first**, zéro install, zéro compte, mobile-friendly. Rejoindre par **code de salon** (modèle Jackbox).
- **Synchrone** : 4-8 joueurs dans une même partie, phases minutées, tout le monde agit en même temps.
- **Serveur autoritaire** : les mises d'influence sont **secrètes** jusqu'à la révélation → le serveur détient l'état caché, jamais le client. Idem agendas.
- **Parties éphémères** (~25 min) : pas besoin de persistance lourde au MVP. Une partie finie peut disparaître.
- **Solo dev, ops minimales** : un seul langage idéalement, peu d'infra à maintenir.
- Échelle initiale petite (quelques salons simultanés).

---

## 2. Recommandation de stack

**TypeScript de bout en bout** (comme ton affinité Yaka : types partagés client/serveur).

| Couche | Reco | Pourquoi |
|---|---|---|
| **Frontend** | **React + Vite** (web responsive) + Tailwind | Browser-first ; ton React est réutilisable à 100% ; responsive = mobile couvert sans app native |
| **Serveur temps réel** | **Colyseus** (Node/TS) | Framework de serveur de jeu **autoritatif par salons** : rooms, sync d'état, présence, timers intégrés — taillé exactement pour ce type de jeu |
| **Logique + types partagés** | package TS commun (monorepo pnpm) | cartes, état, règles de scoring réutilisés client/serveur ; validable avec Zod |
| **Persistance** | **aucune au MVP** (état en mémoire dans le salon) | une partie dure 25 min et disparaît ; pas de DB à gérer = énorme gain de scope |
| **Hébergement** | 1 petit VPS (ou Colyseus Cloud) | ops minimales ; on scale plus tard si besoin |
| **Comptes / auth** | aucun | pseudo + code de salon, point |

### Le fork React Web vs React Native

Tu es à l'aise en RN (Yaka), donc précisons : **pour Headcase, je recommande React web, pas RN.** C'est un party game de navigateur façon Jackbox/skribbl — le web responsive couvre parfaitement le mobile, sans les coûts RN (builds natifs, stores, permissions). Ton savoir React se transfère 1:1 vers React web. Si un jour on veut une "vraie" app mobile, on emballe le web en PWA ou Capacitor — mais ce n'est pas nécessaire, ni au MVP ni sans doute jamais.

### Alternative à Colyseus

**PartyKit** (sur Cloudflare : chaque salon = un Durable Object websocket) est une alternative très solo-dev-friendly, ops quasi nulles. Colyseus reste ma reco #1 car c'est le plus éprouvé pour un jeu à état autoritaire minuté ; PartyKit est le plan B si tu veux du serverless pur.

---

## 3. Architecture (vue d'ensemble)

```
[Client React/Vite]  <--websocket-->  [Serveur Colyseus : 1 Room = 1 partie]
   - écran lobby (code, joueurs)            - état autoritaire de la partie
   - écran de jeu (facettes, situation)     - secrets : mises, agendas
   - chat + timer                           - machine à états de phase + timers
   - mise d'influence (envoi au serveur)    - résolution des votes, scoring
        ^                                    - broadcast de l'état public
        |___ package TS partagé (types cartes, état, scoring, Zod) ___|
```

- **Un salon = une Room Colyseus** identifiée par un code court (ex. 4 lettres).
- Le serveur tient **deux états** : le **public** (facettes, qui est là, résultat des votes selon le mode de révélation) diffusé à tous, et le **secret** (mises en cours avant reveal, agendas) jamais envoyé au client tant que le jeu ne le révèle pas.
- **Machine à états de phase** côté serveur : `LOBBY → (pour chaque situation : DÉBAT → VOTE → RÉVÉLATION) → FIN`. Les timers vivent sur le serveur (autorité), le client n'affiche qu'un compte à rebours.
- Le **package partagé** garantit que la logique de scoring et les définitions de cartes sont identiques des deux côtés (et le serveur reste seul juge).

---

## 4. Périmètre du prototype MVP

**But du prototype : valider que c'est FUN avec 5 vrais joueurs.** Rien d'autre. On coupe tout le superflu.

**Dans le MVP :**
- Créer / rejoindre un salon par code ; lobby avec liste des joueurs ; l'hôte lance (valeurs par défaut).
- **1 scénario en dur** (« La Semaine de Kevin ») + les ~12 agendas de base.
- Boucle complète : 8 Situations → débat (chat + timer) → mise d'influence secrète → **révélation nominative** → maj des facettes → scoring → épilogue.
- **Chat texte** intégré au salon (indispensable, c'est la phase de débat).
- Affichage des effets **visibles** (mode par défaut).

**Reporté (post-prototype) :**
- Les autres modes de révélation (totaux / secret intégral) et effets cachés.
- Scénarios multiples + éditeur de contenu.
- Mode équipe (V2).
- Robustesse reconnexion, anti-triche, comptes/stats, matchmaking public.
- Polish visuel, son, animations.

> Principe : on ne code les options configurables (D-007→D-009) **qu'après** avoir prouvé que la boucle de base est fun. Sinon on optimise dans le vide.

---

## 5. Roadmap en jalons (vers le premier prototype jouable)

| Jalon | Contenu | Sortie |
|---|---|---|
| **M0 — Squelette** | Monorepo pnpm (client Vite + serveur Colyseus + package partagé). Une Room "hello" à laquelle le client se connecte. | Ça compile, ça se connecte |
| **M1 — Lobby** | Créer/rejoindre par code, liste de joueurs en temps réel, bouton "Lancer" de l'hôte. | On peut se retrouver à 5 dans un salon |
| **M2 — Boucle sèche** | Machine à états de phase, 8 situations en dur, mise d'influence secrète, résolution, maj facettes. Pas encore de chat, juste des boutons. | Une partie va du début à la fin |
| **M3 — Jouable** | Chat + timers + révélation nominative + scoring + épilogue. UI lisible. | **Prototype testable** |
| **M4 — Playtest** | Session avec 5 potes, on mesure le fun, on itère sur les valeurs (influence, effets, timer). | Décision : on continue / on ajuste / on pivote |

L'objectif est d'arriver à **M3 le plus vite possible** pour tester le fun avant d'investir dans le contenu et les options.

---

## 6. Décisions à confirmer avec toi

1. **React web** (ma reco) plutôt que RN pour ce projet — OK ?
2. **Colyseus** comme serveur temps réel (vs PartyKit) — OK, ou tu veux qu'on compare plus en détail ?
3. **Monorepo pnpm + TypeScript partagé** (comme Yaka) — OK ?
4. **Zéro DB / zéro compte au MVP** — OK ?

Une fois ces 4 points validés, on peut passer à M0 : je te prépare la structure du repo et le squelette de code.

---

## 7. État d'avancement

**M0 — FAIT et validé (2026-07-06).** Monorepo pnpm (`shared` / `server` / `client`) scaffolded. Stack actée : **Colyseus 0.15** (serveur en **CommonJS** — config par défaut de Colyseus, l'ESM cassait l'import nommé `Room`), client `colyseus.js` 0.15, React + Vite.

Vérifié dans l'environnement d'exécution : `pnpm install` OK, **le serveur démarre** (bannière Colyseus + écoute `ws://localhost:2567`), **typecheck des 3 packages sans erreur**.

> Note : l'install ne peut pas se faire dans le dossier monté depuis le sandbox (le montage ne supporte pas les opérations du store pnpm) — l'install se fait **sur la machine de Nico**, où le FS est natif. Le code, lui, est validé.

**Docker (OrbStack) — ajouté (D-012).** `docker compose up` lance serveur + client avec `node_modules` en volumes (dev = prod, machine propre). `packages/server/Dockerfile` = image de prod du serveur pour le déploiement VPS. Voir le README pour les commandes.

**M1 — FAIT et validé (2026-07-07).** Lobby complet :
- **Code de salon à 4 lettres** = `roomId` custom (recette officielle Colyseus : génération dans `onCreate` + registre anti-collision via Presence). Alphabet sans I/O (confusion 1/0). Création : `client.create("headcase")` ; rejoindre : `client.joinById(code)`.
- Liste des joueurs en temps réel, hôte = premier arrivé (👑), **promotion automatique** du plus ancien si l'hôte part.
- **Écran de config** (D-007→D-009) dans le lobby : influence, nb de Situations, mode de révélation, affichage des effets, durée de débat. Défauts via `defaultConfig()` de `shared` ; **modifiable par l'hôte uniquement**, validée/clampée côté serveur ; l'influence suit automatiquement le nb de joueurs (12/14) tant que l'hôte n'y touche pas.
- **Bouton « Lancer » hôte only**, min 4 joueurs (game-design §5) ; le salon se **verrouille** au lancement (`lock()`). Phase `LOBBY → STARTED` (placeholder — la machine à états DEBATE/VOTE/REVEAL est le cœur de M2).
- `minPlayers`/`maxPlayers` et la config vivent dans l'état synchronisé → pas de constante dupliquée côté client.
- **Le serveur importe désormais `@headcase/shared`** (dev via tsx : OK ; typecheck 3 packages : OK). Les imports internes de `shared` sont passés en **extensionless** (`./content` et non `./content.js`) pour être résolus à la fois par Vite (Bundler) et par tsc/tsx (Node).
- **Smoke test** : `docker compose exec headcase node scripts/m1-smoke.mjs` (15 vérifications, toutes passantes).

Fix au passage : `COREPACK_ENABLE_DOWNLOAD_PROMPT=0` dans `docker-compose.yml` — sans lui, corepack pend sur un prompt interactif en `docker compose up` et le conteneur ne démarre jamais.

> ⚠️ Dette connue (déploiement) : `pnpm --filter server build` compile, mais le `dist/` requiert `@headcase/shared` qui pointe sur des sources `.ts` → **ne tourne pas sous `node` nu**, et le Dockerfile de prod n'installe pas `packages/shared`. À régler au moment du déploiement : bundler le serveur (tsup/esbuild — dépendance à faire valider) ou compiler `shared`. Le dev (tsx) et le typecheck ne sont pas concernés.

**M2 — FAIT et validé (2026-07-07).** Boucle de jeu complète (sèche, sans chat ni scoring) :
- **Machine à états serveur** : `LOBBY → (par Situation : DEBATE → VOTE → REVEAL) → END`, timers serveur (`clock.setTimeout`), le client n'affiche qu'un compte à rebours (`phaseEndsAt`).
- **Mises secrètes** : réserves et mises vivent dans des `Map` privées de la Room — jamais dans le state synchronisé. Chaque Voix reçoit sa réserve restante en **message privé** (`client.send("influence")`) ; le state public ne montre que `betsIn` (nb de mises, sans montants). Bluff de réserve préservé (game-design §5).
- **Résolution** (§4.2) : `ADOPTER > REFUSER` sinon refusé (égalité = refus) ; **jetons consommés dans les deux camps** ; facettes bornées 0-10 ; mise 0 = abstention. Validation serveur : une seule mise/tour, montant entier ≤ réserve, phase VOTE uniquement.
- **Reveal selon `config.revealMode`** (D-008) : NOMINATIVE (entrées par joueur, abstentions visibles), TOTALS (totaux par camp, `entries` vide), SECRET (résultat seul, totaux à −1 = cachés).
- VOTE se termine **dès que toutes les mises sont rentrées** (sinon timeout = `config.debateSeconds`, durée du tour ; non-misants = abstention). `REVEAL_SECONDS=10` avant la Situation suivante. Depuis D-023, débat et vote sont **un seul tour** (plus de phase DEBATE) ; `COUP_SECONDS=20` pour le coup de tête.
- Départ en cours de partie : la réserve du partant disparaît, le jeu continue (reconnexion = post-proto).
- Client : écrans DEBATE (facettes en barres, effets, timer), VOTE (camp + montant, « mise envoyée »), REVEAL (résultat, mises selon le mode, effets appliqués), END (état final, scoring à M3).
- **Smoke test** : `docker compose exec headcase node scripts/m2-smoke.mjs` (23 vérifications dont une partie complète et le mode TOTALS — toutes passantes). M1 (`m1-smoke.mjs`) rejoué sans régression.

**M3 — FAIT et validé (2026-07-07) → prototype testable.**
- **Agendas** : pioche unique par Voix au start (+ facette(s) de prédilection aléatoires pour ceux qui en assignent), stockés dans une `Map` privée et envoyés en **message privé** `agenda` — jamais dans le state avant END. Rappel discret de son agenda à l'écran pendant la partie.
- **Chat texte in-game** : UI complète (fil auto-scroll, bulles, messages système aux transitions de phase), visible en lobby, en jeu et à la fin. Le serveur broadcast `{id, from, avatar, text}`.
- **Scoring & fin (§4.3)** : à END, `state.results` révèle agenda + facette(s) de prédilection + score (`Agenda.score(ScoreContext)`) + influence restante, classement trié avec **départage à l'influence restante puis rang partagé** (D-005), gagnant(s) 👑. Tracking `spentAllBeforeLast` (Le Flambeur) pendant la boucle.
- **Épilogue narratif** : règles d'épilogue dans `shared` (`Scenario.epilogues` + `pickEpilogue()`, contenu de `contenu.md` §4 + fallback), affiché en carte citation.
- **Design system « Nuit mentale »** : voir **`docs/design.md`** ; implémentation `packages/client/src/styles.css` (tokens, composants, 5 principes de motion, AA, mobile-first, chat latéral desktop). Polices OFL Baloo 2 + Nunito via Google Fonts (fallback system-ui). Avatars emoji attribués par le serveur.
- **Révélation de mission** : au lancement, overlay « Ta mission secrète » (agenda + prédilection + règle de score) ; le bandeau d'agenda en jeu la rouvre au clic.
- **Mode test (bots)** : l'hôte ajoute/retire des bots en LOBBY (`addBot`/`removeBot`, max 8 joueurs au total). Les bots comptent comme joueurs (agenda, influence, résultats), misent tout seuls pendant VOTE (heuristique : poussent leur facette de prédilection, mise 0-4), ne sont jamais promus hôtes. Permet de tester une partie en solo.
- **Smoke test** : `docker compose exec headcase node scripts/m3-smoke.mjs` (19 vérifications passantes, dont une partie solo + 3 bots) ; m1 (15) et m2 (23) rejoués sans régression.

**Post-M3 (2026-07-08) — multi-scénarios + moteur Méli-mélo (D-018).**
- `config.scenarioId` (sélecteur hôte au lobby, validé serveur, `defaultConfig` → « kevin »). Le serveur fixe `this.scenario` au lancement ; plus aucune référence codée en dur à Kevin dans la boucle.
- Contenu : Kevin 16 situations, + « Le Quotidien Absurde » et « Le Récital du Siècle » (12 chacun), 18 agendas. Voir `contenu.md` §6 et `shared/content.ts`.
- **Méli-mélo** : `buildRandomScenario()` dans `shared` — pool `FACETTE_POOL` (14 facettes × 3 situations portables : effet principal + effets secondaires abstraits recâblés au tirage), hôte au sort, épilogues générés par paires haut/bas sur les labels tirés. `scenarioId === "melimelo"` déclenche la génération au start.
- Client : couleurs de jauges par **position** (palette 6 slots) pour supporter n'importe quel tirage ; aperçu des jauges du scénario dans le lobby.
- Validé : typecheck 3 packages, **m3-smoke 25/25** (dont partie méli-mélo bots jusqu'à END), m1/m2 verts.

**Prépa playtest (2026-07-08, D-019).** Reconnexion (grâce 120 s, reprise auto au refresh via `reconnectionToken` en sessionStorage, re-livraison des privés, résolution du vote sur les seuls connectés, indicateur 📡), bouton **Rejouer** hôte à END (retour lobby, mêmes joueurs/bots/config, salon déverrouillé), et **URL WS dynamique** (`ws://<hostname>:2567` par défaut, `VITE_WS_URL` pour surcharger) → hébergement LAN direct : `docker compose up` puis les joueurs ouvrent `http://<IP-machine>:5173` (ports 5173 + 2567 accessibles).

**Sas Prêt + gestion de partie (2026-07-08, D-024).** Machine à états : `LOBBY → BRIEF → (VOTE → REVEAL)×N → END`. `BRIEF` = chacun lit sa mission et clique **Prêt** (`ready`), les tours démarrent quand toutes les Voix connectées ont validé (bots prêts d'office ; `Player.ready` public). Contrôles hôte : **Pause/Reprendre** (`pause`/`resume`, `state.paused` — timer courant mémorisé/repris, mises et bots gelés), **Exclure** (`kick`, retrait immédiat sans grâce), **Arrêter** (`endGame` → `resetToLobby()`, factorisé avec Rejouer). **Quitter** (tous, départ volontaire sans reconnexion via un flag `quitting`). Broadcasts `sys` pour les événements de gestion. m3-smoke : **44/44**.

**Options piment + lobby refait (2026-07-08, D-020).** 5 options de partie (`config.powers/specialTurns/commonGoal/consolation/agendaSwap`, false par défaut = vanilla) : pouvoirs uniques (`POWERS` dans shared, `Map` privée + messages `power`/`usePower`/`powerUsed`/`spy`, validation par phase), Crise (deck muté ×2 au start, `state.situationKind`), Coup de tête (débat sauté, vote 15 s), objectif commun (`state.commonGoalText`, +8 pts à tous à END si atteint), consolation (+1 au camp perdant dans `resolveVote`), échange d'agendas (rotation à mi-partie, re-livraison privée). Lobby : écran minimal (code/Voix/scénario/Lancer) + volet `<details>` ⚙️ Paramètres replié avec résumé une-ligne et interrupteurs. m3-smoke : **38/38**.

**Prochain jalon : M4 — playtest** à 5 joueurs : mesurer le fun, calibrer les valeurs (influence, effets, `debateSeconds`, `VOTE_SECONDS`, `REVEAL_SECONDS`) **et les options piment une par une**, itérer. Pour un hébergement au-delà du LAN : régler la dette build/prod (bundler serveur à faire valider).
