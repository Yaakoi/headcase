# CLAUDE.md — Headcase

Contexte projet pour tout agent (Claude Code) qui reprend le dev. Lis ce fichier en premier, puis `docs/`.

## Le projet en une phrase

**Headcase** : jeu multijoueur navigateur, parties synchrones ~20-25 min, bluff/déduction/négociation. Les joueurs sont **les Voix dans la tête d'une même personne (l'Hôte)** ; ils votent en secret sur les décisions de sa vie, chacun avec un **objectif caché** sur l'état final.

## Source de vérité — lire `docs/` avant de coder

| Doc | Contenu |
|---|---|
| `docs/game-design.md` | Règles complètes, boucle de partie, paramètres chiffrés, config réglable |
| `docs/contenu.md` | Scénario « Kevin », 12 Situations, 12 Agendas, épilogues |
| `docs/technique.md` | Stack, architecture, périmètre MVP, roadmap, **état d'avancement** |
| `docs/decisions-log.md` | Décisions actées D-001 → D-012 (ne jamais éditer une décision, en ajouter une nouvelle) |

**Règle d'or (héritée du projet précédent) :** toute décision prise en conversation doit être consignée dans le doc concerné + tracée dans `decisions-log.md` (D-XXX continu) avant la fin de session. Bumper la version des docs touchés.

## État actuel (2026-07-07) — M3 fait et validé → prototype testable

Monorepo pnpm avec 3 packages :
- `packages/shared` — types + règles + contenu : **4 scénarios** (Kevin 16 situations, Quotidien Absurde, Récital du Siècle, et **Méli-mélo** = `buildRandomScenario()` sur `FACETTE_POOL`, 14 facettes × 3 situations portables aux effets secondaires recâblés au tirage, D-018), **18 agendas**, épilogues (`pickEpilogue()`, générés pour le méli-mélo). TS pur, sans dépendance. ⚠️ Imports internes **extensionless** (`./content`, pas `./content.js`).
- `packages/server` — Colyseus. `HeadcaseRoom` = lobby M1 (code 4 lettres = `roomId`, config hôte only dont **`scenarioId`**, min 4) + boucle (`LOBBY → (VOTE → REVEAL)×N → END` — **VOTE = tour combiné débat+vote, D-023** : on discute et on mise en même temps, résolu dès que tous ont voté ; `Player.hasVoted` public, option `revealVoters`), timers serveur, mises/réserves **secrètes** en `Map` privées, messages privés `influence` + **M3** : agendas privés (pioche unique + prédilections, message privé `agenda`), tracking `spentAllBeforeLast`, scoring/départage/rangs à END dans `state.results`, épilogue, avatars emoji. Durée du tour = `config.debateSeconds` ; `COUP_SECONDS=20` (coup de tête), `REVEAL_SECONDS=10`.
- `packages/client` — React + Vite. **Design system « Nuit mentale »** (`src/styles.css`, doc `docs/design.md`) : accueil, lobby+config, jeu (jauges par facette, carte Situation, module de mise slider, révélation staggered), fin (classement 👑 + agendas révélés + épilogue), **chat partout** (latéral en desktop). Polices OFL Baloo 2/Nunito via Google Fonts.

