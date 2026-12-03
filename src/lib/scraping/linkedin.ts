/**
 * OUTIL « LINKEDIN » : pages d'entreprises LinkedIn
 * (nom, description, industrie/niche, siège/localisation, taille /
 * nombre d'employés, site web, type) des pages d'entreprises
 * LinkedIn.
 *
 * Les pages d'entreprises LinkedIn sont PUBLIQUES (visitables sans
 * compte) : l'outil lit directement chaque page
 * linkedin.com/company/<entreprise>/ et en extrait les blocs publics
 * « à propos » (industrie, taille, siège, site web, spécialités).
 *
 * TROIS chemins de découverte, dans l'ordre (demande de l'éditeur :
 * les outils doivent trouver des prospects « super bien » depuis le
 * site en ligne, sans jamais demander de coller des URL à la main) :
 * 1. URL LinkedIn collées directement ;
 * 2. PIVOT GOOGLE MAPS : les fiches d'entreprises du lieu demandé
 *    (source qui répond depuis les serveurs distants) — le lien
 *    LinkedIn publié sur la fiche ou sur le site de l'entreprise
 *    mène à sa page LinkedIn, que l'outil lit ensuite ;
 * 3. moteurs de recherche gratuits (site:linkedin.com/company …) —
 *    complément quand ils répondent depuis le serveur.
 */
import { telechargerTexte, decoderEntites, nettoyerTexte } from "./http";
import { chercherViaMoteurs } from "./moteurs";
import { extraireEmail, extraireTelephone, extraireSiteWeb, normaliserSiteWeb } from "./extraction";
import { entreprisesViaGoogleMaps, slugLinkedIn, cleEntreprise } from "./pivot-maps";
import { diagnostiquerEntreprise } from "./qualite-site";
import type { EntrepriseScraped } from "./types";

/** Extrait les slugs d'entreprise d'un texte libre (URLs / noms). */
export function extraireSlugs(texte: string): string[] {
  const trouves = new Set<string>();
  for (const m of texte.matchAll(/linkedin\.com\/company\/([A-Za-z0-9_\-%-]{2,100})/gi)) {
    const slug = slugLinkedIn(`https://www.linkedin.com/company/${m[1]}/`);
    if (slug) trouves.add(slug);
  }
  return [...trouves].slice(0, 40);
}

/** Découvre des slugs d'entreprises depuis des mots-clés (les
 * moteurs refusent parfois les serveurs distants : budget borné). */
async function decouvrirEntreprises(recherche: string, limite: number): Promise<string[]> {
  const resultats = await chercherViaMoteurs(
    `site:linkedin.com/company ${recherche}`,
    Math.max(20, limite * 2),
    { timeoutMs: 7_000, budgetMs: 12_000 },
  );
  const slugs = new Set<string>();
  for (const r of resultats) {
    const slug = slugLinkedIn(r.url);
    if (!slug) continue;
    slugs.add(slug);
    if (slugs.size >= limite) break;
  }
  return [...slugs];
}

