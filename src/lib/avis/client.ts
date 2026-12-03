"use client";

/**
 * LE RÉSUMÉ DES AVIS, CÔTÉ NAVIGATEUR — hook partagé par le hero et
 * la section témoignages.
 *
 * Une seule requête par chargement de page (cache au niveau du
 * module + abonnés), réutilisée par tous les composants du site : la
 * note du hero, les avatars de la preuve sociale et les cartes
 * témoignages lisent la MÊME source. Le résumé public est servi avec
 * un cache HTTP d'une minute (stale-while-revalidate) : la note et
 * les témoignages suivent les publications du back-office sans
 * jamais ralentir la page.
 */

import { useEffect, useState } from "react";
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
    const res = await fetch("/api/avis", { cache: "default" });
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

/** Le résumé public des avis : moyenne, total, témoignages publiés. */
export function useResumeAvis(): ResumeAvisClient {
  const [resume, setResume] = useState<ResumeAvis | null>(resumePartage);

  useEffect(() => {
    const abonne = (nouveau: ResumeAvis | null) => setResume(nouveau);
    abonnes.add(abonne);
    if (resumePartage === null && !promessePartagee) {
      promessePartagee = charger().finally(() => {
        promessePartagee = null;
      });
    } else if (resumePartage !== null) {
      setResume(resumePartage);
    }
    return () => {
      abonnes.delete(abonne);
    };
  }, []);

  return { resume, chargement: resume === null };
}
