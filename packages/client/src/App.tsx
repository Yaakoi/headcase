// Headcase — client M3. Écrans : accueil, lobby+config, jeu (DEBATE/VOTE/REVEAL),
// fin (scores + agendas + épilogue), chat partout. Design system : src/styles.css.

import { useEffect, useRef, useState } from "react";
import type { Room } from "colyseus.js";
import { SCENARIOS, FACETTE_POOL } from "@headcase/shared";
import { createRoom, joinRoomByCode, tryResumeSession, forgetSession } from "./net";

// ---------------------------------------------------------------------------
// Types de vue (miroir du state serveur)
// ---------------------------------------------------------------------------

interface PlayerView {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  connected: boolean;
  hasVoted: boolean;
  ready: boolean;
}

interface ConfigView {
  scenarioId: string;
  influence: number;
  situationCount: number;
  revealMode: string;
  showEffects: boolean;
  debateSeconds: number;
  revealVoters: boolean;
  powers: boolean;
  specialTurns: boolean;
  commonGoal: boolean;
  consolation: boolean;
  agendaSwap: boolean;
}

interface FacetteView {
  id: string;
  label: string;
  emoji: string;
  value: number;
}

interface EffectView {
  facette: string;
  delta: number;
}

interface SituationView {
  title: string;
  ifAdopted: EffectView[];
  ifRejected: EffectView[];
}

interface RevealView {
  outcome: string;
  adoptTotal: number;
  rejectTotal: number;
  entries: { playerId: string; name: string; vote: string; amount: number; boosted: boolean }[];
  applied: EffectView[];
}

interface ResultView {
  playerId: string;
  name: string;
  agendaLabel: string;
  agendaDescribe: string;
  facetLabels: string;
  score: number;
  influenceLeft: number;
  rank: number;
  winner: boolean;
}

interface AgendaView {
  label: string;
  describe: string;
  facetLabels: string;
}

interface PowerView {
  id: string;
  label: string;
  emoji: string;
  describe: string;
  used: boolean;
}

interface ChatMsg {
  key: number;
  id: string; // sessionId de l'expéditeur ("" = message système)
  from: string;
  avatar: string;
  text: string;
}

const REVEAL_LABELS: Record<string, string> = {
  NOMINATIVE: "Nominatif — on voit qui a misé quoi",
  TOTALS: "Totaux seuls — par camp, sans les noms",
  SECRET: "Secret intégral — seul le résultat est visible",
};

// Couleur d'accent par position de facette — générique pour tout scénario
// (le pictogramme + le libellé portent l'info, la couleur décore).
const FACET_PALETTE = ["#EDA13A", "#FF7A5C", "#45E0C0", "#F45CB8", "#9B8CFF", "#6FA8FF"];
const facetColor = (facettes: { id: string }[], id: string) =>
  FACET_PALETTE[Math.max(0, facettes.findIndex((f) => f.id === id)) % FACET_PALETTE.length];

// Emojis d'aperçu d'avatar sur l'accueil (décoratif — le serveur assigne le vrai à l'arrivée).
const HOME_AVATARS = ["😇", "😈", "🤓", "🥳", "😱", "🫠", "🤪", "👻"];

let chatKey = 0;

// ---------------------------------------------------------------------------
// Petits composants
// ---------------------------------------------------------------------------

function useCountdown(endsAt: number): number {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    tick();
    const h = setInterval(tick, 250);
    return () => clearInterval(h);
  }, [endsAt]);
  return left;
}

