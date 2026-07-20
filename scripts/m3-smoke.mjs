// Smoke test M3 — agendas, chat, scoring, épilogue (à lancer dans le conteneur dev) :
//   docker compose exec headcase node scripts/m3-smoke.mjs
// Joue une partie courte (1 Situation, débat 15s) à 4 joueurs et vérifie :
// agendas privés uniques (jamais dans le state avant END), chat broadcast,
// résultats à END (classement trié, départage, winner, agendas révélés = agendas
// reçus en privé, influence restante cohérente), épilogue non vide, avatars.

import { createRequire } from "module";
const require = createRequire("/app/packages/client/package.json");
const { Client } = require("colyseus.js");

const WS_URL = "ws://localhost:2567";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failures = 0;
function check(label, ok, detail = "") {
  console.log(`${ok ? "✅" : "❌"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

async function waitFor(fn, timeoutS, what) {
  const deadline = Date.now() + timeoutS * 1000;
  while (Date.now() < deadline) {
    if (fn()) return true;
    await sleep(200);
  }
  console.log(`⏰ timeout en attendant : ${what}`);
  return false;
}

// --- Setup ---------------------------------------------------------------------
const agendas = new Map(); // sessionId -> agenda privé reçu
const influences = new Map();
const chats = new Map(); // sessionId -> messages reçus

const host = new Client(WS_URL);
const hostRoom = await host.create("headcase", { name: "Hôte" });
const rooms = [hostRoom];
for (const name of ["Ana", "Bob", "Chloé"]) {
  rooms.push(await new Client(WS_URL).joinById(hostRoom.roomId, { name }));
}
for (const r of rooms) {
  r.onMessage("agenda", (a) => agendas.set(r.sessionId, a));
  r.onMessage("influence", (n) => influences.set(r.sessionId, n));
  r.onMessage("chat", (m) => chats.set(r.sessionId, [...(chats.get(r.sessionId) ?? []), m]));
  r.onMessage("error", () => {});
}
await sleep(300);

check(
  "avatars attribués et uniques",
  new Set(Object.values(hostRoom.state.toJSON().players).map((p) => p.avatar)).size === 4
);

// --- Chat -------------------------------------------------------------------------
rooms[1].send("chat", "Salut les Voix !");
await sleep(400);
check(
  "chat broadcast à tous (avec id + avatar)",
  rooms.every((r) => {
    const ms = chats.get(r.sessionId) ?? [];
    return ms.length === 1 && ms[0].text === "Salut les Voix !" && ms[0].from === "Ana" && !!ms[0].id && !!ms[0].avatar;
  })
);

// --- Start : agendas privés ----------------------------------------------------------
hostRoom.send("config", { situationCount: 1, debateSeconds: 15 });
await sleep(200);
hostRoom.send("start");
await waitFor(() => hostRoom.state.phase === "BRIEF", 5, "BRIEF");
for (const r of rooms) r.send("ready");
await waitFor(() => hostRoom.state.phase === "VOTE", 5, "VOTE");
await sleep(400);

check("chaque Voix reçoit son agenda en privé", agendas.size === 4 && [...agendas.values()].every((a) => a.label && a.describe));
check("agendas uniques entre joueurs", new Set([...agendas.values()].map((a) => a.id)).size === 4);
const assigned = [...agendas.values()].filter((a) => a.facetLabels);
console.log(`   (agendas tirés : ${[...agendas.values()].map((a) => a.label).join(", ")})`);
check(
  "les agendas à prédilection ont une facette lisible",
  assigned.every((a) => a.facetLabels.length > 2)
);
let st = hostRoom.state.toJSON();
check(
  "aucun agenda dans le state avant END",
  st.results.length === 0 && !JSON.stringify(st).includes("agendaLabel\":\"L"),
  `results=${st.results.length}`
);
check("epilogue vide avant END", st.epilogue === "");

// --- Vote → END ------------------------------------------------------------------------
await waitFor(() => hostRoom.state.phase === "VOTE", 20, "VOTE");
hostRoom.send("bet", { vote: "ADOPT", amount: 4 });
rooms[1].send("bet", { vote: "REJECT", amount: 1 });
rooms[2].send("bet", { amount: 0 });
rooms[3].send("bet", { amount: 0 });
await waitFor(() => hostRoom.state.phase === "REVEAL", 5, "REVEAL");
await waitFor(() => hostRoom.state.phase === "END", 15, "END");
st = hostRoom.state.toJSON();

check("END : 4 résultats", st.results.length === 4);
check("épilogue non vide", st.epilogue.length > 10, `« ${st.epilogue} »`);
check(
  "classement trié (score desc, puis influence desc)",
  st.results.every((r, i) => {
    if (i === 0) return true;
    const p = st.results[i - 1];
    return p.score > r.score || (p.score === r.score && p.influenceLeft >= r.influenceLeft);
  })
);
check("rang 1 = winner(s), rangs cohérents", st.results[0].rank === 1 && st.results.every((r) => r.winner === (r.rank === 1)));
check(
  "ex æquo parfaits partagent le rang (D-005)",
  st.results.every((r, i) => {
    if (i === 0) return r.rank === 1;
    const p = st.results[i - 1];
    const tied = p.score === r.score && p.influenceLeft === r.influenceLeft;
    return tied ? r.rank === p.rank : r.rank === i + 1;
  })
);
check(
  "agendas révélés = agendas reçus en privé",
  st.results.every((r) => agendas.get(r.playerId)?.label === r.agendaLabel)
);
const spent = new Map([[hostRoom.sessionId, 4], [rooms[1].sessionId, 1], [rooms[2].sessionId, 0], [rooms[3].sessionId, 0]]);
check(
  "influence restante cohérente (12 - mise)",
  st.results.every((r) => r.influenceLeft === 12 - (spent.get(r.playerId) ?? 0))
);

for (const r of rooms) await r.leave();

// --- Mode test : solo + 3 bots ---------------------------------------------------
const solo = new Client(WS_URL);
const soloRoom = await solo.create("headcase", { name: "Solo" });
soloRoom.onMessage("influence", () => {});
soloRoom.onMessage("agenda", () => {});
soloRoom.onMessage("error", () => {});
await sleep(200);
for (let i = 0; i < 3; i++) soloRoom.send("addBot");
await sleep(400);
let sp = soloRoom.state.toJSON().players;
check(
  "3 bots ajoutés par l'hôte (🤖, non-hôtes)",
  Object.values(sp).filter((p) => p.avatar === "🤖").length === 3 &&
    Object.values(sp).every((p) => p.avatar !== "🤖" || !p.isHost)
);
soloRoom.send("removeBot");
await sleep(300);
check("removeBot retire le dernier bot", Object.values(soloRoom.state.toJSON().players).filter((p) => p.avatar === "🤖").length === 2);
soloRoom.send("addBot");
await sleep(300);

soloRoom.send("config", { situationCount: 2, debateSeconds: 15 });
await sleep(200);
soloRoom.send("start");
await waitFor(() => soloRoom.state.phase === "BRIEF", 5, "BRIEF (bots)");
soloRoom.send("ready");
await waitFor(() => soloRoom.state.phase === "VOTE", 25, "VOTE (bots)");
soloRoom.send("bet", { vote: "ADOPT", amount: 2 });
// Les bots misent tout seuls → résolution sans autre intervention.
await waitFor(() => soloRoom.state.phase === "REVEAL", 14, "REVEAL (bots)");
check("les bots misent tout seuls → résolution", soloRoom.state.phase === "REVEAL");
await waitFor(() => soloRoom.state.phase === "VOTE" && soloRoom.state.situationIndex === 1, 30, "VOTE 2 (bots)");
soloRoom.send("bet", { amount: 0 });
await waitFor(() => soloRoom.state.phase === "END", 25, "END (bots)");
st = soloRoom.state.toJSON();
check("partie solo + bots jusqu'à END, 4 résultats (bots inclus)", st.phase === "END" && st.results.length === 4);
await soloRoom.leave();

// --- Sélection de scénario + moteur Méli-mélo -------------------------------------
const POOL_IDS = [
  "carriere", "amour", "social", "mental", "tennis", "stress", "doigts",
  "langues", "cheveux", "dev", "timidite", "cuisine", "karma", "culture",
];
const mm = new Client(WS_URL);
const mmRoom = await mm.create("headcase", { name: "Mixeur" });
mmRoom.onMessage("influence", () => {});
mmRoom.onMessage("agenda", () => {});
mmRoom.onMessage("error", () => {});
await sleep(200);
mmRoom.send("config", { scenarioId: "n_existe_pas" });
await sleep(300);
check("scenarioId invalide ignoré", mmRoom.state.toJSON().config.scenarioId === "kevin");
mmRoom.send("config", { scenarioId: "recital", situationCount: 1, debateSeconds: 15 });
await sleep(300);
check("l'hôte choisit un scénario", mmRoom.state.toJSON().config.scenarioId === "recital");
mmRoom.send("config", { scenarioId: "melimelo" });
await sleep(200);
for (let i = 0; i < 3; i++) mmRoom.send("addBot");
await sleep(300);
mmRoom.send("start");
await waitFor(() => mmRoom.state.phase === "BRIEF", 5, "BRIEF (méli-mélo)");
mmRoom.send("ready");
await waitFor(() => mmRoom.state.phase === "VOTE", 5, "VOTE (méli-mélo)");
st = mmRoom.state.toJSON();
const drawnIds = st.facettes.map((f) => f.id);
check(
  "méli-mélo : 4 facettes uniques tirées du pool",
  drawnIds.length === 4 && new Set(drawnIds).size === 4 && drawnIds.every((id) => POOL_IDS.includes(id)),
  drawnIds.join(", ")
);
check("méli-mélo : hôte tiré au sort", st.hostName.includes(","), st.hostName);
check(
  "méli-mélo : les effets de la Situation ciblent les facettes tirées",
  [...st.situation.ifAdopted, ...st.situation.ifRejected].every((e) => drawnIds.includes(e.facette)),
  st.situation.title
);
await waitFor(() => mmRoom.state.phase === "VOTE", 20, "VOTE (méli-mélo)");
mmRoom.send("bet", { vote: "ADOPT", amount: 3 });
await waitFor(() => mmRoom.state.phase === "END", 25, "END (méli-mélo)");
st = mmRoom.state.toJSON();
check("méli-mélo : partie jusqu'à END + épilogue généré", st.phase === "END" && st.epilogue.length > 10, `« ${st.epilogue} »`);
await mmRoom.leave();

// --- Reconnexion & rejouer ----------------------------------------------------------
const rc = new Client(WS_URL);
const rcRoom = await rc.create("headcase", { name: "Fragile" });
rcRoom.onMessage("influence", () => {});
rcRoom.onMessage("agenda", () => {});
rcRoom.onMessage("error", () => {});
await sleep(200);
for (let i = 0; i < 3; i++) rcRoom.send("addBot");
await sleep(300);
rcRoom.send("config", { situationCount: 1, debateSeconds: 15 });
await sleep(200);
const rcToken = rcRoom.reconnectionToken;
const rcSessionId = rcRoom.sessionId;
rcRoom.send("start");
await waitFor(() => rcRoom.state.phase === "BRIEF", 5, "BRIEF (reco)");
rcRoom.send("ready");
await waitFor(() => rcRoom.state.phase === "VOTE", 5, "VOTE (reco)");

// Coupure non volontaire en pleine partie → le joueur reste, marqué déconnecté.
await rcRoom.leave(false);
await sleep(500);
// On observe via un client fantôme ? Impossible (salon verrouillé) → on se reconnecte direct.
let rcRoom2 = null;
try {
  rcRoom2 = await new Client(WS_URL).reconnect(rcToken);
} catch (e) {
  check("reconnexion en cours de partie", false, String(e?.message ?? e));
}
if (rcRoom2) {
  const agendaAgain = new Promise((res) => rcRoom2.onMessage("agenda", res));
  rcRoom2.onMessage("influence", () => {});
  rcRoom2.onMessage("error", () => {});
  await sleep(600);
  const stR = rcRoom2.state.toJSON();
  check(
    "reconnexion : même session, joueur toujours en partie et reconnecté",
    rcRoom2.sessionId === rcSessionId && stR.players[rcSessionId]?.connected === true &&
      Object.keys(stR.players).length === 4
  );
  check("reconnexion : l'agenda privé est re-livré", !!(await Promise.race([agendaAgain, sleep(2000)])));

  // Fin de partie (les bots misent seuls), puis rejouer.
  await waitFor(() => rcRoom2.state.phase === "VOTE", 20, "VOTE (reco)");
  rcRoom2.send("bet", { amount: 0 });
  await waitFor(() => rcRoom2.state.phase === "END", 25, "END (reco)");
  rcRoom2.send("replay");
  await waitFor(() => rcRoom2.state.phase === "LOBBY", 5, "LOBBY (replay)");
  const stEnd = rcRoom2.state.toJSON();
  check(
    "rejouer : retour au lobby, résultats nettoyés, joueurs et bots conservés",
    stEnd.phase === "LOBBY" && stEnd.results.length === 0 && stEnd.epilogue === "" &&
      stEnd.facettes.length === 0 && Object.keys(stEnd.players).length === 4
  );
  rcRoom2.send("start");
  await waitFor(() => rcRoom2.state.phase === "BRIEF", 5, "BRIEF (2e partie)");
  rcRoom2.send("ready");
  await waitFor(() => rcRoom2.state.phase === "VOTE", 5, "VOTE (2e partie)");
  check("rejouer : une 2e partie démarre", rcRoom2.state.phase === "VOTE");
  await rcRoom2.leave();
}

// --- Piment : consolation (déterministe, 4 humains) --------------------------------
const cs = new Client(WS_URL);
const csRoom = await cs.create("headcase", { name: "Radin" });
const csOthers = [];
for (const n of ["P1", "P2", "P3"]) csOthers.push(await new Client(WS_URL).joinById(csRoom.roomId, { name: n }));
for (const r of [csRoom, ...csOthers]) {
  r.onMessage("influence", () => {});
  r.onMessage("agenda", () => {});
  r.onMessage("error", () => {});
}
await sleep(300);
csRoom.send("config", { situationCount: 1, debateSeconds: 15, consolation: true });
await sleep(200);
check("config piment acceptée (consolation)", csRoom.state.toJSON().config.consolation === true);
csRoom.send("start");
await waitFor(() => csRoom.state.phase === "BRIEF", 5, "BRIEF (consolation)");
for (const r of [csRoom, ...csOthers]) r.send("ready");
await waitFor(() => csRoom.state.phase === "VOTE", 20, "VOTE (consolation)");
csRoom.send("bet", { vote: "ADOPT", amount: 3 });
csOthers[0].send("bet", { vote: "REJECT", amount: 1 });
csOthers[1].send("bet", { amount: 0 });
csOthers[2].send("bet", { amount: 0 });
await waitFor(() => csRoom.state.phase === "END", 25, "END (consolation)");
st = csRoom.state.toJSON();
const infOf = (sid) => st.results.find((r) => r.playerId === sid)?.influenceLeft;
check(
  "consolation : le camp perdant récupère 1 jeton (12-1+1=12), le gagnant paie (12-3=9)",
  infOf(csOthers[0].sessionId) === 12 && infOf(csRoom.sessionId) === 9,
  `perdant=${infOf(csOthers[0].sessionId)} gagnant=${infOf(csRoom.sessionId)}`
);
for (const r of [csRoom, ...csOthers]) await r.leave();

// --- Piment : pouvoirs + tours spéciaux + objectif commun + échange d'agendas ------
const px = new Client(WS_URL);
const pxRoom = await px.create("headcase", { name: "Pimenté" });
let pxPower = null;
let pxAgendas = [];
pxRoom.onMessage("influence", () => {});
pxRoom.onMessage("agenda", (a) => pxAgendas.push(a));
pxRoom.onMessage("power", (pw) => (pxPower = pw));
pxRoom.onMessage("powerUsed", () => {});
pxRoom.onMessage("error", () => {});
await sleep(200);
for (let i = 0; i < 3; i++) pxRoom.send("addBot");
await sleep(300);
pxRoom.send("config", {
  situationCount: 2,
  debateSeconds: 15,
  powers: true,
  specialTurns: true,
  commonGoal: true,
  agendaSwap: true,
});
await sleep(200);
pxRoom.send("start");
await waitFor(() => pxRoom.state.phase === "BRIEF", 5, "BRIEF (piment)");
pxRoom.send("ready");
// situationCount=2 + specialTurns → crise à l'index 1, coup de tête à l'index 0 (pas de débat).
await waitFor(() => pxRoom.state.phase === "VOTE", 8, "VOTE direct (coup de tête)");
st = pxRoom.state.toJSON();
check("coup de tête : pas de débat, vote direct", st.phase === "VOTE" && st.situationKind === "COUP_DE_TETE");
check("objectif commun affiché", st.commonGoalText.includes("+8 pts"), st.commonGoalText);
check("pouvoir privé reçu", !!pxPower && !pxPower.used, pxPower ? `${pxPower.emoji} ${pxPower.label}` : "aucun");
check("un agenda reçu au lancement", pxAgendas.length === 1);
pxRoom.send("bet", { amount: 0 });
await waitFor(() => pxRoom.state.phase === "VOTE" && pxRoom.state.situationIndex === 1, 20, "situation 2 (crise)");
st = pxRoom.state.toJSON();
check("crise : effets doublés (deltas pairs)", st.situationKind === "CRISE" &&
  [...st.situation.ifAdopted, ...st.situation.ifRejected].every((e) => e.delta % 2 === 0));
await sleep(400);
check(
  "échange d'agendas à mi-partie : nouvelle mission reçue et différente",
  pxAgendas.length === 2 && pxAgendas[1].id !== pxAgendas[0].id,
  pxAgendas.map((a) => a.label).join(" → ")
);
await waitFor(() => pxRoom.state.phase === "VOTE", 20, "VOTE (crise)");
pxRoom.send("bet", { vote: "ADOPT", amount: 2 });
await waitFor(() => pxRoom.state.phase === "END", 25, "END (piment)");
check("partie pimentée jusqu'à END", pxRoom.state.phase === "END" && pxRoom.state.toJSON().results.length === 4);
await pxRoom.leave();

// --- Gestion de partie : sas Prêt, pause/reprise, exclusion ------------------------
const gm = new Client(WS_URL);
const gmRoom = await gm.create("headcase", { name: "Chef" });
gmRoom.onMessage("influence", () => {});
gmRoom.onMessage("agenda", () => {});
gmRoom.onMessage("sys", () => {});
gmRoom.onMessage("error", () => {});
await sleep(200);
for (let i = 0; i < 3; i++) gmRoom.send("addBot");
await sleep(300);
gmRoom.send("config", { situationCount: 2, debateSeconds: 30 });
await sleep(200);
gmRoom.send("start");
await waitFor(() => gmRoom.state.phase === "BRIEF", 5, "BRIEF (gestion)");
await sleep(300);
check(
  "sas BRIEF : bots prêts, on attend l'hôte (la partie ne démarre pas)",
  gmRoom.state.phase === "BRIEF" &&
    Object.values(gmRoom.state.toJSON().players).filter((p) => p.ready).length === 3
);
gmRoom.send("ready");
await waitFor(() => gmRoom.state.phase === "VOTE", 5, "VOTE (après Prêt)");
check("tous prêts → la partie démarre", gmRoom.state.phase === "VOTE");

gmRoom.send("pause");
await sleep(300);
check("pause : timers gelés", gmRoom.state.toJSON().paused === true);
let errPaused = null;
gmRoom.onMessage("error", (m) => (errPaused = m));
gmRoom.send("bet", { vote: "ADOPT", amount: 1 });
await sleep(300);
check("mise refusée pendant la pause", !!errPaused && gmRoom.state.betsIn === 0, errPaused ?? "");
gmRoom.send("resume");
await sleep(300);
check("reprise : la partie repart", gmRoom.state.toJSON().paused === false);

const before = Object.keys(gmRoom.state.toJSON().players).length;
const aBot = Object.entries(gmRoom.state.toJSON().players).find(([, p]) => p.avatar === "🤖")[0];
gmRoom.send("kick", aBot);
await sleep(400);
check(
  "exclusion : le joueur visé disparaît",
  Object.keys(gmRoom.state.toJSON().players).length === before - 1 &&
    !gmRoom.state.toJSON().players[aBot]
);
await gmRoom.leave();

console.log(failures === 0 ? "\n🎉 M3 smoke test : tout passe" : `\n💥 ${failures} échec(s)`);
process.exit(failures === 0 ? 0 : 1);
