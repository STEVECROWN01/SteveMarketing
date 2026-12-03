/**
 * OUTIL « GOOGLE MAPS » : fiches d'entreprises PAR LIEU ET
 * PAR NICHE — VRAIES DONNÉES DE GOOGLE MAPS.
 *
 * Demande de l'éditeur : « Je t'ai dit que c'est un outil de
 * scraping de Google Maps. Mais ça ne scrape pas les données sur
 * Google Maps. Ça scrape plutôt sur une autre source qui est
 * OpenStreetMap. Il faut que ça scrape les données sur Google
 * Maps. » — l'outil lit désormais les fiches PUBLIQUES de Google
 * Maps, par le même point d'entrée que la page google.com/maps :
 *
 * 1. la page de recherche /maps/search/<requête> contient le lien
 *    de préchargement « /search?tbm=map… » (le JSON que la page
 *    charge pour sa liste de résultats) ;
 * 2. ce JSON livre 20 fiches par page : nom, note et avis Google,
 *    catégorie, adresse complète, quartier, téléphone, site web,
 *    coordonnées, horaires, état ouvert/fermé, identifiant de fiche ;
 * 3. la pagination insère le jeton « !8i<décalage> » dans le lien
 *    (20, 40, 60… résultats suivants) — les fiches sont
 *    dédoublonnées par leur identifiant Google.
 *
 * Champs renvoyés : nom, catégorie (niche), note et avis Google,
 * adresse complète, ville/quartier, pays, téléphone (formaté en
 * international), email et site web (l'URL PRINCIPALE du site — sa
 * racine, pas une page interne), horaires d'ouverture en français,
 * lien de la fiche Google Maps et lien de localisation cliquable.
 */
import { telechargerTexte, telechargerAvecUrlFinale, nettoyerTexte } from "./http";
import { normaliserSiteWeb } from "./extraction";
import { INDICATIFS } from "./drapeaux";
import type { EntrepriseScraped } from "./types";

/** Indexation sûre d'un tableau de position (JSON Google sans
 * noms de champs) : at(p, 11) → p[11] ou null. */
function at(o: unknown, ...chemin: number[]): unknown {
  let courant = o;
  for (const i of chemin) {
    if (!Array.isArray(courant) || i >= courant.length) return null;
    courant = courant[i];
  }
  return courant === undefined ? null : courant;
}

function texteCourt(v: unknown, max = 120): string {
  return typeof v === "string" ? nettoyerTexte(v, max) : "";
}

/** Déplie le lien de site que Google sert aux clients non
 * navigateurs : « /url?q=<site>&… » → l'adresse réelle. */
function deplierLienGoogle(brut: unknown): string | null {
  if (typeof brut !== "string" || !brut) return null;
  if (brut.startsWith("/url?")) {
    try {
      const cible = new URL(`https://www.google.com${brut}`).searchParams.get("q");
      if (cible) return cible;
    } catch {
      /* lien mal formé : ignoré */
    }
  }
  return brut;
}

/* ---------- Le site web : URL PRINCIPALE ou réseau social ---------- */

/** Domaines qui ne sont PAS le site web d'une entreprise : une
 * page Facebook ou Instagram n'est pas un site — l'entreprise qui
 * n'en a pas d'autre reste un prospect « sans site web » (ses
 * clients potentiels : les vendeurs Facebook sans site). */
const DOMAINES_RESEAUX: { domaine: string; reseau: keyof NonNullable<EntrepriseScraped["reseauxSociaux"]> | "autre" }[] = [
  { domaine: "facebook.com", reseau: "facebook" },
  { domaine: "instagram.com", reseau: "instagram" },
  { domaine: "linkedin.com", reseau: "linkedin" },
  { domaine: "twitter.com", reseau: "x" },
  { domaine: "x.com", reseau: "x" },
  { domaine: "tiktok.com", reseau: "tiktok" },
  { domaine: "youtube.com", reseau: "youtube" },
  { domaine: "wa.me", reseau: "autre" },
  { domaine: "whatsapp.com", reseau: "autre" },
  { domaine: "t.me", reseau: "autre" },
  { domaine: "pinterest.com", reseau: "autre" },
  { domaine: "snapchat.com", reseau: "autre" },
];

