# Design — Headcase

**Version :** 0.3
**Dernière maj :** 2026-07-08

Identité visuelle et design system du jeu. **Implémentation de référence : `packages/client/src/styles.css`** (les tokens CSS font foi). 100 % original — aucun asset, design system ou police propriétaire tiers.

> **v0.2 — révision de direction artistique (D-021).** L'esprit « Nuit mentale » est conservé (on joue dans une tête, la nuit ; sombre, malicieux, premium), mais la DA est retravaillée pour être plus tranchée et plus singulière : base **encre-prune**, accent **citron acide**, surfaces **plates à ombres portées dures** (fini les halos flous sous les cartes), coins moins arrondis, et un couple typographique **Syne + Space Grotesk**. La hiérarchie par phase est renforcée (un seul élément dominant à l'écran) et le texte explicatif à l'écran est réduit au minimum.

---

## 1. Concept : « Nuit mentale »

On joue *à l'intérieur d'une tête, la nuit* : fond prune profond, halos de pensées (dégradés radiaux violets/roses en arrière-plan uniquement), et un accent acide qui claque dessus — l'énergie party game, mais premium et assumée. Malicieux, jamais enfantin-cheap. Principe directeur : **un seul point focal par phase** (la Situation au débat, le module de mise au vote, le verdict à la révélation, le classement à la fin) ; tout le reste est réduit à un bandeau, une pastille ou un raccourci.

## 2. Palette

