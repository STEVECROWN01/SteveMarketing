/**
 * RECHERCHE DU DIRIGEANT D'UNE ENTREPRISE.
 *
 * Demande de l'éditeur (renforcée) : le nom du dirigeant doit être
 * trouvé « ABSOLUMENT » — depuis les MOTEURS DE RECHERCHE (Google
 * via la chaîne Bing/DuckDuckGo/Google du module moteurs) OU en
 * explorant LE SITE ENTIER de l'entreprise. La recherche descend
 * en trois paliers :
 *
 * 1. la PAGE D'ACCUEIL du site (fournie déjà téléchargée quand le
 *    diagnostic du site l'a lue) — le cas le plus courant ;
 * 2. LE SITE ENTIER : les pages « équipe / à propos / contact »
 *    connues, PUIS les liens internes découverts sur l'accueil
 *    (jusqu'au budget de pages) — un nom caché au fin fond d'une
 *    page « Qui sommes-nous ? » est trouvé ;
 * 3. LES MOTEURS DE RECHERCHE : « <entreprise> dirigeant gérant » —
 *    les titres et extraits des résultats (pages sociétés,
 *    annuaires, LinkedIn) révèlent souvent « Jean Dupont, gérant de
 *    <entreprise> ».
 *
 * Un nom propre n'est retenu qu'AU VOISINAGE des mentions de
 * fonction (Gérant, Fondatrice, Dirigeant, CEO, Propriétaire,
 * Fondateur…) ou dans une tournure « fondé(e) par ». Les pages sont
 * limitées en taille et en nombre ; un site muet renvoie undefined —
 * sans jamais faire échouer le scraping.
 */
import { telechargerTexte, decoderEntites, nettoyerTexte } from "./http";
import { chercherViaMoteurs } from "./moteurs";

/** Pages courantes où les entreprises parlent de leur équipe. */
const CHEMINS_EQUIPE = [
  "/a-propos",
  "/a-propos-de-nous",
  "/a-propos/",
  "/about",
  "/about-us",
  "/equipe",
  "/notre-equipe",
  "/qui-sommes-nous",
  "/team",
  "/contact",
];

/** Mots de fonction qui introduisent souvent le nom du dirigeant. */
const MOTS_FONCTION =
  "(?:gérant|gérante|fondateur|fondatrice|dirigeant|dirigeante|propriétaire|ceo|c\\.e\\.o|founder|owner|président|directeur générale?|directrice générale?|co-?fondateur|co-?fondatrice)";

/** Tournures « fondé(e) par X » / « créé(e) par X » / « signé X ». */
const MOTS_FONDATION = "(?:fondé|fondée|créé|créée|dirigé|dirigée)\\s+(?:par|depuis)";

/** Mots à ne JAMAIS prendre pour un nom de personne. */
const NON_NOMS = new Set([
  "nous",
  "vous",
  "équipe",
  "equipe",
  "entreprise",
  "société",
  "societe",
  "contact",
  "adresse",
  "copyright",
  "tous",
  "droits",
  "réservés",
  "reserves",
  "notre",
  "votre",
  "site",
  "web",
  "more",
  "read",
  "lire",
  "suite",
  "en",
  "de",
  "la",
  "le",
  "les",
  "et",
]);