/** Classe le lien publié sur la fiche : URL PRINCIPALE du site
 * (racine du domaine — jamais une page interne, demande de
 * l'éditeur) ou réseau social (l'entreprise reste « sans site
 * web », le réseau est conservé). */
function classerLien(lien: string): { siteWeb?: string; reseaux?: EntrepriseScraped["reseauxSociaux"] } {
  const normalise = normaliserSiteWeb(lien);
  if (!normalise) return {};
  let hote: string;
  try {
    hote = new URL(normalise).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return {};
  }
  const reseau = DOMAINES_RESEAUX.find((d) => hote === d.domaine || hote.endsWith(`.${d.domaine}`));
  if (reseau) {
    if (reseau.reseau === "autre") return {};
    return { reseaux: { [reseau.reseau]: normalise } };
  }
  /* l'URL PRINCIPALE du site : la RACINE seule, sans page interne
   * ni paramètres de suivi. */
  try {
    return { siteWeb: new URL(normalise).origin };
  } catch {
    return {};
  }
}

/* ---------- Téléphone : format international lisible ---------- */

/** Téléphone de la fiche en international lisible : « 01 45 67
 * 05 32 » (France) devient « +33 1 45 67 05 32 » ; les numéros
 * déjà internationaux (« +229 21 35 40 84 ») restent tels quels. */
function telephoneInternational(affiche: unknown, codePays: string): string | undefined {
  const brut = texteCourt(affiche, 40);
  if (!brut) return undefined;
  if (brut.startsWith("+")) return brut;
  const indicatif = INDICATIFS[codePays.toUpperCase()] ?? "";
  const chiffres = brut.replace(/\D/g, "");
  if (!indicatif || !chiffres.startsWith("0")) return brut;
  return `${indicatif} ${brut.replace(/^0/, "")}`;
}

/* ---------- Horaires : « lundi 8:00–18:00 · mardi… » ---------- */

/** Les horaires bruts de Google ([jour, n, date, [[créneau…]]])
 * deviennent une ligne lisible en français. */
function horairesLisibles(brut: unknown): string | undefined {
  if (!Array.isArray(brut)) return undefined;
  const parties: string[] = [];
  for (const jour of brut) {
    if (!Array.isArray(jour) || typeof jour[0] !== "string") continue;
    const creneaux = (Array.isArray(jour[3]) ? jour[3] : [])
      .map((c) => (Array.isArray(c) && typeof c[0] === "string" ? c[0] : null))
      .filter((c): c is string => Boolean(c));
    if (creneaux.length === 0) continue;
    parties.push(`${jour[0]} ${creneaux.join(" et ")}`);
  }
  return parties.length > 0 ? nettoyerTexte(parties.join(" · "), 300) : undefined;
}

/* ---------- Une fiche Google Maps → EntrepriseScraped ---------- */

/** Le pays retiré de l'adresse quand il y figure (« Cotonou,
 * Bénin » → « Cotonou ») et le code postal nettoyé. */
function villeDeAdresse(adresse: string, quartier: string, pays: string): string {
  const morceaux = adresse
    .split(",")
    .map((m) => nettoyerTexte(m, 60))
    .filter(Boolean)
    .filter((m) => !pays || !m.toLowerCase().includes(pays.toLowerCase()));
  const derniere = morceaux[morceaux.length - 1] ?? "";
  return quartier || derniere.replace(/^\d{4,5}\s+/, "");
}

