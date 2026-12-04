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
 * LE CYCLE DES AVIS (demande de l'éditeur) : approuvé / retiré
 * (reste dans le back-office, hors du site — remis en ligne à tout
 * moment) — la suppression est DÉFINITIVE (l'avis quitte le classeur
 * entièrement). La lecture MIGRE l'ancien format au passage : les
 * anciens « rejete » deviennent « desapprouve » (le statut RETIRÉ),
 * les anciens « supprime » (corbeille d'avant) disparaissent
 * définitivement — purgés du classeur dès la première écriture.
 *
 * LES TÉMOIGNAGES PAR DÉFAUT VIVENT DANS LE CLASSEUR (demande de
 * l'éditeur, volet 55 : « tout ce qui est avis clients qui
 * s'affiche sur le site doit être dans le back-office, je dois
 * pouvoir le manipuler ») : à la PREMIÈRE lecture, les six avis
 * d'exemple sont intégrés au classeur (marqueur `defautsIntegres`)
 * et y vivent comme n'importe quel avis — retirables, supprimables
 * depuis le back-office, sans jamais revenir une fois supprimés.
 * La note moyenne et le compteur du site suivent alors les avis
 * RÉELLEMENT publiés — en temps réel.
 */

import { enregistrerFichier, lireFichier, isStorageConfigured } from "@/lib/documents/github";
import type { AvisClient, ClasseurAvis, ResumeAvis } from "./types";
import { AVIS_DEFAUT, resumeParDefaut } from "./defauts";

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
  if (!tampon) {
    /* Classeur inexistant : les TÉMOIGNAGES PAR DÉFAUT le créent —
     * ils vivent dès lors dans le back-office comme n'importe quel
     * avis (l'écriture part en arrière-plan, sans bloquer la
     * lecture ; les erreurs sont silencieuses : la mémoire tient
     * déjà la vérité). */
    const premiers = AVIS_DEFAUT.map((a) => ({ ...a }));
    globale.__memoireAvis = { donnees: premiers, instant: Date.now() };
    void sauvegarderAvis(premiers).catch(() => undefined);
    return premiers;
  }
  try {
    const classeur = JSON.parse(tampon.toString("utf8")) as ClasseurAvis;
    const bruts = Array.isArray(classeur.avis) ? classeur.avis : [];
    const { propres, change } = migrer(bruts);
    /* L'INTÉGRATION DES TÉMOIGNAGES PAR DÉFAUT — une seule fois
     * (marqueur du classeur). Idempotente par identifiant : un
     * défaut déjà présent n'est jamais dupliqué ; une fois le
     * marqueur posé, des défauts supprimés ne REVIENNENT jamais. */
    let avis = propres;
    let integrales = false;
    if (classeur.defautsIntegres !== true) {
      const presents = new Set(propres.map((a) => a.id));
      avis = [...propres, ...AVIS_DEFAUT.filter((d) => !presents.has(d.id)).map((d) => ({ ...d }))];
      integrales = true;
    }
    globale.__memoireAvis = { donnees: avis, instant: Date.now() };
    if (change || integrales) {
      /* le classeur enregistre l'intégration (ou la migration) au
       * plus tôt — sans bloquer la lecture. */
      void sauvegarderAvis(avis).catch(() => undefined);
    }
    return avis;
  } catch {
    return [];
  }
}

/** Sauvegarde les avis (mémoire rafraîchie immédiatement) — le
 * marqueur `defautsIntegres` reste posé : les témoignages par
 * défaut, une fois intégrés (puis éventuellement supprimés), ne
 * reviennent JAMAIS. */
export async function sauvegarderAvis(avis: AvisClient[]): Promise<void> {
  globale.__memoireAvis = { donnees: avis, instant: Date.now() };
  await enregistrerFichier(
    CHEMIN_AVIS,
    Buffer.from(JSON.stringify({ avis, defautsIntegres: true }, null, 2), "utf8").toString("base64"),
    `avis : mise à jour (${avis.length} avis)`,
  );
}

/** Le résumé PUBLIC servi au site : note moyenne, total et avis
 * RÉELLEMENT publiés — SANS les adresses e-mail (jamais publiées :
 * elles ne servent qu'à recontacter le client depuis le back-office).
 *
 * EN TEMPS RÉEL (demande de l'éditeur, volet 55) : les témoignages
 * par défaut vivant désormais dans le classeur, la moyenne et le
 * compteur portent sur les avis publiés SEULEMENT — chaque retrait
 * ou approbation dans le back-office se voit sur le site À
 * L'INSTANT. Si le stockage n'est pas configuré (installation sans
 * jeton GitHub), le repli d'urgence sert les six témoignages par
 * défaut : le site public n'affiche jamais une preuve sociale
 * vide. */
export async function resumePublic(): Promise<ResumeAvis> {
  if (!isStorageConfigured()) return resumeParDefaut();
  const tous = await lireAvis();
  const publies = tous
    .filter((a) => a.statut === "publie")
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(({ email: _email, ...sansEmail }) => sansEmail);
  const moyenne =
    publies.length > 0
      ? Math.round((publies.reduce((s, a) => s + a.note, 0) / publies.length) * 10) / 10
      : null;
  return { ok: true, moyenne, total: publies.length, avis: publies };
}