/** Nom d'entreprise → slug probable (repli sans moteur). */
function slugifier(nom: string): string {
  return nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

type ChampPage = {
  nom?: string;
  description?: string;
  industrie?: string;
  taille?: string;
  siege?: string;
  siteWeb?: string;
  type?: string;
  specialites?: string;
  abonnes?: string;
};

/** Titre servi par le MUR DE CONNEXION LinkedIn (authwall) : la
 * page n'est pas une fiche d'entreprise — la reconnaître évite
 * d'inscrire « Log In or Sign Up » comme nom d'entreprise. */
const TITRE_MUR = /(log ?in|sign ?in|sign ?up|se connecter|s'inscrire|rejoindre|authwall)/i;

/** Parse une page publique linkedin.com/company/<slug>/. */
function parserPageEntreprise(html: string): ChampPage | null {
  const page: ChampPage = {};
  /* Blocs publics « à propos » : dt/dd par data-test-id.
     NOTE : m[1] = clé (about-us__…), m[2] = LIBELLÉ (dt — affiché
     dans la langue du navigateur, ex. « Secteur »), m[3] = VALEUR
     (dd — la donnée réelle). */
  for (const m of html.matchAll(
    /data-test-id="(about-us__(?:industry|size|headquarters|organizationType|website|specialties))">\s*<dt[^>]*>\s*([^<]*?)\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g,
  )) {
    const cle = m[1];
    const valeur = nettoyerTexte(decoderEntites(m[3].replace(/<[^>]+>/g, " ")), 400);
    if (!valeur) continue;
    if (cle === "about-us__industry") page.industrie = valeur;
    if (cle === "about-us__size") page.taille = valeur;
    if (cle === "about-us__headquarters") page.siege = valeur;
    if (cle === "about-us__organizationType") page.type = valeur;
    if (cle === "about-us__specialties") page.specialites = valeur;
    if (cle === "about-us__website") {
      /* le lien public passe par une redirection LinkedIn : l'URL
         réelle de l'entreprise est dans le paramètre url= */
      const dansLien = m[3].match(/href="([^"]+)"/)?.[1] ?? "";
      let cible = dansLien;
      const u = dansLien.match(/[?&]url=([^&"']+)/);
      if (u) {
        try {
          cible = decodeURIComponent(u[1]);
        } catch {
          cible = dansLien;
        }
      }
      page.siteWeb = normaliserSiteWeb(cible) ?? normaliserSiteWeb(valeur) ?? undefined;
    }
  }
  /* Nom + description publics (og:title / og:description). */
  const ogTitre = html.match(/<meta property="og:title" content="([^"]*)"/i)?.[1];
  const ogDesc = html.match(/<meta property="og:description" content="([^"]*)"/i)?.[1];
  page.nom = nettoyerTexte(decoderEntites(ogTitre ?? ""), 100) || undefined;
  page.description = nettoyerTexte(decoderEntites(ogDesc ?? ""), 320) || undefined;
  page.abonnes = page.description?.match(/([\d.,\s]{1,14})\s*followers/i)?.[1]?.trim();
  /* Mur de connexion : refus propre (LinkedIn limite les serveurs
   * distants par vagues — aucun bloc « à propos » n'y figure). */
  if (page.nom && TITRE_MUR.test(page.nom) && !page.industrie && !page.taille && !page.siege) {
    return null;
  }
  if (!page.nom && !page.industrie && !page.taille && !page.description) return null;
  return page;
}

/** Lit la page publique d'une entreprise LinkedIn (une relance en
 * cas de refus passager).
 * NB : l'entête Referer fait REFUSER la requête par LinkedIn
 * (statut 999 mesuré) — l'identité d'application suffit. */
async function pageEntreprise(
  slug: string,
): Promise<{ slug: string; page: ChampPage | null }> {
  const url = `https://www.linkedin.com/company/${slug}/`;
  const html =
    (await telechargerTexte(url, { timeoutMs: 12_000 })) ??
    (await new Promise<string | null>((r) => setTimeout(r, 400)).then(() =>
      telechargerTexte(url, { timeoutMs: 10_000 }),
    ));
  if (!html) return { slug, page: null };
  return { slug, page: parserPageEntreprise(html) };
}

/** « 11-50 employés » / « 10 001+ employés » → maximum d'employés
 * (les séparateurs — espaces, espaces fines, virgules — sont
 * retirés avant la lecture des nombres, quelle que soit la langue
 * de la page : « 10,001+ employees », « 10 001+ employés »). */
export function maximumEmployes(taille?: string): number {
  if (!taille) return 0;
  const nettoye = taille.replace(/[\s.,\u00a0\u202f\u2009']/g, "");
  const nombres = nettoye.match(/\d+/g);
  if (!nombres || nombres.length === 0) return 0;
  return Math.max(...nombres.map((n) => Number(n) || 0));
}

/** Construit l'entreprise depuis une page LinkedIn publique. */
function versEntreprise(slug: string, page: ChampPage): EntrepriseScraped {
  const bio = page.description ?? "";
  const nom = (page.nom || slug.replace(/[-_]/g, " ")).replace(/\s*\|\s*LinkedIn\s*$/i, "");
  /* niche : industrie (ce que fait l'entreprise), sinon spécialités */
  const niche = page.industrie || (page.specialites ? page.specialites.split(/,\s*/)[0] : "Entreprise LinkedIn");
  return {
    source: "linkedin",
    nom,
    niche,
    bio: bio || undefined,
    localisation: page.siege || undefined,
    pays: page.siege?.split(",").pop()?.trim() || undefined,
    telephone: extraireTelephone(bio) || extraireTelephone(page.specialites ?? ""),
    email: extraireEmail(bio),
    siteWeb: page.siteWeb ?? (extraireSiteWeb(bio) ? normaliserSiteWeb(extraireSiteWeb(bio)) : undefined) ?? undefined,
    employes: page.taille || undefined,
    contact: slug,
    urlSource: `https://www.linkedin.com/company/${slug}/`,
    siteWebPresent: Boolean(page.siteWeb),
  };
}

/** Fusionne une page LinkedIn dans une entreprise déjà trouvée par
 * le pivot Google Maps : les données LinkedIn (industrie, taille,
 * siège) complètent la fiche SANS écraser ses coordonnées réelles
 * (téléphone, adresse — Google Maps les publie, LinkedIn non). */
function fusionnerPageLinkedIn(e: EntrepriseScraped, page: ChampPage, slug: string): void {
  if (page.industrie) e.niche = page.industrie;
  if (page.description && page.description.length > (e.bio?.length ?? 0)) e.bio = page.description;
  if (!e.localisation && page.siege) e.localisation = page.siege;
  if (page.taille) e.employes = page.taille;
  if (!e.siteWeb && page.siteWeb) {
    e.siteWeb = page.siteWeb;
    e.siteWebPresent = true;
  }
  if (!e.email) e.email = extraireEmail(page.description ?? "");
  if (!e.telephone) {
    e.telephone = extraireTelephone(page.description ?? "") || extraireTelephone(page.specialites ?? "");
  }
  e.contact = slug;
  e.urlSource = `https://www.linkedin.com/company/${slug}/`;
  e.reseauxSociaux = { ...e.reseauxSociaux, linkedin: `https://www.linkedin.com/company/${slug}/` };
}

/** POINT D'ENTRÉE : pages d'entreprises LinkedIn.
 * `lieu` (ville, pays) active le pivot Google Maps — le chemin de
 * découverte fiable depuis les serveurs distants. */
export async function scraperLinkedIn(params: {
  recherche: string;
  limite?: number;
  lieu?: string;
  codePays?: string;
  echeanceMs?: number;
}): Promise<{
  entreprises: EntrepriseScraped[];
  avertissement?: string;
}> {
  const limite = params.limite ?? 25;
  const echeance = params.echeanceMs ?? Date.now() + 32_000;
  const restant = () => echeance - Date.now();
  const recherche = params.recherche.trim();
  if (!recherche) return { entreprises: [], avertissement: "Recherche vide." };

  const entreprises: EntrepriseScraped[] = [];
  const vues = new Set<string>();
  const ajouter = (e: EntrepriseScraped) => {
    const cle = cleEntreprise(e, "linkedin");
    if (vues.has(cle)) return;
    vues.add(cle);
    entreprises.push(e);
    if (entreprises.length >= limite) return;
  };
  const lireSlugs = async (slugs: string[]) => {
    for (let i = 0; i < slugs.length; i += 3) {
      if (restant() <= 6_000 || entreprises.length >= limite) break;
      const morceau = slugs.slice(i, i + 3);
      const pages = await Promise.all(morceau.map((s) => pageEntreprise(s)));
      for (const { slug, page } of pages) {
        if (page) ajouter(versEntreprise(slug, page));
      }
    }
  };

  /* 1. URL LinkedIn directes collées. */
  const directs = extraireSlugs(recherche);
  if (directs.length > 0) {
    await lireSlugs(directs);
    if (entreprises.length === 0) {
      return {
        entreprises: [],
        avertissement:
          "Aucune page publique n'a répondu — vérifiez les URL collées (la page existe-t-elle ?) ; LinkedIn limite aussi parfois les serveurs distants : réessayez dans un instant.",
      };
    }
    return { entreprises };
  }

  /* 2. PIVOT GOOGLE MAPS : entreprises réelles du lieu, leur page
   *    LinkedIn (lien publié sur la fiche ou sur leur site). */
  let lieesLinkedIn = 0;
  if (params.lieu && restant() > 14_000) {
    const fiches = await entreprisesViaGoogleMaps({
      recherche,
      lieu: params.lieu,
      limite: Math.max(10, limite),
      codePays: params.codePays,
      echeanceMs: Math.min(echeance - 10_000, Date.now() + 16_000),
    });
    for (let i = 0; i < fiches.length; i += 4) {
      if (restant() <= 8_000 || entreprises.length >= limite) break;
      const morceau = fiches.slice(i, i + 4);
      await Promise.all(
        morceau.map(async (f) => {
          let slug = slugLinkedIn(f.reseauxSociaux?.linkedin);
          /* Pas de lien sur la fiche : lire le SITE de l'entreprise
           * (diagnostic économe — il remplit aussi reseauxSociaux,
           * email, dirigeant… réutilisés par le lot). */
          if (!slug && f.siteWebPresent && restant() > 11_000) {
            await diagnostiquerEntreprise(f, {
              echeanceMs: Math.min(echeance - 7_000, Date.now() + 14_000),
              complet: false,
            });
            slug = slugLinkedIn(f.reseauxSociaux?.linkedin);
          }
          f.source = "linkedin";
          if (slug) {
            lieesLinkedIn += 1;
            if (restant() > 8_000) {
              const { page } = await pageEntreprise(slug);
              if (page) fusionnerPageLinkedIn(f, page, slug);
              else f.urlSource = `https://www.linkedin.com/company/${slug}/`;
            }
          }
          ajouter(f);
        }),
      );
    }
  }

  /* 3. Moteurs de recherche : complément quand ils répondent. */
  if (entreprises.length < limite && restant() > 8_000) {
    const requete = [recherche, params.lieu ?? ""].filter(Boolean).join(" ");
    const slugs = await decouvrirEntreprises(requete, limite - entreprises.length);
    await lireSlugs(slugs);
  }

  /* Repli sans rien : un NOM d'entreprise devient un slug probable. */
  if (entreprises.length === 0 && !params.lieu) {
    const candidat = slugifier(recherche.split(/[,\n]/)[0] ?? "");
    if (candidat.length >= 3) {
      await lireSlugs([candidat]);
    }
  }

  if (entreprises.length === 0) {
    return {
      entreprises: [],
      avertissement: params.lieu
        ? `Aucune entreprise trouvée pour « ${recherche} » à ${params.lieu} — essayez une autre niche ou un autre lieu.`
        : "Aucune entreprise trouvée — choisissez le pays (et la ville) de la recherche, ou collez directement des URL LinkedIn.",
    };
  }
  const avertissement =
    lieesLinkedIn === 0 && params.lieu
      ? `${entreprises.length} entreprise${entreprises.length > 1 ? "s" : ""} trouvée${entreprises.length > 1 ? "s" : ""} — aucune page LinkedIn accessible depuis ce serveur : coordonnées des fiches Google Maps affichées.`
      : undefined;
  return { entreprises, avertissement };
}
