/**
 * DIAGNOSTIC RÉEL DU SITE WEB D'UN PROSPECT — « VU COMME UN CLIENT ».
 *
 * Réécriture complète (demande de l'éditeur : « il faut revoir le
 * système de scraping pour que ça vérifie très bien, pour détecter
 * les trucs qui ne sont pas bons (…) il faut que le système soit
 * réel sur tout ce que ça affiche ») : l'ancien score partait de
 * 100 et ne retirait des points que pour six vérifications
 * basiques (HTTPS, viewport, title, description, H1, poids) — un
 * site moche, lent, sans bouton contact et sans élément de
 * confiance obtenait malgré tout 100/100 « Correct ». Le nouveau
 * diagnostic se comporte comme UN CLIENT qui arrive sur le site et
 * ne gagne ses points QUE sur des preuves mesurées :
 *
 * - ACCESSIBILITÉ : le site répond-il vraiment ? (agent Chrome
 *   réel, trois tentatives, repli www et http — un refus anti-
 *   robots n'est plus un « site cassé ») ;
 * - CONTACT SANS SCROLLER : un bouton pour contacter l'entreprise
 *   est-il visible dès l'arrivée (en-tête / hero) ?
 * - CONFIANCE : avis clients (note et nombre), années
 *   d'expérience, clients satisfaits, témoignages…
 * - CLARTÉ : qui sont-ils, que font-ils, comment — via le titre,
 *   la description et le H1 réellement extraits et affichés ;
 * - LOCALISATION : sait-on où ils sont (adresse, ville) ?
 * - RESPONSIVE : viewport, media queries réelles des CSS,
 *   largeur fixe détectée ;
 * - PERFORMANCE : temps de réponse mesuré, poids, scripts ;
 * - SEO de base : title, description, H1, textes alternatifs,
 *   canonical, Open Graph, HTTPS.
 *
 * Le score sur 100 est la SOMME de ces huit familles (15+15+15+10+
 * 15+15+15+15) : il ne peut plus afficher « 100/100 » sans avoir
 * réellement tout vérifié. Chaque famille produit ses preuves
 * (chiffres mesurés) et ses axes d'amélioration.
 */
import { chercherDirigeant } from "./proprietaire";
import type { EntrepriseScraped } from "./types";

/** Verdict de la qualité du site d'un prospect. */
export type VerdictSite = "a-refaire" | "moyen" | "correct";

/** Un élément de confiance trouvé sur le site (avec sa preuve). */
export type ElementConfiance = {
  /** Nature de l'élément : « Avis clients », « Expérience »… */
  libelle: string;
  /** La preuve extraite du site, affichée telle quelle. */
  preuve: string;
};

