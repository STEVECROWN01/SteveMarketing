/**
 * FILTRE DE CIBLAGE DU SCRAPING (Instagram / LinkedIn).
 *
 * La RECHERCHE porte déjà le pays (et la ville) ; ce filtre
 * écarte silencieusement toute entreprise qui montre la PREUVE
 * d'un AUTRE pays que la cible — ce qui est scrapé est ce qui est
 * affiché, sans bande « résultats écartés » (demande de
 * l'éditeur : «Lorsqu'on scrape c'est uniquement le filtre qu'on
 * a scrapé qui doit s'afficher »).
 *
 * L'outil Google Maps n'en a pas besoin : sa requête porte le
 * lieu (« pharmacie Cotonou, Bénin ») et Google Maps ne renvoie
 * que des fiches du lieu demandé.
 */
import type { EntrepriseScraped } from "./types";
import { PAYS_MONDE } from "./pays";

/* ---------------- Normalisation de comparaison ---------------- */

/** minuscules, sans accents, sans ponctuation, espaces simples. */
function sansAccents(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Nom usuel d'un pays du drop-down : la partie AVANT la virgule
 * (« Bolivie, état plurinational de » → « bolivie ») — c'est le nom
 * qu'on trouve dans les adresses et les bios. */
function nomUsuel(paysNom: string): string {
  return sansAccents(paysNom.split(",")[0]);
}

/** Le nom du pays ciblé, tel qu'il apparaît dans les textes
 * (minuscule normalisé). */
function cibleNormalisee(paysNom: string): string {
  const usuelle = nomUsuel(paysNom);
  if (usuelle) return usuelle;
  return sansAccents(paysNom);
}

/** Pays explicite d'une entreprise (champ pays ou fin d'adresse —
 * les adresses se terminent par le pays). */
function paysEntreprise(e: EntrepriseScraped): string {
  if (e.pays && e.pays.trim()) return sansAccents(e.pays);
  if (e.adresse) {
    const morceaux = e.adresse.split(",").map((m) => sansAccents(m)).filter(Boolean);
    if (morceaux.length > 0) return morceaux[morceaux.length - 1];
  }
  return "";
}

/** Texte complet où le pays peut se trouver. */
function texteLocalisation(e: EntrepriseScraped): string {
  return sansAccents(
    [e.pays, e.localisation, e.adresse, e.bio].filter(Boolean).join(" · "),
  );
}

/* ---------------- PREUVE D'AUTRE PAYS ---------------- */

/** PREUVE D'AUTRE PAYS : l'entreprise montre-t-elle explicitement
 * un pays DIFFÉRENT de la cible ? (l'absence de pays ne doit pas
 * écarter une entreprise sinon légitime — la recherche était déjà
 * ciblée sur le pays). */
function paysDifferent(e: EntrepriseScraped, paysCible: string): boolean {
  if (!paysCible) return false;
  const cible = cibleNormalisee(paysCible);
  const pays = paysEntreprise(e);
  if (pays && pays !== cible && !pays.includes(cible) && !cible.includes(pays)) {
    return true;
  }
  /* Le texte de localisation cite-t-il un AUTRE nom de pays ? */
  const texte = texteLocalisation(e);
  if (!texte) return false;
  for (const p of PAYS_MONDE) {
    const nom = nomUsuel(p.nom);
    if (nom.length < 4 || nom === cible) continue;
    if (texte.includes(` ${nom} `) || texte.includes(`${nom},`) || texte.endsWith(` ${nom}`)) {
      return true;
    }
  }
  return false;
}

/* ---------------- FILTRE ---------------- */

export type ResultatCiblage = {
  gardees: EntrepriseScraped[];
  /** Écartées parce que hors pays / hors ville ciblée. */
  ecarteesLieu: number;
};

/** PAR PREUVE : la recherche porte le pays (et la ville) ; on
 * écarte ceux qui prouvent un AUTRE pays. */
export function filtrerCiblagePreuve(
  entreprises: EntrepriseScraped[],
  cible: { pays?: string },
): ResultatCiblage {
  const gardees: EntrepriseScraped[] = [];
  let ecarteesLieu = 0;
  for (const e of entreprises) {
    if (paysDifferent(e, cible.pays ?? "")) {
      ecarteesLieu += 1;
      continue;
    }
    gardees.push(e);
  }
  return { gardees, ecarteesLieu };
}
