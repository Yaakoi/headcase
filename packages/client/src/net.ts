// Connexion Colyseus (client), alignée colyseus.js 0.15 (même major que le serveur).
// Créer un salon (create), rejoindre par code (joinById — le code EST le roomId),
// et se reconnecter après un refresh (reconnect + session mémorisée).

import { Client, type Room } from "colyseus.js";

// Par défaut, le serveur tourne sur la même machine que la page (localhost en dev,
// IP du réseau local si on héberge chez soi) — surchargeable via VITE_WS_URL.
const WS_URL =
  import.meta.env.VITE_WS_URL ?? `ws://${window.location.hostname}:2567`;

export const client = new Client(WS_URL);

const STORAGE_KEY = "headcase-session";

/** Crée un nouveau salon ; le serveur génère le code à 4 lettres (= roomId). */
export async function createRoom(name: string): Promise<Room> {
  return remember(await client.create("headcase", { name }));
}

/** Rejoint un salon existant par son code à 4 lettres. */
export async function joinRoomByCode(code: string, name: string): Promise<Room> {
  return remember(await client.joinById(code.trim().toUpperCase(), { name }));
}

/** Tente de reprendre la session mémorisée (après un refresh). null si rien à reprendre. */
export async function tryResumeSession(): Promise<Room | null> {
  const token = sessionStorage.getItem(STORAGE_KEY);
  if (!token) return null;
  try {
    return remember(await client.reconnect(token));
  } catch {
    forgetSession();
    return null;
  }
}

export function forgetSession() {
  sessionStorage.removeItem(STORAGE_KEY);
}

function remember(room: Room): Room {
  // Le reconnectionToken change à chaque (re)connexion — toujours mémoriser le dernier.
  sessionStorage.setItem(STORAGE_KEY, room.reconnectionToken);
  return room;
}
