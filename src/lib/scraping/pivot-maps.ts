/**
 * PIVOT GOOGLE MAPS pour les outils LinkedIn et Instagram.
 *
 * Les moteurs de recherche (Bing, DuckDuckGo, Google) refusent de
 * plus en plus les requêtes « site:linkedin.com/company … » et
 * « site:instagram.com … » venues des serveurs distants (Vercel) :
 * la découverte par mots-clés échouait et les outils demandaient de
 * coller des URL à la main — refusé par l'éditeur (« Au lieu
 * d'aller avec l'URL directement manuellement. Ce n'est pas bon »).
 *
 * Le pivot part de la source qui RÉPOND depuis les serveurs —
 * Google Maps (fiches réelles par lieu et niche) — pour trouver
 * les entreprises du lieu demandé, puis lit leur site web pour y
 * trouver le lien LinkedIn / Instagram (pied de page, JSON-LD
 * sameAs). Les fiches Google Maps portent aussi DIRECTEMENT les
 * liens Instagram et LinkedIn des commerçants qui les y
 * publient — y compris les vendeurs sans site web.
 */
import { scraperGoogleMaps } from "./google-maps";
import type { EntrepriseScraped } from "./types";

/** Découvre des entreprises du lieu par Google Maps — le socle du
 * pivot : fiches réelles (nom, téléphone, adresse, site web,
 * horaires, réseaux sociaux publiés sur la fiche). */
export async function entreprisesViaGoogleMaps(params: {
  recherche: string;
  lieu: string;
  limite: number;
  codePays?: string;
  echeanceMs: number;
}): Promise<EntrepriseScraped[]> {
  const { entreprises } = await scraperGoogleMaps({
    niche: params.recherche,
    lieu: params.lieu,
    limite: params.limite,
    codePays: params.codePays,
    echeanceMs: params.echeanceMs,
  });
  return entreprises;
}

/** Slug d'une page entreprise LinkedIn (linkedin.com/company/x → x). */
export function slugLinkedIn(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const m = url.match(/linkedin\.com\/company\/([A-Za-z0-9_\-%-]{2,100})/i);
  if (!m) return undefined;
  try {
    const slug = decodeURIComponent(m[1]).toLowerCase().split(/[/?#]/)[0];
    return slug && slug !== "about" && slug !== "dir" ? slug : undefined;
  } catch {
    return undefined;
  }
}

/** Username d'un profil Instagram (instagram.com/x → x). */
export function usernameInstagram(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const m = url.match(/instagram\.com\/([A-Za-z0-9._]{2,30})/i);
  if (!m) return undefined;
  const u = m[1].toLowerCase().replace(/\.$/, "");
  const exclusions = new Set([
    "p",
    "reel",
    "reels",
    "explore",
    "stories",
    "tv",
    "accounts",
    "about",
    "legal",
    "directory",
    "developer",
    "invites",
    "sessions",
    "login",
    "challenge",
  ]);
  return u && !exclusions.has(u) ? u : undefined;
}

/** Clé de dédoublonnage d'une entreprise entre les deux chemins de
 * découverte (moteurs et pivot) : le lien du réseau quand il est
 * connu, sinon le domaine du site, sinon le nom. */
export function cleEntreprise(e: EntrepriseScraped, reseau: "linkedin" | "instagram"): string {
  const lien = e.reseauxSociaux?.[reseau];
  if (reseau === "linkedin") {
    const slug = slugLinkedIn(lien) ?? (e.source === "linkedin" ? e.contact : undefined);
    if (slug) return `li:${slug}`;
  } else {
    const u = usernameInstagram(lien) ?? (e.source === "instagram" ? e.contact : undefined);
    if (u) return `ig:${u}`;
  }
  if (e.siteWeb) {
    try {
      return `web:${new URL(e.siteWeb).hostname.replace(/^www\./, "").toLowerCase()}`;
    } catch {
      /* URL mal formée : repli sur le nom */
    }
  }
  return `nom:${e.nom.toLowerCase()}`;
}
