/**
 * TABLES DE ROUTAGE PARTAGÉES SERVEUR/CLIENT.
 *
 * Chaque page vit sous son propre chemin réel (/methode, /contact,
 * /projet/<id>…). Ce module SANS directive « use client » est
 * importé à la fois par la route attrape-tout serveur
 * (src/app/[...slug]/page.tsx — métadonnées + redirections + 404)
 * et par le routeur applicatif (src/components/router-context.tsx) :
 * un module client importé par un composant serveur n'expose que
 * des références clientes, pas les valeurs.
 */

import { PAGES } from "@/lib/site";

export type AppPage =
  | "accueil"
  | "processus"
  | "referencement"
  | "publicite"
  | "realisations"
  | "projet"
  | "aPropos"
  | "contact"
  | "devis"
  | "devisSeo"
  | "devisMetaAds"
  | "audit"
  | "appel"
  | "legal"
  | "confidentialite"
  | "cgu"
  | "avis"
  | "admin";

export type EtatRoute = { page: AppPage; section: string | null };

export const PAGE_KEYS: Record<AppPage, keyof typeof PAGES | "admin"> = {
  accueil: "accueil",
  processus: "processus",
  referencement: "referencement",
  publicite: "publicite",
  realisations: "realisations",
  projet: "realisations",
  aPropos: "aPropos",
  contact: "contact",
  devis: "devis",
  devisSeo: "devisSeo",
  devisMetaAds: "devisMetaAds",
  audit: "audit",
  appel: "appel",
  legal: "legal",
  confidentialite: "confidentialite",
  /* VOLET 75 — LA PAGE CGU (checklist de mise en ligne). */
  cgu: "cgu",
  avis: "avis",
  admin: "admin",
};

/** Clé de page applicative → segment de chemin (SANS barre
 * initiale). « accueil » vit à la RACINE : URL canonique la plus
 * courte. */
export const PAGE_TO_PATH: Record<AppPage, string> = {
  accueil: "",
  processus: "methode",
  referencement: "referencement-seo",
  publicite: "publicite-meta-ads",
  realisations: "realisations",
  projet: "projet",
  aPropos: "a-propos",
  contact: "contact",
  devis: "demander-un-devis",
  devisSeo: "devis-referencement-seo",
  devisMetaAds: "devis-publicite-meta-ads",
  audit: "audit-gratuit",
  appel: "reserver-un-appel",
  legal: "mentions-legales",
  confidentialite: "politique-de-confidentialite",
  /* VOLET 75 — LA PAGE CGU (checklist de mise en ligne). */
  cgu: "conditions-generales",
  avis: "laisser-un-avis",
  admin: "admin",
};

/** Chemin → clé de page. Les anciens noms (« processus »,
 * « services », « accueil ») restent tolérés au parse côté client. */
export const PATH_TO_PAGE: Record<string, AppPage> = {
  "": "accueil",
  accueil: "accueil",
  methode: "processus",
  processus: "processus",
  services: "processus",
  "referencement-seo": "referencement",
  "publicite-meta-ads": "publicite",
  realisations: "realisations",
  projet: "projet",
  "a-propos": "aPropos",
  contact: "contact",
  "demander-un-devis": "devis",
  "devis-referencement-seo": "devisSeo",
  "devis-publicite-meta-ads": "devisMetaAds",
  "audit-gratuit": "audit",
  "reserver-un-appel": "appel",
  "mentions-legales": "legal",
  "politique-de-confidentialite": "confidentialite",
  "conditions-generales": "cgu",
  "laisser-un-avis": "avis",
  admin: "admin",
};

/** Chemins canoniques publics (sitemap, liens internes). L'admin est
 * un espace privé : HORS sitemap, noindex. */
export const CHEMINS_PUBLICS: string[] = [
  "/methode",
  "/referencement-seo",
  "/publicite-meta-ads",
  "/realisations",
  "/a-propos",
  "/contact",
  "/demander-un-devis",
  "/devis-referencement-seo",
  "/devis-publicite-meta-ads",
  "/audit-gratuit",
  "/reserver-un-appel",
  "/mentions-legales",
  "/politique-de-confidentialite",
  /* VOLET 75 — LA PAGE CGU (sitemap + prérendu, comme les autres). */
  "/conditions-generales",
  "/laisser-un-avis",
];

