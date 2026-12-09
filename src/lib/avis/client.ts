"use client";

/**
 * LE RÉSUMÉ DES AVIS, CÔTÉ NAVIGATEUR — hook partagé par le hero et
 * la section témoignages.
 *
 * Une seule requête par chargement de page (cache au niveau du
 * module + abonnés), réutilisée par tous les composants du site : la
 * note du hero, les avatars de la preuve sociale et les cartes
 * témoignages lisent la MÊME source.
 *
 * EN TEMPS RÉEL (demande de l'éditeur, volet 55 : « j'ai retiré
 * l'avis depuis le back-office et le site affichait toujours six
 * clients satisfaits — pourquoi ? Il faut que ça se mette à jour »)
 * : la requête ne traverse AUCUN cache (côté navigateur comme côté
 * serveur, servi depuis la mémoire du processus), et le résumé se
 * RECHARGE DÈS LE RETOUR SUR L'ONGLET — l'éditeur approuve ou
 * retire un avis dans le back-office, revient sur le site : la
 * note, le compteur et les témoignages sont à jour à l'instant.
 */

import { useEffect, useSyncExternalStore } from "react";
import type { ResumeAvis } from "./types";
import { resumeParDefaut } from "./defauts";

export type ResumeAvisClient = {
  /** Le résumé (null tant qu'il n'est pas chargé). */
  resume: ResumeAvis | null;
  /** Le résumé est-il encore en chargement ? */
  chargement: boolean;
};

/* LE REPLI PAR DÉFAUT (demande de l'éditeur) : si l'API ne répond
 * pas (réseau coupé, serveur en difficulté), le site n'affiche
 * JAMAIS une preuve sociale vide — il retombe sur les six
 * témoignages d'exemple (moyenne 4,9), exactement comme le serveur
 * les sert quand aucun avis réel n'est publié. */
const RESUME_DEFAUT: ResumeAvis = resumeParDefaut();

let resumePartage: ResumeAvis | null = null;
let promessePartagee: Promise<ResumeAvis | null> | null = null;
const abonnes = new Set<(resume: ResumeAvis | null) => void>();

function notifier() {
  for (const abonne of abonnes) abonne(resumePartage);
}

async function charger(): Promise<ResumeAvis | null> {
  try {
    /* cache: "no-store" — JAMAIS de réponse périmée : la note et le
     * compteur suivent le back-office à l'instant. */
    const res = await fetch("/api/avis", { cache: "no-store" });
    const data = (await res.json().catch(() => null)) as ResumeAvis | null;
    resumePartage = res.ok && data?.ok ? data : RESUME_DEFAUT;
  } catch {
    resumePartage = RESUME_DEFAUT;
  }
  notifier();
  return resumePartage;
}

/** Force un rechargement du résumé (après une publication, depuis
 * l'admin — l'onglet du site public est resté ouvert). */
export function rafraichirResumeAvis() {
  if (promessePartagee) return;
  promessePartagee = charger().finally(() => {
    promessePartagee = null;
  });
}

/** L'abonnement du store pour useSyncExternalStore : React se
 * réaffiche quand le résumé partagé change (arrivée des données,
 * rechargement au retour sur l'onglet). */
function sabonner(rappel: () => void) {
  abonnes.add(rappel);
  return () => {
    abonnes.delete(rappel);
  };
}

/** Le résumé public des avis : moyenne, total, témoignages publiés.
 *
 * VOLET 67 — L'HYDRATATION DÉTERMINISTE : le résumé vit dans un
 * store au niveau du module, servi par /api/avis depuis la MÉMOIRE
 * du processus — parfois en ~2 ms. Quand la réponse gagnait la
 * course contre l'hydratation de la page (constaté en local, où
 * l'API répond plus vite qu'en production), le PREMIER rendu du
 * navigateur portait déjà les avis alors que le HTML du serveur
 * portait l'état vide — React #418, l'arbre était régénéré. Le
 * résumé passe désormais par useSyncExternalStore avec un
 * getServerSnapshot (null) : le premier rendu d'hydratation est
 * TOUJOURS l'état serveur, quoi qu'il arrive pendant le chargement
 * ; les données arrivent ensuite et React réaffiche — le temps réel
 * (rechargement au retour sur l'onglet, publication depuis le
 * back-office) est inchangé. */
export function useResumeAvis(): ResumeAvisClient {
  const resume = useSyncExternalStore(sabonner, () => resumePartage, () => null);

  useEffect(() => {
    if (resumePartage === null && !promessePartagee) {
      promessePartagee = charger().finally(() => {
        promessePartagee = null;
      });
    }
    /* LE RETOUR SUR L'ONGLET recharge le résumé : l'éditeur agit
     * dans le back-office (autre onglet), revient sur le site — la
     * preuve sociale est à jour à l'instant (temps réel). */
    const auRetour = () => {
      if (document.visibilityState === "visible") rafraichirResumeAvis();
    };
    document.addEventListener("visibilitychange", auRetour);
    window.addEventListener("focus", auRetour);
    return () => {
      document.removeEventListener("visibilitychange", auRetour);
      window.removeEventListener("focus", auRetour);
    };
  }, []);

  return { resume, chargement: resume === null };
}
