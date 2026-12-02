/**
 * STOCKAGE DES AVIS — mémoire serveur courte + dépôt GitHub privé.
 *
 * Même architecture que prospects / clients : les lectures répétées
 * (hero, section témoignages, back-office) partent de la MÉMOIRE du
 * processus, les écritures rafraîchissent la mémoire immédiatement.
 *
 * MÉMOIRE PARTAGÉE PAR TOUT LE PROCESSUS (globalThis) : dans le build
 * de production, chaque route API embarque sa PROPRE instance du
 * module (bundles séparés) — une simple variable module-level donnait
 * donc AUTANT de mémoires indépendantes : un avis déposé par la page
 * publique (/api/avis) n'était pas vu par le back-office
 * (/api/admin/avis) avant l'expiration du TTL + la propagation
 * GitHub (jusqu'à plus d'une minute). La clé vit désormais sur
 * globalThis : le dépôt public, le badge « Avis clients » du panneau
 * (temps réel, demande de l'éditeur) et la liste du back-office
 * lisent la MÊME mémoire — l'avis déposé apparaît à l'instant même.
 */

import { enregistrerFichier, lireFichier, isStorageConfigured } from "@/lib/documents/github";
import type { AvisClient, ClasseurAvis, ResumeAvis } from "./types";

const CHEMIN_AVIS = "avis/avis.json";
const TTL_MEMOIRE_MS = 60_000;

type MemoireAvis = { donnees: AvisClient[]; instant: number };

/* La mémoire globale du processus — partagée entre toutes les
 * instances du module (une par route du build de production). */
const globe = globalThis as typeof globalThis & { __steveMemoireAvis?: MemoireAvis };

function lireMemoire(): MemoireAvis | null {
  return globe.__steveMemoireAvis ?? null;
}

function ecrireMemoire(memoire: MemoireAvis): void {
  globe.__steveMemoireAvis = memoire;
}

function expire(inst: number): boolean {
  return Date.now() - inst > TTL_MEMOIRE_MS;
}

/** Lit tous les avis (mémoire d'abord). */
export async function lireAvis(force = false): Promise<AvisClient[]> {
  const memoire = lireMemoire();
  if (!force && memoire && !expire(memoire.instant)) {
    return memoire.donnees;
  }
  if (!isStorageConfigured()) return [];
  const tampon = await lireFichier(CHEMIN_AVIS).catch(() => null);
  if (!tampon) return [];
  try {
    const classeur = JSON.parse(tampon.toString("utf8")) as ClasseurAvis;
    const avis = Array.isArray(classeur.avis) ? classeur.avis : [];
    ecrireMemoire({ donnees: avis, instant: Date.now() });
    return avis;
  } catch {
    return [];
  }
}

/** Sauvegarde les avis (mémoire rafraîchie immédiatement). */
export async function sauvegarderAvis(avis: AvisClient[]): Promise<void> {
  ecrireMemoire({ donnees: avis, instant: Date.now() });
  await enregistrerFichier(
    CHEMIN_AVIS,
    Buffer.from(JSON.stringify({ avis }, null, 2), "utf8").toString("base64"),
    `avis : mise à jour (${avis.length} avis)`,
  );
}

/** Le résumé PUBLIC servi au site : note moyenne, total et avis
 * publiés — le lien d'avis Google (GOOGLE_AVIS_URL) s'il est défini. */
export async function resumePublic(): Promise<ResumeAvis> {
  const tous = await lireAvis();
  const publies = tous
    .filter((a) => a.statut === "publie")
    .sort((a, b) => b.date.localeCompare(a.date));
  const moyenne =
    publies.length > 0
      ? Math.round((publies.reduce((s, a) => s + a.note, 0) / publies.length) * 10) / 10
      : null;
  const lienGoogle = process.env.GOOGLE_AVIS_URL?.trim() || undefined;
  return { ok: true, moyenne, total: publies.length, avis: publies, lienGoogle };
}
