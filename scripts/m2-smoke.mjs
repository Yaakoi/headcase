// Smoke test M2 — boucle de jeu (à lancer dans le conteneur dev) :
//   docker compose exec headcase node scripts/m2-smoke.mjs
// Joue une partie complète à 4 joueurs (2 Situations, débat 15s) et vérifie :
// machine à états VOTE→REVEAL→…→END, mises secrètes (pas dans le state),
// validation des mises, résolution majoritaire + égalité=refus, consommation des
// jetons, maj des facettes bornées, reveal NOMINATIVE puis mode TOTALS.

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

/** Attend que `fn()` soit vrai (poll 200ms, timeout en s). */
async function waitFor(fn, timeoutS, what) {
  const deadline = Date.now() + timeoutS * 1000;
  while (Date.now() < deadline) {
    if (fn()) return true;
    await sleep(200);
  }
  console.log(`⏰ timeout en attendant : ${what}`);
  return false;
}

// --- Setup : 4 joueurs, config courte ----------------------------------------
const host = new Client(WS_URL);
const hostRoom = await host.create("headcase", { name: "Hôte" });
const rooms = [hostRoom];
const influences = new Map(); // sessionId -> dernière réserve reçue en privé
hostRoom.onMessage("influence", (n) => influences.set(hostRoom.sessionId, n));
for (const name of ["Ana", "Bob", "Chloé"]) {
  const r = await new Client(WS_URL).joinById(hostRoom.roomId, { name });
  r.onMessage("influence", (n) => influences.set(r.sessionId, n));
  r.onMessage("error", () => {});
  rooms.push(r);
}
await sleep(300);

// Miser avant le lancement (LOBBY) = refusé.
let errEarly = null;
hostRoom.onMessage("error", (m) => (errEarly = m));
hostRoom.send("bet", { vote: "ADOPT", amount: 3 });
await sleep(300);
check("mise refusée hors partie (LOBBY)", !!errEarly, errEarly ?? "");

hostRoom.send("config", { situationCount: 2, debateSeconds: 15 });
await sleep(300);
hostRoom.send("start");
await waitFor(() => hostRoom.state.phase === "BRIEF", 5, "sas BRIEF");
for (const r of rooms) r.send("ready"); // chaque Voix confirme sa mission
await waitFor(() => hostRoom.state.phase === "VOTE", 5, "phase VOTE");

// --- Situation 1 : tour combiné débat+vote (D-023) -----------------------------
let st = hostRoom.state.toJSON();
check("start → phase VOTE, situation 1", st.phase === "VOTE" && st.situationIndex === 0);
check("scénario Kevin chargé", st.hostName.includes("Kevin"), st.hostName);
check("4 facettes à 5", st.facettes.length === 4 && st.facettes.every((f) => f.value === 5));
check(
  "effets visibles (config par défaut)",
  st.situation.title.length > 0 && st.situation.ifAdopted.length > 0,
  st.situation.title
);
check("timer du tour armé", st.phaseEndsAt > Date.now() && st.phaseEndsAt <= Date.now() + 16000);
check("réserves envoyées en privé (12 chacun)", [...influences.values()].every((n) => n === 12) && influences.size === 4);

// Mise invalide : plus que la réserve.
let errBig = null;
hostRoom.onMessage("error", (m) => (errBig = m));
hostRoom.send("bet", { vote: "ADOPT", amount: 99 });
await sleep(300);
check("mise > réserve refusée", !!errBig && hostRoom.state.betsIn === 0, errBig ?? "");

// Mises : Hôte 5 ADOPT, Ana 2 ADOPT, Bob 4 REJECT, Chloé abstention → adopté 7 vs 4.
const situ1 = hostRoom.state.toJSON().situation;
hostRoom.send("bet", { vote: "ADOPT", amount: 5 });
rooms[1].send("bet", { vote: "ADOPT", amount: 2 });
rooms[2].send("bet", { vote: "REJECT", amount: 4 });
await sleep(300);
check("le state ne contient jamais les mises avant reveal", !JSON.stringify(hostRoom.state.toJSON()).includes('"amount":5'));
check("betsIn compte les mises sans les montants", hostRoom.state.betsIn === 3);
check(
  "hasVoted public sur les votants (sans révéler le montant)",
  ["Hôte", "Ana", "Bob"].every((n) =>
    Object.values(hostRoom.state.toJSON().players).some((p) => p.name === n && p.hasVoted)
  )
);

