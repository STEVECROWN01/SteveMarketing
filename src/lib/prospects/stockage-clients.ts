/**
 * STOCKAGE DES CLIENTS — espace « Clients » du back-office.
 *
 * Les clients (prospects SIGNÉS devenus clients, ou clients ajoutés
 * à la main) vivent dans clients/clients.json du dépôt GitHub privé
 * de stockage — même source de vérité que les prospects et les
 * documents. Une MÉMOIRE SERVEUR courte (TTL) rend les lectures
 * instantanées à l'ouverture de l'espace : l'aller-retour GitHub ne
 * se paye qu'une fois, jamais à chaque affichage.
 */

import { enregistrerFichier, lireFichier } from "@/lib/documents/github";
import type { ClientEnregistre, ClasseurClients } from "./types";

const CHEMIN_CLIENTS = "clients/clients.json";
const TTL_MEMOIRE_MS = 25_000;

let memoireClients: { donnees: ClientEnregistre[]; instant: number } | null = null;

function expire(inst: number): boolean {
  return Date.now() - inst > TTL_MEMOIRE_MS;
}

/* File d'écritures : une seule écriture GitHub à la fois sur le
 * fichier (l'API Contents rejette les commits concurrents sur un
 * même chemin — conflit de SHA). */
let chaineEcriture: Promise<unknown> = Promise.resolve();
export function enfileEcriture<T>(tache: () => Promise<T>): Promise<T> {
  const exec = chaineEcriture.then(tache, tache);
  chaineEcriture = exec.catch(() => undefined);
  return exec;
}

/** Lit les clients enregistrés (mémoire d'abord, GitHub ensuite). */
export async function lireClients(force = false): Promise<ClientEnregistre[]> {
  if (!force && memoireClients && !expire(memoireClients.instant)) {
    return memoireClients.donnees;
  }
  const tampon = await lireFichier(CHEMIN_CLIENTS).catch(() => null);
  if (!tampon) return [];
  try {
    const classeur = JSON.parse(tampon.toString("utf8")) as ClasseurClients;
    const clients = Array.isArray(classeur.clients) ? classeur.clients : [];
    memoireClients = { donnees: clients, instant: Date.now() };
    return clients;
  } catch {
    return [];
  }
}

/** Sauvegarde les clients (mémoire rafraîchie immédiatement). */
export async function sauvegarderClients(clients: ClientEnregistre[]): Promise<void> {
  memoireClients = { donnees: clients, instant: Date.now() };
  await enregistrerFichier(
    CHEMIN_CLIENTS,
    Buffer.from(JSON.stringify({ clients }, null, 2), "utf8").toString("base64"),
    `clients : mise à jour (${clients.length} client${clients.length > 1 ? "s" : ""})`,
  );
}