/** Une fiche du JSON Google Maps → entreprise. */
function versEntreprise(
  fiche: unknown,
  params: { pays: string; codePays: string },
): EntrepriseScraped | null {
  const nom = texteCourt(at(fiche, 11), 90);
  if (!nom) return null;
  const adresse = texteCourt(at(fiche, 39), 180);
  const quartier = texteCourt(at(fiche, 14), 80);
  const categories = Array.isArray(at(fiche, 13))
    ? (at(fiche, 13) as unknown[]).map((c) => texteCourt(c, 60)).filter(Boolean)
    : [];
  const telAffiche = at(fiche, 178, 0, 0);
  const note = typeof at(fiche, 4, 7) === "number" ? (at(fiche, 4, 7) as number) : undefined;
  const avis = typeof at(fiche, 4, 8) === "number" ? (at(fiche, 4, 8) as number) : undefined;
  const lat = typeof at(fiche, 9, 2) === "number" ? (at(fiche, 9, 2) as number) : undefined;
  const lng = typeof at(fiche, 9, 3) === "number" ? (at(fiche, 9, 3) as number) : undefined;
  const placeId = texteCourt(at(fiche, 78), 120);
  const lienBrut = deplierLienGoogle(at(fiche, 7, 0));
  const { siteWeb, reseaux } = lienBrut ? classerLien(lienBrut) : {};
  const lienLocalisation =
    typeof lat === "number" && typeof lng === "number"
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : adresse
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresse)}`
        : undefined;
  return {
    source: "google-maps",
    nom,
    niche: categories[0] || "Entreprise",
    bio: categories.length > 1 ? categories.slice(1, 4).join(" · ") : undefined,
    localisation: villeDeAdresse(adresse, quartier, params.pays) || undefined,
    pays: params.pays || undefined,
    adresse: adresse || undefined,
    telephone: telephoneInternational(telAffiche, params.codePays) || undefined,
    email: undefined,
    siteWeb,
    horaires: horairesLisibles(at(fiche, 203, 0)) || undefined,
    reseauxSociaux: reseaux,
    noteGoogle: note,
    avisGoogle: avis,
    lienLocalisation,
    urlSource: placeId ? `https://www.google.com/maps/place/?q=place_id:${placeId}` : lienLocalisation,
    siteWebPresent: Boolean(siteWeb),
  };
}

/* ---------- Lecture d'une page de résultats ---------- */

/** Cookie de consentement Google (refus des cookies non
 * essentiels — identité anonyme) : sans lui, Google redirige les
 * serveurs européens vers consent.google.com et la page de
 * résultats ne contient plus le lien tbm=map (mesuré sur les
 * serveurs distants — cause des « Google Maps n'a pas répondu
 * depuis ce serveur »). */
const COOKIE_CONSENT =
  "SOCS=CAISHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmRlIAEaBgiAo_CmBg; CONSENT=YES+cb.20210328-17-p0.en+FX+417";

/** Le lien de préchargement « /search?tbm=map… » de la page de
 * recherche Google Maps — le JSON que la page charge elle-même.
 * La redirection vers la page de consentement (serveurs distants)
 * est DÉTECTÉE et la lecture est retentée avec le cookie. */
async function lienTbmMap(requete: string): Promise<string | null> {
  const url = `https://www.google.com/maps/search/${encodeURIComponent(requete)}?hl=fr`;
  const lire = async (avecCookie: boolean) => {
    const page = await telechargerAvecUrlFinale(url, {
      timeoutMs: 12000,
      entetes: avecCookie ? { Cookie: COOKIE_CONSENT } : {},
    });
    if (!page) return null;
    if (/consent\.google/i.test(page.urlFinale)) return "consentement";
    const m = page.texte.match(/href="(\/search\?tbm=map[^"]+)"/);
    return m ? `https://www.google.com${m[1].replace(/&amp;/g, "&")}` : null;
  };
  const direct = await lire(false);
  if (direct && direct !== "consentement") return direct;
  /* page de consentement (ou page sans lien) : retentative avec
   * le cookie de refus — la page de résultats revient. */
  const avecCookie = await lire(true);
  return avecCookie && avecCookie !== "consentement" ? avecCookie : null;
}

/** Une page du JSON tbm=map : la liste des fiches (20 par page,
 * parfois des doublons des pages précédentes — dédoublonnés). */