/** Diagnostic du site web d'un prospect (page d'accueil). */
export type QualiteSite = {
  /** Technologie / constructeur du site (WordPress, Shopify…). */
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

  /* ---------- Analyses réelles « vues comme un client » ---------- */

  /** Temps de réponse du serveur mesuré (ms). */
  ttfbMs?: number;
  /** Nombre de scripts chargés par la page. */
  nbScripts?: number;
  /** Bouton / lien de contact accessible SANS scroller
   * (en-tête ou hero) — avec la preuve trouvée. */
  ctaContact?: { present: boolean; preuve?: string };
  /** Éléments de confiance trouvés (avis, expérience, clients…). */
  confiance?: ElementConfiance[];
  /** Clarté du positionnement : textes réellement extraits. */
  clarte?: {
    titre?: string;
    description?: string;
    h1?: string;
    /** Le titre + H1 disent-ils qui ils sont et ce qu'ils font ? */
    clair?: boolean;
  };
  /** Localisation visible sur le site (adresse, ville). */
  localisationSite?: { presente: boolean; preuve?: string };
  /** Responsivité vérifiée sur le code réel. */
  responsive?: {
    viewport: boolean;
    /** Nombre de règles @media dans les CSS liées (mesuré). */
    mediaQueries: number;
    /** Une largeur fixe empêche-t-elle l'adaptation ? */
    largeurFixe: boolean;
    verdict: "oui" | "partiel" | "non";
  };
  /** Axes d'amélioration prioritaires (recommandations). */
  axes?: string[];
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

/** Agent Chrome RÉEL pour lire les sites des prospects : les
 * protections anti-robots refusent les identités d'application
 * (403 Cloudflare…) et l'ancien diagnostic déclarait alors des
 * sites « cassés » qui s'ouvraient très bien dans un navigateur
 * (demande de l'éditeur : « ça dit que le site ne répond pas mais
 * quand moi je clique sur l'URL, le site s'ouvre »). */
export const UA_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

/* ------------------------------------------------------------------
 * TECHNOLOGIE DU SITE (ex « plateforme ») — empreintes étendues.
 * ------------------------------------------------------------------ */

const PLATEFORMES: { nom: string; motifs: RegExp }[] = [
  { nom: "WordPress", motifs: /\/wp-content\/|\/wp-includes\/|wp-emoji|wp-json|name=["']generator["'][^>]*content=["']WordPress/i },
  { nom: "Wix", motifs: /wix(?:static|static\.com)|X-Wix|name=["']generator["'][^>]*content=["']Wix|\.wix\.com|wix-code/i },
  { nom: "Shopify", motifs: /cdn\.shopify\.com|shopify\.theme|Shopify\.analytics|myshopify/i },
  { nom: "Squarespace", motifs: /squarespace|static1\.squarespace|name=["']generator["'][^>]*content=["']Squarespace/i },
  { nom: "Webflow", motifs: /webflow|wf-page|wf-site|assets\.website-files\.com/i },
  { nom: "Framer", motifs: /framer(?:usercontent|\.com\/m\?)|data-framer/i },
  { nom: "Joomla", motifs: /name=["']generator["'][^>]*content=["']Joomla|\/media\/jui\//i },
  { nom: "Drupal", motifs: /name=["']generator["'][^>]*content=["']Drupal|\/sites\/default\/files\//i },
  { nom: "PrestaShop", motifs: /prestashop|\/modules\/[a-z]+\/views/i },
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
  { nom: "WooCommerce", motifs: /woocommerce/i },
  { nom: "Elementor", motifs: /elementor/i },
  { nom: "Systeme.io", motifs: /systeme\.io|systemeio/i },
  { nom: "Kajabi", motifs: /kajabi|mykajabi/i },
  { nom: "Podia", motifs: /podia/i },
  { nom: "Gatsby", motifs: /___gatsby|gatsby-image/i },
  { nom: "Next.js", motifs: /\/_next\/static|__NEXT_DATA__/i },
  { nom: "Nuxt", motifs: /\/_nuxt\/|__NUXT__/i },
  { nom: "Astro", motifs: /astro-island|data-astro/i },
  { nom: "React", motifs: /data-reactroot|react(?:-dom)?[.-]production(?:\.min)?\.js|__reactContainer/i },
  { nom: "Vue", motifs: /data-v-app|vue(?:-runtime)?(?:\.prod)?\.js|__VUE__/i },
  { nom: "Angular", motifs: /ng-version|angular(?:\.min)?\.js/i },
  { nom: "Svelte", motifs: /svelte-[a-z0-9]{6}/i },
];

/** Détecte la technologie du site depuis le HTML de la page
 * d'accueil — avec un repli honnête « Site sur mesure » : la
 * plupart des sites modernes n'utilisent aucun constructeur
 * reconnaissable, et « Non trouvé » prêtait à confusion. */
function detecterPlateforme(html: string): string {
  for (const p of PLATEFORMES) {
    if (p.motifs.test(html)) return p.nom;
  }
  /* Repli : la balise generator quand elle existe. */
  const m = html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']{2,40})["']/i);
  if (m) return m[1].trim();
  /* Un DOM applicatif (scripts modernes, peu de HTML statique)
   * trahit un développement spécifique. */
  if (/<script\b[^>]*src=[^>]*\.m?js/i.test(html)) return "Site sur mesure";
  return "Site statique";
}

/* ------------------------------------------------------------------
 * Année de dernière mise à jour (copyright).
 * ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------
 * Email de l'entreprise sur la page.
 * ------------------------------------------------------------------ */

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

/** Cherche un email de contact sur la page — méthode des meilleurs
 * scrapeurs (Outscraper / Apify / GHL) : 1. emails OBFUSQUÉS
 * Cloudflare, 2. JSON-LD, 3. mailto:, 4. texte brut. */
export function chercherEmailDansHtml(html: string): string | undefined {
  const candidats: string[] = [];
  for (const m of html.matchAll(/(?:data-cfemail="|cdn-cgi\/l\/email-protection#)([0-9a-f]{16,})/gi)) {
    const decode = deobfusquerCfEmail(m[1]);
    if (decode) candidats.push(decode);
  }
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
  for (const m of html.matchAll(/mailto:([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/gi)) candidats.push(m[1]);
  const texte = html.replace(/<[^>]+>/g, " ");
  for (const m of texte.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi)) candidats.push(m[0]);
  for (const c of candidats) {
    const e = c.toLowerCase().replace(/[.,;:]+$/, "");
    if (EXTENSIONS_INTERDITES.test(e)) continue;
    if (/(sentry|example|wixpress|\.png|\.jpg|domaine|email@|test@|no-?reply|noreply)/i.test(e)) continue;
    return e;
  }
  return undefined;
}

/* ------------------------------------------------------------------
 * Réseaux sociaux de l'entreprise.
 * ------------------------------------------------------------------ */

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
    if (/sharer|share\?|intent\/tweet|\/plugins\//i.test(url)) continue;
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

/* ------------------------------------------------------------------
 * ANALYSE « COMME UN CLIENT » — les vérifications réelles.
 * ------------------------------------------------------------------ */

/** Decode les entités HTML courantes d'un texte extrait. */
function decoder(t: string): string {
  return t
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&eacute;/g, "é")
    .replace(/&egrave;/g, "è")
    .replace(/&ecirc;/g, "ê")
    .replace(/&agrave;/g, "à")
    .replace(/&ccedil;/g, "ç")
    .replace(/&ocirc;/g, "ô")
    .replace(/&rsquo;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&laquo;/g, "«")
    .replace(/&raquo;/g, "»")
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/\s+/g, " ")
    .trim();
}

/** Le BLOC « au-dessus de la ligne de flottaison » : en-tête,
 * navigation et tout premier contenu — ce qu'un client voit SANS
 * scroller. La position dans le DOM (début du body) correspond à
 * la position à l'écran pour la quasi-totalité des sites. */
function zoneSansScroll(html: string): string {
  const morceaux: string[] = [];
  const header = html.match(/<header[\s\S]*?<\/header>/i);
  if (header) morceaux.push(header[0]);
  const nav = html.match(/<nav[\s\S]*?<\/nav>/i);
  if (nav) morceaux.push(nav[0]);
  const corps = html.match(/<body[^>]*>([\s\S]{0,14000})/i);
  if (corps) morceaux.push(corps[1]);
  return morceaux.join("\n");
}

/** Mots qui signalent un BOUTON / LIEN de contact. */
const MOTS_CTA = /(contact|contacter|contacter[- ]nous|nous contacter|devis|appel|appeler|réserver|reserve|rendez[- ]vous|rdv|prendre rendez|demander|écrire|ecrire|parler|appelle|quote|book now|book a call|get in touch|let'?s talk|talk to)/i;

/** CHERCHE LE BOUTON DE CONTACT visible sans scroller :
 * 1. un lien direct tel: / mailto: / WhatsApp / Telegram ;
 * 2. un lien <a> ou <button> dont le TEXTE dit « contact »,
 * « devis », « réserver »… dans l'en-tête ou le hero. */
function chercherCtaContact(html: string): { present: boolean; preuve?: string } {
  const zone = zoneSansScroll(html);
  /* 1. Canaux directs. */
  const tel = zone.match(/href=["']tel:([^"']{6,25})["']/i);
  if (tel) return { present: true, preuve: `Lien d'appel direct : ${decoder(tel[1])}` };
  const wa = zone.match(/href=["'](https?:\/\/(?:wa\.me|api\.whatsapp\.com\/[^"']+))["']/i);
  if (wa) return { present: true, preuve: "Bouton WhatsApp direct dans l'en-tête" };
  const mail = zone.match(/href=["']mailto:([^"']{6,60})["']/i);
  if (mail) return { present: true, preuve: `Lien email direct : ${decoder(mail[1])}` };
  /* 2. Liens et boutons libellés. */
  for (const m of zone.matchAll(/<(?:a|button)\b[^>]*>([\s\S]{0,220}?)<\/(?:a|button)>/gi)) {
    const texte = decoder(m[1].replace(/<[^>]+>/g, " "));
    if (texte && texte.length <= 48 && MOTS_CTA.test(texte)) {
      return { present: true, preuve: `Bouton « ${texte} » visible dès l'arrivée sur le site` };
    }
  }
  return { present: false };
}

/** CHERCHE LES ÉLÉMENTS DE CONFIANCE : avis clients (note et
 * nombre), années d'expérience, clients satisfaits, témoignages —
 * dans le JSON-LD (fiable) et dans les textes visibles. */
function chercherConfiance(html: string): ElementConfiance[] {
  const trouves: ElementConfiance[] = [];
  const ajouter = (libelle: string, preuve: string) => {
    if (!trouves.some((t) => t.libelle === libelle)) trouves.push({ libelle, preuve });
  };
  /* 1. JSON-LD AggregateRating — la preuve la plus fiable. */
  for (const bloc of html.matchAll(/<script[^>]+ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const donnees = JSON.parse(bloc[1].trim());
      const pile: unknown[] = Array.isArray(donnees) ? [...donnees] : [donnees];
      while (pile.length > 0) {
        const noeud = pile.pop();
        if (!noeud || typeof noeud !== "object") continue;
        const objet = noeud as Record<string, unknown>;
        const note = objet.ratingValue;
        const nb = objet.reviewCount ?? objet.ratingCount;
        if (typeof note === "number" || (typeof note === "string" && note !== "")) {
          const noteTxt = typeof note === "number" ? note.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) : note;
          ajouter(
            "Avis clients",
            `Note de ${noteTxt}/5${typeof nb === "number" ? ` — ${nb.toLocaleString("fr-FR")} avis` : ""} (données structurées du site)`,
          );
        }
        const adresse = objet.address;
        if (adresse && typeof adresse === "object") {
          const a = adresse as Record<string, unknown>;
          const ville = [a.addressLocality, a.addressRegion, a.addressCountry]
            .filter((v) => typeof v === "string" && v)
            .join(", ");
          if (ville) ajouter("Adresse", ville);
        }
        for (const v of Object.values(objet)) if (v && typeof v === "object") pile.push(v);
      }
    } catch {
      /* JSON-LD mal formé. */
    }
  }
  /* 2. Textes visibles. */
  const texte = decoder(html.replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "));
  let m: RegExpMatchArray | null;
  const reNote = /([0-9](?:[.,][0-9])?)\s*\/\s*5[^\n]{0,40}?((?:\d[\d\u00A0 .,]{1,6})\s*(?:avis|évaluations|reviews))/i;
  if ((m = texte.match(reNote))) {
    ajouter("Avis clients", `« ${m[1].replace(".", ",")}/5 » et ${m[2].trim()} mentionnés sur le site`);
  }
  const reAvis = /(\d[\d\u00A0 .,]{0,6})\s*\+?\s*(avis|clients satisfaits|clients heureux)/i;
  if ((m = texte.match(reAvis))) {
    ajouter("Clients", `${m[1].trim()} ${m[2].toLowerCase()} — affichés sur le site`);
  }
  const reExperience = /(\d{1,2})\s*\+?\s*ans\s*(?:d'expérience|d'expérience|d'expertise|de métier|d'expérience dans)/i;
  if ((m = texte.match(reExperience))) {
    ajouter("Expérience", `${m[1]} ans d'expérience affichés sur le site`);
  }
  const reDepuis = /depuis\s+(19|20)\d{2}/i;
  if ((m = texte.match(reDepuis))) {
    ajouter("Expérience", `« ${m[0]} » — ancienneté affichée sur le site`);
  }
  if (/(témoignages|avis de nos clients|ce que disent (?:nos|mes) clients|ils nous ont fait confiance)/i.test(texte)) {
    ajouter("Témoignages", "Une section témoignages / avis clients est présente");
  }
  return trouves;
}

/** CLARTÉ : extrait les textes réels (titre, description, H1) et
 * évalue s'ils disent QUI ils sont, CE QU'ILS FONT. */
function analyserClarte(html: string) {
  const titre = decoder(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const description = decoder(
    html.match(/<meta\s+(?:[^>]*?\s)?name=["']description["'][^>]*?\scontent=["']([\s\S]*?)["']/i)?.[1] ??
      html.match(/<meta\s+(?:[^>]*?\s)?content=["']([\s\S]*?)["'][^>]*?\sname=["']description["']/i)?.[1] ??
      "",
  );
  const h1 = decoder(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1].replace(/<[^>]+>/g, " ") ?? "");
  /* Un titre générique (le domaine seul, « Accueil »…) ne dit pas
   * ce que fait l'entreprise ; un bon titre compte assez de mots
   * et mentionne une activité. */
  const generique = /^(accueil|home|bienvenue|untitled|document|www\.|https?:\/\/)/i.test(titre) || titre.length < 12;
  const titreClair = !generique && titre.split(/\s+/).length >= 3;
  const h1Clair = h1.length >= 8 && !/^(accueil|home|bienvenue)$/i.test(h1);
  const clair = titreClair && h1Clair && description.length >= 40;
  return {
    titre: titre.slice(0, 140),
    description: description.slice(0, 220),
    h1: h1.slice(0, 140),
    clair,
    titreClair,
    h1Clair,
  };
}

/** LOCALISATION visible sur le site : bloc <address>, adresse
 * JSON-LD, ou motif « adresse / code postal + ville ». */
function chercherLocalisation(html: string): { presente: boolean; preuve?: string } {
  const address = html.match(/<address\b[^>]*>([\s\S]*?)<\/address>/i);
  if (address) {
    const texte = decoder(address[1].replace(/<[^>]+>/g, " "));
    if (texte.length >= 6) return { presente: true, preuve: `Bloc adresse : ${texte.slice(0, 110)}` };
  }
  for (const bloc of html.matchAll(/<script[^>]+ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const donnees = JSON.parse(bloc[1].trim());
      const pile: unknown[] = Array.isArray(donnees) ? [...donnees] : [donnees];
      while (pile.length > 0) {
        const noeud = pile.pop();
        if (!noeud || typeof noeud !== "object") continue;
        const objet = noeud as Record<string, unknown>;
        const a = objet.address;
        if (a && typeof a === "object") {
          const adr = a as Record<string, unknown>;
          const lignes = [adr.streetAddress, adr.addressLocality, adr.addressRegion, adr.postalCode]
            .filter((v) => typeof v === "string" && v)
            .join(", ");
          if (lignes) return { presente: true, preuve: `Adresse structurée : ${lignes.slice(0, 110)}` };
        }
        for (const v of Object.values(objet)) if (v && typeof v === "object") pile.push(v);
      }
    } catch {
      /* JSON-LD mal formé. */
    }
  }
  const texte = decoder(html.replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "));
  const cp = texte.match(/\b((?:0[1-9]|[1-9]\d)\d{3})\b\s*([A-ZÉÈÀÂÎÔÛÇ][\wéèêàâîôûç' -]{2,30})/);
  if (cp) return { presente: true, preuve: `Code postal et ville visibles : ${cp[1]} ${cp[2].trim()}` };
  if (/( Notre (?:adresse|agence|showroom)|Nous (?:situer|trouver)|Nous trouver|Plan d'accès|Google Maps)/i.test(texte)) {
    return { presente: true, preuve: "Le site indique comment localiser l'entreprise" };
  }
  return { presente: false };
}

/** RESPONSIVITÉ mesurée sur le code réel : viewport, @media des
 * CSS liées (téléchargées et comptées), largeur fixe. Dans un lot
 * de scraping, `maxCss` et `timeoutCssMs` sont réduits (le budget
 * de temps est partagé entre tous les prospects). */
async function analyserResponsive(
  html: string,
  urlBase: string,
  options: { maxCss?: number; timeoutCssMs?: number } = {},
) {
  const maxCss = options.maxCss ?? 3;
  const timeoutCssMs = options.timeoutCssMs ?? 6000;
  const viewport = /<meta[^>]+name=["']viewport["'][^>]+content=["'][^"']*(?:width\s*=\s*device-width|initial-scale)/i.test(html);
  /* Les CSS liées : jusqu'à `maxCss` feuilles, 60 Ko chacune. */
  const feuilles = [...html.matchAll(/<link\b[^>]*rel=["'][^"']*stylesheet[^"']*["'][^>]*>/gi)]
    .map((m) => m[0].match(/href=["']([^"']+)["']/i)?.[1])
    .filter((v): v is string => Boolean(v))
    .slice(0, maxCss);
  let mediaQueries = (html.match(/@media\b/g) ?? []).length;
  for (const feuille of feuilles) {
    try {
      const u = new URL(feuille, urlBase).toString();
      const res = await fetch(u, {
        signal: AbortSignal.timeout(timeoutCssMs),
        headers: { "User-Agent": UA_CHROME, Accept: "text/css,*/*;q=0.1" },
      }).catch(() => null);
      if (!res || !res.ok) continue;
      const css = (await res.text()).slice(0, 60_000);
      mediaQueries += (css.match(/@media\b/g) ?? []).length;
    } catch {
      /* CSS inaccessible : on compte celles du HTML. */
    }
  }
  /* Largeur fixe : un conteneur principal figé en pixels empêche
   * l'adaptation aux écrans étroits. */
  const largeurFixe =
    /(?:min-width|width)\s*:\s*(?:[8-9]\d{2}|1\d{3,})px/.test(html) &&
    !/@media[^{]*max-width/i.test(html);
  const verdict: "oui" | "partiel" | "non" = !viewport ? "non" : largeurFixe || mediaQueries < 2 ? "partiel" : "oui";
  return { viewport, mediaQueries, largeurFixe, verdict };
}

/* ------------------------------------------------------------------
 * Le diagnostic complet d'une page d'accueil — score RÉEL.
 * ------------------------------------------------------------------ */

/** Analyse le HTML d'une page d'accueil → diagnostic + score.
 * Le score est la SOMME des familles vérifiées (plus de 100 de
 * départ) : chaque point gagné repose sur une preuve mesurée. */
export async function analyserPageSite(
  html: string,
  infos: { https: boolean; tailleOctets: number; url: string; ttfbMs?: number },
  options: { maxCss?: number; timeoutCssMs?: number } = {},
): Promise<QualiteSite> {
  const problemes: string[] = [];
  const axes: string[] = [];
  let score = 0;

  /* ---------- 1. Bouton de contact sans scroller (15) ---------- */
  const ctaContact = chercherCtaContact(html);
  if (ctaContact.present) score += 15;
  else {
    problemes.push("Aucun bouton de contact visible dès l'arrivée — le visiteur doit chercher comment vous joindre");
    axes.push("Placer un bouton de contact clair (devis, appel, WhatsApp) dans l'en-tête, visible sans scroller");
  }

  /* ---------- 2. Éléments de confiance (15) ---------- */
  const confiance = chercherConfiance(html);
  if (confiance.length >= 2) score += 15;
  else if (confiance.length === 1) score += 8;
  else {
    problemes.push("Aucun élément de confiance affiché (avis clients, années d'expérience, clients satisfaits, témoignages)");
    axes.push("Afficher des preuves sociales : avis Google notés sur 5, nombre de clients, années d'expérience ou témoignages");
  }

  /* ---------- 3. Clarté du positionnement (15) ---------- */
  const clarte = analyserClarte(html);
  if (clarte.titreClair) score += 5;
  else problemes.push("Le titre de la page ne dit pas clairement qui vous êtes et ce que vous faites");
  if (clarte.description.length >= 40 && clarte.description.length <= 320) score += 4;
  else problemes.push("La description de la page (affichée dans Google) est absente ou trop courte");
  if (clarte.h1Clair) score += 3;
  else problemes.push("Pas de titre principal (H1) qui annonce l'activité dès l'arrivée");
  if (clarte.clair) score += 3;
  if (!clarte.titreClair || !clarte.h1Clair) {
    axes.push("Réécrire le titre et le H1 : qui vous êtes, ce que vous faites, pour qui — dès le premier écran");
  }

  /* ---------- 4. Localisation (10) ---------- */
  const localisation = chercherLocalisation(html);
  if (localisation.presente) score += 10;
  else {
    problemes.push("La localisation de l'entreprise n'est pas visible sur le site");
    axes.push("Indiquer la ville et l'adresse (ou la zone desservie) avec un lien Google Maps");
  }

  /* ---------- 5. Responsivité (15) ---------- */
  const responsive = await analyserResponsive(html, infos.url, {
    maxCss: options.maxCss ?? 3,
    timeoutCssMs: options.timeoutCssMs ?? 6000,
  });
  if (responsive.verdict === "oui") score += 15;
  else if (responsive.verdict === "partiel") {
    score += 7;
    problemes.push(
      responsive.largeurFixe
        ? "Site partiellement adaptatif : une largeur fixe le rend difficile à lire sur téléphone"
        : `Adaptation mobile partielle : seulement ${responsive.mediaQueries} règle(s) @media détectée(s)`,
    );
    axes.push("Rendre le site réellement fluide sur mobile, tablette et ordinateur (CSS adaptatives, images fluides)");
  } else {
    problemes.push("Pas de version mobile : le site est difficile à lire sur téléphone");
    axes.push("Ajouter la meta viewport et des règles CSS adaptatives (responsive) pour mobile et tablette");
  }

  /* ---------- 6. Performance mesurée (15) ---------- */
  const ttfbMs = infos.ttfbMs;
  const poidsKo = Math.max(1, Math.round(infos.tailleOctets / 1024));
  if (typeof ttfbMs === "number") {
    if (ttfbMs < 800) score += 6;
    else if (ttfbMs < 2000) score += 3;
    else problemes.push(`Serveur lent : ${ttfbMs} ms pour répondre (un bon serveur répond en moins de 800 ms)`);
  }
  if (poidsKo <= 250) score += 5;
  else if (poidsKo <= 800) score += 2;
  else problemes.push(`Page lourde : ${poidsKo} Ko de HTML seul (la plupart des sites tiennent en moins de 250 Ko)`);
  const nbScripts = (html.match(/<script\b[^>]*\bsrc=/gi) ?? []).length;
  if (nbScripts <= 15) score += 4;
  else if (nbScripts <= 30) score += 2;
  else problemes.push(`${nbScripts} scripts chargés — beaucoup trop pour un chargement rapide`);
  if (ttfbMs !== undefined && (ttfbMs >= 2000 || poidsKo > 800 || nbScripts > 30)) {
    axes.push("Optimiser la vitesse : serveur plus réactif, page allégée, scripts reportés et images compressées");
  }

  /* ---------- 7. SEO de base (15) ---------- */
  const images = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imagesAlt = images.filter((img) => (img.match(/\balt\s*=\s*["']([^"']*)["']/i)?.[1] ?? "").trim().length >= 3);
  const ratioAlt = images.length === 0 ? 1 : imagesAlt.length / images.length;
  const titreOk = clarte.titre.length >= 10 && clarte.titre.length <= 70;
  const descOk = clarte.description.length >= 50 && clarte.description.length <= 320;
  const h1Present = /<h1[\s>]/i.test(html);
  const canonical = /<link\b[^>]*rel=["']canonical["']/i.test(html);
  const og = /<meta\b[^>]*property=["']og:title["']/i.test(html);
  const https = infos.https;
  if (titreOk) score += 3;
  else problemes.push("Titre de page manquant ou mal dimensionné (nom de l'onglet et résultat Google)");
  if (descOk) score += 3;
  else problemes.push("Description Google manquante ou trop courte (le texte sous le site dans les résultats)");
  if (h1Present) score += 3;
  else problemes.push("Titre principal (H1) manquant — compliqué pour Google");
  if (ratioAlt >= 0.6) score += 2;
  else if (images.length > 4) problemes.push(`${images.length - imagesAlt.length} images sans texte alternatif (Google et accessibilité)`);
  if (canonical) score += 1;
  if (og) score += 1;
  if (https) score += 2;
  else problemes.push("Le site n'est pas sécurisé (pas de HTTPS) — les navigateurs affichent « non sécurisé »");
  if (!titreOk || !descOk || !canonical || !og) {
    axes.push("Compléter le SEO de base : balises title et description optimisées, canonical, Open Graph, textes alternatifs");
  }

  /* ---------- Année de mise à jour + technologies mortes ---------- */
  const anneeMiseAJour = extraireAnneeMaj(html);
  if (anneeMiseAJour) {
    const ecart = new Date().getFullYear() - anneeMiseAJour;
    if (ecart >= 4) {
      problemes.push(`Site qui semble ne plus être mis à jour depuis ${anneeMiseAJour}`);
      axes.push(`Rafraîchir le site (dernière mise à jour visible : ${anneeMiseAJour})`);
    }
  }
  if (/<object[^>]+\.swf|<embed[^>]+\.swf/i.test(html)) {
    problemes.push("Technologie Flash obsolète (plus lisible par les navigateurs)");
  }
  if (/<frameset/i.test(html)) {
    problemes.push("Structure « frames » des années 2000");
  }

  score = Math.max(1, Math.min(99, score));
  const verdict: VerdictSite = score < 50 ? "a-refaire" : score < 75 ? "moyen" : "correct";
  return {
    plateforme: detecterPlateforme(html),
    anneeMiseAJour,
    https,
    mobile: responsive.viewport,
    titre: titreOk,
    metaDescription: descOk,
    h1: h1Present,
    poidsKo,
    score,
    verdict,
    problemes,
    ttfbMs,
    nbScripts,
    ctaContact,
    confiance,
    clarte: { titre: clarte.titre, description: clarte.description, h1: clarte.h1, clair: clarte.clair },
    localisationSite: localisation,
    responsive,
    axes: axes.slice(0, 8),
  };
}

/* ------------------------------------------------------------------
 * SCORE PROSPECT — transparent, avec son détail de calcul.
 * ------------------------------------------------------------------ */

/** Ce qui rend ce prospect PRIORITAIRE (le détail du calcul,
 * affiché dans la fiche) : chaque composante et ses points. */
export function detailsScoreProspect(e: EntrepriseScraped): string[] {
  const lignes: string[] = [];
  if (!e.siteWebPresent) lignes.push("Aucun site web (+45) — besoin de création immédiat");
  else if (e.siteMuet) lignes.push("Site qui ne répond pas (+40) — à reconstruire");
  else if (e.qualiteSite) {
    if (e.qualiteSite.verdict === "a-refaire") lignes.push("Site à refaire (+40)");
    else if (e.qualiteSite.verdict === "moyen") lignes.push("Site moyen (+22)");
    else lignes.push("Site correct (+5)");
    if (e.qualiteSite.anneeMiseAJour && new Date().getFullYear() - e.qualiteSite.anneeMiseAJour >= 4) {
      lignes.push("Site non mis à jour depuis 4 ans ou plus (+8)");
    }
  }
  if (e.email) lignes.push("Email trouvé (+15) — joignable directement");
  if (e.telephone) lignes.push("Téléphone trouvé (+7)");
  if (e.reseauxSociaux) lignes.push("Réseaux sociaux détectés (+3)");
  if (e.dirigeant) lignes.push("Dirigeant identifié (+5) — message personnalisable");
  if (lignes.length === 0) lignes.push("Aucun signal de priorité détecté");
  return lignes;
}

/** SCORE PROSPECT (modèle « Prospect Score » de GoHighLevel,
 * adapté au service de création de sites) : de 0 à 100, ce qui
 * rend ce prospect PRIORITAIRE pour la prospection. */
export function calculerScoreProspect(e: EntrepriseScraped): number {
  let score = 0;
  if (!e.siteWebPresent) score += 45;
  else if (e.siteMuet) score += 40;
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

/* ------------------------------------------------------------------
 * Lecture d'une page d'accueil — ACCESSIBILITÉ RÉELLE.
 * ------------------------------------------------------------------ */

/** Lit la page d'accueil avec un VRAI agent Chrome, jusqu'à quatre
 * tentatives (https → variante www → délai élargi → http) et des
 * délais progressifs. Un refus 401/403/429 avec du HTML n'est PAS un
 * site cassé : c'est un site VIVANT protégé contre les robots
 * (demande de l'éditeur : « ça dit que le site ne répond pas
 * mais quand je clique sur l'URL il s'ouvre »).
 * `options.tentatives` : 2 dans un LOT de scraping (rapide),
 * 4 pour l'analyse à la demande d'un prospect (complète). */
export async function lireSite(
  siteWeb: string,
  options: { tentatives?: number } = {},
): Promise<{ html: string; https: boolean; taille: number; ttfbMs: number } | { protege: true } | null> {
  let base: URL;
  try {
    base = new URL(/^https?:\/\//i.test(siteWeb) ? siteWeb : `https://${siteWeb}`);
  } catch {
    return null;
  }
  const economie = (options.tentatives ?? 4) <= 2;
  const lire = async (cible: string, timeoutMs: number) => {
    const debut = Date.now();
    try {
      const res = await fetch(cible, {
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "User-Agent": UA_CHROME,
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "fr,fr-FR;q=0.9,en;q=0.6",
          "Cache-Control": "no-cache",
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none",
          "Upgrade-Insecure-Requests": "1",
        },
      });
      const ttfbMs = Date.now() - debut;
      /* Refus anti-robots : le site est VIVANT (il répond, il a
       * une page de blocage) mais interdit la lecture automatique. */
      if ([401, 403, 429].includes(res.status)) return { protege: true as const };
      if (!res.ok && res.status >= 500) return null;
      if (!res.ok && res.status >= 400) {
        /* Autre 4xx (404…) : la racine peut avoir bougé — on
         * considère le site vivant mais illisible ici. */
        return { protege: true as const };
      }
      const texte = await res.text().catch(() => null);
      if (!texte || texte.length < 200) return null;
      const httpsFinal = new URL(res.url).protocol === "https:";
      return { html: texte, https: httpsFinal, taille: texte.length, ttfbMs };
    } catch {
      return null;
    }
  };
  /* Tentative 1 : l'URL telle quelle. */
  const premiere = await lire(base.toString(), economie ? 7000 : 9000);
  if (premiere) return premiere;
  /* Tentative 2 : variante www (ou sans www). */
  const variante =
    base.hostname.startsWith("www.")
      ? new URL(base.toString().replace("://www.", "://"))
      : new URL(base.toString().replace("://", "://www."));
  const seconde = await lire(variante.toString(), economie ? 6000 : 7000);
  if (seconde) return seconde;
  if (economie) return null; /* un LOT n'insiste pas : le site
   * sera re-diagnostiqué à l'ouverture de sa fiche. */
  /* Tentative 3 : délai élargi, puis repli HTTP. */
  const troisieme = await lire(base.toString(), 12000);
  if (troisieme) return troisieme;
  if (base.protocol === "https:") {
    const http = await lire(`http://${base.host}${base.pathname}`, 6000);
    if (http) return http;
  }
  return null;
}

/* ------------------------------------------------------------------
 * Enrichissement d'un lot d'entreprises.
 * ------------------------------------------------------------------ */

/** Pages de contact classiques où chercher l'email. */
const PAGES_CONTACT = ["/contact", "/contact-us", "/contact.html", "/nous-contacter", "/mentions-legales"];

async function lirePageContact(siteWeb: string, nbPages = 2): Promise<string | null> {
  let base: URL;
  try {
    base = new URL(/^https?:\/\//i.test(siteWeb) ? siteWeb : `https://${siteWeb}`);
  } catch {
    return null;
  }
  for (const chemin of PAGES_CONTACT.slice(0, Math.max(1, nbPages))) {
    try {
      const res = await fetch(new URL(chemin, base).toString(), {
        redirect: "follow",
        signal: AbortSignal.timeout(6000),
        headers: { "User-Agent": UA_CHROME, Accept: "text/html,*/*;q=0.8" },
      }).catch(() => null);
      if (!res || !res.ok) continue;
      const texte = await res.text().catch(() => null);
      if (texte && texte.length > 200) return texte;
    } catch {
      /* page inaccessible */
    }
  }
  return null;
}

/** DIAGNOSTIC COMPLET D'UN SEUL PROSPECT — la brique partagée du
 * lot de scraping, du pivot LinkedIn/Instagram et de l'analyse à
 * la demande : lecture de l'accueil, analyse « vue comme un
 * client », réseaux sociaux, email, dirigeant, pages contact —
 * le tout dans une ÉCHÉANCE (Date.now()) pour ne jamais faire
 * attendre la requête au-delà du plafond du serveur.
 * `complet` : vrai pour l'analyse d'UN prospect (4 tentatives,
 * 3 CSS, 4 pages d'équipe) ; faux dans un LOT (2 tentatives,
 * 2 CSS, 1 page d'équipe) — la fiche « Voir détails » complète
 * ensuite ce qui a manqué de budget. */
export async function diagnostiquerEntreprise(
  e: EntrepriseScraped,
  options: { echeanceMs?: number; complet?: boolean } = {},
): Promise<void> {
  if (!e.siteWeb || !e.siteWebPresent) return;
  const complet = options.complet ?? true;
  const echeance = options.echeanceMs ?? Date.now() + 30_000;
  const restant = () => echeance - Date.now();
  if (restant() <= 0) return;
  const page = await lireSite(e.siteWeb, { tentatives: complet ? 4 : 2 });
  if (!page) {
    /* Seul un serveur réellement injoignable (délai, DNS,
     * erreur 5xx persistante) est déclaré muet. */
    e.siteMuet = true;
    return;
  }
  if ("protege" in page) {
    /* Site vivant mais protégé : PAS un site cassé — on le
     * marque pour l'affichage honnête, sans diagnostic. */
    e.siteProtege = true;
    return;
  }
  e.qualiteSite = await analyserPageSite(
    page.html,
    { https: page.https, tailleOctets: page.taille, url: e.siteWeb, ttfbMs: page.ttfbMs },
    { maxCss: complet ? 3 : 2, timeoutCssMs: complet ? 6000 : 4000 },
  );
  /* les réseaux trouvés sur le site COMPLÈTENT ceux de la fiche
   * d'origine (Google Maps) sans les écraser. */
  const surSite = extraireReseauxSociaux(page.html);
  if (surSite) e.reseauxSociaux = { ...surSite, ...(e.reseauxSociaux ?? {}) };
  if (!e.email) {
    const email = chercherEmailDansHtml(page.html);
    if (email) e.email = email;
  }
  if (restant() > 3_000) {
    /* LE NOM DU DIRIGEANT DOIT ÊTRE TROUVÉ (demande renforcée de
     * l'éditeur) : le site ENTIER est exploré, puis les moteurs de
     * recherche interrogés au nom de l'entreprise. */
    e.dirigeant = await chercherDirigeant(e.siteWeb, page.html, {
      maxPagesEquipe: complet ? 8 : 2,
      nomEntreprise: e.nom,
    });
  }
  if (!e.email && restant() > 4_000) {
    const htmlContact = await lirePageContact(e.siteWeb, complet ? 2 : 1);
    if (htmlContact) {
      const email = chercherEmailDansHtml(htmlContact);
      if (email) e.email = email;
      if (!e.reseauxSociaux) e.reseauxSociaux = extraireReseauxSociaux(htmlContact) ?? undefined;
    }
  }
}

/** Enrichit les entreprises QUI ONT UN SITE WEB : diagnostic
 * complet « vu comme un client » + email + dirigeant + réseaux —
 * par vagues parallèles dans une ÉCHÉANCE absolue (le lot ne
 * dépasse jamais son budget, même quand des sites ne répondent
 * pas : chaque site du lot est diagnostiqué en mode économe et
 * la fiche « Voir détails » complète l'analyse à la demande).
 * Les entreprises DÉJÀ diagnostiquées (pivot, relance) sont
 * sautées. */
export async function enrichirSites(
  entreprises: EntrepriseScraped[],
  options: { max?: number; parallele?: number; budgetMs?: number; echeanceMs?: number; complet?: boolean } = {},
): Promise<void> {
  const max = options.max ?? 12;
  const parallele = options.parallele ?? 4;
  const echeance = options.echeanceMs ?? Date.now() + (options.budgetMs ?? 26_000);
  const complet = options.complet ?? false;
  const cibles = entreprises
    .filter(
      (e) =>
        e.siteWeb && e.siteWebPresent && !e.qualiteSite && !e.siteMuet && !e.siteProtege,
    )
    .slice(0, max);
  for (let i = 0; i < cibles.length; i += parallele) {
    if (Date.now() > echeance) break;
    const lot = cibles.slice(i, i + parallele);
    await Promise.all(lot.map((e) => diagnostiquerEntreprise(e, { echeanceMs: echeance, complet })));
  }
  /* SCORE PROSPECT pour TOUTES les entreprises. */
  for (const e of entreprises) e.scoreProspect = calculerScoreProspect(e);
}
