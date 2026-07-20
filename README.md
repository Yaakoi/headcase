# Headcase

Jeu multijoueur navigateur, en parties synchrones de ~20-25 min. Bluff, déduction et négociation.

**Le pitch en une phrase :** vous êtes les voix dans la tête d'une même personne, et vous vous battez en secret pour tirer sa vie dans la direction que vous, seul, désirez.

---

## Statut

**M3 fait (2026-07-07) — prototype testable** : partie complète jouable dans le navigateur — lobby (code 4 lettres, config hôte), **chat in-game**, débat minuté → **mise d'influence secrète** → révélation → à la fin : **agendas dévoilés, scores, départage et épilogue narratif**. Le tout sur le design system « Nuit mentale » (voir [docs/design.md](./docs/design.md)). Prochaine étape : M4, playtest à 5 pour valider le fun.

## Organisation des docs

| Doc | Contenu |
|---|---|
| [docs/game-design.md](./docs/game-design.md) | Concept, composants, modularité, **règles complètes**, déroulement d'une partie, paramètres chiffrés |
| [docs/contenu.md](./docs/contenu.md) | Première base de contenu : scénarios, facettes, cartes Situation, cartes Agenda, épilogues |
| [docs/technique.md](./docs/technique.md) | Stack, architecture, périmètre du prototype MVP, roadmap technique |
| [docs/decisions-log.md](./docs/decisions-log.md) | Journal des décisions actées |
| [docs/design.md](./docs/design.md) | Identité visuelle « Nuit mentale » + design system (tokens dans `packages/client/src/styles.css`) |

## Développement

Monorepo pnpm : `packages/shared` (types & règles), `packages/server` (Colyseus), `packages/client` (React + Vite).

```bash
pnpm install
pnpm dev:server   # serveur Colyseus sur ws://localhost:2567
pnpm dev:client   # client Vite sur http://localhost:5173
```

Test M3 : ouvre 4+ onglets → crée un salon dans le premier, rejoins avec le code dans les autres, lance depuis l'onglet hôte 👑 et joue une partie entière : chat, agenda secret, mises, révélations, scores et épilogue. **Plus rapide en solo : crée un salon et ajoute des bots 🤖** (ils misent tout seuls). Astuce : baisse « Durée du débat » à 15 s dans la config.

Smoke tests automatisés :
```bash
docker compose exec headcase node scripts/m1-smoke.mjs   # lobby (15 checks)
docker compose exec headcase node scripts/m2-smoke.mjs   # boucle de jeu (23 checks)
docker compose exec headcase node scripts/m3-smoke.mjs   # agendas, chat, scores, épilogue (15 checks)
```

### Héberger une partie sur ton réseau local

`docker compose up`, puis donne aux joueurs l'adresse `http://<IP-de-ta-machine>:5173` (trouve ton IP avec `ipconfig getifaddr en0`). Le client se connecte tout seul au serveur sur le port 2567 de la même machine — vérifie juste que ton pare-feu laisse passer **5173 et 2567**. En cas de refresh en pleine partie, un joueur a 2 minutes pour revenir sans perdre sa place ; à la fin, l'hôte peut relancer avec « 🔁 Rejouer ».

### Avec Docker (recommandé — OrbStack)

Évite d'installer quoi que ce soit sur ta machine ; `node_modules` vit dans des volumes du conteneur.

```bash
docker compose up          # serveur (2567) + client (5173)
# → client sur http://localhost:5173, serveur ws://localhost:2567
docker compose down        # arrêter
docker compose down -v     # arrêter + réinstall propre des deps
```

Image de production du serveur :

```bash
docker build -f packages/server/Dockerfile -t headcase-server .
docker run -p 2567:2567 headcase-server
```

> Stack alignée sur **Colyseus 0.15** (client `colyseus.js` + serveur `colyseus`/`@colyseus/schema` en API à décorateurs). Voir [docs/technique.md](./docs/technique.md).

## Principes de projet (hérités des leçons Yaka)

- **Scope léger et brique par brique.** Le fun émerge des joueurs, pas de contenu qu'on doit écrire à l'infini. On garde petit.
- **Les docs sont la source de vérité.** Toute décision actée va dans le decisions log.
- **Contenu modulaire.** Scénarios, facettes, situations et agendas sont des paquets de cartes — ajoutables sans toucher au moteur.
