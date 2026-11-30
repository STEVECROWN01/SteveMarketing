/**
 * DIAGNOSTIC DE QUALITÉ DU SITE WEB D'UN PROSPECT.
 *
 * L'idée de l'outil (demande de l'éditeur : « analyse un outil de
 * scraping de sites « moches » — trouve les entreprises dont le site
 * a de vrais problèmes que tu peux résoudre ») : à côté des
 * coordonnées, chaque prospect avec un site web reçoit un DIAGNOSTIC
 * de sa page d'accueil —
 * - la PLATEFORME du site (WordPress, Wix, Shopify, Squarespace…) ;
 * - l'ANNÉE DE DERNIÈRE MISE À JOUR (année du copyright) ;
 * - les ÉLÉMENTS QUI MANQUENT : HTTPS, version mobile (viewport),
 * titre de page, description Google, titre principal (H1) ;
 * - le POIDS de la page ;
 * - un SCORE de 0 à 100 et un VERDICT : « À refaire » (le site a
 * de vrais problèmes — c'est le prospect idéal pour un nouveau
 * site), « Moyen » ou « Correct » ;
 * - la LISTE DES PROBLÈMES en français, prête à servir dans la
 * prospection ;
 * - au passage : l'EMAIL de l'entreprise s'il figure sur la page
 * (mailto ou texte), et le NOM DU DIRIGEANT (recherche existante).
 *
 * Méthode : UNE SEULE lecture de la page d'accueil par entreprise
 * (la même lecture sert au dirigeant, à l'email et au diagnostic),
 * dans un budget de temps borné — jamais d'échec du scraping.
 */
import { chercherDirigeant } from "./proprietaire";
import type { EntrepriseScraped } from "./types";

/** Verdict de la qualité du site d'un prospect. */
export type VerdictSite = "a-refaire" | "moyen" | "correct";

/** Diagnostic du site web d'un prospect (page d'accueil). */
export type QualiteSite = {
  /** Plateforme / constructeur du site (WordPress, Wix…). */
  plateforme?: string;
  /** Année de dernière mise à jour (année du copyright), si trouvée. */
  anneeMiseAJour?: number;
  /** Le site est-il servi en HTTPS ? */
  https: boolean;
  /** La page déclare-t-elle une version mobile (meta viewport) ? */
  mobile: boolean;
  /** La page a-t-elle un titre (<title>) ? */
  titre: boolean;
  /** La page a-t-elle une meta description ? */
  metaDescription: boolean;
  /** La page a-t-elle un titre principal (H1) ? */
  h1: boolean;
  /** Poids du HTML de la page d'accueil (Ko). */
  poidsKo: number;
  /** Score de qualité du site, de 0 (à refaire) à 100 (correct). */
  score: number;
  /** Verdict lisible : « À refaire », « Moyen » ou « Correct ». */
  verdict: VerdictSite;
  /** Les problèmes trouvés, en français, dans l'ordre d'importance. */
  problemes: string[];
};

/** Libellés affichables des verdicts. */
export const VERDICTS_LIBELLES: Record<VerdictSite, string> = {
  "a-refaire": "Site à refaire",
  moyen: "Site moyen",
  correct: "Site correct",
};

/** Ton de pastille correspondant au verdict (éléments.tsx). */
export const VERDICTS_TONS: Record<VerdictSite, "alerte" | "neutre" | "valide"> = {
  "a-refaire": "alerte",
  moyen: "neutre",
  correct: "valide",
};

/* ---------- Détection de la plateforme du site ---------- */

