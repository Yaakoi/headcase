// ============================================================================
// Headcase — types & règles partagés (client + serveur)
// Code pur TypeScript, sans dépendance externe. Le serveur reste seul juge.
// ============================================================================

export type FacetteId = string;

export interface Facette {
  id: FacetteId;
  label: string;
  emoji?: string; // pictogramme d'affichage (l'info ne repose jamais sur la couleur seule)
  min: number; // 0
  max: number; // 10
  start: number; // 5 par défaut
}

export interface SituationEffect {
  facette: FacetteId;
  delta: number;
}

export interface Situation {
  id: string;
  title: string;
  ifAdopted: SituationEffect[];
  ifRejected: SituationEffect[];
}

/** Règle d'épilogue : la première dont `when` matche l'état final donne le texte. */
export interface EpilogueRule {
  text: string;
  when: (facets: Record<FacetteId, number>) => boolean;
}

export interface Scenario {
  id: string;
  title: string; // ex. "La Semaine de Kevin"
  host: string; // ex. "Kevin, 34 ans"
  facettes: Facette[];
  situations: Situation[];
  epilogues?: EpilogueRule[];
  epilogueFallback?: string;
}

/** Choisit l'épilogue narratif selon l'état final des facettes (game-design §4.3). */
export function pickEpilogue(scenario: Scenario, facets: Record<FacetteId, number>): string {
  const hit = scenario.epilogues?.find((e) => e.when(facets));
  return hit?.text ?? scenario.epilogueFallback ?? "";
}

export type Vote = "ADOPT" | "REJECT";

export type RevealMode = "NOMINATIVE" | "TOTALS" | "SECRET";

export type Phase = "LOBBY" | "DEBATE" | "VOTE" | "REVEAL" | "END";

export interface GameConfig {
  scenarioId: string; // scénario joué (clé de SCENARIOS)
  influence: number; // réserve d'influence par Voix
  situationCount: number; // nb de Situations dans la partie
  revealMode: RevealMode;
  showEffects: boolean; // afficher les effets des Situations
  debateSeconds: number; // durée du tour combiné débat+vote (D-023)
  revealVoters: boolean; // afficher qui a voté (sinon juste le compteur)
  // --- Options « piment » (D-020) — tout à false = partie vanilla ---
  powers: boolean; // chaque Voix reçoit un pouvoir à usage unique
  specialTurns: boolean; // une Crise (effets ×2) + un Coup de tête (pas de débat)
  commonGoal: boolean; // un objectif public bonus, en plus des agendas secrets
  consolation: boolean; // le camp perdant récupère 1 jeton
  agendaSwap: boolean; // à mi-partie, chacun hérite de l'agenda de son voisin
}

/** Valeurs par défaut conseillées (D-007) — vanilla, piment désactivé. */
export function defaultConfig(playerCount: number): GameConfig {
  return {
    scenarioId: "kevin",
    influence: playerCount > 6 ? 14 : 12,
    situationCount: 8,
    revealMode: "NOMINATIVE",
    showEffects: true,
    debateSeconds: 75,
    revealVoters: true,
    powers: false,
    specialTurns: false,
    commonGoal: false,
    consolation: false,
    agendaSwap: false,
  };
}

// --- Pouvoirs de Voix (option « piment », usage unique par partie) -------------

export interface Power {
  id: string;
  label: string;
  emoji: string;
  describe: string;
}

export const POWERS: Power[] = [
  {
    id: "espion",
    label: "L'Espion",
    emoji: "🔍",
    describe: "Pendant un vote, regarde en douce la mise actuelle d'une Voix de ton choix.",
  },
  {
    id: "double",
    label: "Le Parrain",
    emoji: "✌️",
    describe: "Ta mise de ce tour compte double — sans dépenser un jeton de plus. Révélé au dévoilement.",
  },
  {
    id: "veto",
    label: "Le Veto",
    emoji: "🚫",
    describe: "Annule la Situation en cours : statu quo total, toutes les mises sont rendues.",
  },
  {
    id: "radin",
    label: "Le Radin",
    emoji: "🪙",
    describe: "Juste après une révélation, récupère les jetons que tu viens de miser.",
  },
];

// --- Agendas (objectifs secrets) ---------------------------------------------

export interface ScoreContext {
  /** État final des facettes (id -> valeur 0-10). */
  facets: Record<FacetteId, number>;
  /** Facette(s) assignée(s) secrètement au setup, si l'agenda en requiert. */
  assignedFacet?: FacetteId;
  assignedFacet2?: FacetteId;
  /** Jetons d'influence non dépensés par le joueur. */
  influenceLeft: number;
  /** Le joueur a-t-il dépensé toute son influence avant la dernière Situation ? */
  spentAllBeforeLast: boolean;
  /** Valeur de départ des facettes (souvent 5), utile pour Le Nostalgique. */
  facetStart: number;
}

export interface Agenda {
  id: string;
  label: string;
  describe: string;
  /** true si l'agenda a besoin qu'on lui assigne une (ou deux) facette secrète au setup. */
  assigns?: 1 | 2;
  score: (ctx: ScoreContext) => number;
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// Extensionless : résolu par Vite (Bundler) côté client ET par tsc/tsx (Node) côté serveur.
export * from "./content";