| Rôle | Token | Valeur | Usage |
|---|---|---|---|
| Fond | `--bg` | `#140F1C` | fond global (encre-prune) + halos radiaux |
| Surface | `--surface` / `--surface-2` | `#1F1730` / `#2A2040` | cartes, panneaux |
| Bordure | `--border` | `#3A2E52` | contours discrets |
| Texte | `--text` / `--muted` | `#F2ECE3` / `#A99DC0` | blanc chaud, AA sur les surfaces |
| **Primaire** | `--primary` | `#C7F24A` | citron acide, CTA (« l'idée qui claque »), texte `--primary-ink #16140A` (AA) |
| Accent | `--accent` | `#9B8CFF` | violet pensée (focus, code de salon, pouvoirs) |
| Malice | `--malice` | `#F45CB8` | kickers, agendas secrets |
| Adopter / Refuser | `--adopt` / `--reject` | `#4BE3A0` / `#FF5C3A` | **toujours doublés de ✓ / ✗** (daltonisme) |
| Info | `--info` | `#6FA8FF` | messages neutres |

**Une couleur par Facette** (jauges/chips), attribuée **par position** (palette de 6, cf. `FACET_PALETTE` côté client, D-018) : `#EDA13A · #FF7A5C · #45E0C0 · #F45CB8 · #9B8CFF · #6FA8FF`. L'information ne repose jamais sur la couleur seule : chaque facette porte son **emoji** (défini dans `shared`) + son libellé + sa valeur numérique.

## 3. Ombres, rayons & profondeur

- **Ombres portées dures** — offset net sans flou (`--shadow: 5px 5px 0`, `--shadow-lg: 8px 8px 0`). C'est la signature de la DA : les cartes se posent, elles ne « flottent » pas. Plus de halos colorés en `box-shadow` (les glows jaune/rose sont supprimés).
- **Rayons resserrés** — `--radius: 12px`, `--radius-sm: 8px` (cartes, boutons, champs). Restent en pilule (999px) : chips de facette, pastilles de Voix, code de salon, interrupteurs.

## 4. Typographie

- **Display : Syne** (600-800) — géométrique, caractérielle, singulière. Titres, logo, code de salon, gros chiffres (jetons, scores, timer), verdict.
- **Corps : Space Grotesk** (400-700) — grotesque nette et lisible, chat et cartes-texte.
- Les deux sous licence **OFL** (Google Fonts, `<link>` dans `index.html`), fallback `system-ui` hors-ligne.
- Base 16 px, line-height 1.5 ; jamais de texte < 13 px.

## 5. Composants (implémentés dans `styles.css`)

Layout **fidèle au proto de maquette** (v0.3, D-022) — un écran = un point focal :
- **Accueil** : logo + `.home-avatar` (aperçu d'avatar décoratif, reroll au clic) + pseudo + gros CTA « Créer une partie » + `.or-div` + champ `CODE` + `.icon-btn` →.
- **Lobby** : `.lobby-head` (marque + `.gear` roue crantée) · `.code-label` + `.code-big` (code XXL citron) + `.copy-btn` · `.voice-count` · **`.voice-grid`** (cellules carrées : avatar emoji + pseudo + 👑, cellule `.add` pour bot, cellules `.empty`) · `.scenario-pill` (sélecteur scénario) · CTA « ▶ Lancer ». Tous les réglages passent dans une **`.sheet`** (bottom-sheet) ouverte par la roue crantée.
- **Débat** : `.gauge` (bandeau compact) + `.phasebar` + **`.situation-card`** dominante (`.situation-icon` rond + kicker + titre display + `.effects-mini`).
- **Vote** : `.gauge-row` (jauges en texte) + `.situation-line` (une ligne) + **`.vote-choices`** (deux gros boutons `.vote-btn` 👍 ADOPTER / 👎 REFUSER) + `.coins-box` (gros chiffre + slider) + « 🔒 Miser ».
- **Révélation** : **`.reveal-screen`** plein écran teinté (vert/rouge/violet) : `.reveal-check` (rond) + `.reveal-verdict` (ADOPTÉ/REFUSÉ géant) + deltas en chips + `.reveal-cols` (mises groupées par camp avec avatars).
- **Fin** : **`.podium`** (3 colonnes, 1er au centre en citron, trophée 🏆, rangs + pts) + `.gauge-row` + `.epilogue` + `.masks` (« Les masques tombent » : avatar · pseudo · agenda) + « 🔁 Rejouer ».
Communs : `.btn`/`.btn-primary` (ombre dure), `.field`, `.chat` (fil + bulles, `mine` en acide), `.agenda-banner` (pastille mission repliée → overlay `.mission-card`), `.power-bar`, `.goal-banner`, `.kind-badge` (crise/coup).

Avatars des Voix : emojis expressifs attribués par le serveur (😇😈🤓🥳😱🫠🤪👻) sur pastille — cohérents partout (lobby, reveal, scores, chat).

## 6. Motion (5 principes, dans `styles.css`)

1. **POP** — cartes/écrans apparaissent en scale .96→1 + fade (180 ms).
2. **JAUGE** — les facettes glissent en 500 ms (cubic), jamais de saut sec.
3. **STAGGER** — les mises se révèlent une à une (80 ms d'écart) : micro-suspense.
4. **PULSE** — le timer respire sous 10 s (urgence douce).
5. **BOUNCE** — le bouton de mise rebondit une fois : le geste est « scellé ».

Tout < 500 ms, jamais bloquant, désactivé via `prefers-reduced-motion`.

## 7. Chasse au texte & hiérarchie

L'UI se comprend par l'interface, pas par des paragraphes. Les phrases explicatives à l'écran ont été retirées (aides de débat, rappels de règle, départage en toutes lettres) ; les libellés visent ~5 mots max. La mission reste toujours accessible mais **compacte** (pastille repliée → overlay au tap). Les jauges sont lisibles sans les regarder (emoji + chiffre).

## 8. Accessibilité & responsive

- Contrastes AA sur toutes les paires texte/fond (citron CTA → texte encre).
- Jamais d'info portée par la couleur seule : ✓/✗, emojis de facettes, valeurs numériques.
- **Mobile-first** : colonne unique ≤ 920 px (chat sous le jeu), grille jeu + **chat latéral sticky** au-delà. Cibles tactiles ≥ 40 px (slider de mise, boutons de camp).

## 9. À faire plus tard (hors MVP)

Illustrations des Voix/Hôte (au-delà des emojis), transitions de phase plus riches, sons, thème clair. À ne toucher qu'après validation du fun (M4).
