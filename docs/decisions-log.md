# Decisions log — Headcase

**Version :** 0.14
**Dernière maj :** 2026-07-08

Journal des décisions actées. Format : date, décision, motivation. Une décision révisée = nouvelle entrée (pas d'édition rétroactive).

---

## D-001 — 2026-07-06 — Concept & moteur

**Décision :** jeu de bluff/déduction/négociation en parties synchrones ~20-25 min, navigateur, salon privé + code, texte-first, 4-6 joueurs. Moteur : objectifs cachés + jauges publiques + débat chat + **engagement d'influence secret** + révélation + scoring, sur ~8 tours.

**Motivation :** issu de la recherche marché (cf. session précédente) — whitespace négociation, format Jackbox validé, anti-toxicité (salon privé), anti-cold-start (petit nombre de joueurs).

## D-002 — 2026-07-06 — Thème : les Voix dans une tête

**Décision :** thème « vous êtes les voix contradictoires dans la tête d'une seule personne (l'Hôte) ». Abandon du thème « conseil qui gère une cité » (trop vu, terre-à-terre).

**Motivation :** original (jamais fait en jeu social multi), universel et non clivant, drôle, et le fait d'être « tous dans la même tête » justifie narrativement le conflit d'objectifs cachés. Fort argument marketing.

## D-003 — 2026-07-06 — Les Facettes sont du contenu modulaire

**Décision :** le set de jauges (Facettes) n'est pas fixe. Un **scénario** définit l'Hôte + 3-5 Facettes + un deck de Situations. On peut donc jouer une partie sur carrière/amour/santé, une autre sur pulsion/ego/colère, une autre sur « niveau au tennis / régularité du brossage de dents ».

**Motivation :** idée de Nico. Multiplie la rejouabilité, garde le moteur inchangé (pillar de scope léger), et permet des scénarios sérieux comme complètement absurdes. Contenu 100% texte, extensible à l'infini.

## D-004 — 2026-07-06 — Mécanique unique : influence limitée

**Décision :** une seule mécanique profonde. Chaque Voix a une réserve d'Influence limitée non rechargeable (défaut 12 jetons). À chaque Situation, mise secrète de X jetons sur ADOPTER/REFUSER ; majorité d'influence l'emporte ; jetons misés consommés dans tous les cas ; mises révélées après le vote.

**Motivation :** casse la courbe d'apprentissage (le boulet de Secret Hitler) tout en offrant un plafond stratégique élevé (gestion de ressource, bluff de réserve, coalitions, timing, camouflage). La révélation des mises fournit l'information vérifiable qui nourrit la déduction.

## D-005 — 2026-07-06 — Fin, scoring, épilogue