En plus : **sas de briefing (phase `BRIEF`, D-024)** — au lancement chacun lit sa mission puis clique **Prêt** ; les tours démarrent quand toutes les Voix connectées ont validé (bots prêts d'office). **Gestion de partie hôte (D-024)** : Pause/Reprendre (`pause`/`resume`, `state.paused`), Exclure (`kick`, sans grâce), Arrêter (`endGame`→salon) ; **Quitter** pour tous (départ volontaire, sans reconnexion). **Mode test** — bots 🤖 (`addBot`/`removeBot`, D-017). **Prépa playtest (D-019)** : reconnexion (grâce 120 s, reprise auto au refresh), Rejouer (hôte, à END), URL WS dynamique (`ws://<hostname>:2567`, LAN OK). Machine à états : `LOBBY → BRIEF → (VOTE → REVEAL)×N → END`.

**Options « piment » (D-020, tout false par défaut = vanilla)** : `powers` (pouvoirs uniques Espion/Parrain/Veto/Radin — `POWERS` dans shared, `usePower` validé par phase), `specialTurns` (Crise ×2 + Coup de tête sans débat), `commonGoal` (+8 pts à tous si l'objectif public est atteint), `consolation` (+1 jeton au camp perdant), `agendaSwap` (rotation des agendas à mi-partie). Lobby : écran minimal + volet ⚙️ Paramètres repliable (résumé une-ligne, interrupteurs).

Validé : typecheck 3 packages, **m1-smoke 15/15**, **m2-smoke 25/25**, **m3-smoke 44/44** (`docker compose exec headcase node scripts/m3-smoke.mjs`).

## Stack & conventions NON négociables

- **TypeScript partout.** Monorepo **pnpm** (workspaces). `pnpm@9.15.9` pinné (corepack).
- **Serveur : Colyseus 0.15**, en **CommonJS** (`packages/server` n'a pas `"type": "module"`, tsconfig `module: CommonJS`). ⚠️ Ne pas repasser le serveur en ESM : l'import nommé `import { Room } from "colyseus"` casse en ESM (interop CJS). `Client` s'importe en `import type`.
- **État Colyseus** via `@colyseus/schema` **API à décorateurs** (`@type`), donc tsconfig serveur : `experimentalDecorators: true`, `useDefineForClassFields: false`.
- **Client : `colyseus.js` 0.15** (même major que le serveur — ne pas mélanger avec `@colyseus/sdk` 0.16).
- **Pas de base de données, pas de comptes au MVP.** Parties éphémères en mémoire dans la Room. Pseudo + code de salon.
- **Serveur autoritaire pour tout secret** (mises d'influence avant révélation, agendas) : jamais envoyé au client avant la phase de révélation.
- **Texte-first** (chat in-game). Pas d'infra vocale.
- **Ajout de dépendance** = demander à Nico avant (nom, version, pourquoi). Ne pas installer de global. Ne pas toucher `.gitignore`/lockfiles sans accord.

## Lancer le projet

Avec Docker (OrbStack, recommandé) :
```bash
docker compose up          # client :5173, serveur ws://:2567
docker compose down -v     # réinstall propre
```
Sans Docker :
```bash
pnpm install
pnpm dev:server   # ws://localhost:2567
pnpm dev:client   # http://localhost:5173
```
Test M0 : ouvrir 2-3 onglets sur le client → les Voix apparaissent dans le salon en temps réel.

## Roadmap

| Jalon | Contenu | État |
|---|---|---|
| **M0** | Squelette monorepo + connexion salon | ✅ fait |
| **M1** | **Lobby** : code de salon à 4 lettres, liste joueurs, config hôte, bouton « Lancer » (hôte only) | ✅ fait |
| **M2** | Boucle de jeu : machine à états de phase, 8 Situations, **vote d'influence secret**, résolution, maj facettes | ✅ fait |
| **M3** | Chat + timers + révélation nominative + scoring + épilogue + design system → **prototype testable** | ✅ fait |
| **M4** | Playtest 5 joueurs, itération sur les valeurs | à faire |

### Prochain jalon détaillé — M4 (playtest)

Objectif : **valider le fun** avec 5 vrais joueurs, puis itérer sur les valeurs. À préparer/faire :
1. **Héberger une session de test** (ou tunnel local type port-forward) → régler la dette build/prod avant : `dist/` serveur ne tourne pas sous `node` nu (shared = sources .ts) et le Dockerfile prod n'installe pas shared. Proposition à faire valider par Nico : bundler le serveur (tsup ou esbuild, dépendance à approuver).
2. Playtest : mesurer durée du tour (`debateSeconds`, `COUP_SECONDS=20`, `REVEAL_SECONDS=10` — ce dernier est probablement court pour lire les mises à 5+ joueurs), `revealVoters` on/off, équilibrage influence/effets/agendas, clarté de l'UI.
3. Itérer sur les valeurs dans `shared`/constantes serveur ; consigner chaque ajustement dans le decisions log.
4. Backlog court identifié (à arbitrer avec Nico, pas avant le playtest) : reconnexion en cours de partie, bouton « rejouer » à END, sons/animations de reveal plus riches, 2e scénario.

Rappels :
- Les smoke tests `m1` (15) / `m2` (23) / `m3` (15) doivent rester verts après tout changement.
- Le pattern secrets = `Map` privées + messages privés (`influence`, `agenda`) — ne jamais mettre un secret dans le state.
- Design system : `docs/design.md` + `packages/client/src/styles.css` — rester dans les tokens existants.

Rester scope-léger : le but est de **décider continuer/ajuster/pivoter**, pas de polir un jeu fini.