/** Parse un chemin (+ fragment d'ancre) en état de routeur.
 * - /projet/<id> : l'identifiant vit dans le CHEMIN (URL
 * partageable, métadonnées dédiées côté serveur) ;
 * - les autres pages : la SECTION est le fragment naturel (#ancre). */
export function parseChemin(pathname: string, hash: string): EtatRoute {
  const segments = pathname.replace(/^\/+|\/+$/g, "").split("/");
  const premier = segments[0] ?? "";
  const page = PATH_TO_PAGE[premier] ?? "accueil";
  if (page === "projet") {
    return { page, section: segments[1] && segments[1].length > 0 ? segments[1] : null };
  }
  const ancre = hash && hash.length > 1 ? decodeURIComponent(hash.slice(1)) : null;
  return { page, section: ancre };
}

/** Clé de page → chemin d'URL complet (href). */
export function cheminDe(page: AppPage, section: string | null = null): string {
  const segment = PAGE_TO_PATH[page] ?? "";
  if (page === "accueil") {
    return `/${section ? `#${encodeURIComponent(section)}` : ""}`;
  }
  if (page === "projet") {
    return section ? `/projet/${section}` : "/realisations";
  }
  return `/${segment}${section ? `#${encodeURIComponent(section)}` : ""}`;
}

/* ============ RÉSOLUTION SERVEUR (route attrape-tout) ============ */

export type ResolutionServeur =
  | { kind: "redirection"; cible: string }
  | { kind: "introuvable" }
  | { kind: "page"; etat: EtatRoute };

/** Résout les segments d'une URL attrapée par [...slug].
 * - alias historiques (/processus, /services, /accueil) → 301 ;
 * - segment inconnu ou projet sans identifiant → 404 ;
 * - sinon l'état de route initial à rendre côté serveur.
 * Les segments AU-DELÀ du premier (sauf /projet/<id>) sont ignorés :
 * ils ne peuvent exister que par ancre (fragment), jamais en chemin. */
export function resoudreSegments(segments: string[]): ResolutionServeur {
  const premier = segments[0] ?? "";

  /* /accueil et /accueil/<ancre> → / (et /#ancre). */
  if (premier === "accueil") {
    return {
      kind: "redirection",
      cible: segments[1] ? `/#${encodeURIComponent(segments[1])}` : "/",
    };
  }
  /* Anciens noms de la page Méthode. */
  if (premier === "processus" || premier === "services") {
    return { kind: "redirection", cible: "/methode" };
  }
  /* Anciennes pages piliers SEO supprimées : leur contenu vit sur
   * l'accueil (section « services ») — les adresses restent
   * redirigées pour honorer les liens déjà partagés ou indexés. */
  if (premier === "conception-site-web" || premier === "refonte-site-web") {
    return { kind: "redirection", cible: "/" };
  }

  const page = PATH_TO_PAGE[premier];
  if (!page) return { kind: "introuvable" };

  if (page === "projet") {
    const id = segments[1];
    if (!id) return { kind: "introuvable" };
    return { kind: "page", etat: { page, section: id } };
  }
  return { kind: "page", etat: { page, section: null } };
}

/** Métadonnées serveur d'un chemin public (PAGES = source unique). */
export function metaDeChemin(segments: string[]): { title: string; description: string } | null {
  const resolution = resoudreSegments(segments);
  if (resolution.kind !== "page") return null;
  const { page } = resolution.etat;
  if (page === "admin") {
    /* Espace privé : titre neutre, aucune incitation à l'index. */
    return { title: "Espace privé — Stevens Akpovi", description: "Accès réservé." };
  }
  const cle = PAGE_KEYS[page] as keyof typeof PAGES;
  return { title: PAGES[cle].title, description: PAGES[cle].description };
}
