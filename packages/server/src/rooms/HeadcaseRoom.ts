// Room Headcase — M1 (lobby) + M2 (boucle) + M3.
// Machine à états : LOBBY → (pour chaque Situation : VOTE → REVEAL) → END.
// VOTE = tour combiné débat+vote (D-023) : on discute (chat) et on mise en même
// temps ; le tour se résout dès que toutes les Voix connectées ont misé.
// Serveur autoritaire : les mises d'influence et les réserves restantes sont SECRÈTES
// (champs privés de la Room, jamais dans le state synchronisé) ; la réserve de chaque
// joueur lui est envoyée en message privé. Scoring/agendas/épilogue : M3.

import { Room } from "colyseus";
import type { Client } from "colyseus";
import { Schema, ArraySchema, MapSchema, type } from "@colyseus/schema";
import { defaultConfig, clamp, KEVIN, SCENARIOS, AGENDAS, POWERS, pickEpilogue, buildRandomScenario } from "@headcase/shared";
import type { Agenda, Power, RevealMode, Scenario, ScoreContext, Situation, Vote } from "@headcase/shared";

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 8;

// Durées non couvertes par la config D-007 (constantes serveur, à calibrer en playtest M4).
// Un seul tour combiné DÉBAT+VOTE (D-023) : on discute et on mise en même temps,
// pendant config.debateSeconds. Le tour se résout dès que toutes les Voix ont misé.
const COUP_SECONDS = 20; // tour « Coup de tête » (option specialTurns) : vote éclair
const REVEAL_SECONDS = 10;
const RECONNECT_SECONDS = 120; // grâce accordée à un joueur déconnecté en cours de partie

// Alphabet sans lettres ambiguës (pas de I/O, confondables avec 1/0).
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_LENGTH = 4;
// Registre des codes actifs (via Presence) pour éviter les collisions.
const ACTIVE_CODES_KEY = "headcase:codes";

const REVEAL_MODES: RevealMode[] = ["NOMINATIVE", "TOTALS", "SECRET"];
const VOTES: Vote[] = ["ADOPT", "REJECT"];

/** Mise à jour de config envoyée par l'hôte (tous champs optionnels). */
interface ConfigPatch {
  scenarioId?: string;
  influence?: number;
  situationCount?: number;
  revealMode?: string;
  showEffects?: boolean;
  debateSeconds?: number;
  revealVoters?: boolean;
  powers?: boolean;
  specialTurns?: boolean;
  commonGoal?: boolean;
  consolation?: boolean;
  agendaSwap?: boolean;
}

interface BetMessage {
  vote?: string;
  amount?: number;
}

// Avatars des Voix (attribués à l'arrivée, dans l'ordre).
const AVATARS = ["😇", "😈", "🤓", "🥳", "😱", "🫠", "🤪", "👻"];

// Mode test : bots ajoutés par l'hôte pour jouer vite (ils misent tout seuls).
const BOT_NAMES = ["Botrick", "Botilde", "Robärt", "Botman", "Botrice", "Bototo", "Botphonse"];

class Player extends Schema {
  @type("string") id = "";
  @type("string") name = "";
  @type("string") avatar = "";
  @type("boolean") isHost = false;
  @type("boolean") connected = true; // false = en attente de reconnexion (2 min de grâce)
  @type("boolean") hasVoted = false; // a misé ce tour (public — le montant/camp reste secret)
  @type("boolean") ready = false; // a lu sa mission et cliqué « Prêt » (sas BRIEF)
}

// Config de partie (D-007→D-009), synchronisée à tous ; seul l'hôte peut la modifier.
class GameConfigSchema extends Schema {
  @type("string") scenarioId = "kevin";
  @type("number") influence = 12;
  @type("number") situationCount = 8;
  @type("string") revealMode: string = "NOMINATIVE";
  @type("boolean") showEffects = true;
  @type("number") debateSeconds = 75;
  @type("boolean") revealVoters = true; // afficher qui a voté (sinon juste le compteur)
  // Options « piment » (D-020) — tout à false = vanilla.
  @type("boolean") powers = false;
  @type("boolean") specialTurns = false;
  @type("boolean") commonGoal = false;
  @type("boolean") consolation = false;
  @type("boolean") agendaSwap = false;
}

class FacetteState extends Schema {
  @type("string") id = "";
  @type("string") label = "";
  @type("string") emoji = "";
  @type("number") value = 5;
}

class EffectState extends Schema {
  @type("string") facette = "";
  @type("number") delta = 0;
}

// La Situation en cours. Les effets ne sont remplis que si config.showEffects (D-009).
class SituationState extends Schema {
  @type("string") id = "";
  @type("string") title = "";
  @type([EffectState]) ifAdopted = new ArraySchema<EffectState>();
  @type([EffectState]) ifRejected = new ArraySchema<EffectState>();
}

class RevealEntryState extends Schema {
  @type("string") playerId = "";
  @type("string") name = "";
  @type("string") vote = ""; // "" = abstention (mise 0 ou pas de mise)
  @type("number") amount = 0;
  @type("boolean") boosted = false; // mise doublée par Le Parrain
}

// Résultat du dernier vote, peuplé selon config.revealMode (D-008).
// Totaux à -1 = cachés (mode SECRET).
class RevealState extends Schema {
  @type("string") outcome = ""; // "ADOPTED" | "REJECTED"
  @type("number") adoptTotal = -1;
  @type("number") rejectTotal = -1;
  @type([RevealEntryState]) entries = new ArraySchema<RevealEntryState>();
  @type([EffectState]) applied = new ArraySchema<EffectState>();
}

