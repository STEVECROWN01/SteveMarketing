/**
 * VOLET 41 (30/11/2026) — FILTRE DE CIBLAGE STRICT du scraping.
 *
 * Demande de l'éditeur : « Lorsqu'on cible un pays, c'est
 * uniquement les entreprises de ce pays que ça doit cibler (…) Ça
 * cible les entreprises de cette niche, de cette catégorie mais ça
 * scrape aussi les entreprises qui sont hors de cette catégorie, de
 * cette niche. Ça doit vraiment et exclusivement scraper ce qu'on a
 * demandé. »
 *
 * CAUSE (constatée dans les résultats mélangés France / Gabon /
 * Chine) : la recherche Google-Maps/OpenStreetMap est bornée par un
 * CADRE GÉOGRAPHIQUE (viewbox) mais le PAYS n'était pas VÉRIFIÉ sur
 * chaque fiche (le cadre d'un pays inclut ses territoires d'outre-
 * mer et des zones frontalières) ; les outils Instagram et
 * LinkedIn, eux, cherchaient par MOTS-CLÉS SEULS — sans le pays
 * dans la requête NI dans les résultats : des entreprises du monde
 * entier remontaient dès que la niche était mentionnée.
 *
 * CORRECTIF — deux niveaux :
 *  - STRICT (Google Maps, qui connaît le pays de CHAQUE fiche par
 *    son adresse) : une entreprise est gardée SEULEMENT si son pays
 *    correspond au pays ciblé, si sa ville correspond à la ville
 *    ciblée (quand une ville est choisie) et si sa catégorie
 *    correspond à la niche demandée (racines de mots) ;
 *  - PAR PREUVE (Instagram / LinkedIn, où le pays n'est pas toujours
 *    publié) : le pays (et la ville) entrent dans la RECHERCHE, et
 *    toute entreprise qui montre la preuve d'un AUTRE pays est
 *    ÉCARTÉE ; sans preuve de pays, l'entreprise reste (la
 *    recherche était déjà ciblée sur le pays).
 */
import type { EntrepriseScraped } from "./types";
import { PAYS_MONDE } from "./pays";

/* ---------------- Normalisation de comparaison ---------------- */