// Double mise refusée.
let errDouble = null;
hostRoom.send("bet", { vote: "REJECT", amount: 1 });
await sleep(300);
check("double mise refusée", hostRoom.state.betsIn === 3);
rooms[3].send("bet", { amount: 0 }); // abstention → tout le monde a misé → résolution immédiate

// --- Situation 1 : REVEAL --------------------------------------------------------
await waitFor(() => hostRoom.state.phase === "REVEAL", 5, "phase REVEAL");
st = hostRoom.state.toJSON();
check("résolution anticipée quand toutes les mises sont là", st.phase === "REVEAL");
check("adopté (7 vs 4)", st.reveal.outcome === "ADOPTED" && st.reveal.adoptTotal === 7 && st.reveal.rejectTotal === 4);
check("reveal NOMINATIVE : 4 entrées nominatives", st.reveal.entries.length === 4);
const abst = st.reveal.entries.find((e) => e.amount === 0);
check("l'abstention apparaît comme telle", abst && abst.vote === "");
// Facettes : effets « si adopté » de la situation 1 appliqués, bornés 0-10.
const expected = new Map(st.facettes.map((f) => [f.id, 5]));
for (const e of situ1.ifAdopted) {
  expected.set(e.facette, Math.max(0, Math.min(10, expected.get(e.facette) + e.delta)));
}
check(
  "facettes mises à jour selon les effets adoptés",
  st.facettes.every((f) => f.value === expected.get(f.id)),
  st.facettes.map((f) => `${f.id}:${f.value}`).join(" ")
);
await sleep(400); // laisse arriver les messages privés d'influence
check(
  "jetons consommés dans les deux camps (7,10,8,12)",
  [...influences.values()].sort((a, b) => a - b).join(",") === "7,8,10,12",
  [...influences.values()].join(",")
);

// --- Situation 2 : égalité → refusé ----------------------------------------------
await waitFor(() => hostRoom.state.phase === "VOTE" && hostRoom.state.situationIndex === 1, 20, "situation 2");
check("REVEAL → tour suivant (situation 2)", hostRoom.state.situationIndex === 1);
check("hasVoted remis à zéro au nouveau tour", Object.values(hostRoom.state.toJSON().players).every((p) => !p.hasVoted));
hostRoom.send("bet", { vote: "ADOPT", amount: 3 });
rooms[1].send("bet", { vote: "REJECT", amount: 3 });
rooms[2].send("bet", { amount: 0 });
rooms[3].send("bet", { amount: 0 });
await waitFor(() => hostRoom.state.phase === "REVEAL", 5, "phase REVEAL (2)");
st = hostRoom.state.toJSON();
check("égalité (3 vs 3) → refusé (§4.2)", st.reveal.outcome === "REJECTED" && st.reveal.adoptTotal === 3);

// --- END --------------------------------------------------------------------------
await waitFor(() => hostRoom.state.phase === "END", 15, "phase END");
check("2 situations jouées → END", hostRoom.state.phase === "END");

for (const r of rooms) await r.leave();

// --- Mode TOTALS : pas de noms dans le reveal ---------------------------------------
const h2 = new Client(WS_URL);
const room2 = await h2.create("headcase", { name: "H2" });
room2.onMessage("influence", () => {});
const others = [];
for (const n of ["X", "Y", "Z"]) {
  const o = await new Client(WS_URL).joinById(room2.roomId, { name: n });
  o.onMessage("influence", () => {});
  others.push(o);
}
await sleep(300);
room2.send("config", { situationCount: 1, debateSeconds: 15, revealMode: "TOTALS" });
await sleep(200);
room2.send("start");
await waitFor(() => room2.state.phase === "BRIEF", 5, "BRIEF (TOTALS)");
for (const r of [room2, ...others]) r.send("ready");
await waitFor(() => room2.state.phase === "VOTE", 25, "VOTE (TOTALS)");
room2.send("bet", { vote: "ADOPT", amount: 2 });
for (const o of others) o.send("bet", { amount: 0 });
await waitFor(() => room2.state.phase === "REVEAL", 5, "REVEAL (TOTALS)");
st = room2.state.toJSON();
check(
  "mode TOTALS : totaux visibles, aucune entrée nominative",
  st.reveal.adoptTotal === 2 && st.reveal.entries.length === 0,
  JSON.stringify(st.reveal)
);
await waitFor(() => room2.state.phase === "END", 15, "END (TOTALS)");
check("partie 1 situation → END", room2.state.phase === "END");
await room2.leave();
for (const o of others) await o.leave();

console.log(failures === 0 ? "\n🎉 M2 smoke test : tout passe" : `\n💥 ${failures} échec(s)`);
process.exit(failures === 0 ? 0 : 1);
