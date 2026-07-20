// Bootstrap serveur Headcase.
// ⚠️ À CONFIRMER À L'INSTALL : le câblage exact du transport varie entre
// Colyseus 0.15 (ce qu'on cible) et 0.16. Si `npm create colyseus-app` est
// utilisé, il génère ce bootstrap pour nous. Ici : forme explicite 0.15.

import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { HeadcaseRoom } from "./rooms/HeadcaseRoom";

const port = Number(process.env.PORT ?? 2567);

const gameServer = new Server({
  transport: new WebSocketTransport(),
});

gameServer.define("headcase", HeadcaseRoom);

gameServer.listen(port);
console.log(`Headcase server → ws://localhost:${port}`);