function Gauges({ facettes }: { facettes: FacetteView[] }) {
  return (
    <div className="gauges">
      {facettes.map((f) => (
        <div className="gauge" key={f.id} style={{ ["--fc" as any]: facetColor(facettes, f.id) }}>
          <div className="top">
            <span>
              {f.emoji} {f.label}
            </span>
            <span className="val">{f.value}</span>
          </div>
          <div className="track">
            <div className="fill" style={{ width: `${(f.value / 10) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Rangée de jauges en texte compact (haut du vote, résumé de fin).
function GaugeRow({ facettes }: { facettes: FacetteView[] }) {
  return (
    <div className="gauge-row">
      {facettes.map((f) => (
        <span key={f.id} className="g" style={{ color: facetColor(facettes, f.id) }}>
          {f.emoji} <b style={{ color: "var(--text)" }}>{f.label} {f.value}</b>
        </span>
      ))}
    </div>
  );
}

function EffectChips({ effects, facettes }: { effects: EffectView[]; facettes: FacetteView[] }) {
  if (effects.length === 0) return <span className="muted">statu quo</span>;
  return (
    <span>
      {effects.map((e, i) => {
        const f = facettes.find((x) => x.id === e.facette);
        return (
          <span className="chip" key={i} style={{ ["--fc" as any]: facetColor(facettes, e.facette) }}>
            {f?.emoji} {f?.label ?? e.facette}{" "}
            <span className="delta">{e.delta > 0 ? `+${e.delta}` : e.delta}</span>
          </span>
        );
      })}
    </span>
  );
}

function PhaseBar({
  label,
  endsAt,
  seconds,
  paused,
}: {
  label: string;
  endsAt: number;
  seconds: number;
  paused?: boolean;
}) {
  const live = useCountdown(endsAt);
  const left = paused ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : live;
  const pct = seconds > 0 ? Math.min(100, Math.max(0, (left / seconds) * 100)) : 0;
  return (
    <div className="phasebar">
      <span className="label">{paused ? "⏸️ Pause" : label}</span>
      <div className="track">
        <div className="fill" style={{ width: `${pct}%` }} />
      </div>
      <span className={`secs${!paused && left <= 10 ? " hurry" : ""}`}>{paused ? "⏸" : `${left}s`}</span>
    </div>
  );
}

function Toggle({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="switch">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="knob" />
    </label>
  );
}

function Chat({
  messages,
  myId,
  onSend,
}: {
  messages: ChatMsg[];
  myId: string;
  onSend: (text: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages]);

  function send() {
    const t = draft.trim();
    if (!t) return;
    onSend(t);
    setDraft("");
  }

  return (
    <div className="card chat">
      <div className="log" ref={logRef}>
        {messages.length === 0 && (
          <p className="muted" style={{ fontSize: 13 }}>
            À vous de jouer…
          </p>
        )}
        {messages.map((m) =>
          m.id === "" ? (
            <div className="msg sys" key={m.key}>
              {m.text}
            </div>
          ) : (
            <div className={`msg${m.id === myId ? " mine" : ""}`} key={m.key}>
              <span className="from">
                {m.avatar} {m.from}
              </span>
              {m.text}
            </div>
          )
        )}
      </div>
      <div className="composer">
        <input
          className="field"
          value={draft}
          maxLength={500}
          placeholder="Ton message…"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <button className="btn btn-primary" onClick={send} aria-label="Envoyer">
          ➤
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

export default function App() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<PlayerView[]>([]);
  const [phase, setPhase] = useState("LOBBY");
  const [minPlayers, setMinPlayers] = useState(4);
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [config, setConfig] = useState<ConfigView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [hostName, setHostName] = useState("");
  const [situationIndex, setSituationIndex] = useState(0);
  const [facettes, setFacettes] = useState<FacetteView[]>([]);
  const [situation, setSituation] = useState<SituationView | null>(null);
  const [reveal, setReveal] = useState<RevealView | null>(null);
  const [results, setResults] = useState<ResultView[]>([]);
  const [epilogue, setEpilogue] = useState("");
  const [phaseEndsAt, setPhaseEndsAt] = useState(0);
  const [phaseSeconds, setPhaseSeconds] = useState(0);
  const [betsIn, setBetsIn] = useState(0);
  const [myInfluence, setMyInfluence] = useState(0);
  const [myAgenda, setMyAgenda] = useState<AgendaView | null>(null);
  const [myPower, setMyPower] = useState<PowerView | null>(null);
  const [spyTarget, setSpyTarget] = useState("");
  const [situationKind, setSituationKind] = useState("");
  const [commonGoalText, setCommonGoalText] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);

  const [betSide, setBetSide] = useState<"ADOPT" | "REJECT">("ADOPT");
  const [betAmount, setBetAmount] = useState(0);
  const [votedIndex, setVotedIndex] = useState(-1);
  const [justBet, setJustBet] = useState(false);
  const [showMission, setShowMission] = useState(false);
  const [avatarSeed, setAvatarSeed] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const quitting = useRef(false);

  function pushSystem(text: string) {
    setMessages((ms) => [...ms.slice(-199), { key: chatKey++, id: "", from: "", avatar: "", text }]);
  }

  function bindRoom(r: Room) {
    setRoom(r);
    setError(null);
    setMessages([]);
    setMyAgenda(null);
    setVotedIndex(-1);

    let lastPhase = "LOBBY";
    let lastSituation = -1;

    r.onStateChange((state: any) => {
      const list: PlayerView[] = [];
      state.players.forEach((p: any, id: string) =>
        list.push({
          id,
          name: p.name,
          avatar: p.avatar,
          isHost: p.isHost,
          connected: p.connected,
          hasVoted: p.hasVoted,
          ready: p.ready,
        })
      );
      setPlayers(list);
      setPhase(state.phase);
      setMinPlayers(state.minPlayers);
      setMaxPlayers(state.maxPlayers);
      setConfig({
        scenarioId: state.config.scenarioId,
        influence: state.config.influence,
        situationCount: state.config.situationCount,
        revealMode: state.config.revealMode,
        showEffects: state.config.showEffects,
        debateSeconds: state.config.debateSeconds,
        revealVoters: state.config.revealVoters,
        powers: state.config.powers,
        specialTurns: state.config.specialTurns,
        commonGoal: state.config.commonGoal,
        consolation: state.config.consolation,
        agendaSwap: state.config.agendaSwap,
      });
      setSituationKind(state.situationKind);
      setCommonGoalText(state.commonGoalText);
      setHostName(state.hostName);
      setSituationIndex(state.situationIndex);
      setFacettes(
        state.facettes.map((f: any) => ({ id: f.id, label: f.label, emoji: f.emoji, value: f.value }))
      );
      setSituation({
        title: state.situation.title,
        ifAdopted: state.situation.ifAdopted.map((e: any) => ({ facette: e.facette, delta: e.delta })),
        ifRejected: state.situation.ifRejected.map((e: any) => ({ facette: e.facette, delta: e.delta })),
      });
      setReveal({
        outcome: state.reveal.outcome,
        adoptTotal: state.reveal.adoptTotal,
        rejectTotal: state.reveal.rejectTotal,
        entries: state.reveal.entries.map((e: any) => ({
          playerId: e.playerId,
          name: e.name,
          vote: e.vote,
          amount: e.amount,
          boosted: e.boosted,
        })),
        applied: state.reveal.applied.map((e: any) => ({ facette: e.facette, delta: e.delta })),
      });
      setResults(
        state.results.map((s: any) => ({
          playerId: s.playerId,
          name: s.name,
          agendaLabel: s.agendaLabel,
          agendaDescribe: s.agendaDescribe,
          facetLabels: s.facetLabels,
          score: s.score,
          influenceLeft: s.influenceLeft,
          rank: s.rank,
          winner: s.winner,
        }))
      );
      setEpilogue(state.epilogue);
      setPhaseEndsAt(state.phaseEndsAt);
      setPhaseSeconds(state.phaseSeconds);
      setBetsIn(state.betsIn);
      setPaused(state.paused);
      const meNow = state.players.get(r.sessionId);
      setReady(!!meNow?.ready);

      // Messages système dans le chat aux transitions.
      if (state.phase === "LOBBY" && lastPhase === "END") {
        // Rejouer : retour au lobby, on nettoie l'état local de la manche.
        setMyAgenda(null);
        setMyPower(null);
        setVotedIndex(-1);
        setShowMission(false);
        lastSituation = -1;
        pushSystem("— On remet ça ! Retour au lobby.");
      }
      if (state.phase === "VOTE" && state.situationIndex !== lastSituation) {
        lastSituation = state.situationIndex;
        pushSystem(`— Situation ${state.situationIndex + 1} : « ${state.situation.title} »`);
      }
      if (state.phase === "REVEAL" && lastPhase !== "REVEAL") {
        pushSystem(
          state.reveal.outcome === "ADOPTED"
            ? "✓ Adopté !"
            : state.reveal.outcome === "VETOED"
              ? "🚫 Veto !"
              : "✗ Refusé !"
        );
      }
      if (state.phase === "END" && lastPhase !== "END") {
        pushSystem("— Fin de partie. Les agendas tombent les masques…");
      }
      lastPhase = state.phase;
    });

    r.onMessage("influence", (n: number) => setMyInfluence(n));
    r.onMessage("agenda", (a: AgendaView) => setMyAgenda(a));
    // La mission est présentée en plein écran au sas BRIEF ; l'échange d'agendas en
    // cours de partie la re-signale via une pastille (pas d'ouverture forcée).
    r.onMessage("sys", (text: string) => pushSystem(text));
    r.onMessage("power", (pw: PowerView) => setMyPower(pw));
    r.onMessage("powerUsed", (m: { name: string; power: string; emoji: string }) =>
      pushSystem(`${m.emoji} ${m.name} — ${m.power}`)
    );
    r.onMessage("spy", (m: { name: string; hasBet: boolean; vote: string; amount: number }) =>
      pushSystem(
        m.hasBet
          ? `🔍 Vu : ${m.name} ${m.amount > 0 ? `a misé ${m.amount} 🪙 sur ${m.vote === "ADOPT" ? "Adopter" : "Refuser"}` : "s'abstient"}.`
          : `🔍 Vu : ${m.name} n'a pas encore misé.`
      )
    );
    r.onMessage("chat", (m: { id: string; from: string; avatar: string; text: string }) => {
      setMessages((ms) => [...ms.slice(-199), { key: chatKey++, ...m }]);
    });
    r.onMessage("error", (msg: string) => setError(msg));
    const goHome = () => {
      forgetSession();
      setRoom(null);
      setPlayers([]);
      setPhase("LOBBY");
      setMyAgenda(null);
      setMyPower(null);
      setVotedIndex(-1);
      setShowMission(false);
      setMenuOpen(false);
      setPaused(false);
      setReady(false);
    };
    r.onLeave(async () => {
      // Départ volontaire (bouton Quitter) → accueil, sans tenter de reconnecter.
      if (quitting.current) {
        quitting.current = false;
        goHome();
        return;
      }
      // Coupure (refresh, wifi…) : on tente une reconnexion avant d'abandonner.
      await new Promise((res) => setTimeout(res, 800));
      try {
        const back = await tryResumeSession();
        if (back) {
          bindRoom(back);
          return;
        }
      } catch {
        /* tant pis */
      }
      goHome();
    });
  }

  function quitRoom() {
    quitting.current = true;
    setMenuOpen(false);
    room?.leave(true);
  }

  async function handleCreate() {
    setBusy(true);
    setError(null);
    try {
      bindRoom(await createRoom(name.trim() || "Anon"));
    } catch (e: any) {
      setError(e?.message ?? "Connexion impossible");
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin() {
    if (code.trim().length !== 4) {
      setError("Le code d'un salon fait 4 lettres.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      bindRoom(await joinRoomByCode(code, name.trim() || "Anon"));
    } catch (e: any) {
      const raw = String(e?.message ?? "");
      setError(
        raw.includes("not found") || raw.includes("locked") || raw.includes("full")
          ? "Salon introuvable (ou déjà lancé / complet)."
          : raw || "Connexion impossible"
      );
    } finally {
      setBusy(false);
    }
  }

  function sendBet() {
    if (!room) return;
    room.send("bet", { vote: betSide, amount: betAmount });
    setVotedIndex(situationIndex);
    setJustBet(true);
    setTimeout(() => setJustBet(false), 400);
    setBetAmount(0);
  }

  const sendChat = (text: string) => room?.send("chat", text);
  const me = room ? players.find((p) => p.id === room.sessionId) : undefined;

  function copyCode() {
    if (!room) return;
    navigator.clipboard?.writeText(room.roomId).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => {}
    );
  }

  // Après un refresh de la page : reprise automatique de la session en cours.
  const [resuming, setResuming] = useState(true);
  useEffect(() => {
    tryResumeSession()
      .then((r) => r && bindRoom(r))
      .catch(() => forgetSession())
      .finally(() => setResuming(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (resuming && !room) {
    return (
      <div className="shell">
        <h1 className="logo">
          Headcase<span className="spark">.</span>
        </h1>
        <p className="tagline">Reconnexion…</p>
      </div>
    );
  }

  // --- Accueil ----------------------------------------------------------------
  if (!room) {
    return (
      <div className="shell">
        <h1 className="logo">
          Headcase<span className="spark">.</span>
        </h1>
        <div className="card pop">
          <div
            className="home-avatar"
            onClick={() => setAvatarSeed((s) => s + 1)}
            title="Changer d'avatar"
          >
            {HOME_AVATARS[avatarSeed % HOME_AVATARS.length]}
            <span className="shuffle">🔀</span>
          </div>
          <input
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ton pseudo"
            maxLength={20}
          />
          <div className="spacer" />
          <button className="btn btn-primary btn-block" onClick={handleCreate} disabled={busy}>
            Créer une partie
          </button>
          <div className="or-div">OU</div>
          <div className="code-join">
            <input
              className="field field-code"
              style={{ flex: 1 }}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="CODE"
              maxLength={4}
              onKeyDown={(e) => e.key === "Enter" && handleJoin()}
            />
            <button className="icon-btn" onClick={handleJoin} disabled={busy} aria-label="Rejoindre">
              →
            </button>
          </div>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
    );
  }

  // --- Briefing : lire sa mission puis « Prêt » avant le 1er tour --------------
  if (phase === "BRIEF") {
    const readyCount = players.filter((p) => p.ready).length;
    return (
      <div className="shell">
        <div className="brief pop">
          <div className="kicker">🤫 Ta mission secrète</div>
          {myAgenda ? (
            <>
              <h1 className="brief-title">{myAgenda.label}</h1>
              <p className="brief-desc">{myAgenda.describe}</p>
              {myAgenda.facetLabels && (
                <div className="predilection">Ta prédilection : {myAgenda.facetLabels}</div>
              )}
              {myPower && (
                <div className="predilection">
                  {myPower.emoji} Pouvoir : {myPower.label} — {myPower.describe}
                </div>
              )}
              <p className="warn">
                Personne d'autre ne la connaît. Pousse {hostName.split(",")[0]} dans ta direction —
                sans te griller.
              </p>
            </>
          ) : (
            <p className="muted">Distribution des missions…</p>
          )}

          {ready ? (
            <div className="bet-sent">✓ Prêt·e — on attend les autres…</div>
          ) : (
            <button
              className="btn btn-primary btn-block"
              onClick={() => room.send("ready")}
              disabled={!myAgenda}
            >
              ✅ Prêt !
            </button>
          )}

          <div className="voters" style={{ marginTop: 16 }}>
            {players.map((p) => (
              <span key={p.id} className={`voter${p.ready ? " ok" : ""}`} title={p.name}>
                {p.avatar}
                <span className="mark">{p.ready ? "✓" : "…"}</span>
              </span>
            ))}
          </div>
          <p className="muted" style={{ textAlign: "center", fontSize: 13 }}>
            {readyCount}/{players.length} prêts
          </p>
          <button className="btn btn-block danger" style={{ marginTop: 8 }} onClick={quitRoom}>
            🚪 Quitter
          </button>
        </div>
      </div>
    );
  }

  const inGame = phase === "VOTE" || phase === "REVEAL";

  // --- Jeu ---------------------------------------------------------------------
  if (inGame && situation && config) {
    return (
      <div className="shell with-chat">
        <div>
          <div className="turn-top">
            <span className="muted">
              {hostName} · {situationIndex + 1}/{config.situationCount} · 🪙 <b style={{ color: "var(--text)" }}>{myInfluence}</b>
            </span>
            <button className="gear" onClick={() => setMenuOpen(true)} aria-label="Menu de partie">
              ☰
            </button>
          </div>
          {paused && (
            <div className="pause-banner">
              ⏸️ Partie en pause{me?.isHost ? "" : " — l'hôte va reprendre"}
            </div>
          )}

          {/* --- TOUR (débat + vote simultanés, D-023) --- */}
          {phase === "VOTE" && (
            <>
              <Gauges facettes={facettes} />
              <div className="spacer" />
              <PhaseBar
                label={situationKind === "COUP_DE_TETE" ? "💥 Coup de tête" : "🗣️ À toi de jouer"}
                endsAt={phaseEndsAt}
                seconds={phaseSeconds}
                paused={paused}
              />
              {commonGoalText && <div className="goal-banner">🎯 {commonGoalText}</div>}

              <div className="situation-card pop" key={`t-${situationIndex}`}>
                <span className="kicker">
                  Situation {situationIndex + 1}
                  {situationKind === "CRISE" && <span className="kind-badge crise">⚡ Crise ×2</span>}
                </span>
                <div className="situation-icon">💭</div>
                <h2>{situation.title}</h2>
                {config.showEffects && (
                  <>
                    <div className="effects-mini">
                      <span className="side adopt">✓</span>
                      <EffectChips effects={situation.ifAdopted} facettes={facettes} />
                    </div>
                    <div className="effects-mini">
                      <span className="side reject">✗</span>
                      <EffectChips effects={situation.ifRejected} facettes={facettes} />
                    </div>
                  </>
                )}
              </div>

              {/* Qui a voté — avatars (option) ou simple compteur */}
              {config.revealVoters ? (
                <div className="voters">
                  {players
                    .filter((p) => p.connected)
                    .map((p) => (
                      <span
                        key={p.id}
                        className={`voter${p.hasVoted ? " ok" : ""}`}
                        title={p.hasVoted ? `${p.name} a voté` : `${p.name} n'a pas encore voté`}
                      >
                        {p.avatar}
                        <span className="mark">{p.hasVoted ? "✓" : "…"}</span>
                      </span>
                    ))}
                </div>
              ) : (
                <div className="voters count">
                  🗳️ {betsIn}/{players.filter((p) => p.connected).length} ont voté
                </div>
              )}

              {votedIndex === situationIndex ? (
                <div className="bet-sent pop">✓ Mise scellée — on attend les autres…</div>
              ) : (
                <>
                  <div className="vote-choices">
                    <button
                      className={`vote-btn adopt${betSide === "ADOPT" ? " on" : ""}`}
                      onClick={() => setBetSide("ADOPT")}
                    >
                      <span className="ico">👍</span>
                      ADOPTER
                      {betSide === "ADOPT" && <span className="tag">✓ choisi</span>}
                    </button>
                    <button
                      className={`vote-btn reject${betSide === "REJECT" ? " on" : ""}`}
                      onClick={() => setBetSide("REJECT")}
                    >
                      <span className="ico">👎</span>
                      REFUSER
                      {betSide === "REJECT" && <span className="tag">✓ choisi</span>}
                    </button>
                  </div>
                  <div className="coins-box">
                    <div className="coins-num">{betAmount} 🪙</div>
                    <input
                      type="range"
                      min={0}
                      max={myInfluence}
                      value={betAmount}
                      onChange={(e) => setBetAmount(Number(e.target.value))}
                      aria-label="Nombre de jetons à miser"
                    />
                    <div className="coins-scale">
                      <span>0</span>
                      <span>{myInfluence} dispo</span>
                    </div>
                  </div>
                  <div className="spacer" />
                  <button className={`btn btn-primary btn-block${justBet ? " bounced" : ""}`} onClick={sendBet}>
                    🔒 Miser
                  </button>
                </>
              )}
            </>
          )}

          {/* --- RÉVÉLATION : plein écran --- */}
          {phase === "REVEAL" && reveal && (
            <div
              className={`reveal-screen pop ${
                reveal.outcome === "ADOPTED" ? "adopted" : reveal.outcome === "VETOED" ? "vetoed" : "rejected"
              }`}
              key={`r-${situationIndex}`}
            >
              <div className="reveal-check">
                {reveal.outcome === "ADOPTED" ? "✓" : reveal.outcome === "VETOED" ? "🚫" : "✗"}
              </div>
              <div className="reveal-verdict">
                {reveal.outcome === "ADOPTED" ? "ADOPTÉ" : reveal.outcome === "VETOED" ? "VETO" : "REFUSÉ"}
              </div>
              {reveal.applied.length > 0 && (
                <div className="reveal-deltas">
                  <EffectChips effects={reveal.applied} facettes={facettes} />
                </div>
              )}
              {reveal.adoptTotal >= 0 && (
                <div className="reveal-cols">
                  <div className="reveal-col adopt">
                    <div className="head">👍 Adopter · {reveal.adoptTotal} 🪙</div>
                    <div className="avs">
                      {reveal.entries
                        .filter((e) => e.vote === "ADOPT" && e.amount > 0)
                        .map((e) => (
                          <span key={e.playerId}>
                            {players.find((p) => p.id === e.playerId)?.avatar}
                            <span className="b"> {e.amount}</span>
                          </span>
                        ))}
                    </div>
                  </div>
                  <div className="reveal-col reject">
                    <div className="head">👎 Refuser · {reveal.rejectTotal} 🪙</div>
                    <div className="avs">
                      {reveal.entries
                        .filter((e) => e.vote === "REJECT" && e.amount > 0)
                        .map((e) => (
                          <span key={e.playerId}>
                            {players.find((p) => p.id === e.playerId)?.avatar}
                            <span className="b"> {e.amount}</span>
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {myAgenda && (
            <>
              <div className="spacer" />
              <div
                className="agenda-banner"
                onClick={() => setShowMission(true)}
                title="Revoir ta mission"
              >
                🤫 Ma mission : <b>{myAgenda.label}</b>
                <span className="muted" style={{ float: "right" }}>voir ›</span>
              </div>
            </>
          )}
          {myPower && (
            <div className={`power-bar${myPower.used ? " used" : ""}`}>
              <span className="txt">
                {myPower.emoji} Ton pouvoir : <b>{myPower.label}</b>
                {myPower.used ? " — utilisé." : ` — ${myPower.describe}`}
              </span>
              {!myPower.used && myPower.id === "espion" && phase === "VOTE" && (
                <>
                  <select className="field" value={spyTarget} onChange={(e) => setSpyTarget(e.target.value)}>
                    <option value="">Qui ?</option>
                    {players
                      .filter((p) => p.id !== room.sessionId)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.avatar} {p.name}
                        </option>
                      ))}
                  </select>
                  <button
                    className="btn"
                    disabled={!spyTarget}
                    onClick={() => room.send("usePower", { target: spyTarget })}
                  >
                    🔍 Espionner
                  </button>
                </>
              )}
              {!myPower.used && myPower.id === "double" && phase === "VOTE" && (
                <button className="btn" onClick={() => room.send("usePower", {})}>
                  ✌️ Mise ×2
                </button>
              )}
              {!myPower.used && myPower.id === "veto" && phase === "VOTE" && (
                <button className="btn" onClick={() => room.send("usePower", {})}>
                  🚫 Veto !
                </button>
              )}
              {!myPower.used && myPower.id === "radin" && phase === "REVEAL" && (
                <button className="btn" onClick={() => room.send("usePower", {})}>
                  🪙 Récupérer ma mise
                </button>
              )}
            </div>
          )}
          {error && <p className="error">{error}</p>}
        </div>
        <Chat messages={messages} myId={room.sessionId} onSend={sendChat} />

        {showMission && myAgenda && (
          <div className="overlay" onClick={() => setShowMission(false)}>
            <div className="mission-card" onClick={(e) => e.stopPropagation()}>
              <div className="kicker">🤫 Ta mission secrète</div>
              <h2>{myAgenda.label}</h2>
              <p className="describe">{myAgenda.describe}</p>
              {myAgenda.facetLabels && (
                <div className="predilection">Ta prédilection : {myAgenda.facetLabels}</div>
              )}
              {myPower && !myPower.used && (
                <div className="predilection">
                  {myPower.emoji} Pouvoir : {myPower.label} — {myPower.describe}
                </div>
              )}
              <p className="warn">
                Personne d'autre ne la connaît. Pousse {hostName.split(",")[0]} dans ta direction —
                sans te griller.
              </p>
              <button className="btn btn-primary btn-block" onClick={() => setShowMission(false)}>
                C'est noté 🤐
              </button>
            </div>
          </div>
        )}

        {menuOpen && (
          <div className="sheet" onClick={() => setMenuOpen(false)}>
            <div className="sheet-inner" onClick={(e) => e.stopPropagation()}>
              <div className="sheet-head">
                <h3>Partie</h3>
                <button className="gear" onClick={() => setMenuOpen(false)} aria-label="Fermer">
                  ✕
                </button>
              </div>
              {me?.isHost && (
                <>
                  <p className="section" style={{ marginTop: 4 }}>👑 Contrôles hôte</p>
                  {paused ? (
                    <button
                      className="btn btn-block"
                      onClick={() => {
                        room.send("resume");
                        setMenuOpen(false);
                      }}
                    >
                      ▶️ Reprendre
                    </button>
                  ) : (
                    <button
                      className="btn btn-block"
                      onClick={() => {
                        room.send("pause");
                        setMenuOpen(false);
                      }}
                    >
                      ⏸️ Mettre en pause
                    </button>
                  )}
                  <div className="spacer" />
                  <button
                    className="btn btn-block"
                    onClick={() => {
                      room.send("endGame");
                      setMenuOpen(false);
                    }}
                  >
                    ⏹️ Arrêter la partie (retour au salon)
                  </button>
                  <p className="section">👢 Exclure une Voix</p>
                  {players
                    .filter((p) => p.id !== room.sessionId)
                    .map((p) => (
                      <div className="opt-row" key={p.id}>
                        <span className="txt">
                          {p.avatar} {p.name}
                          {!p.connected && " 📡"}
                        </span>
                        <button className="btn" onClick={() => room.send("kick", p.id)}>
                          Exclure
                        </button>
                      </div>
                    ))}
                </>
              )}
              <div className="spacer" />
              <button className="btn btn-block danger" onClick={quitRoom}>
                🚪 Quitter la partie
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- Fin de partie --------------------------------------------------------------
  if (phase === "END") {
    // Podium : 2e à gauche, 1er (le plus haut) au centre, 3e à droite.
    const byRank = [...results].sort((a, b) => a.rank - b.rank || b.score - a.score);
    const first = byRank[0];
    const second = byRank[1];
    const third = byRank[2];
    const maxScore = Math.max(1, ...results.map((r) => r.score));
    const barH = (r?: ResultView) => (r ? 70 + Math.round((r.score / maxScore) * 90) : 60);
    const avatarOf = (id: string) => players.find((p) => p.id === id)?.avatar;
    const PodiumCol = ({ r, cls }: { r?: ResultView; cls: string }) =>
      r ? (
        <div className={`col ${cls}`}>
          <span className="trophy">{r.winner ? "🏆" : ""}</span>
          <span className="pav">{avatarOf(r.playerId)}</span>
          <span className="pname">{r.name}</span>
          <div className="bar" style={{ height: barH(r) }}>
            <span className="rank-num">{r.rank}</span>
            <span className="pts">{r.score} pts</span>
          </div>
        </div>
      ) : (
        <div className={`col ${cls}`} />
      );

    return (
      <div className="shell with-chat">
        <div className="pop">
          <h1 className="end-title">Fin de partie 🧠</h1>
          <div className="podium">
            <PodiumCol r={second} cls="second" />
            <PodiumCol r={first} cls="first" />
            <PodiumCol r={third} cls="third" />
          </div>
          <GaugeRow facettes={facettes} />
          {epilogue && <div className="epilogue">« {epilogue} »</div>}

          <details className="settings masks" open>
            <summary>
              <span className="caret">▶</span> 🎭 Les masques tombent
            </summary>
            <div className="inner">
              {results.map((r) => (
                <div className="mask-row" key={r.playerId}>
                  <span style={{ fontSize: 20 }}>{avatarOf(r.playerId)}</span>
                  <span className="mn">
                    {r.name}
                    {r.playerId === room.sessionId ? " (toi)" : ""}
                  </span>
                  <span className="ma">
                    {r.agendaLabel}
                    {r.facetLabels ? ` · ${r.facetLabels}` : ""}
                  </span>
                </div>
              ))}
            </div>
          </details>

          <div className="spacer" />
          {me?.isHost ? (
            <button className="btn btn-primary btn-block" onClick={() => room.send("replay")}>
              🔁 Rejouer
            </button>
          ) : (
            <p className="muted" style={{ textAlign: "center" }}>
              En attente de l'hôte 👑…
            </p>
          )}
          <button className="btn btn-block danger" style={{ marginTop: 10 }} onClick={quitRoom}>
            🚪 Quitter
          </button>
        </div>
        <Chat messages={messages} myId={room.sessionId} onSend={sendChat} />
      </div>
    );
  }

  // --- Lobby -------------------------------------------------------------------------
  const canStart = players.length >= minPlayers;
  const cfg = (patch: Record<string, unknown>) => room.send("config", patch);
  const pimentCount = config
    ? [config.powers, config.specialTurns, config.commonGoal, config.consolation, config.agendaSwap].filter(Boolean).length
    : 0;

  const hasBot = players.some((p) => p.avatar === "🤖");
  const canAddBot = !!me?.isHost && players.length < maxPlayers;
  // Cellules de la grille d'avatars : joueurs, puis « + bot » (hôte), puis vides.
  const cells: ("add" | "empty" | PlayerView)[] = [...players];
  if (canAddBot) cells.push("add");
  while (cells.length < maxPlayers) cells.push("empty");
  const sc = SCENARIOS[config?.scenarioId ?? ""];

  return (
    <div className="shell with-chat">
      <div className="pop">
        <div className="lobby-head">
          <span className="brand">
            Headcase<span className="spark">.</span>
          </span>
          {config && (
            <button className="gear" onClick={() => setSettingsOpen(true)} aria-label="Paramètres">
              ⚙️
            </button>
          )}
        </div>

        <div className="code-label">Code partie</div>
        <div className="code-row">
          <span className="code-big">{room.roomId}</span>
          <button className={`copy-btn${copied ? " ok" : ""}`} onClick={copyCode} aria-label="Copier le code">
            {copied ? "✓" : "⧉"}
          </button>
        </div>

        <div className="voice-count">
          👥 {players.length} / {maxPlayers} Voix
        </div>
        <div className="voice-grid">
          {cells.map((c, i) =>
            c === "add" ? (
              <button className="voice-cell add" key="add" onClick={() => room.send("addBot")} aria-label="Ajouter un bot">
                +
              </button>
            ) : c === "empty" ? (
              <div className="voice-cell empty" key={`e${i}`} />
            ) : (
              <div
                className={`voice-cell${c.connected ? "" : " off"}`}
                key={c.id}
                onClick={c.avatar === "🤖" && me?.isHost ? () => room.send("removeBot") : undefined}
                title={c.avatar === "🤖" && me?.isHost ? "Retirer un bot" : undefined}
              >
                {c.isHost && <span className="crown">👑</span>}
                <span className="av">{c.avatar}</span>
                <span className="nm">
                  {c.name}
                  {c.id === room.sessionId ? " ·toi" : ""}
                </span>
              </div>
            )
          )}
        </div>

        {config && (
          <>
            <div className={`scenario-pill${me?.isHost ? " editable" : ""}`}>
              🎬
              {me?.isHost ? (
                <select value={config.scenarioId} onChange={(e) => cfg({ scenarioId: e.target.value })}>
                  {Object.values(SCENARIOS).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              ) : (
                <b>{sc?.title}</b>
              )}
              <span className="muted">›</span>
            </div>
            <p className="scenario-sub">
              {config.scenarioId === "melimelo"
                ? `🎲 4 jauges tirées au sort parmi ${FACETTE_POOL.length}`
                : sc
                  ? sc.facettes.map((f) => f.emoji).join(" ")
                  : ""}
            </p>

            {me?.isHost ? (
              <>
                <button className="btn btn-primary btn-block" onClick={() => room.send("start")} disabled={!canStart}>
                  ▶ Lancer
                </button>
                {!canStart && (
                  <p className="muted" style={{ textAlign: "center", margin: "8px 0 0" }}>
                    Encore {minPlayers - players.length} Voix — ou ajoute des 🤖
                  </p>
                )}
              </>
            ) : (
              <p className="muted" style={{ textAlign: "center" }}>
                En attente de l'hôte 👑…
              </p>
            )}
          </>
        )}
        {error && <p className="error">{error}</p>}
      </div>
      <Chat messages={messages} myId={room.sessionId} onSend={sendChat} />

      {settingsOpen && config && (
        <div className="sheet" onClick={() => setSettingsOpen(false)}>
          <div className="sheet-inner" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h3>⚙️ Paramètres</h3>
              <button className="gear" onClick={() => setSettingsOpen(false)} aria-label="Fermer">
                ✕
              </button>
            </div>
            {!me?.isHost && <p className="muted" style={{ fontSize: 13 }}>Réglés par l'hôte 👑.</p>}
            <div className="opt-row">
              <span className="txt">🃏 Nombre de Situations</span>
              <input
                className="field"
                style={{ width: 80, textAlign: "center" }}
                type="number"
                min={1}
                max={12}
                value={config.situationCount}
                disabled={!me?.isHost}
                onChange={(e) => cfg({ situationCount: Number(e.target.value) })}
              />
            </div>
            <div className="opt-row">
              <span className="txt">
                ⏱️ Durée du tour (secondes)
                <small>Débat et vote en même temps ; le tour se termine dès que tous ont voté.</small>
              </span>
              <input
                className="field"
                style={{ width: 80, textAlign: "center" }}
                type="number"
                min={15}
                max={600}
                value={config.debateSeconds}
                disabled={!me?.isHost}
                onChange={(e) => cfg({ debateSeconds: Number(e.target.value) })}
              />
            </div>
            <div className="opt-row">
              <span className="txt">
                🗳️ Voir qui a voté
                <small>Avatars cochés en direct. Sinon, seul le compteur — « c'est qui qui traîne ? ».</small>
              </span>
              <Toggle checked={config.revealVoters} disabled={!me?.isHost} onChange={(v) => cfg({ revealVoters: v })} />
            </div>
            <div className="opt-row">
              <span className="txt">🪙 Influence par Voix</span>
              <input
                className="field"
                style={{ width: 80, textAlign: "center" }}
                type="number"
                min={1}
                max={99}
                value={config.influence}
                disabled={!me?.isHost}
                onChange={(e) => cfg({ influence: Number(e.target.value) })}
              />
            </div>
            <div className="opt-row">
              <span className="txt">🎭 Révélation des mises</span>
              <select
                className="field"
                style={{ width: "auto", maxWidth: 190 }}
                value={config.revealMode}
                disabled={!me?.isHost}
                onChange={(e) => cfg({ revealMode: e.target.value })}
              >
                {Object.entries(REVEAL_LABELS).map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="opt-row">
              <span className="txt">
                👁️ Effets visibles
                <small>Sinon, les Voix découvrent les conséquences à leurs dépens.</small>
              </span>
              <Toggle checked={config.showEffects} disabled={!me?.isHost} onChange={(v) => cfg({ showEffects: v })} />
            </div>

            <div className="section">🌶️ Piment {pimentCount > 0 ? `· ${pimentCount} actif${pimentCount > 1 ? "s" : ""}` : "· vanilla"}</div>
            <div className="opt-row">
              <span className="txt">
                🦸 Pouvoirs uniques
                <small>Un pouvoir à usage unique par Voix : espion, mise ×2, veto, radin.</small>
              </span>
              <Toggle checked={config.powers} disabled={!me?.isHost} onChange={(v) => cfg({ powers: v })} />
            </div>
            <div className="opt-row">
              <span className="txt">
                ⚡ Tours spéciaux
                <small>Une Crise (effets ×2) et un Coup de tête (pas de débat).</small>
              </span>
              <Toggle checked={config.specialTurns} disabled={!me?.isHost} onChange={(v) => cfg({ specialTurns: v })} />
            </div>
            <div className="opt-row">
              <span className="txt">
                🎯 Objectif commun
                <small>Un objectif public bonus (+8 pts pour tous s'il est atteint).</small>
              </span>
              <Toggle checked={config.commonGoal} disabled={!me?.isHost} onChange={(v) => cfg({ commonGoal: v })} />
            </div>
            <div className="opt-row">
              <span className="txt">
                💸 Consolation
                <small>Le camp perdant récupère 1 jeton.</small>
              </span>
              <Toggle checked={config.consolation} disabled={!me?.isHost} onChange={(v) => cfg({ consolation: v })} />
            </div>
            <div className="opt-row">
              <span className="txt">
                🔀 Échange d'agendas
                <small>À mi-partie, chaque Voix hérite de la mission de sa voisine.</small>
              </span>
              <Toggle checked={config.agendaSwap} disabled={!me?.isHost} onChange={(v) => cfg({ agendaSwap: v })} />
            </div>

            <div className="spacer" />
            <button className="btn btn-block danger" onClick={quitRoom}>
              🚪 Quitter le salon
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