// Résultat final d'une Voix — peuplé uniquement à END (les agendas restent secrets avant).
class ScoreEntryState extends Schema {
  @type("string") playerId = "";
  @type("string") name = "";
  @type("string") agendaLabel = "";
  @type("string") agendaDescribe = "";
  @type("string") facetLabels = ""; // facette(s) de prédilection révélée(s), ex. « 💼 Carrière »
  @type("number") score = 0;
  @type("number") influenceLeft = 0;
  @type("number") rank = 0;
  @type("boolean") winner = false;
}

class HeadcaseState extends Schema {
  @type("string") phase: string = "LOBBY";
  // Le client lit min/max depuis l'état synchronisé → pas de constante dupliquée côté client.
  @type("number") minPlayers = MIN_PLAYERS;
  @type("number") maxPlayers = MAX_PLAYERS;
  @type(GameConfigSchema) config = new GameConfigSchema();
  @type({ map: Player }) players = new MapSchema<Player>();

  // --- M2 : boucle de jeu ---
  @type("string") hostName = ""; // l'Hôte du scénario (ex. « Kevin, 34 ans »)
  @type("number") situationIndex = 0; // 0-based
  @type([FacetteState]) facettes = new ArraySchema<FacetteState>();
  @type(SituationState) situation = new SituationState();
  @type(RevealState) reveal = new RevealState();
  @type("number") phaseEndsAt = 0; // timestamp ms — le client affiche le compte à rebours
  @type("number") phaseSeconds = 0; // durée totale de la phase (pour la barre de progression)
  @type("number") betsIn = 0; // nb de mises reçues pendant VOTE (public, sans les montants)
  @type([ScoreEntryState]) results = new ArraySchema<ScoreEntryState>(); // peuplé à END
  @type("string") epilogue = ""; // peuplé à END
  @type("string") situationKind = ""; // "" | "CRISE" (effets ×2) | "COUP_DE_TETE" (pas de débat)
  @type("string") commonGoalText = ""; // objectif public (option), "" sinon
  @type("boolean") paused = false; // partie en pause par l'hôte (timers gelés)
}

export class HeadcaseRoom extends Room<HeadcaseState> {
  maxClients = MAX_PLAYERS;

  // Tant que l'hôte n'a pas touché l'influence, elle suit defaultConfig(nb joueurs)
  // (D-007 : 12 pour 4-6 joueurs, 14 pour 7-8).
  private influenceTouched = false;

  // --- SECRETS (jamais dans le state synchronisé) ---
  private influence = new Map<string, number>(); // réserve restante par joueur
  private bets = new Map<string, { vote: Vote; amount: number }>(); // mises du tour en cours
  private agendas = new Map<string, { agenda: Agenda; facet?: string; facet2?: string }>(); // objectifs cachés
  private spentAllBefore = new Set<string>(); // réserve tombée à 0 avant la dernière Situation (Le Flambeur)
  private botIds = new Set<string>(); // mode test : joueurs pilotés par le serveur
  private botCount = 0;

  // --- Options piment (D-020) ---
  private powers = new Map<string, { power: Power; used: boolean }>(); // pouvoir unique par Voix
  private doubleActive = new Set<string>(); // mises doublées ce tour (Le Parrain)
  private criseIndex = -1;
  private coupIndex = -1;
  private goalFacet?: string; // objectif commun : facette à finir ≥ 8
  private swapped = false;

  private scenario: Scenario = KEVIN; // fixé au lancement depuis config.scenarioId
  private deck: Situation[] = [];
  private phaseTimer?: { clear: () => void };
  private phaseFn?: () => void; // callback du timer courant (pour la reprise)
  private pauseRemainingMs = 0;
  private kicked = new Set<string>(); // ids exclus par l'hôte (retrait immédiat, sans grâce)

  private applyDefaultInfluence() {
    if (this.influenceTouched || this.state.phase !== "LOBBY") return;
    this.state.config.influence = defaultConfig(this.state.players.size).influence;
  }

  private async generateRoomId(): Promise<string> {
    const active = await this.presence.smembers(ACTIVE_CODES_KEY);
    let code: string;
    do {
      code = Array.from(
        { length: CODE_LENGTH },
        () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
      ).join("");
    } while (active.includes(code));
    await this.presence.sadd(ACTIVE_CODES_KEY, code);
    return code;
  }