/** minuscules, sans accents, sans ponctuation, espaces simples. */
export function sansAccents(s: string): string {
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
 *  (« Bolivie, état plurinational de » → « bolivie ») — c'est le nom
 *  qu'on trouve dans les adresses et les bios. */
function nomUsuel(paysNom: string): string {
  return sansAccents(paysNom.split(",")[0]);
}

/** Le nom du pays ciblé, tel qu'il apparaît dans les textes
 *  (minuscule normalisé). */
function cibleNormalisee(paysNom: string): string {
  const usuelle = nomUsuel(paysNom);
  if (usuelle) return usuelle;
  return sansAccents(paysNom);
}

/** Pays explicite d'une entreprise (champ pays ou fin d'adresse —
 *  les adresses se terminent par le pays). */
export function paysEntreprise(e: EntrepriseScraped): string {
  if (e.pays && e.pays.trim()) return sansAccents(e.pays);
  if (e.adresse) {
    const morceaux = e.adresse.split(",").map((m) => sansAccents(m)).filter(Boolean);
    if (morceaux.length > 0) return morceaux[morceaux.length - 1];
  }
  return "";
}

/** Texte complet où le pays / la ville peuvent se trouver. */
function texteLocalisation(e: EntrepriseScraped): string {
  return sansAccents(
    [e.pays, e.localisation, e.adresse, e.bio].filter(Boolean).join(" · "),
  );
}

/* ---------------- Correspondance PAYS ---------------- */

/** Racines des mots d'un nom de pays (« république française » →
 *  « republ », « franc ») — comparaison tolérante aux formes
 *  longues des noms de pays. */
function racinesPays(nom: string): string[] {
  return sansAccents(nom)
    .split(" ")
    .filter((m) => m.length >= 5)
    .map((m) => m.slice(0, 5));
}

/** STRICT : le pays de l'entreprise correspond-il au pays ciblé ? */
export function paysCorrespond(e: EntrepriseScraped, paysCible: string): boolean {
  if (!paysCible) return true;
  const cible = cibleNormalisee(paysCible);
  const pays = paysEntreprise(e);
  if (!pays) return false;
  /* Correspondance dans UN sens ou dans l'autre : l'adresse peut
   * dire « république française » quand la cible est « france » —
   * les formes longues partagent leurs racines de mots (« franc »). */
  if (pays === cible || pays.includes(cible) || cible.includes(pays)) return true;
  const racinesCible = racinesPays(paysCible);
  if (racinesCible.length === 0) return false;
  return racinesPays(pays).some((r) => racinesCible.includes(r));
}

/** PREUVE D'AUTRE PAYS : l'entreprise montre-t-elle explicitement
 *  un pays DIFFÉRENT de la cible ? (utilisé par Instagram/LinkedIn
 *  où l'absence de pays ne doit pas écarter une entreprise sinon
 *  légitime — la recherche était déjà ciblée). */
export function paysDifferent(e: EntrepriseScraped, paysCible: string): boolean {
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

/* ---------------- Correspondance VILLE ---------------- */

/** La ville de l'entreprise correspond-elle à la ville ciblée ? */
export function villeCorrespond(e: EntrepriseScraped, villeCible: string): boolean {
  if (!villeCible) return true;
  const cible = sansAccents(villeCible);
  const texte = texteLocalisation(e);
  return texte.includes(cible);
}

/* ---------------- Correspondance NICHE (catégorie) ---------------- */

/** Racines des mots significatifs d'une requête de niche
 *  (« clinique dentaire » → clin, dent ; « restaurant » → rest) —
 *  QUATRE premiers caractères : « dentaire » et « dentiste »
 *  partagent « dent », « coiffure » et « coiffeur » partagent
 *  « coif », « restaurant » et « restauration » partagent « rest ». */
export function racinesNiche(motsCles: string): string[] {
  return sansAccents(motsCles)
    .split(" ")
    .filter((m) => m.length >= 4)
    .map((m) => m.slice(0, 4));
}

/** La catégorie de l'entreprise correspond-elle à la niche
 *  demandée ? (au moins UNE racine retrouvée dans la niche, le nom
 *  ou la bio — l'orthographe anglaise des catégories OSM passe par
 *  les racines communes : « dentist » ↔ « dentiste » ↔ « dentai… »). */
export function nicheCorrespond(e: EntrepriseScraped, motsCles: string): boolean {
  const racines = racinesNiche(motsCles);
  if (racines.length === 0) return true;
  const texte = sansAccents([e.niche, e.nom, e.bio].filter(Boolean).join(" "));
  return racines.some((r) => texte.includes(r));
}

/* ---------------- FILTRE COMPLET ---------------- */

export type ResultatCiblage = {
  gardees: EntrepriseScraped[];
  /** Écartées parce que hors pays / hors ville ciblée. */
  ecarteesLieu: number;
  /** Écartées parce que hors niche / catégorie demandée. */
  ecarteesNiche: number;
};

/** STRICT — Google Maps : pays ET ville ET niche exigés. */
export function filtrerCiblageStrict(
  entreprises: EntrepriseScraped[],
  cible: { pays?: string; ville?: string; motsCles?: string },
): ResultatCiblage {
  const gardees: EntrepriseScraped[] = [];
  let ecarteesLieu = 0;
  let ecarteesNiche = 0;
  for (const e of entreprises) {
    if (!paysCorrespond(e, cible.pays ?? "") || !villeCorrespond(e, cible.ville ?? "")) {
      ecarteesLieu += 1;
      continue;
    }
    if (!nicheCorrespond(e, cible.motsCles ?? "")) {
      ecarteesNiche += 1;
      continue;
    }
    gardees.push(e);
  }
  return { gardees, ecarteesLieu, ecarteesNiche };
}

/** PAR PREUVE — Instagram / LinkedIn : la recherche porte le pays
 *  (et la ville) ; on écarte ceux qui prouvent un AUTRE pays. */
export function filtrerCiblagePreuve(
  entreprises: EntrepriseScraped[],
  cible: { pays?: string; ville?: string },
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
  return { gardees, ecarteesLieu, ecarteesNiche: 0 };
}

/** Message d'avertissement résumant les écarts du ciblage strict. */
export function noteCiblage(resultat: ResultatCiblage, pays?: string, ville?: string): string | undefined {
  const lieu = [ville, pays].filter(Boolean).join(", ");
  const parties: string[] = [];
  if (resultat.ecarteesLieu > 0) {
    parties.push(
      `${resultat.ecarteesLieu} entreprise${resultat.ecarteesLieu > 1 ? "s" : ""} hors ${lieu || "du lieu ciblé"} écartée${resultat.ecarteesLieu > 1 ? "s" : ""}`,
    );
  }
  if (resultat.ecarteesNiche > 0) {
    parties.push(
      `${resultat.ecarteesNiche} hors niche écartée${resultat.ecarteesNiche > 1 ? "s" : ""}`,
    );
  }
  if (parties.length === 0) return undefined;
  return `Ciblage strict : ${parties.join(" · ")} — seules les entreprises correspondant exactement à votre demande sont listées.`;
}