/** Extrait un nom propre plausible d'un fragment de texte. */
function nomPropre(fragment: string): string | undefined {
  const mots = fragment
    .replace(/&nbsp;/g, " ")
    .split(/[\s\u00A0]+/)
    .filter(Boolean);
  const nom: string[] = [];
  for (const mot of mots) {
    const propre = mot.replace(/[,;:.!?"'»›)»]+$/g, "").replace(/^[(««‹]+/g, "");
    if (!propre) break;
    /* Un nom : commence par une majuscule et reste raisonnable
     * (lettres, tirets, apostrophes) — pas un chiffre, un mail, une URL. */
    const plausible =
      /^[A-ZÀ-Þ][A-Za-zÀ-ÿ'’-]{1,24}$/.test(propre) &&
      !NON_NOMS.has(propre.toLowerCase()) &&
      !/^(https?|www|com|fr|net|org)$/i.test(propre);
    if (!plausible) break;
    nom.push(propre);
    if (nom.length >= 3) break; // Prénom + NOM + complément court
  }
  if (nom.length < 2) return undefined; // un seul mot : trop incertain
  const candidat = nom.join(" ");
  return candidat.length <= 42 ? candidat : undefined;
}

/** Cherche le dirigeant dans un texte de page (HTML ou texte brut). */
function chercherDansTexte(html: string): string | undefined {
  const texte = decoderEntites(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  ).replace(/\s+/g, " ");

  /* 1) « Gérant : Jean Dupont » / « Fondatrice — Marie Martin » … */
  const apresFonction = new RegExp(
    `${MOTS_FONCTION}\\s*(?:de\\s+la\\s+société|de\\s+l'entreprise)?\\s*[:\\-–—]\\s*([A-ZÀ-Þ][\\wÀ-ÿ'’\\-]+(?:\\s+[A-ZÀ-Þ][\\wÀ-ÿ'’\\-]+){0,3})`,
  );
  const m1 = texte.match(apresFonction);
  if (m1) {
    const n = nomPropre(m1[1]);
    if (n) return n;
  }
  /* 2) « fondée par Jean Dupont » … */
  const m2 = texte.match(new RegExp(`${MOTS_FONDATION}\\s+([A-ZÀ-Þ][\\wÀ-ÿ'’\\-]+(?:\\s+[A-ZÀ-Þ][\\wÀ-ÿ'’\\-]+){0,3})`));
  if (m2) {
    const n = nomPropre(m2[1]);
    if (n) return n;
  }
  /* 3) « Jean Dupont, gérant » (nom AVANT la fonction). */
  const m3 = texte.match(
    new RegExp(
      `([A-ZÀ-Þ][\\wÀ-ÿ'’\\-]+(?:\\s+[A-ZÀ-Þ][\\wÀ-ÿ'’\\-]+){1,2})\\s*[,;]\\s*(?:${MOTS_FONCTION}|${MOTS_FONCTION}\\s+de\\s+(?:l'entreprise|la\\s+société))\\b`,
    ),
  );
  if (m3) {
    const n = nomPropre(m3[1]);
    if (n) return n;
  }
  /* 4) Balise meta author, souvent le dirigeant sur les petits sites. */
  const m4 = html.match(/<meta[^>]+name=["']author["'][^>]+content=["']([^"']{3,60})["']/i);
  if (m4) {
    const n = nomPropre(nettoyerTexte(m4[1], 60));
    if (n) return n;
  }
  return undefined;
}

/** Les liens internes d'une page (même domaine), pour explorer LE
 * SITE ENTIER : les pages « équipe / à propos » d'abord, puis les
 * autres pages internes découvertes sur l'accueil. */
function liensInternes(html: string, base: URL, limite = 12): string[] {
  const trouves: string[] = [];
  const vus = new Set<string>([base.toString()]);
  for (const m of html.matchAll(/<a[^>]+href=["']([^"'#]+)["']/gi)) {
    if (trouves.length >= limite) break;
    let cible: URL;
    try {
      cible = new URL(m[1], base);
    } catch {
      continue;
    }
    if (cible.hostname.replace(/^www\./, "") !== base.hostname.replace(/^www\./, "")) continue;
    if (cible.protocol !== "http:" && cible.protocol !== "https:") continue;
    if (/\.(?:jpg|jpeg|png|gif|webp|svg|pdf|zip|mp4|mp3|css|js|ico|woff2?)$/i.test(cible.pathname)) continue;
    const propre = cible.toString();
    if (vus.has(propre)) continue;
    vus.add(propre);
    trouves.push(propre);
  }
  return trouves;
}

/** Les pages internes où chercher, par priorité : d'abord les
 * chemins d'équipe CONNUS (souvent les plus riches en noms), puis
 * les liens internes découverts sur l'accueil. */
function pagesAParcourir(base: URL, htmlAccueil: string | null, maxPages: number): string[] {
  const pages: string[] = [];
  const vus = new Set<string>();
  const ajouter = (url: string) => {
    if (pages.length >= maxPages || vus.has(url)) return;
    vus.add(url);
    pages.push(url);
  };
  /* 1) les chemins d'équipe connus. */
  for (const chemin of CHEMINS_EQUIPE) {
    ajouter(new URL(chemin, base).toString());
  }
  /* 2) les liens internes de l'accueil — LE SITE ENTIER. */
  if (htmlAccueil) {
    for (const lien of liensInternes(htmlAccueil, base)) ajouter(lien);
  }
  return pages;
}

/** Cherche le nom du dirigeant SUR LES MOTEURS DE RECHERCHE :
 * « <entreprise> dirigeant gérant » — les titres et extraits des
 * résultats (pages sociétés, annuaires, LinkedIn) révèlent souvent
 * « Jean Dupont, gérant de <entreprise> ». */
async function chercherViaGoogle(nomEntreprise: string): Promise<string | undefined> {
  if (!nomEntreprise.trim()) return undefined;
  const requete = `"${nomEntreprise.trim().slice(0, 60)}" dirigeant gérant fondateur`;
  try {
    const resultats = await chercherViaMoteurs(requete, 8, { timeoutMs: 7000, budgetMs: 9000 });
    for (const r of resultats) {
      /* le titre ou l'extrait, autour des mentions de fonction. */
      const trouve = chercherDansTexte(`${r.titre}. ${r.extrait}`);
      if (trouve) return trouve;
    }
  } catch {
    /* les moteurs sont un complément, jamais bloquants */
  }
  return undefined;
}

/** Cherche le nom du dirigeant sur le site web d'une entreprise,
 * puis — si le site ne le révèle pas — sur les moteurs de recherche.
 * Retourne undefined si rien ne le révèle (le nom reste « Non
 * trouvé », ce n'est pas grave).
 * `htmlAccueil` : le HTML de la page d'accueil DÉJÀ
 * téléchargé (le diagnostic du site le lit) — évite de la
 * télécharger deux fois.
 * `options.maxPagesEquipe` : pages du site explorées ensuite
 * (0 = accueil seul) — le lot de scraping reste RAPIDE ; l'analyse
 * à la demande d'un prospect peut se permettre d'en lire davantage.
 * `options.nomEntreprise` : déclenche le palier MOTEURS DE
 * RECHERCHE quand le site entier n'a rien donné. */
export async function chercherDirigeant(
  siteWeb: string | undefined,
  htmlAccueil?: string,
  options: { maxPagesEquipe?: number; nomEntreprise?: string } = {},
): Promise<string | undefined> {
  if (!siteWeb) return undefined;
  const maxPagesEquipe = Math.max(0, Math.min(10, options.maxPagesEquipe ?? 4));
  let base: URL;
  try {
    base = new URL(/^https?:\/\//i.test(siteWeb) ? siteWeb : `https://${siteWeb}`);
  } catch {
    return undefined;
  }
  /* 1) L'accueil (fourni ou téléchargé). */
  let htmlAcc: string | null = null;
  if (htmlAccueil !== undefined) {
    htmlAcc = htmlAccueil;
    const trouve = chercherDansTexte(htmlAccueil.slice(0, 400_000));
    if (trouve) return trouve;
  } else {
    htmlAcc = (await telechargerTexte(base.toString(), { timeoutMs: 4500 })) ?? null;
    if (htmlAcc) {
      const trouve = chercherDansTexte(htmlAcc.slice(0, 400_000));
      if (trouve) return trouve;
    }
  }
  /* 2) LE SITE ENTIER : pages d'équipe connues, puis liens internes
   *     découverts sur l'accueil — dans le budget de pages. */
  if (maxPagesEquipe > 0) {
    for (const page of pagesAParcourir(base, htmlAcc, maxPagesEquipe)) {
      const html = await telechargerTexte(page, { timeoutMs: 4500 });
      if (!html) continue;
      const trouve = chercherDansTexte(html.slice(0, 400_000));
      if (trouve) return trouve;
    }
  }
  /* 3) LES MOTEURS DE RECHERCHE (Google via la chaîne de moteurs). */
  return chercherViaGoogle(options.nomEntreprise ?? "");
}

/** Recherche du dirigeant pour un lot d'entreprises : seules celles
 * qui ONT un site web sont candidates, au plus `max` sites, par
 * vagues de `parallele` pages — et le tout dans un BUDGET DE TEMPS
 * (`budgetMs`) pour que la réponse du scraping reste rapide : quand
 * le budget est écoulé, les sites restants restent sans dirigeant
 * (« Non trouvé » — ce n'est pas grave).
 * Les entreprises sans site restent sans dirigeant. */
export async function enrichirDirigeants<T extends { siteWeb?: string; dirigeant?: string; nom?: string }>(
  entreprises: T[],
  options: { max?: number; parallele?: number; budgetMs?: number } = {},
): Promise<void> {
  const max = options.max ?? 12;
  const parallele = options.parallele ?? 3;
  const budgetMs = options.budgetMs ?? 24_000;
  const cibles = entreprises.filter((e) => e.siteWeb && !e.dirigeant).slice(0, max);
  const debut = Date.now();
  for (let i = 0; i < cibles.length; i += parallele) {
    if (Date.now() - debut > budgetMs) break; // budget écoulé : on s'arrête là
    const lot = cibles.slice(i, i + parallele);
    await Promise.all(
      lot.map(async (e) => {
        e.dirigeant = await chercherDirigeant(e.siteWeb, undefined, {
          maxPagesEquipe: 4,
          nomEntreprise: e.nom,
        });
      }),
    );
  }
}
