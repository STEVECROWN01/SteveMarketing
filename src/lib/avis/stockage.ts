/**
 * STOCKAGE DES AVIS — mémoire serveur courte + dépôt GitHub privé.
 * Même architecture que prospects / clients : les lectures répétées
 * (hero, section témoignages, back-office) partent de la MÉMOIRE du
 * processus, les écritures rafraîchissent la mémoire immédiatement.
 *
 * CORRECTIF D'ARCHITECTURE (partage de la mémoire) : dans le build
 * de production, chaque route API peut embarquer sa PROPRE instance
 * du module (autant de mémoires indépendantes) — un avis déposé
 * publiquement pouvait rester invisible du back-office plus d'une
 * minute. La mémoire vit désormais sur GLOBALTHIS : une SEULE
 * instance partagée par tout le processus — dépôt public, badge du
 * panneau et liste du back-office lisent la MÊME source, l'avis
 * déposé apparaît à l'instant même.
 *
 * LE CYCLE DES AVIS (demande de l'éditeur) : approuvé / désapprouvé
 * (reste dans le back-office, hors du site) — la suppression est
 * DÉFINITIVE (l'avis quitte le classeur entièrement). La lecture
 * MIGRE l'ancien format au passage : les anciens « rejete »
 * deviennent « desapprouve », les anciens « supprime » (corbeille
 * d'avant) disparaissent définitivement — purgés du classeur dès la
 * première écriture.
 */

import { enregistrerFichier, lireFichier, isStorageConfigured } from "@/lib/documents/github";
import type { AvisClient, ClasseurAvis, ResumeAvis } from "./types";
import { avecDefauts } from "./defauts";

const CHEMIN_AVIS = "avis/avis.json";
const TTL_MEMOIRE_MS = 60_000;

/** La mémoire des avis, partagée par TOUT le processus (globalThis). */
type MemoireAvis = { donnees: AvisClient[]; instant: number };

const globale = globalThis as unknown as { __memoireAvis?: MemoireAvis };

function expire(inst: number): boolean {
  return Date.now() - inst > TTL_MEMOIRE_MS;
}

/** MIGRE une liste lue depuis le stockage vers le cycle actuel :
 * « rejete » (l'ancien retrait) devient « desapprouve » ; les
 * « supprime » (l'ancienne corbeille) DISPARAISSENT — la
 * suppression est définitive, le back-office ne garde plus de
 * corbeille. (Les comparaisons se font sur la chaîne brute : le
 * JSON stocké peut porter les ANCIENS statuts.) */
function migrer(avis: AvisClient[]): { propres: AvisClient[]; change: boolean } {
  let change = false;
  const propres: AvisClient[] = [];
  for (const a of avis) {
    const statut = a.statut as string;
    if (statut === "supprime") {
      /* ancienne corbeille : la suppression devient réellement
       * définitive — l'avis ne revient plus nulle part. */
      change = true;
      continue;
    }
    if (statut === "rejete") {
      propres.push({ ...a, statut: "desapprouve" });
      change = true;
      continue;
    }
    propres.push(a);
  }
  return { propres, change };
}

/** Lit tous les avis (mémoire d'abord). */
export async function lireAvis(force = false): Promise<AvisClient[]> {
  const memoire = globale.__memoireAvis;
  if (!force && memoire && !expire(memoire.instant)) {
    return memoire.donnees;
  }
  if (!isStorageConfigured()) return [];
  const tampon = await lireFichier(CHEMIN_AVIS).catch(() => null);
  if (!tampon) return [];
  try {
    const classeur = JSON.parse(tampon.toString("utf8")) as ClasseurAvis;
    const bruts = Array.isArray(classeur.avis) ? classeur.avis : [];
    const { propres, change } = migrer(bruts);
    globale.__memoireAvis = { donnees: propres, instant: Date.now() };
    if (change) {
      /* l'ancien format disparaît du dépôt au plus tôt (sans bloquer
       * la lecture — les erreurs d'écriture sont silencieuses). */
      void sauvegarderAvis(propres).catch(() => undefined);
    }
    return propres;
  } catch {
    return [];
  }
}

/** Sauvegarde les avis (mémoire rafraîchie immédiatement). */
export async function sauvegarderAvis(avis: AvisClient[]): Promise<void> {
  globale.__memoireAvis = { donnees: avis, instant: Date.now() };
  await enregistrerFichier(
    CHEMIN_AVIS,
    Buffer.from(JSON.stringify({ avis }, null, 2), "utf8").toString("base64"),
    `avis : mise à jour (${avis.length} avis)`,
  );
}

/** Le résumé PUBLIC servi au site : note moyenne, total et avis
 * affichés — SANS les adresses e-mail (jamais publiées : elles ne
 * servent qu'à recontacter le client depuis le back-office).
 *
 * LES AVIS PAR DÉFAUT (demande de l'éditeur) : tant que les avis
 * PUBLIÉS sont moins de six, la liste affichée est COMPLÉTÉE par
 * les témoignages d'exemple — le premier avis réel remplace le
 * premier témoignage d'exemple, et ainsi de suite. La moyenne et le
 * total portent sur l'ensemble AFFICHÉ (réels + exemples
 * restants) : hero et section témoignages lisent la MÊME note, le
 * MÊME nombre — tout est synchronisé. */
export async function resumePublic(): Promise<ResumeAvis> {
  const tous = await lireAvis();
  const publies = tous
    .filter((a) => a.statut === "publie")
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(({ email: _email, ...sansEmail }) => sansEmail);
  const affiches = avecDefauts(publies);
  const moyenne =
    affiches.length > 0
      ? Math.round((affiches.reduce((s, a) => s + a.note, 0) / affiches.length) * 10) / 10
      : null;
  return { ok: true, moyenne, total: affiches.length, avis: affiches };
}