**Décision :** partie = 8 Situations. Fin : révélation des Agendas, chaque Agenda est une formule autonome scorant sur l'état final des Facettes (parfois l'influence restante), meilleur score gagne (départage à l'influence restante). Épilogue narratif généré selon l'état final (flavor).

**Motivation :** fin nette et lisible ; scoring autonome par carte = extensibilité ; l'épilogue crée le moment mémorable/drôle qui fait raconter et rejouer.

## D-006 — 2026-07-06 — Titre de travail « Dans La Tête »

**Décision :** titre de travail « Dans La Tête ». Provisoire.

**Motivation :** placeholder le temps de trouver un nom définitif (EN + FR à terme). Titre visé : jeu de mots anglais sur « head », drôle/sarcastique/parodique. Shortlist en cours d'arbitrage.

## D-007 — 2026-07-06 — Paramètres réglables par le salon + défauts conseillés

**Décision :** le créateur du salon peut régler la partie, avec des valeurs par défaut conseillées (plug-and-play). Réserve d'influence : **12** (4-6 joueurs) / **14** (7-8), modifiable. Nombre de Situations réglable (défaut 8). Départage : influence restante puis victoire partagée.

**Motivation :** peu coûteux à coder, laisse les groupes ajuster le rythme et la difficulté, et rend le jeu accessible (défaut) comme personnalisable (avancé).

## D-008 — 2026-07-06 — Trois modes de révélation des votes

**Décision :** mode configurable. **Nominatif** (défaut, on voit qui a misé quoi → déductif). **Totaux seuls** (total par camp, pas qui → plus de bluff). **Secret intégral** (on ne voit que le résultat et les Facettes bouger → chaos/bluff pur).

**Motivation :** un seul curseur qui change radicalement le feeling (déduction ↔ bluff pur) et donne trois « façons de jouer » gratuites avec le même moteur. Nominatif par défaut car c'est le plus lisible pour découvrir.

## D-009 — 2026-07-06 — Affichage des effets des Situations configurable

**Décision :** effets « si adopté / si refusé » **visibles par défaut** ; option pour les **cacher** (les joueurs devinent/apprennent à leurs dépens).

**Motivation :** visible = accessible et stratégique clair ; caché = couche de déduction supplémentaire sur les cartes + incertitude. Laisser le choix au salon.

## D-010 — 2026-07-06 — Mode équipe repoussé en V2

**Décision :** le mode équipe (2 Voix = même Agenda) n'est **pas** au MVP. Gardé en tête pour une V2.

**Motivation :** rester simple pour sortir un MVP. Le mode équipe ajoute de la complexité d'équilibrage et d'UI non essentielle au lancement.

## D-011 — 2026-07-06 — Titre définitif : « Headcase » (révise D-006)

**Décision :** le titre est **Headcase**. Remplace le titre de travail « Dans La Tête ».

**Motivation :** jeu de mots anglais sur *head* (argot pour « cinglé / tête dérangée ») — court, mémorable, sarcastique, cohérent avec le concept (l'Hôte est un headcase à cause des Voix), et bon potentiel de nom de domaine / .io.

## D-012 — 2026-07-06 — Stack actée + Docker (dev & prod)

**Décision :** stack confirmée — monorepo pnpm TS, **React + Vite** (web), **Colyseus 0.15** (serveur en **CommonJS**), client `colyseus.js` 0.15, **pas de DB/compte au MVP**. **Dockerisation** : `docker-compose.yml` pour le dev (serveur + client, `node_modules` en volumes), `packages/server/Dockerfile` multi-stage pour la prod. `pnpm` pinné via `packageManager` (corepack).

**Motivation :** M0 validé (serveur démarre, typecheck OK). Docker contourne les soucis de store pnpm sur certains FS, garantit dev = prod, et rend le déploiement VPS trivial (objectif « ops minimales »). Serveur en CommonJS car l'ESM cassait l'import nommé `Room` de Colyseus.

## D-013 — 2026-07-07 — M1 : matchmaking par code = roomId custom

**Décision :** le code de salon à 4 lettres **est** le `roomId` Colyseus (généré dans `onCreate`, recette officielle, registre anti-collision via Presence, alphabet sans I/O). Créer = `client.create()`, rejoindre = `client.joinById(code)`. Lancer : hôte only, **min 4 joueurs** (game-design), salon verrouillé (`lock()`) au lancement, promotion automatique de l'hôte au départ. Config de partie (D-007→D-009) dans l'état synchronisé, éditable par l'hôte seul, validée serveur ; influence auto 12/14 selon le nb de joueurs tant que l'hôte n'y touche pas. Imports internes de `shared` en extensionless pour être consommables par le client (Bundler) et le serveur (Node/tsx).

**Motivation :** le roomId-comme-code est le chemin le plus court et le plus fiable en Colyseus 0.15 (pas de filtre d'options ni d'annuaire maison) ; la config dans l'état évite toute duplication client/serveur ; le serveur reste seul juge (validation/clamps). Validé par smoke test (15 checks) : `scripts/m1-smoke.mjs`.

## D-014 — 2026-07-07 — M2 : boucle de jeu, secrets hors state, durées de vote/reveal

**Décision :** machine à états serveur `LOBBY → (DEBATE → VOTE → REVEAL)×N → END` avec timers autoritaires. Les réserves d'influence et les mises sont des champs **privés de la Room** (jamais synchronisés) ; chaque Voix reçoit sa réserve en message privé ; le state public n'expose que le nombre de mises reçues. La phase VOTE dure **45 s max** mais se résout **dès que toutes les mises sont rentrées** (non-misant = abstention) ; le REVEAL dure **10 s**. Ces deux durées sont des constantes serveur (hors config D-007) en attendant le calibrage playtest. Égalité = refus, jetons consommés dans les deux camps, facettes bornées 0-10 (conformes game-design §4.2). Départ en cours de partie : la réserve disparaît, la partie continue.

**Motivation :** « serveur autoritaire pour tout secret » (convention projet) appliqué littéralement — un client modifié ne peut rien lire ; la résolution anticipée supprime le temps mort (anti-temps-mort, game-design §9) ; constantes plutôt que config pour ne pas gonfler l'UI avant d'avoir prouvé le fun (technique §4). Validé par `scripts/m2-smoke.mjs` (23 checks, partie complète + mode TOTALS).

## D-015 — 2026-07-07 — M3 : agendas privés, scoring à END, épilogues dans shared

**Décision :** les agendas suivent le pattern des mises (D-014) : `Map` privée de la Room + message privé `agenda` au start ; pioche **unique par joueur** ; facette(s) de prédilection tirées au hasard pour les agendas qui en assignent. À END seulement, `state.results` révèle tout (agenda, prédilection, score, influence restante, rang avec départage D-005 et rang partagé pour ex æquo parfaits). Le flag `spentAllBeforeLast` (Le Flambeur) est tracké après chaque résolution hors dernière Situation. Les **épilogues deviennent du contenu de `shared`** (`Scenario.epilogues` : première règle qui matche + fallback), reflétant `contenu.md` §4. Le chat UI utilise le broadcast serveur enrichi `{id, from, avatar, text}` ; messages système générés côté client aux transitions.

**Motivation :** cohérence du modèle de secrets (un seul pattern à auditer), scoring 100 % serveur (seul juge), épilogues extensibles par scénario sans toucher le moteur (pilier modularité D-003). Validé par `scripts/m3-smoke.mjs` (15 checks) + non-régression m1/m2.

## D-016 — 2026-07-07 — Identité visuelle « Nuit mentale »

**Décision :** design system original « Nuit mentale » (doc de référence : `docs/design.md`, implémentation : `packages/client/src/styles.css`). Fond indigo nuit + halos, CTA jaune solaire, une couleur d'accent **par facette** doublée d'un emoji (jamais d'info par la couleur seule), typo display **Baloo 2** + corps **Nunito** (OFL, Google Fonts, fallback system-ui), avatars emoji attribués par le serveur, 5 principes de micro-motion (< 500 ms, `prefers-reduced-motion` respecté), mobile-first avec chat latéral en desktop.

**Motivation :** « premium party game » : joyeux/malicieux sans être cheap, lisible texte-first (le jeu EST du texte), AA, et 100 % original (aucun asset/DS/police propriétaire — contrainte IP du projet).

## D-017 — 2026-07-07 — Mode test : bots pilotés par le serveur

**Décision :** l'hôte peut ajouter/retirer des **bots** dans le lobby (boutons 🤖, messages `addBot`/`removeBot`). Un bot est un joueur du state (avatar 🤖, jamais hôte) piloté côté serveur : agenda et influence normaux, mise automatique pendant VOTE (heuristique légère : pousse sa facette de prédilection quand la Situation la touche, mise 0-4, délai 0,8-3,3 s), inclus dans le scoring final. Pas de vrais clients websocket — tout vit dans la Room.

**Motivation :** tester une partie complète en solo (dev et démo) sans ouvrir 4 onglets ; zéro infra en plus ; les bots empruntent exactement les chemins de code des joueurs (mêmes validations de mise, même résolution), donc le mode test exerce le vrai moteur. Assumé visible par tout hôte au prototype ; on décidera à M4 s'il faut le cacher derrière un flag.

## D-018 — 2026-07-08 — Multi-scénarios + moteur « Méli-mélo » (facettes mélangées)

**Décision :** le scénario devient un **paramètre du salon** (`config.scenarioId`, sélecteur hôte au lobby, validé serveur). Contenu étendu : Kevin passe à 16 situations, 2 nouveaux scénarios fixes (« Le Quotidien Absurde », « Le Récital du Siècle »), **18 agendas** (+6). Et un mode généré, **« Méli-mélo »** : pool global de 14 facettes portant chacune 3 situations « portables » (effet principal sur leur facette + effets secondaires abstraits recâblés au tirage vers les jauges en jeu) ; à chaque partie : hôte tiré au sort, 4 facettes piochées, deck recomposé (~12), épilogues générés depuis les labels du tirage. Les combinaisons absurdes (« Défier Gérard au tennis » → Longueur de cheveux −1) sont **assumées** — c'est le ton. Couleurs de jauges désormais par position (palette de 6), plus par id.

**Motivation :** demande de Nico (« un moteur qui pourrait tout mélanger ») ; démultiplie la rejouabilité sans grossir le moteur (pilier D-003 : les facettes sont du contenu) ; ajouter une facette au pool = 1 objet + 3 situations, zéro code. Agendas et scoring inchangés (ils opèrent sur l'état final, quel que soit le tirage). Validé : m3-smoke étendu à 25 checks (dont partie méli-mélo complète), m1/m2 verts.

## D-019 — 2026-07-08 — Reconnexion, rejouer, et URL websocket dynamique (prépa playtest)

**Décision :** trois ajouts pour le playtest M4. **Reconnexion** : une déconnexion non volontaire en partie ouvre une fenêtre de grâce de **120 s** (`allowReconnection`) — le joueur reste dans la partie (marqué 📡 déconnecté, le vote ne l'attend pas : résolution anticipée sur les seuls connectés), et à son retour ses infos privées (réserve, agenda) lui sont re-livrées ; côté client, le `reconnectionToken` est mémorisé en `sessionStorage` → un refresh de page reprend la session automatiquement. Un départ volontaire ou en lobby reste un retrait immédiat. **Rejouer** : à END, l'hôte renvoie tout le monde au lobby (`replay`) — mêmes Voix, mêmes bots, même config, state de manche nettoyé, salon déverrouillé. **URL WS dynamique** : le client se connecte par défaut à `ws://<hostname de la page>:2567` (surchargeable par `VITE_WS_URL`) — indispensable pour héberger sur le réseau local.

**Motivation :** le refresh accidentel était le risque n°1 de casser une session de playtest ; l'enchaînement des parties sans recréer de salon est vital pour tester plusieurs configs d'affilée ; le `localhost` codé en dur rendait tout hébergement LAN impossible. Validé : m3-smoke étendu à **29 checks** (reconnexion en partie + agenda re-livré + rejouer + 2e partie), m1/m2 verts.

## D-020 — 2026-07-08 — Options « piment » (vanilla par défaut) + refonte du lobby

**Décision :** cinq variantes activables **individuellement** par l'hôte, toutes désactivées par défaut (le jeu de base reste vanilla) :
1. **🦸 Pouvoirs uniques** — chaque Voix reçoit (avec son agenda) un pouvoir à usage unique, privé : *L'Espion* (voir la mise en cours d'une Voix pendant le vote — l'usage est annoncé, pas le résultat), *Le Parrain* (mise ×2 sans surcoût, révélé au dévoilement avec badge ✌️×2), *Le Veto* (annule la Situation : statu quo, mises rendues), *Le Radin* (récupère sa mise juste après une révélation).
2. **⚡ Tours spéciaux** — une **Crise** (effets ×2, tirée dans la 2e moitié) et un **Coup de tête** (pas de débat, vote éclair 15 s).
3. **🎯 Objectif commun** — un objectif public tiré au sort (« facette X finit ≥ 8 → +8 pts pour tous ») : coalitions ouvertes par-dessus les agendas cachés.
4. **💸 Consolation** — le camp perdant récupère 1 jeton (l'économie ne s'assèche plus en fin de partie).
5. **🔀 Échange d'agendas** — à mi-partie, rotation des agendas (chacun hérite de celui de son voisin), re-livrés en privé avec ré-affichage de la mission.

**UI lobby refaite** : l'écran de création est minimal (code, Voix + bots, scénario, « Lancer ») ; tout le reste vit dans un volet **⚙️ Paramètres** repliable (fermé par défaut, résumé compact en une ligne du type « 8 situations · débat 75 s · nominatif · 🌶️ ×2 »), interrupteurs avec descriptions courtes, pas de popup.

**Motivation :** contrer la lassitude structurelle identifiée par Nico (tours identiques + info qui converge trop vite) sans toucher au cœur : chaque option est un module au-dessus du moteur, testable séparément au playtest. Vanilla par défaut = onboarding intact (une seule mécanique à apprendre, D-004). Validé : m3-smoke étendu à **38 checks** (consolation déterministe, coup de tête sans débat, crise ×2, swap d'agendas, pouvoir privé, objectif commun, partie pimentée complète), m1/m2 verts.

## D-021 — 2026-07-08 — Révision DA « Nuit mentale v2 » + hiérarchie par phase & chasse au texte

**Décision :** retravail de la direction artistique (révise l'exécution visuelle de D-016, l'esprit est conservé). L'UI actuelle était jugée trop chargée et trop « générique ». Trois axes, **sans toucher au protocole réseau ni à l'état Colyseus** :
1. **Nouvelle DA** (tokens CSS uniquement) — base **encre-prune** (`--bg #140F1C`), accent **citron acide** (`--primary #C7F24A`), **ombres portées dures** (offset net `5/8px 0`, plus aucun halo flou ni glow coloré en `box-shadow`), rayons resserrés (12/8 px ; pilules conservées pour chips/pastilles/toggles), typographie **Syne** (display) + **Space Grotesk** (corps) en remplacement de Baloo 2 + Nunito (toujours OFL/Google Fonts, fallback `system-ui`). Texte chaud (`--text #F2ECE3`).
2. **Hiérarchie par phase** — un seul élément dominant à l'écran : jauges réduites à un **bandeau compact** (emoji + libellé + valeur, `.gauges` en flex), carte **Situation** agrandie (élément dominant du débat), **module de mise** agrandi au vote, mission réduite à une **pastille** (`.agenda-banner` = nom seul + « voir › » ouvrant l'overlay de détail existant).
3. **Chasse au texte** — suppression des phrases explicatives à l'écran (aide de débat « Débattez dans le chat… », rappel « miser 0 = s'abstenir », départage en toutes lettres à END, describe/prédilection inline du bandeau de mission, vidage du chat raccourci) ; libellés ~5 mots max ; les règles se comprennent par l'interface.

**Choix assumés :** on **garde les emojis** (facettes, avatars, pouvoirs) — ils viennent de l'état synchronisé / de `shared`, portent l'info sans la couleur (accessibilité D-016) et les remplacer par une police d'icônes tierce violerait la contrainte « 100 % original, aucun asset tiers ». Aucune dépendance ajoutée. Fichiers touchés : `packages/client/src/styles.css`, `packages/client/index.html` (polices), `packages/client/src/App.tsx` (chasse au texte + `FACET_PALETTE` recolorée par position), `docs/design.md` (v0.2).

**Motivation :** retour utilisateur réel — « trop fouillis, trop bavard, on ne sait pas quoi lire » — et demande d'une identité moins attendue. Le re-skin passe par les tokens/classes sémantiques déjà en place, donc il s'applique partout d'un coup sans risque pour les fonctionnalités (pouvoirs, veto, espion, objectif commun, tours spéciaux, échange d'agendas, bots, reconnexion, config). À valider : typecheck + `docker compose exec headcase node scripts/m3-smoke.mjs` (doivent rester verts — aucun changement de logique/serveur).

## D-022 — 2026-07-08 — Implémentation fidèle du proto de maquette (layouts par écran)

**Décision :** au-delà du re-skin D-021 (tokens/typo), reproduire **le proto de maquette de Claude Design** écran par écran (PDF « Headcase Refonte ») — le patch D-021 gardait l'ancienne structure JSX, d'où « ça ne ressemble pas ». Nouveaux layouts dans `App.tsx` + classes dans `styles.css` : accueil avec aperçu d'avatar (`.home-avatar`, décoratif — le serveur reste seul à assigner l'avatar réel), lobby en **grille de cellules d'avatars** (`.voice-grid`) + code XXL avec bouton copier + réglages déplacés dans une **bottom-sheet** (`.sheet`) derrière une roue crantée, débat avec **carte Situation dominante** (icône ronde), vote avec **deux gros boutons 👍/👎** + gros compteur de jetons + slider, révélation **plein écran teinté** (`.reveal-screen` : ✓/✗ géant + mises groupées par camp), fin avec **podium** (`.podium`) + « Les masques tombent ».

**Contraintes respectées (comme D-021) :** aucun changement de protocole/état Colyseus, aucune dépendance, emojis conservés, aucune fonctionnalité retirée (toutes les options piment, pouvoirs, reconnexion, rejouer, bots restent câblées). Seuls `App.tsx` + `styles.css` (+ `docs/design.md` v0.3) touchés. Validé : typecheck 3 packages OK, **m3-smoke 38/38**, Vite transforme sans erreur. Vérif visuelle navigateur à faire par Nico (les outils navigateur ne répondaient pas côté agent).

## D-023 — 2026-07-08 — Tour unique débat+vote + « qui a voté » optionnel

**Décision :** fusion des phases DÉBAT et VOTE en **un seul tour** (révise le déroulé de D-014). Machine à états : `LOBBY → (VOTE → REVEAL)×N → END`. Pendant le tour (durée `config.debateSeconds`, relabellisée « Durée du tour »), on **discute au chat et on mise en même temps** ; le tour se **résout dès que toutes les Voix connectées ont misé** (déjà le comportement, désormais dès le début du tour). Plus de temps mort « débat puis vote ». Le « Coup de tête » (option specialTurns) devient un tour éclair de 20 s (`COUP_SECONDS`).

Nouveau : **qui a voté** est public via `Player.hasVoted` (le montant/camp restent secrets) et affiché selon une nouvelle option **`revealVoters`** (défaut **true**) : avatars cochés en direct, ou simple compteur « X/Y ont voté » (pour le côté « c'est qui qui traîne ? »). Réglable dans les paramètres — à trancher au playtest.

**Motivation :** retour de Nico — le temps de débat « à vide » était mou ; débattre et préparer sa mise en simultané est plus nerveux, et avancer dès que tout le monde a voté supprime l'attente inutile. Aucun secret compromis : `hasVoted` = « a agi », pas le contenu de la mise. Impacts : `shared` (GameConfig + defaultConfig), serveur (`startTurn` unifié, veto limité à VOTE), client (écran de tour unique + bandeau votants + réglages), 3 smoke tests adaptés (plus de phase DEBATE). Validé : typecheck 3 packages, **m1 15/15 · m2 25/25 · m3 38/38**.

## D-024 — 2026-07-08 — Sas de briefing « Prêt » + gestion de partie (hôte) + Quitter

**Décision :** deux ajouts.
1. **Sas de briefing (phase `BRIEF`)** : au lancement, on n'entre plus directement dans le 1er tour. Chaque Voix voit sa mission en plein écran et clique **« Prêt »** ; les tours ne démarrent que **quand toutes les Voix connectées ont validé** (`ready`). Les bots sont prêts d'office. `Player.ready` public (roster de préparation visible). Machine à états : `LOBBY → BRIEF → (VOTE → REVEAL)×N → END`.
2. **Contrôles de partie** : **Pause / Reprendre** hôte (gèle le timer courant — mémorisé et repris ; mises et bots suspendus pendant la pause, `state.paused`), **Exclure une Voix** hôte (`kick` — retrait immédiat sans délai de grâce, socket fermée pour un humain), **Arrêter la partie** hôte (`endGame` → retour salon via `resetToLobby()`, factorisé avec Rejouer), et **Quitter** pour tous (départ volontaire → accueil, sans tentative de reconnexion). Menu ☰ en jeu (bottom-sheet), bouton Quitter aussi en lobby/briefing/fin. Messages système `sys` broadcastés (pause, exclusion, arrêt).

**Motivation :** demande de Nico — (a) laisser le temps de **lire sa mission** avant que ça démarre (avant, la partie tournait en arrière-plan derrière la popup), (b) pouvoir **gérer** une partie en cours (rien n'était possible : ni quitter, ni pause, ni exclure). Aucun secret compromis (`ready` = « a lu », comme `hasVoted`). Validé : typecheck 3 packages, **m1 15/15 · m2 25/25 · m3 44/44** (dont sas Prêt, pause/reprise, exclusion).

---

## Décisions ouvertes (à trancher)

- Proportion d'agendas universels vs agendas à Facette assignée (calibrage en test).
- Hébergement définitif (VPS vs cloud managé), au moment du déploiement.
- Committer un `pnpm-lock.yaml` (pour builds prod reproductibles avec `--frozen-lockfile`).