async function lirePage(url: string): Promise<unknown[]> {
  const brut = await telechargerTexte(url, {
    timeoutMs: 12000,
    entetes: { Cookie: COOKIE_CONSENT },
  });
  if (!brut) return [];
  try {
    const json = JSON.parse(brut.slice(brut.indexOf("\n") + 1)) as unknown;
    const lignes = at(json, 64);
    return Array.isArray(lignes) ? lignes : [];
  } catch {
    return [];
  }
}

/** Pause de courtoisie entre deux pages de résultats Google. */
function attendre(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** POINT D'ENTRÉE : fiches Google Maps par lieu et niche.
 *
 * La requête porte ELLE-MÊME le ciblage (« pharmacie Cotonou,
 * Bénin ») : Google Maps ne renvoie que des entreprises du lieu
 * demandé — ce qui est scrapé est ce qui est affiché, rien d'autre
 * (demande de l'éditeur : « ce n'est pas normal qu'un système
 * scrape ce qu'on ne lui demande pas »). */
export async function scraperGoogleMaps(
  params: {
    niche: string;
    lieu: string;
    limite?: number;
    codePays?: string;
    /** Échéance absolue (Date.now()) : la pagination s'arrête à
     * l'échéance pour que la réponse parte toujours à temps (le
     * serveur distant plafonne la requête à 60 s). */
    echeanceMs?: number;
  },
): Promise<{ entreprises: EntrepriseScraped[]; avertissement?: string }> {
  const limite = Math.min(60, Math.max(5, params.limite ?? 40));
  const echeance = params.echeanceMs ?? Date.now() + 20_000;
  const requete = `${params.niche.trim()} ${params.lieu.trim()}`.trim();
  const entreprises: EntrepriseScraped[] = [];
  const vus = new Set<string>();
  let googleMuette = true;
  /* Deux tentatives : Google sert PARFOIS une première page vide à
   * un serveur distant (mesuré) — la retentative la récupère. */
  for (let tentative = 0; tentative < 2 && entreprises.length === 0; tentative += 1) {
    if (tentative > 0) {
      if (Date.now() > echeance) break;
      await attendre(800);
    }
    const base = await lienTbmMap(requete);
    if (!base) continue;
    googleMuette = false;
    /* pagination : le jeton de taille de page (!7i20, servi encodé
     * %217i20) reçoit le décalage !8i<offset> juste après lui. */
    const taille = base.includes("%217i20") ? "%217i20" : base.includes("!7i20") ? "!7i20" : "";
    const bang = taille.startsWith("%") ? "%21" : "!";
    let pagesSansNouveau = 0;
    const maxPages = Math.ceil(limite / 20);
    for (let page = 0; page < maxPages; page += 1) {
      if (page > 0) {
        if (Date.now() > echeance) break;
        await attendre(1200);
      }
      const url =
        page === 0 || !taille
          ? base
          : base.replace(taille, `${taille}${bang}8i${page * 20}`);
      const lignes = await lirePage(url);
      if (lignes.length === 0) break;
      const avant = entreprises.length;
      for (const ligne of lignes) {
        const entreprise = versEntreprise(at(ligne, 1), {
          pays: params.lieu.split(",").pop()?.trim() ?? "",
          codePays: params.codePays ?? "",
        });
        if (!entreprise) continue;
        const cle = entreprise.urlSource ?? entreprise.nom;
        if (vus.has(cle)) continue;
        vus.add(cle);
        entreprises.push(entreprise);
        if (entreprises.length >= limite) break;
      }
      if (entreprises.length === avant) {
        pagesSansNouveau += 1;
        if (pagesSansNouveau >= 1) break; // page sans aucune nouvelle fiche : terminé
      }
      if (entreprises.length >= limite) break;
    }
  }
  if (entreprises.length === 0) {
    return {
      entreprises: [],
      avertissement: googleMuette
        ? "Google Maps n'a pas répondu depuis ce serveur (page de connexion ou refus passager) — réessayez dans un instant."
        : `Aucune fiche Google Maps pour « ${requete} » — précisez la niche (ex. « pharmacie », « salon de coiffure ») ou le lieu (ville, pays).`,
    };
  }
  return { entreprises };
}
