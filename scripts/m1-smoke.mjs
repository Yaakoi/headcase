// Smoke test M1 — lobby (à lancer dans le conteneur dev) :
//   docker compose exec headcase node scripts/m1-smoke.mjs
// Vérifie : création de salon (code 4 lettres), rejoindre par code, code invalide
// rejeté, start refusé (non-hôte / pas assez de joueurs), start hôte OK,
// salon verrouillé après lancement, promotion d'hôte quand l'hôte part.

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

const host = new Client(WS_URL);

// 1. L'hôte crée un salon → code à 4 lettres (alphabet sans I/O).
const hostRoom = await host.create("headcase", { name: "Hôte" });
const code = hostRoom.roomId;
check("création de salon, code 4 lettres sans I/O", /^[A-HJ-NP-Z]{4}$/.test(code), code);

// 2. Un mauvais code est rejeté.
try {
  await new Client(WS_URL).joinById("ZZZZ", { name: "Perdu" });
  check("code invalide rejeté", false, "ZZZZ a été accepté ?!");
} catch {
  check("code invalide rejeté", true);
}

// 3. Trois joueurs rejoignent par code.
const joiners = [];
for (const name of ["Ana", "Bob", "Chloé"]) {
  joiners.push(await new Client(WS_URL).joinById(code, { name }));
}
await sleep(300);
let state = hostRoom.state.toJSON();
check("4 joueurs dans le salon", Object.keys(state.players).length === 4);
check(
  "l'hôte est le premier arrivé",
  state.players[hostRoom.sessionId]?.isHost === true
);

// 3b. Config : défauts D-007, hôte peut modifier, non-hôte rejeté, valeurs clampées.
let cfg = hostRoom.state.toJSON().config;
check(
  "config par défaut (12 / 8 / NOMINATIVE / effets visibles / 75s)",
  cfg.influence === 12 && cfg.situationCount === 8 && cfg.revealMode === "NOMINATIVE" &&
    cfg.showEffects === true && cfg.debateSeconds === 75,
  JSON.stringify(cfg)
);
hostRoom.send("config", { situationCount: 6, revealMode: "TOTALS", showEffects: false, debateSeconds: 1000 });
await sleep(300);
cfg = hostRoom.state.toJSON().config;
check(
  "l'hôte modifie la config (+ clamp debateSeconds 1000→600)",
  cfg.situationCount === 6 && cfg.revealMode === "TOTALS" && cfg.showEffects === false && cfg.debateSeconds === 600,
  JSON.stringify(cfg)
);
hostRoom.send("config", { revealMode: "N_IMPORTE_QUOI" });
await sleep(300);
check("revealMode invalide ignoré", hostRoom.state.toJSON().config.revealMode === "TOTALS");
let errCfg = null;
joiners[1].onMessage("error", (m) => (errCfg = m));
joiners[1].send("config", { influence: 99 });
await sleep(300);
check(
  "config refusée pour un non-hôte",
  hostRoom.state.toJSON().config.influence === 12 && !!errCfg,
  errCfg ?? ""
);

// 4. Un non-hôte ne peut pas lancer.
let errNonHost = null;
joiners[0].onMessage("error", (m) => (errNonHost = m));
joiners[0].send("start");
await sleep(300);
check("start refusé pour un non-hôte", hostRoom.state.phase === "LOBBY" && !!errNonHost, errNonHost ?? "");

// 5. L'hôte lance → sas BRIEF (missions), salon verrouillé.
hostRoom.send("start");
await sleep(300);
check("start hôte → phase BRIEF (sas mission)", hostRoom.state.phase === "BRIEF");
try {
  await new Client(WS_URL).joinById(code, { name: "Retardataire" });
  check("salon verrouillé après lancement", false, "un retardataire est entré");
} catch {
  check("salon verrouillé après lancement", true);
}

// 6. Promotion d'hôte : l'hôte part, le plus ancien restant prend la couronne.
await hostRoom.leave();
await sleep(300);
state = joiners[0].state.toJSON();
check(
  "promotion d'hôte après départ",
  state.players[joiners[0].sessionId]?.isHost === true,
  `nouvel hôte : ${state.players[joiners[0].sessionId]?.name}`
);

// 7. Cas limite : start avec moins de 4 joueurs refusé (nouveau salon).
const soloHost = new Client(WS_URL);
const soloRoom = await soloHost.create("headcase", { name: "Solo" });
let errSolo = null;
soloRoom.onMessage("error", (m) => (errSolo = m));
soloRoom.send("start");
await sleep(300);
check("start refusé à moins de 4 joueurs", soloRoom.state.phase === "LOBBY" && !!errSolo, errSolo ?? "");

// 8. D-007 : l'influence par défaut passe à 14 à partir de 7 joueurs (si non modifiée).
const extras = [];
for (let i = 0; i < 6; i++) {
  extras.push(await new Client(WS_URL).joinById(soloRoom.roomId, { name: `Extra${i}` }));
}
await sleep(300);
check("influence auto 12→14 à 7 joueurs (D-007)", soloRoom.state.toJSON().config.influence === 14);
await extras[0].leave();
await sleep(300);
check("influence auto 14→12 en repassant à 6 joueurs", soloRoom.state.toJSON().config.influence === 12);

for (const e of extras.slice(1)) await e.leave();
await soloRoom.leave();

for (const j of joiners) await j.leave();
console.log(failures === 0 ? "\n🎉 M1 smoke test : tout passe" : `\n💥 ${failures} échec(s)`);
process.exit(failures === 0 ? 0 : 1);
