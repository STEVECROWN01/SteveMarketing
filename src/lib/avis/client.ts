"use client";

import { useEffect, useState } from "react";
import type { AvisClient } from "./types";

/**
 * LE RÉSUMÉ PUBLIC DES AVIS — côté site public.
 *
 * La note moyenne et les témoignages publiés sont lus sur
 * /api/avis (aucune session requise). Le résumé est mis en mémoire
 * du module (TTL court) : hero, section témoignages et page
 * « Laisser un avis » partagent UNE SEULE requête par visite —
 * l'affichage est INSTANTANÉ aux remontages.
 */

export type ResumeAvisPublic = {
  moyenne: number | null;
  total: number;
  avis: AvisClient[];
  lienGoogle?: string;
};

const TTL_MS = 120_000;
let cache: { resume: ResumeAvisPublic; instant: number } | null = null;
let requeteEnCours: Promise<ResumeAvisPublic> | null = null;

const RESUME_VIDE: ResumeAvisPublic = { moyenne: null, total: 0, avis: [] };

async function lireResume(): Promise<ResumeAvisPublic> {
  if (cache && Date.now() - cache.instant < TTL_MS) return cache.resume;
  if (requeteEnCours) return requeteEnCours;
  requeteEnCours = (async () => {
    try {
      const res = await fetch("/api/avis", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as Partial<ResumeAvisPublic> & { ok?: boolean } | null;
      const resume: ResumeAvisPublic = {
        moyenne: typeof data?.moyenne === "number" ? data.moyenne : null,
        total: typeof data?.total === "number" ? data.total : 0,
        avis: Array.isArray(data?.avis) ? (data.avis as AvisClient[]) : [],
        lienGoogle: typeof data?.lienGoogle === "string" ? data.lienGoogle : undefined,
      };
      cache = { resume, instant: Date.now() };
      return resume;
    } catch {
      return cache?.resume ?? RESUME_VIDE;
    } finally {
      requeteEnCours = null;
    }
  })();
  return requeteEnCours;
}

/** Le résumé des avis publiés — une seule requête partagée,
 * l'affichage repart instantanément de la mémoire au remontage. */
export function useResumeAvis(): { resume: ResumeAvisPublic; pret: boolean } {
  const [resume, setResume] = useState<ResumeAvisPublic>(() => cache?.resume ?? RESUME_VIDE);
  const [pret, setPret] = useState(() => cache !== null);
  useEffect(() => {
    let annule = false;
    void lireResume().then((r) => {
      if (!annule) {
        setResume(r);
        setPret(true);
      }
    });
    return () => {
      annule = true;
    };
  }, []);
  return { resume, pret };
}