const PLATEFORMES: { nom: string; motifs: RegExp }[] = [
  { nom: "WordPress", motifs: /\/wp-content\/|\/wp-includes\/|wp-emoji|wp-json|name=["']generator["'][^>]*content=["']WordPress/i },
  { nom: "Wix", motifs: /wix(?:static|static\.com)|X-Wix|name=["']generator["'][^>]*content=["']Wix|\.wix\.com/i },
  { nom: "Shopify", motifs: /cdn\.shopify\.com|shopify\.theme|Shopify\.analytics/i },
  { nom: "Squarespace", motifs: /squarespace|static1\.squarespace|name=["']generator["'][^>]*content=["']Squarespace/i },
  { nom: "Webflow", motifs: /webflow|wf-page|wf-site|assets\.website-files\.com/i },
  { nom: "Joomla", motifs: /name=["']generator["'][^>]*content=["']Joomla|\/media\/jui\//i },
  { nom: "Drupal", motifs: /name=["']generator["'][^>]*content=["']Drupal|\/sites\/default\/files\//i },
  { nom: "PrestaShop", motifs: /prestashop/i },
  { nom: "GoDaddy", motifs: /godaddywebsites|img1\.wsimg\.com|starfield/i },
  { nom: "Jimdo", motifs: /jimdo|jimstatic/i },
  { nom: "Weebly", motifs: /weebly/i },
  { nom: "Duda", motifs: /duda|dudasites|dudamobile/i },
  { nom: "Odoo", motifs: /odoo|\/web\/static\/lib\//i },
  { nom: "E-monsite", motifs: /e-monsite|emonsite/i },
  { nom: "SiteW", motifs: /sitew/i },
  { nom: "Blogger", motifs: /blogger|blogspot/i },
  { nom: "Carrd", motifs: /carrd\.co/i },
  { nom: "Tilda", motifs: /tilda|tildacdn/i },
  { nom: "Ghost", motifs: /ghost-sdk|content\/images\/size/i },
];

/** Détecte la plateforme depuis le HTML de la page d'accueil. */
function detecterPlateforme(html: string): string | undefined {
  for (const p of PLATEFORMES) {
    if (p.motifs.test(html)) return p.nom;
  }
  /* Repli honnête : la balise generator quand elle existe. */
  const m = html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']{2,40})["']/i);
  if (m) return m[1].trim();
  return undefined;
}

/* ---------- Année de dernière mise à jour (copyright) ---------- */

/** Dernière année de copyright mentionnée sur la page (la plus
 * récente des mentions © / Copyright / (c) suivies d'une année). */
function extraireAnneeMaj(html: string): number | undefined {
  const annees: number[] = [];
  const re = /(?:©|&copy;|&#169;|copyright|\(c\))[\s\u00A0:;-]{0,24}((?:19|20)\d{2})/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const a = Number(m[1]);
    if (a >= 1995 && a <= new Date().getFullYear() + 1) annees.push(a);
  }
  return annees.length ? Math.max(...annees) : undefined;
}

/* ---------- Email de l'entreprise sur la page ---------- */

/** Domaines d'images/pièces à ne jamais prendre pour un email. */
const EXTENSIONS_INTERDITES = /\.(png|jpe?g|gif|webp|svg|css|js|pdf|ico|woff2?|mp4)$/i;

/** DÉOBFUSCATION Cloudflare : de nombreux sites protègent
 * les emails par /cdn-cgi/l/email-protection#<hex> ou
 * data-cfemail="<hex>". L'hex se décode par XOR : le premier octet
 * est la clé, les suivants forment l'adresse. (Méthode publique,
 * documentée par Cloudflare.) */
function deobfusquerCfEmail(hex: string): string | null {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length < 8 || hex.length % 2 !== 0) return null;
  const octets: number[] = [];
  for (let i = 0; i < hex.length; i += 2) octets.push(parseInt(hex.slice(i, i + 2), 16));
  const cle = octets[0];
  let adresse = "";
  for (let i = 1; i < octets.length; i++) adresse += String.fromCharCode(octets[i] ^ cle);
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(adresse) ? adresse : null;
}

/** Cherche un email de contact sur la page —, méthode des
 * meilleurs scrapeurs (Outscraper / Apify / GHL) :
 * 1. les emails OBFUSQUÉS par Cloudflare (souvent les seuls) ;
 * 2. le JSON-LD (LocalBusiness / Organization → contactPoint.email)
 * l'email STRUCTURÉ, le plus fiable ;
 * 3. les liens mailto: ;
 * 4. le texte brut.
 * Ignore les emails d'images et les adresses techniques. */
