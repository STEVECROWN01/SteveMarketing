/**
 * LES CAPTURES AUTOMATIQUES « EN DIRECT » — LA RECAPTURE SERVEUR
 * (volet 60, demande de l'éditeur : « sur un de mes projets
 * réalisés, j'ai récemment effectué des modifications sur le site.
 * Mais quand je viens sur mon portfolio… ça garde la version
 * ancienne. Ça ne s'est pas actualisé. Ça doit être automatisé en
 * temps réel »).
 *
 * Un SEUL service partagé par les routes API :
 * - `projetCapturable(id)` : résout l'URL RÉELLE d'un projet — un
 *   projet ADMIN PUBLIÉ (son url) ou une réalisation STATIQUE du
 *   site (PROJECTS de lib/site.ts) encore visible (non supprimée,
 *   non convertie en brouillon) ; null sinon (inconnu, brouillon,
 *   masqué : jamais rafraîchi) ;
 * - `rafraichirCaptureLive(id, url)` : RECAPTURE le site en ligne
 *   dans Chromium (même moteur que la capture manuelle du
 *   back-office, lib/documents/pdf.ts — vues ordinateur 1280 × 800
 *   et mobile 390 × 844) et enregistre le résultat dans
 *   portfolio-site/captures-live.json — UNIQUEMENT si la dernière
 *   prise dépasse le TTL (une recapture par heure et par projet) et
 *   si aucune capture n'est déjà en cours sur cette instance
 *   (verrou mémoire) : les erreurs sont SILENCIEUSES (la capture
 *   actuelle reste affichée — jamais de page cassée).
 */

import { capturerMockupsLive } from "@/lib/documents/pdf";
import { PROJECTS } from "@/lib/site";
import { lireProjet, lireSupprimesSite, lireCapturesLive, enregistrerCaptureLive, isStorageConfigured } from "./stockage";
import type { CaptureLive } from "./stockage";

/** UNE RECAPTURE PAR HEURE ET PAR PROJET : la page de présentation
 * déclenche la recapture à la volée (après sa réponse — after()),
 * le sondage de 20 s y voit la nouvelle capture dans la minute ;
 * le TTL protège à la fois GitHub et Chromium des visites répétées. */
export const TTL_CAPTURES_LIVE_MS = 60 * 60 * 1000;

/* VERROU MÉMOIRE (par instance de serveur) : les captures en cours —
 * évite de lancer deux Chromium pour le même projet quand plusieurs
 * visiteurs ouvrent la même page. */
const verrousGlobaux = globalThis as unknown as { __capturesLiveEnCours?: Set<string> };
const enCours: Set<string> = (verrousGlobaux.__capturesLiveEnCours ??= new Set<string>());

/* OBSERVABILITÉ DE LA RECAPTURE (par instance) : la route /live
 * expose l'état de la DERNIÈRE tentative de chaque projet (en
 * cours, instant de départ, erreur éventuelle) — sans cela, un
 * échec silencieux côté serveur est indétectable depuis le site
 * (l'instant resterait null sans explication). */
export type EtatRecapture = {
  enCours: boolean;
  /** Instant de départ de la dernière tentative (epoch ms). */
  derniereTentative: number | null;
  /** Message de la dernière erreur (null si réussie ou jamais lancée). */
  derniereErreur: string | null;
};
const etatsGlobaux = globalThis as unknown as { __etatsRecapture?: Record<string, EtatRecapture> };
const etats: Record<string, EtatRecapture> = (etatsGlobaux.__etatsRecapture ??= {});

/** L'état de la dernière tentative de recapture d'un projet. */
export function lireEtatRecapture(id: string): EtatRecapture {
  return etats[id] ?? { enCours: false, derniereTentative: null, derniereErreur: null };
}

/** L'URL réelle du projet `id`, ou null (inconnu / brouillon /
 * réalisation statique supprimée ou dépubliée : jamais rafraîchie). */
export async function projetCapturable(id: string): Promise<{ url: string } | null> {
  if (!id || !isStorageConfigured()) return null;
  /* 1. Un projet ADMIN existe : seul un projet PUBLIÉ est
   *    rafraîchissable (un brouillon n'est jamais exposé, et une
   *    réalisation statique convertie en brouillon est masquée). */
  const admin = await lireProjet(id).catch(() => null);
  if (admin) {
    if (admin.statut === "publie" && admin.url && /^https?:\/\/.+\..+/i.test(admin.url.trim())) {
      return { url: admin.url.trim() };
    }
    return null;
  }
  /* 2. Une réalisation STATIQUE du site, si elle n'est pas
   *     supprimée définitivement. */
  const statique = (PROJECTS as unknown as { id?: string; url?: string }[]).find((p) => p.id === id);
  if (!statique || !statique.url) return null;
  const masques = await lireSupprimesSite().catch(() => [] as string[]);
  if (masques.includes(id)) return null;
  return { url: statique.url };
}

/** Recapture le site réel du projet et enregistre le résultat —
 * silencieux : fraîche (TTL), déjà en cours ou en échec → la
 * capture actuelle reste simplement affichée. Retourne la capture
 * (existante ou nouvelle), ou null. */
export async function rafraichirCaptureLive(id: string, url: string): Promise<CaptureLive | null> {
  if (!isStorageConfigured()) return null;
  if (enCours.has(id)) return null;
  enCours.add(id);
  const tentative = Date.now();
  etats[id] = { enCours: true, derniereTentative: tentative, derniereErreur: null };
  try {
    /* La dernière prise est-elle encore fraîche ? (lecture forcée :
     * la décision doit voir la TOUTE dernière écriture.) */
    const captures = await lireCapturesLive(true).catch(() => ({}) as Record<string, CaptureLive>);
    const actuelle = captures[id];
    if (actuelle && Date.now() - actuelle.instant < TTL_CAPTURES_LIVE_MS) {
      etats[id] = { enCours: false, derniereTentative: tentative, derniereErreur: null };
      return actuelle;
    }
    /* LA RECAPTURE RAPIDE : Chromium ouvre le site réel et prend
     * les DEUX vues (ordinateur + mobile) avec des attentes
     * légères — la capture « complète » dépasse la marge de la
     * fonction serverless en production (mesuré : tuée à 60 s). */
    const prises = await capturerMockupsLive(url);
    const nouvelle: CaptureLive = {
      desktop: prises.desktop,
      mobile: prises.mobile,
      instant: Date.now(),
    };
    await enregistrerCaptureLive(id, nouvelle);
    etats[id] = { enCours: false, derniereTentative: tentative, derniereErreur: null };
    return nouvelle;
  } catch (e) {
    /* L'erreur est ENREGISTRÉE (visible par /live) puis avalée : la
     * capture précédente reste affichée — le prochain passage
     * (TTL dépassé) réessaiera. */
    const message = e instanceof Error ? e.message : String(e);
    etats[id] = { enCours: false, derniereTentative: tentative, derniereErreur: message.slice(0, 300) };
    console.warn(`[captures-live] recapture impossible (${id}) :`, message);
    return null;
  } finally {
    enCours.delete(id);
  }
}