  async onCreate() {
    this.roomId = await this.generateRoomId();
    this.setState(new HeadcaseState());

    // Valeurs par défaut conseillées (D-007) — l'influence s'ajuste au nb de joueurs
    // tant que l'hôte n'y touche pas.
    const cfg = defaultConfig(0);
    this.state.config.scenarioId = cfg.scenarioId;
    this.state.config.influence = cfg.influence;
    this.state.config.situationCount = cfg.situationCount;
    this.state.config.revealMode = cfg.revealMode;
    this.state.config.showEffects = cfg.showEffects;
    this.state.config.debateSeconds = cfg.debateSeconds;
    this.state.config.revealVoters = cfg.revealVoters;

    console.log(`Salon créé : ${this.roomId}`);

    // Modification de la config — hôte uniquement, en LOBBY (D-007→D-009).
    this.onMessage("config", (client, patch: ConfigPatch) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost) {
        client.send("error", "Seul l'hôte peut modifier la config.");
        return;
      }
      if (this.state.phase !== "LOBBY") return;
      const c = this.state.config;
      if (typeof patch?.scenarioId === "string" && SCENARIOS[patch.scenarioId]) {
        c.scenarioId = patch.scenarioId;
      }
      if (typeof patch?.influence === "number" && Number.isFinite(patch.influence)) {
        c.influence = clamp(Math.round(patch.influence), 1, 99);
        this.influenceTouched = true;
      }
      if (typeof patch?.situationCount === "number" && Number.isFinite(patch.situationCount)) {
        c.situationCount = clamp(Math.round(patch.situationCount), 1, 12);
      }
      if (typeof patch?.revealMode === "string" && (REVEAL_MODES as string[]).includes(patch.revealMode)) {
        c.revealMode = patch.revealMode;
      }
      if (typeof patch?.showEffects === "boolean") {
        c.showEffects = patch.showEffects;
      }
      if (typeof patch?.debateSeconds === "number" && Number.isFinite(patch.debateSeconds)) {
        c.debateSeconds = clamp(Math.round(patch.debateSeconds), 15, 600);
      }
      for (const key of ["revealVoters", "powers", "specialTurns", "commonGoal", "consolation", "agendaSwap"] as const) {
        if (typeof patch?.[key] === "boolean") c[key] = patch[key]!;
      }
    });

    // Chat de salon (broadcast simple pour l'instant — l'UI arrive à M3).
    this.onMessage("chat", (client, message: string) => {
      const p = this.state.players.get(client.sessionId);
      if (!p) return;
      const text = String(message).slice(0, 500).trim();
      if (!text) return;
      this.broadcast("chat", { id: client.sessionId, from: p.name, avatar: p.avatar, text });
    });

    // Mode test — l'hôte ajoute/retire des bots en LOBBY (ils jouent tout seuls).
    this.onMessage("addBot", (client) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost) {
        client.send("error", "Seul l'hôte peut ajouter un bot.");
        return;
      }
      if (this.state.phase !== "LOBBY" || this.state.players.size >= MAX_PLAYERS) return;
      const id = `bot-${++this.botCount}`;
      const bot = new Player();
      bot.id = id;
      bot.name = BOT_NAMES[(this.botCount - 1) % BOT_NAMES.length];
      bot.avatar = "🤖";
      bot.isHost = false;
      this.state.players.set(id, bot);
      this.botIds.add(id);
      this.applyDefaultInfluence();
    });

    this.onMessage("removeBot", (client) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost || this.state.phase !== "LOBBY") return;
      const last = [...this.botIds].pop();
      if (!last) return;
      this.botIds.delete(last);
      this.state.players.delete(last);
      this.applyDefaultInfluence();
    });

    // Lancement de la partie — hôte uniquement, en LOBBY, avec assez de joueurs.
    this.onMessage("start", (client) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost) {
        client.send("error", "Seul l'hôte peut lancer la partie.");
        return;
      }
      if (this.state.phase !== "LOBBY") return;
      if (this.state.players.size < MIN_PLAYERS) {
        client.send("error", `Il faut au moins ${MIN_PLAYERS} joueurs pour lancer.`);
        return;
      }
      this.startGame();
    });

    // Sas de briefing — chaque Voix confirme avoir lu sa mission (« Prêt »).
    this.onMessage("ready", (client) => {
      if (this.state.phase !== "BRIEF") return;
      const p = this.state.players.get(client.sessionId);
      if (!p) return;
      p.ready = true;
      this.maybeStartTurns();
    });

    // Pause / reprise — hôte uniquement, pendant un tour ou une révélation.
    this.onMessage("pause", (client) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost || this.state.paused) return;
      if (this.state.phase !== "VOTE" && this.state.phase !== "REVEAL") return;
      this.pauseRemainingMs = Math.max(0, this.state.phaseEndsAt - Date.now());
      this.phaseTimer?.clear();
      this.state.paused = true;
      this.broadcast("sys", "⏸️ Partie en pause");
    });
    this.onMessage("resume", (client) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost || !this.state.paused) return;
      this.state.paused = false;
      const fn = this.phaseFn;
      if (fn) this.setPhaseTimer(Math.ceil(this.pauseRemainingMs / 1000), fn);
      this.broadcast("sys", "▶️ Reprise");
      this.maybeResolveEarly();
    });

    // Exclure une Voix — hôte uniquement.
    this.onMessage("kick", (client, target: string) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost) return;
      const tid = String(target ?? "");
      if (!tid || tid === client.sessionId || !this.state.players.has(tid)) return;
      const name = this.state.players.get(tid)?.name ?? "?";
      if (this.botIds.has(tid)) {
        this.botIds.delete(tid);
        this.removePlayer(tid);
      } else {
        this.kicked.add(tid); // onLeave le retirera sans délai de grâce
        const c = this.clients.find((x) => x.sessionId === tid);
        c?.leave(4000);
      }
      this.broadcast("sys", `👢 ${name} a été exclu·e par l'hôte`);
    });

    // Arrêter la partie — hôte uniquement : retour au lobby (abandon).
    this.onMessage("endGame", (client) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost || this.state.phase === "LOBBY") return;
      this.resetToLobby();
      this.broadcast("sys", "⏹️ Partie arrêtée par l'hôte — retour au salon");
    });

    // Mise d'influence secrète — pendant VOTE uniquement, une seule mise par tour.
    this.onMessage("bet", (client, msg: BetMessage) => {
      if (this.state.phase !== "VOTE") {
        client.send("error", "Ce n'est pas le moment de miser.");
        return;
      }
      if (this.state.paused) {
        client.send("error", "Partie en pause.");
        return;
      }
      const p = this.state.players.get(client.sessionId);
      if (!p) return;
      if (this.bets.has(client.sessionId)) {
        client.send("error", "Mise déjà enregistrée pour ce tour.");
        return;
      }
      const left = this.influence.get(client.sessionId) ?? 0;
      const amount = Number(msg?.amount);
      const vote = String(msg?.vote ?? "");
      if (!Number.isInteger(amount) || amount < 0 || amount > left) {
        client.send("error", `Mise invalide (0 à ${left} jetons).`);
        return;
      }
      if (amount > 0 && !(VOTES as string[]).includes(vote)) {
        client.send("error", "Camp invalide (ADOPT ou REJECT).");
        return;
      }
      // Mise 0 = abstention, le camp est ignoré.
      this.bets.set(client.sessionId, { vote: (vote || "ADOPT") as Vote, amount });
      p.hasVoted = true; // public (qui a voté), le montant/camp reste secret
      this.state.betsIn = this.bets.size;
      this.maybeResolveEarly(); // tout le monde (connecté) a misé → on n'attend pas le timer
    });

    // Rejouer — hôte uniquement, à END : retour au lobby, mêmes joueurs (et bots), même config.
    this.onMessage("replay", (client) => {
      const p = this.state.players.get(client.sessionId);
      if (!p?.isHost) {
        client.send("error", "Seul l'hôte peut relancer.");
        return;
      }
      if (this.state.phase !== "END") return;
      this.resetToLobby();
    });

    // Pouvoir unique (option piment) — validé serveur, un seul usage par partie.
    this.onMessage("usePower", (client, msg: { target?: string }) => {
      const p = this.state.players.get(client.sessionId);
      const entry = this.powers.get(client.sessionId);
      if (!p || !entry || entry.used) {
        client.send("error", "Pas de pouvoir disponible.");
        return;
      }
      const phase = this.state.phase;
      const announce = () =>
        this.broadcast("powerUsed", { name: p.name, power: entry.power.label, emoji: entry.power.emoji });
      const confirm = () => client.send("power", { ...entry.power, used: true });

      switch (entry.power.id) {
        case "espion": {
          if (phase !== "VOTE") return client.send("error", "L'Espion s'utilise pendant le vote.");
          const target = String(msg?.target ?? "");
          const tp = this.state.players.get(target);
          if (!tp || target === client.sessionId) return client.send("error", "Choisis une autre Voix.");
          entry.used = true;
          const b = this.bets.get(target);
          client.send("spy", {
            name: tp.name,
            hasBet: !!b,
            vote: b?.vote ?? "",
            amount: b?.amount ?? 0,
          });
          confirm();
          announce(); // tout le monde sait QUI a espionné — pas qui a été vu ni ce qu'il a vu
          break;
        }
        case "double": {
          if (phase !== "VOTE") return client.send("error", "Le Parrain s'utilise pendant le vote.");
          entry.used = true;
          this.doubleActive.add(client.sessionId);
          confirm(); // secret jusqu'à la révélation (badge ×2 sur la mise)
          break;
        }
        case "veto": {
          if (phase !== "VOTE")
            return client.send("error", "Le Veto s'utilise pendant le tour.");
          entry.used = true;
          this.phaseTimer?.clear();
          this.bets.clear(); // rien n'a encore été déduit → mises rendues de fait
          this.state.betsIn = 0;
          const r = this.state.reveal;
          r.outcome = "VETOED";
          r.adoptTotal = -1;
          r.rejectTotal = -1;
          r.entries.clear();
          r.applied.clear();
          this.state.phase = "REVEAL";
          this.setPhaseTimer(REVEAL_SECONDS, () => this.nextSituation());
          confirm();
          announce();
          break;
        }
        case "radin": {
          if (phase !== "REVEAL") return client.send("error", "Le Radin s'utilise juste après la révélation.");
          const b = this.bets.get(client.sessionId);
          if (!b || b.amount <= 0) return client.send("error", "Rien à récupérer ce tour-ci.");
          entry.used = true;
          this.influence.set(client.sessionId, (this.influence.get(client.sessionId) ?? 0) + b.amount);
          client.send("influence", this.influence.get(client.sessionId));
          confirm();
          announce();
          break;
        }
      }
    });
  }

  // --- Machine à états ---------------------------------------------------------

  private setPhaseTimer(seconds: number, fn: () => void) {
    this.phaseTimer?.clear();
    this.state.phaseEndsAt = Date.now() + seconds * 1000;
    this.state.phaseSeconds = seconds;
    this.phaseFn = fn; // mémorisé pour la reprise après pause
    this.phaseTimer = this.clock.setTimeout(fn, seconds * 1000);
  }

  /** Pioche un agenda unique par Voix + facette(s) de prédilection aléatoires (§4.1). */
  private dealAgendas() {
    const scenario = this.scenario;
    const deck = [...AGENDAS];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    this.agendas.clear();
    let n = 0;
    this.state.players.forEach((_p, id) => {
      const agenda = deck[n % deck.length];
      n++;
      let facet: string | undefined;
      let facet2: string | undefined;
      if (agenda.assigns) {
        const ids = [...scenario.facettes.map((f) => f.id)];
        facet = ids.splice(Math.floor(Math.random() * ids.length), 1)[0];
        if (agenda.assigns === 2) {
          facet2 = ids.splice(Math.floor(Math.random() * ids.length), 1)[0];
        }
      }
      this.agendas.set(id, { agenda, facet, facet2 });
    });
    // Envoi privé : chaque Voix ne connaît que SON agenda.
    for (const client of this.clients) {
      const a = this.agendas.get(client.sessionId);
      if (!a) continue;
      client.send("agenda", {
        id: a.agenda.id,
        label: a.agenda.label,
        describe: a.agenda.describe,
        facetLabels: this.facetLabels(a.facet, a.facet2),
      });
    }
  }

  /** « 💼 Carrière » / « 💼 Carrière + ❤️ Amour » / "" si l'agenda n'assigne rien. */
  private facetLabels(facet?: string, facet2?: string): string {
    const lab = (id?: string) => {
      const f = this.scenario.facettes.find((x) => x.id === id);
      return f ? `${f.emoji ?? ""} ${f.label}`.trim() : "";
    };
    return [lab(facet), lab(facet2)].filter(Boolean).join(" + ");
  }

  private startGame() {
    // « melimelo » = scénario généré : 4 facettes tirées du pool, deck recomposé.
    this.scenario =
      this.state.config.scenarioId === "melimelo"
        ? buildRandomScenario()
        : SCENARIOS[this.state.config.scenarioId] ?? KEVIN;
    const scenario = this.scenario;
    this.state.hostName = scenario.host;

    // Deck : ordre aléatoire, tronqué au nombre de Situations configuré (§4.1).
    const shuffled = [...scenario.situations];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    this.deck = shuffled.slice(0, this.state.config.situationCount);

    // --- Options piment (D-020) ---
    this.criseIndex = -1;
    this.coupIndex = -1;
    this.swapped = false;
    this.doubleActive.clear();
    this.powers.clear();
    this.goalFacet = undefined;
    this.state.commonGoalText = "";
    if (this.state.config.specialTurns && this.deck.length >= 2) {
      // Une Crise (effets x2) dans la 2e moitié, un Coup de tete (pas de debat) ailleurs.
      const half = Math.floor(this.deck.length / 2);
      this.criseIndex = half + Math.floor(Math.random() * (this.deck.length - half));
      do {
        this.coupIndex = Math.floor(Math.random() * this.deck.length);
      } while (this.coupIndex === this.criseIndex);
      const c = this.deck[this.criseIndex];
      this.deck[this.criseIndex] = {
        ...c,
        ifAdopted: c.ifAdopted.map((e) => ({ ...e, delta: e.delta * 2 })),
        ifRejected: c.ifRejected.map((e) => ({ ...e, delta: e.delta * 2 })),
      };
    }
    if (this.state.config.commonGoal) {
      const f = scenario.facettes[Math.floor(Math.random() * scenario.facettes.length)];
      this.goalFacet = f.id;
      this.state.commonGoalText = `${f.emoji ?? ""} ${f.label} finit à 8 ou plus → +8 pts pour toutes les Voix`.trim();
    }

    // Facettes à leur valeur de départ (§4.1).
    this.state.facettes.clear();
    for (const f of scenario.facettes) {
      const fs = new FacetteState();
      fs.id = f.id;
      fs.label = f.label;
      fs.emoji = f.emoji ?? "";
      fs.value = f.start;
      this.state.facettes.push(fs);
    }

    // Réserve d'influence de chaque Voix — secrète, envoyée en privé.
    this.influence.clear();
    this.spentAllBefore.clear();
    this.state.players.forEach((_p, id) => this.influence.set(id, this.state.config.influence));
    this.sendInfluence();

    // Objectifs cachés (§4.1) — envoyés en privé, jamais dans le state avant END.
    this.dealAgendas();

    // Pouvoirs uniques (option) — privés, comme les agendas.
    if (this.state.config.powers) this.dealPowers();

    this.lock(); // plus personne ne rejoint une partie lancée

    // Sas de briefing : chacun lit sa mission et clique « Prêt » avant le 1er tour.
    // Les bots sont prêts d'office ; les tours démarrent quand tous ont validé.
    this.state.players.forEach((p, id) => (p.ready = this.botIds.has(id)));
    this.state.phase = "BRIEF";
    console.log(`Salon ${this.roomId} : briefing (${this.state.players.size} joueurs, ${this.deck.length} situations)`);
    this.maybeStartTurns();
  }

  /** Démarre les tours dès que toutes les Voix connectées ont cliqué « Prêt ». */
  private maybeStartTurns() {
    if (this.state.phase !== "BRIEF") return;
    let waiting = 0;
    this.state.players.forEach((p) => {
      if (p.connected && !p.ready) waiting++;
    });
    if (waiting === 0 && this.state.players.size > 0) this.startTurn(0);
  }

  /** Retour au salon (rejouer / arrêt hôte) : on nettoie tout l'état de manche. */
  private resetToLobby() {
    this.phaseTimer?.clear();
    this.bets.clear();
    this.influence.clear();
    this.agendas.clear();
    this.spentAllBefore.clear();
    this.powers.clear();
    this.doubleActive.clear();
    this.deck = [];
    this.criseIndex = -1;
    this.coupIndex = -1;
    this.goalFacet = undefined;
    this.swapped = false;
    this.pauseRemainingMs = 0;
    this.state.players.forEach((p) => {
      p.hasVoted = false;
      p.ready = false;
    });
    this.state.betsIn = 0;
    this.state.situationIndex = 0;
    this.state.hostName = "";
    this.state.epilogue = "";
    this.state.results.clear();
    this.state.facettes.clear();
    this.state.reveal.outcome = "";
    this.state.reveal.entries.clear();
    this.state.reveal.applied.clear();
    this.state.situation.title = "";
    this.state.situation.ifAdopted.clear();
    this.state.situation.ifRejected.clear();
    this.state.phaseEndsAt = 0;
    this.state.phaseSeconds = 0;
    this.state.situationKind = "";
    this.state.commonGoalText = "";
    this.state.paused = false;
    this.state.phase = "LOBBY";
    this.unlock(); // le salon accepte de nouveau des arrivants
    console.log(`Salon ${this.roomId} : retour au salon`);
  }

  /** Un tour = débat + vote simultanés (D-023). Phase VOTE unique, timer combiné. */
  private startTurn(index: number) {
    this.state.situationIndex = index;
    this.state.betsIn = 0;
    this.bets.clear();
    this.doubleActive.clear();
    this.state.players.forEach((p) => (p.hasVoted = false));
    this.state.situationKind =
      index === this.criseIndex ? "CRISE" : index === this.coupIndex ? "COUP_DE_TETE" : "";

    const s = this.deck[index];
    const st = this.state.situation;
    st.id = s.id;
    st.title = s.title;
    st.ifAdopted.clear();
    st.ifRejected.clear();
    if (this.state.config.showEffects) {
      for (const e of s.ifAdopted) st.ifAdopted.push(this.makeEffect(e.facette, e.delta));
      for (const e of s.ifRejected) st.ifRejected.push(this.makeEffect(e.facette, e.delta));
    }

    // On efface le reveal du tour précédent.
    const r = this.state.reveal;
    r.outcome = "";
    r.adoptTotal = -1;
    r.rejectTotal = -1;
    r.entries.clear();
    r.applied.clear();

    // Coup de tête = vote éclair ; sinon la durée « tour » configurée.
    const seconds =
      this.state.situationKind === "COUP_DE_TETE" ? COUP_SECONDS : this.state.config.debateSeconds;
    this.state.phase = "VOTE";
    this.setPhaseTimer(seconds, () => this.resolveVote());

    // Les bots misent tout seuls, étalés sur le tour (mode test).
    const situationIdx = index;
    this.botIds.forEach((id) => {
      const delay = 1500 + Math.random() * Math.min(6000, seconds * 400);
      this.clock.setTimeout(() => this.botBet(id, situationIdx), delay);
    });
  }

  /** Mise automatique d'un bot : pousse sa facette de prédilection, sinon au hasard. */
  private botBet(id: string, situationIdx: number) {
    if (this.state.phase !== "VOTE" || this.state.situationIndex !== situationIdx) return;
    if (this.state.paused) {
      // Réessaie après la reprise plutôt que de miser pendant la pause.
      this.clock.setTimeout(() => this.botBet(id, situationIdx), 1500);
      return;
    }
    if (!this.state.players.has(id) || this.bets.has(id)) return;
    const left = this.influence.get(id) ?? 0;

    const s = this.deck[situationIdx];
    const myFacet = this.agendas.get(id)?.facet;
    const deltaFor = (effects: { facette: string; delta: number }[]) =>
      effects.filter((e) => e.facette === myFacet).reduce((sum, e) => sum + e.delta, 0);
    // Camp qui arrange sa prédilection ; sans prédilection (ou indifférent) → hasard.
    const gain = myFacet ? deltaFor(s.ifAdopted) - deltaFor(s.ifRejected) : 0;
    const vote: Vote = gain > 0 ? "ADOPT" : gain < 0 ? "REJECT" : Math.random() < 0.5 ? "ADOPT" : "REJECT";
    // Mise modeste (0-3), plus appuyée quand la Situation touche sa prédilection.
    const maxBet = Math.min(left, gain !== 0 ? 4 : 2);
    const amount = Math.floor(Math.random() * (maxBet + 1));

    this.bets.set(id, { vote, amount });
    const bp = this.state.players.get(id);
    if (bp) bp.hasVoted = true;
    this.state.betsIn = this.bets.size;
    this.maybeResolveEarly();
  }

  private resolveVote() {
    if (this.state.phase !== "VOTE") return;
    this.phaseTimer?.clear();

    // Totaux par camp — pas de mise = abstention (mise 0).
    let adopt = 0;
    let reject = 0;
    this.bets.forEach((b, id) => {
      if (b.amount <= 0) return;
      const weight = this.doubleActive.has(id) ? 2 : 1; // Le Parrain
      if (b.vote === "ADOPT") adopt += b.amount * weight;
      else reject += b.amount * weight;
    });

    // ADOPTER > REFUSER → adopté ; sinon (égalité incluse) refusé (§4.2).
    const adopted = adopt > reject;
    const s = this.deck[this.state.situationIndex];
    const effects = adopted ? s.ifAdopted : s.ifRejected;

    // Dépense : tous les jetons misés sont consommés, quel que soit le camp (§4.2).
    this.bets.forEach((b, id) => {
      this.influence.set(id, Math.max(0, (this.influence.get(id) ?? 0) - b.amount));
    });
    // Consolation (option) : le camp perdant recupere 1 jeton.
    if (this.state.config.consolation) {
      this.bets.forEach((b, id) => {
        if (b.amount <= 0) return;
        const lost = adopted ? b.vote === "REJECT" : b.vote === "ADOPT";
        if (lost) this.influence.set(id, (this.influence.get(id) ?? 0) + 1);
      });
    }
    this.sendInfluence();

    // Le Flambeur : réserve à sec AVANT la dernière Situation (§ agendas).
    if (this.state.situationIndex < this.deck.length - 1) {
      this.influence.forEach((left, id) => {
        if (left === 0) this.spentAllBefore.add(id);
      });
    }

    // Maj des facettes (bornées 0-10).
    const r = this.state.reveal;
    r.applied.clear();
    for (const e of effects) {
      const f = this.state.facettes.find((x) => x.id === e.facette);
      if (!f) continue;
      f.value = clamp(f.value + e.delta, 0, 10);
      r.applied.push(this.makeEffect(e.facette, e.delta));
    }

    // Révélation selon le mode du salon (D-008).
    r.outcome = adopted ? "ADOPTED" : "REJECTED";
    r.entries.clear();
    const mode = this.state.config.revealMode;
    if (mode === "NOMINATIVE" || mode === "TOTALS") {
      r.adoptTotal = adopt;
      r.rejectTotal = reject;
    } else {
      r.adoptTotal = -1;
      r.rejectTotal = -1;
    }
    if (mode === "NOMINATIVE") {
      this.state.players.forEach((p, id) => {
        const b = this.bets.get(id);
        const entry = new RevealEntryState();
        entry.playerId = id;
        entry.name = p.name;
        entry.vote = b && b.amount > 0 ? b.vote : ""; // "" = abstention
        entry.amount = b?.amount ?? 0;
        entry.boosted = this.doubleActive.has(id);
        r.entries.push(entry);
      });
    }

    this.state.phase = "REVEAL";
    this.setPhaseTimer(REVEAL_SECONDS, () => this.nextSituation());
  }

  private nextSituation() {
    const next = this.state.situationIndex + 1;
    if (next < this.deck.length) {
      // Echange d'agendas a mi-partie (option chaos).
      if (this.state.config.agendaSwap && !this.swapped && next >= Math.ceil(this.deck.length / 2)) {
        this.swapAgendas();
      }
      this.startTurn(next);
    } else {
      this.finishGame();
    }
  }

  /** Option chaos : chacun herite de l'agenda (et des predilections) de son voisin. */
  private swapAgendas() {
    this.swapped = true;
    const ids = [...this.agendas.keys()];
    if (ids.length < 2) return;
    const values = ids.map((id) => this.agendas.get(id)!);
    ids.forEach((id, i) => this.agendas.set(id, values[(i + 1) % values.length]));
    for (const client of this.clients) {
      const a = this.agendas.get(client.sessionId);
      if (!a) continue;
      client.send("agenda", {
        id: a.agenda.id,
        label: a.agenda.label,
        describe: a.agenda.describe,
        facetLabels: this.facetLabels(a.facet, a.facet2),
      });
    }
    this.broadcast("powerUsed", {
      name: "Le Destin",
      power: "Échange d'agendas ! Chaque Voix hérite de la mission de sa voisine",
      emoji: "🔀",
    });
    console.log(`Salon ${this.roomId} : échange d'agendas à mi-partie`);
  }

  /** Distribue un pouvoir unique par Voix (option piment) et l'envoie en privé. */
  private dealPowers() {
    this.state.players.forEach((_p, id) => {
      const power = POWERS[Math.floor(Math.random() * POWERS.length)];
      this.powers.set(id, { power, used: false });
    });
    for (const client of this.clients) {
      const entry = this.powers.get(client.sessionId);
      if (entry) client.send("power", { ...entry.power, used: false });
    }
  }

  /** Fin de partie (§4.3) : révélation des agendas, scoring, départage, épilogue. */
  private finishGame() {
    const facets: Record<string, number> = {};
    this.state.facettes.forEach((f) => (facets[f.id] = f.value));
    const facetStart = this.scenario.facettes[0]?.start ?? 5;
    const goalMet = this.goalFacet !== undefined && (facets[this.goalFacet] ?? 0) >= 8;

    // Score de chaque Voix encore présente.
    const rows: {
      id: string;
      name: string;
      agenda: Agenda;
      facet?: string;
      facet2?: string;
      score: number;
      influenceLeft: number;
    }[] = [];
    this.state.players.forEach((p, id) => {
      const a = this.agendas.get(id);
      if (!a) return;
      const ctx: ScoreContext = {
        facets,
        assignedFacet: a.facet,
        assignedFacet2: a.facet2,
        influenceLeft: this.influence.get(id) ?? 0,
        spentAllBeforeLast: this.spentAllBefore.has(id),
        facetStart,
      };
      rows.push({
        id,
        name: p.name,
        agenda: a.agenda,
        facet: a.facet,
        facet2: a.facet2,
        score: a.agenda.score(ctx) + (goalMet ? 8 : 0),
        influenceLeft: ctx.influenceLeft,
      });
    });

    // Classement : score desc, départage à l'influence restante ; toujours à égalité
    // → victoire partagée (D-005). Même rang pour les ex æquo parfaits.
    rows.sort((a, b) => b.score - a.score || b.influenceLeft - a.influenceLeft);
    this.state.results.clear();
    const ranks: number[] = [];
    rows.forEach((r, i) => {
      const prev = rows[i - 1];
      const rank =
        prev && prev.score === r.score && prev.influenceLeft === r.influenceLeft
          ? ranks[i - 1]
          : i + 1;
      ranks.push(rank);
      const e = new ScoreEntryState();
      e.playerId = r.id;
      e.name = r.name;
      e.agendaLabel = r.agenda.label;
      e.agendaDescribe = r.agenda.describe;
      e.facetLabels = this.facetLabels(r.facet, r.facet2);
      e.score = r.score;
      e.influenceLeft = r.influenceLeft;
      e.rank = rank;
      e.winner = rank === 1;
      this.state.results.push(e);
    });

    this.state.epilogue = pickEpilogue(this.scenario, facets);
    this.state.phase = "END";
    this.state.phaseEndsAt = 0;
    this.state.phaseSeconds = 0;
    console.log(`Salon ${this.roomId} : partie terminée — ${rows[0]?.name ?? "?"} en tête`);
  }

  private makeEffect(facette: string, delta: number): EffectState {
    const e = new EffectState();
    e.facette = facette;
    e.delta = delta;
    return e;
  }

  /** Envoie à chaque joueur sa réserve restante (info privée — bluff de réserve, §5). */
  private sendInfluence() {
    for (const client of this.clients) {
      const left = this.influence.get(client.sessionId);
      if (left !== undefined) client.send("influence", left);
    }
  }

  // --- Cycle de vie -------------------------------------------------------------

  onJoin(client: Client, options: { name?: string }) {
    const player = new Player();
    player.id = client.sessionId;
    player.name = String(options?.name ?? "Anon").slice(0, 20) || "Anon";
    player.avatar = AVATARS[this.state.players.size % AVATARS.length];
    player.isHost = this.state.players.size === 0; // premier arrivé = hôte
    this.state.players.set(client.sessionId, player);
    this.applyDefaultInfluence();
    console.log(`+ ${player.name} → ${this.roomId} (${this.state.players.size} dans le salon)`);
  }

  async onLeave(client: Client, consented?: boolean) {
    const p = this.state.players.get(client.sessionId);
    if (!p) return;

    // Exclu par l'hôte, départ volontaire, ou hors partie (LOBBY/BRIEF) : retrait immédiat.
    if (
      this.kicked.has(client.sessionId) ||
      consented ||
      this.state.phase === "LOBBY" ||
      this.state.phase === "BRIEF"
    ) {
      this.kicked.delete(client.sessionId);
      this.removePlayer(client.sessionId);
      this.maybeStartTurns(); // un départ en briefing peut débloquer le lancement
      return;
    }

    // Déconnexion en cours de partie : fenêtre de grâce pour revenir (rafraîchissement,
    // wifi qui saute…). Le joueur reste dans la partie, marqué déconnecté.
    p.connected = false;
    this.maybeResolveEarly(); // ne pas bloquer le vote sur un absent
    try {
      await this.allowReconnection(client, RECONNECT_SECONDS);
      p.connected = true;
      console.log(`Salon ${this.roomId} : ${p.name} reconnecté`);
      // Re-livrer les infos privées (petit délai : laisser le client rebrancher ses handlers).
      this.clock.setTimeout(() => {
        const c = this.clients.find((x) => x.sessionId === client.sessionId);
        if (!c) return;
        const left = this.influence.get(client.sessionId);
        if (left !== undefined) c.send("influence", left);
        const a = this.agendas.get(client.sessionId);
        if (a) {
          c.send("agenda", {
            id: a.agenda.id,
            label: a.agenda.label,
            describe: a.agenda.describe,
            facetLabels: this.facetLabels(a.facet, a.facet2),
          });
        }
        const pw = this.powers.get(client.sessionId);
        if (pw) c.send("power", { ...pw.power, used: pw.used });
      }, 500);
    } catch {
      this.removePlayer(client.sessionId); // jamais revenu → retrait définitif
    }
  }

  private removePlayer(id: string) {
    const leaving = this.state.players.get(id);
    this.state.players.delete(id);
    this.influence.delete(id);
    this.bets.delete(id);
    this.agendas.delete(id);
    this.spentAllBefore.delete(id);
    this.powers.delete(id);
    this.doubleActive.delete(id);
    this.state.betsIn = this.bets.size;

    // L'hôte part → promotion du plus ancien joueur HUMAIN restant (jamais un bot).
    if (leaving?.isHost) {
      for (const [pid, p] of this.state.players.entries()) {
        if (this.botIds.has(pid)) continue;
        p.isHost = true;
        console.log(`Salon ${this.roomId} : ${p.name} devient hôte`);
        break;
      }
    }
    this.applyDefaultInfluence();
    this.maybeResolveEarly();
  }

  /** En VOTE : résout sans attendre si toutes les Voix connectées ont misé. */
  private maybeResolveEarly() {
    if (this.state.phase !== "VOTE" || this.state.paused) return;
    let active = 0;
    this.state.players.forEach((p) => {
      if (p.connected) active++;
    });
    if (active > 0 && this.bets.size >= active) this.resolveVote();
  }

  async onDispose() {
    this.phaseTimer?.clear();
    await this.presence.srem(ACTIVE_CODES_KEY, this.roomId);
  }
}