export function chercherEmailDansHtml(html: string): string | undefined {
  const candidats: string[] = [];
  /* 1. Cloudflare obfusqué. */
  for (const m of html.matchAll(/(?:data-cfemail="|cdn-cgi\/l\/email-protection#)([0-9a-f]{16,})/gi)) {
    const decode = deobfusquerCfEmail(m[1]);
    if (decode) candidats.push(decode);
  }
  /* 2. JSON-LD (balises <script type="application/ld+json">). */
  for (const bloc of html.matchAll(/<script[^>]+ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const donnees = JSON.parse(bloc[1].trim());
      const pile: unknown[] = Array.isArray(donnees) ? [...donnees] : [donnees];
      while (pile.length > 0) {
        const noeud = pile.pop();
        if (!noeud || typeof noeud !== "object") continue;
        const objet = noeud as Record<string, unknown>;
        if (typeof objet.email === "string") candidats.push(objet.email);
        const cp = objet.contactPoint;
        if (Array.isArray(cp)) {
          for (const c of cp as unknown[]) {
            if (c && typeof c === "object" && typeof (c as Record<string, unknown>).email === "string") {
              candidats.push((c as Record<string, unknown>).email as string);
            }
          }
        } else if (cp && typeof cp === "object" && typeof (cp as Record<string, unknown>).email === "string") {
          candidats.push((cp as Record<string, unknown>).email as string);
        }
        for (const v of Object.values(objet)) if (v && typeof v === "object") pile.push(v);
      }
    } catch {
      /* JSON-LD mal formé : on ignore. */
    }
  }
  /* 3. Liens mailto. */
  for (const m of html.matchAll(/mailto:([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/gi)) candidats.push(m[1]);
  /* 4. Texte brut. */
  const texte = html.replace(/<[^>]+>/g, " ");
  for (const m of texte.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi)) candidats.push(m[0]);
  for (const c of candidats) {
    const e = c.toLowerCase().replace(/[.,;:]+$/, "");
    if (EXTENSIONS_INTERDITES.test(e)) continue;
    /* Adresses techniques / d'exemple à ignorer. */
    if (/(sentry|example|wixpress|\.png|\.jpg|domaine|email@|test@|no-?reply|noreply)/i.test(e)) continue;
    return e;
  }
  return undefined;
}

/* ---------- Réseaux sociaux de l'entreprise ---------- */

/** Détecte les réseaux sociaux de l'entreprise sur sa page :
 * liens <a href> publics + JSON-LD sameAs (méthode documentée de
 * GoHighLevel et Outscraper). Ignore les liens de PARTAGE
 * (sharer, share, intent) et les liens vers les PROFILS du site
 * lui-même. */
export function extraireReseauxSociaux(html: string): EntrepriseScraped["reseauxSociaux"] {
  const reseaux: NonNullable<EntrepriseScraped["reseauxSociaux"]> = {};
  const urls: string[] = [];
  for (const m of html.matchAll(/href=["'](https?:\/\/[^"']{6,200})["']/gi)) urls.push(m[1]);
  for (const bloc of html.matchAll(/<script[^>]+ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const donnees = JSON.parse(bloc[1].trim());
      const pile: unknown[] = Array.isArray(donnees) ? [...donnees] : [donnees];
      while (pile.length > 0) {
        const noeud = pile.pop();
        if (!noeud || typeof noeud !== "object") continue;
        const objet = noeud as Record<string, unknown>;
        if (Array.isArray(objet.sameAs)) for (const u of objet.sameAs) if (typeof u === "string") urls.push(u);
        for (const v of Object.values(objet)) if (v && typeof v === "object") pile.push(v);
      }
    } catch {
      /* JSON-LD mal formé : on ignore. */
    }
  }
  for (const u of urls) {
    const url = u.replace(/&amp;/g, "&");
    if (/sharer|share\?|intent\/tweet|\/plugins\//i.test(url)) continue; // liens de partage, pas des profils
    if (!reseaux.facebook && /(?:https?:\/\/)?(?:www\.|m\.|web\.)?facebook\.com\/(?!sharer|share|plugins|dialog|login|tr)([A-Za-z0-9._\-/]{2,80})/i.test(url)) {
      reseaux.facebook = url;
    } else if (!reseaux.instagram && /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{2,60})/i.test(url)) {
      reseaux.instagram = url;
    } else if (!reseaux.linkedin && /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/(?:company|in|school)\/[A-Za-z0-9._\-%]{2,80}/i.test(url)) {
      reseaux.linkedin = url;
    } else if (!reseaux.x && /(?:https?:\/\/)?(?:www\.)?(?:twitter|x)\.com\/([A-Za-z0-9_]{2,30})/i.test(url)) {
      reseaux.x = url;
    } else if (!reseaux.tiktok && /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([A-Za-z0-9._]{2,40})/i.test(url)) {
      reseaux.tiktok = url;
    } else if (!reseaux.youtube && /(?:https?:\/\/)?(?:www\.)?youtube\.com\/(?:@|channel\/|c\/)([A-Za-z0-9._\-]{2,60})/i.test(url)) {
      reseaux.youtube = url;
    }
  }
  return Object.keys(reseaux).length > 0 ? reseaux : undefined;
}

/* ---------- Score prospect composite ---------- */

/** SCORE PROSPECT (modèle « Prospect Score » de GoHighLevel,
 * adapté au service de création de sites) : de 0 à 100, ce qui
 * rend ce prospect PRIORITAIRE pour la prospection —
 * - SANS SITE WEB : +45 (besoin de création immédiat) ;
 * - site À REFAIRE (diagnostic) : +40 ; MOYEN : +22 ; CORRECT : +5 ;
 * - site non mis à jour depuis 4 ans ou plus : +8 ;
 * - EMAIL trouvé : +15 (joignable directement) ;
 * - TÉLÉPHONE trouvé : +7 ;
 * - réseaux sociaux détectés : +3 (autre canal d'approche) ;
 * - nom du DIRIGEANT trouvé : +5 (message personnalisable).
 * Plafonné à 100. */
export function calculerScoreProspect(e: EntrepriseScraped): number {
  let score = 0;
  if (!e.siteWebPresent) score += 45;
  else if (e.qualiteSite) {
    if (e.qualiteSite.verdict === "a-refaire") score += 40;
    else if (e.qualiteSite.verdict === "moyen") score += 22;
    else score += 5;
    if (e.qualiteSite.anneeMiseAJour && new Date().getFullYear() - e.qualiteSite.anneeMiseAJour >= 4) score += 8;
  }
  if (e.email) score += 15;
  if (e.telephone) score += 7;
  if (e.reseauxSociaux) score += 3;
  if (e.dirigeant) score += 5;
  return Math.max(0, Math.min(100, score));
}

/* ---------- Le diagnostic complet d'une page d'accueil ---------- */

/** Analyse le HTML d'une page d'accueil → diagnostic + score. */
export function analyserPageSite(
  html: string,
  infos: { https: boolean; tailleOctets: number; url: string },
): QualiteSite {
  const problemes: string[] = [];
  let score = 100;

  /* HTTPS */
  const https = infos.https;
  if (!https) {
    score -= 25;
    problemes.push("Le site n'est pas sécurisé (pas de HTTPS) — les navigateurs affichent « non sécurisé »");
  }
  /* Version mobile */
  const mobile = /<meta[^>]+name=["']viewport["']/i.test(html);
  if (!mobile) {
    score -= 20;
    problemes.push("Pas de version mobile : le site est difficile à lire sur téléphone");
  }
  /* Titre de page */
  const titre = /<title[^>]*>\s*\S[\s\S]{0,200}?<\/title>/i.test(html);
  if (!titre) {
    score -= 10;
    problemes.push("Titre de page manquant (le nom de l'onglet et le résultat Google)");
  }
  /* Meta description */
  const metaDescription = /<meta[^>]+name=["']description["'][^>]+content=["'][^"']{10,}["']/i.test(html);
  if (!metaDescription) {
    score -= 10;
    problemes.push("Description Google manquante (le texte sous le site dans les résultats)");
  }
  /* H1 */
  const h1 = /<h1[\s>]/i.test(html);
  if (!h1) {
    score -= 10;
    problemes.push("Titre principal (H1) manquant — compliqué pour Google");
  }
  /* Poids de la page */
  const poidsKo = Math.max(1, Math.round(infos.tailleOctets / 1024));
  if (poidsKo > 1500) {
    score -= 18;
    problemes.push(`Page très lourde (${poidsKo} Ko de HTML seul)`);
  } else if (poidsKo > 750) {
    score -= 10;
    problemes.push(`Page lourde (${poidsKo} Ko de HTML seul)`);
  }
  /* Année de mise à jour */
  const anneeMiseAJour = extraireAnneeMaj(html);
  if (anneeMiseAJour) {
    const ecart = new Date().getFullYear() - anneeMiseAJour;
    if (ecart >= 7) {
      score -= 18;
      problemes.push(`Site qui semble ne plus être mis à jour depuis ${anneeMiseAJour}`);
    } else if (ecart >= 4) {
      score -= 10;
      problemes.push(`Dernière mise à jour visible : ${anneeMiseAJour}`);
    }
  }
  /* Technologies mortes */
  if (/<object[^>]+\.swf|<embed[^>]+\.swf/i.test(html)) {
    score -= 20;
    problemes.push("Technologie Flash obsolète (plus lisible par les navigateurs)");
  }
  if (/<frameset/i.test(html)) {
    score -= 15;
    problemes.push("Structure « frames » des années 2000");
  }

  score = Math.max(4, Math.min(100, score));
  const verdict: VerdictSite = score < 55 ? "a-refaire" : score < 75 ? "moyen" : "correct";
  return {
    plateforme: detecterPlateforme(html),
    anneeMiseAJour,
    https,
    mobile,
    titre,
    metaDescription,
    h1,
    poidsKo,
    score,
    verdict,
    problemes,
  };
}

/* ---------- Enrichissement d'un lot d'entreprises ---------- */

/** Pages de contact classiques où chercher l'email quand la page
 * d'accueil n'en montre pas (méthode Outscraper / Apify : la page
 * contact est la source n° 1 des emails d'entreprises). */
const PAGES_CONTACT = ["/contact", "/contact-us", "/contact.html", "/nous-contacter", "/mentions-legales"];

/** Diagnostic du site web d'une entreprise : UNE SEULE lecture de sa
 * page d'accueil, qui sert AUSSI au nom du dirigeant et à l'email.
 * Retourne null si le site ne répond pas (rien n'échoue).
 *
 * FINI LES FAUX « SITE CASSÉ » (demande de l'éditeur : « le
 * résultat dit que le site est cassé mais le site fonctionne très
 * bien quand je le vérifie moi-même ») : DEUX tentatives à délais
 * progressifs (8 s puis 12 s — un serveur lent à froid répond à
 * la seconde), repli HTTP quand HTTPS échoue, et les refus 4xx
 * (anti-robots) comptent comme un site VIVANT — seul un serveur
 * réellement injoignable ou en erreur est déclaré muet. */
async function diagnostiquerSite(
  siteWeb: string,
): Promise<{ html: string; https: boolean; taille: number } | null> {
  let base: URL;
  try {
    base = new URL(/^https?:\/\//i.test(siteWeb) ? siteWeb : `https://${siteWeb}`);
  } catch {
    return null;
  }
  const lire = async (url: string, timeoutMs: number) => {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "User-Agent": "SteveMarketing-Scraping/1.0 (back-office; https://stevensakpovi.vercel.app)",
          "Accept-Language": "fr,fr-FR;q=0.9,en;q=0.6",
        },
      });
      if (!res.ok && res.status >= 500) return null;
      const texte = await res.text().catch(() => null);
      if (!texte) return null;
      const httpsFinal = new URL(res.url).protocol === "https:";
      return { html: texte, https: httpsFinal, taille: texte.length };
    } catch {
      return null;
    }
  };
  const premiere = await lire(base.toString(), 8000);
  if (premiere) return premiere;
  /* Seconde tentative : délai élargi, puis repli HTTP pour les
   * rares sites servis sans HTTPS. */
  const seconde = await lire(base.toString(), 12000);
  if (seconde) return seconde;
  if (base.protocol === "https:") {
    const http = await lire(`http://${base.host}${base.pathname}`, 8000);
    if (http) return http;
  }
  return null;
}

/** va chercher l'email (et les réseaux sociaux) sur la
 * PAGE CONTACT du site quand la page d'accueil n'a rien donné :
 * au plus `maxPages` pages contact, dans le budget de temps restant.
 * Retourne le HTML de la page lue (souvent utile aux réseaux). */
async function chercherSurPagesContact(
  siteWeb: string,
  emailsTrouves: boolean,
  deja: { reseaux?: NonNullable<EntrepriseScraped["reseauxSociaux"]> } | null,
  maxPages: number,
): Promise<{ email?: string; reseaux?: NonNullable<EntrepriseScraped["reseauxSociaux"]> } | null> {
  let base: URL;
  try {
    base = new URL(/^https?:\/\//i.test(siteWeb) ? siteWeb : `https://${siteWeb}`);
  } catch {
    return null;
  }
  if (emailsTrouves && deja?.reseaux) return null; // rien à chercher de plus
  let email: string | undefined;
  let reseaux = deja?.reseaux;
  let lues = 0;
  for (const chemin of PAGES_CONTACT) {
    if (lues >= maxPages) break;
    if (email && reseaux) break;
    const page = await diagnostiquerSite(new URL(chemin, base).toString());
    if (!page) continue;
    lues += 1;
    if (!email) {
      const trouve = chercherEmailDansHtml(page.html);
      if (trouve) email = trouve;
    }
    if (!reseaux) reseaux = extraireReseauxSociaux(page.html) ?? undefined;
  }
  if (!email && !reseaux) return null;
  return { email, reseaux };
}

/** Enrichit les entreprises QUI ONT UN SITE WEB : diagnostic complet
 * (qualité, plateforme, année, problèmes) + email de la page +
 * nom du dirigeant — au plus `max` sites, par vagues de
 * `parallele`, dans un BUDGET DE TEMPS pour garder la réponse
 * rapide. Une seule lecture de page d'accueil par entreprise.
 *
 * renforcement inspiré des meilleurs
 * scrapeurs (GoHighLevel, Outscraper, Apify), SANS rien retirer :
 * - email cherché aussi dans le JSON-LD et les emails OBFUSQUÉS
 * Cloudflare, puis sur les PAGES CONTACT si l'accueil n'a rien
 * donné (au plus 2 pages, dans le budget) ;
 * - RÉSEAUX SOCIAUX détectés (Facebook, Instagram, LinkedIn, X,
 * TikTok, YouTube — liens <a> et JSON-LD sameAs) ;
 * - SCORE PROSPECT composite calculé pour TOUTES les entreprises
 * du lot (avec ou sans site) : la priorité de prospection. */
export async function enrichirSites(
  entreprises: EntrepriseScraped[],
  options: { max?: number; parallele?: number; budgetMs?: number } = {},
): Promise<void> {
  const max = options.max ?? 12;
  const parallele = options.parallele ?? 4;
  const budgetMs = options.budgetMs ?? 26_000;
  const cibles = entreprises.filter((e) => e.siteWeb && e.siteWebPresent).slice(0, max);
  const debut = Date.now();
  for (let i = 0; i < cibles.length; i += parallele) {
    if (Date.now() - debut > budgetMs) break; // budget écoulé : on s'arrête là
    const lot = cibles.slice(i, i + parallele);
    await Promise.all(
      lot.map(async (e) => {
        const page = await diagnostiquerSite(e.siteWeb as string);
        if (!page) {
          /* le site NE RÉPOND PAS : c'est un site CASSÉ
           * (délai dépassé, erreur serveur…) — exactement la cible
           * demandée par l'éditeur. Marqué pour que le filtre
           * « avec site web » (sites à problèmes) le RETIENNE. */
          e.siteMuet = true;
          return;
        }
        e.qualiteSite = analyserPageSite(page.html, {
          https: page.https,
          tailleOctets: page.taille,
          url: e.siteWeb as string,
        });
        /* réseaux sociaux de l'accueil. */
        e.reseauxSociaux = extraireReseauxSociaux(page.html) ?? undefined;
        if (!e.email) {
          const email = chercherEmailDansHtml(page.html);
          if (email) e.email = email;
        }
        e.dirigeant = await chercherDirigeant(e.siteWeb, page.html);
        /* l'email manque encore ? PAGES CONTACT (au plus
         * 2, dans le budget) : c'est LA source des emails. */
        if (!e.email && Date.now() - debut < budgetMs) {
          const surContact = await chercherSurPagesContact(e.siteWeb as string, false, { reseaux: e.reseauxSociaux }, 2);
          if (surContact?.email) e.email = surContact.email;
          if (surContact?.reseaux) e.reseauxSociaux = surContact.reseaux;
        }
      }),
    );
  }
  /* SCORE PROSPECT pour TOUTES les entreprises (même
   * sans site : ce sont souvent les meilleurs prospects). */
  for (const e of entreprises) e.scoreProspect = calculerScoreProspect(e);
}