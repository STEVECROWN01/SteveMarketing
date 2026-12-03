/**
 * OUTIL « RESPONSIVITÉ » DE L'AUDIT — le site rendu ÉCRAN PAR ÉCRAN,
 * comme l'extension Responsive Viewer que l'éditeur a demandé de
 * reproduire (« il faut respecter exactement l'outil que je t'ai
 * donné de cloner. Il faut que les téléphones soient présentés
 * exactement comme l'interface de l'outil »).
 *
 * La page est chargée dans un VRAI Chrome sur NEUF ÉCRANS RÉELS —
 * Galaxy S8+ (360), iPhone SE (375), iPhone 14 (390), Pixel 7 (412),
 * iPhone 14 Pro Max (430), iPad mini (768), iPad Air (820),
 * ordinateur (1280) et grand écran (1920) — avec l'agent
 * d'appareil, le tactile et l'émulation mobile de chaque écran :
 * - le DÉBORDEMENT HORIZONTAL est mesuré à chaque taille
 *   (l'indicateur n° 1 d'un site non responsive) ;
 * - une CAPTURE RÉELLE est prise à chaque taille (hauteur limitée,
 *   budget d'octets) : c'est elle que la VISIONNEUSE D'ÉCRANS du
 *   rapport affiche dans des cadres d'appareils — le site S'AFFICHE
 *   TOUJOURS, plus jamais d'aperçu « en local » ni d'iframe refusée ;
 * - la meta viewport, les règles @media des CSS liées, la lisibilité
 *   et les cibles tactiles sont vérifiées comme avant.
 */
import { ouvrirNavigateur } from "./navigateur";
import { noteDepuisScore } from "./types";
import { UA_CHROME } from "@/lib/scraping/qualite-site";

/** Un critère de responsivité vérifié. */
export type CritereResponsive = {
  libelle: string;
  etat: "ok" | "moyen" | "ko";
  points: number;
  obtenu: number;
  detail: string;
  conseil: string;
};

/** La catégorie d'un écran d'appareil. */
export type CategorieAppareil = "mobile" | "tablette" | "ordinateur";

/** Un écran réel : la mesure à cette taille + la capture du site. */
export type EcranResponsivite = {
  /** Clé de l'appareil (ex. « iphone-14 »). */
  cle: string;
  /** Nom affiché (ex. « iPhone 14 »). */
  nom: string;
  categorie: CategorieAppareil;
  /** Largeur du viewport (px). */
  largeur: number;
  /** Hauteur du viewport (px). */
  hauteur: number;
  /** Débordement horizontal mesuré (px) — 0 = parfait. */
  debordementPx: number;
  /** Hauteur totale de la page à cette largeur (px). */
  hauteurPage: number;
  /** Hauteur réelle de la capture (px, avant mise à l'échelle). */
  hauteurCapture: number;
  /** La capture JPEG (data URL) — absente des audits ENREGISTRÉS
   * (elles vivent dans le fichier séparé « -ecrans.json » et sont
   * réattachées à la relecture). */
  capture?: string;
};

/** ANCIENNE mesure par largeur (audits enregistrés avant ce volet) —
 * conservée pour afficher les anciens rapports. */
export type MesureLargeur = {
  largeur: number;
  appareil: string;
  debordementPx: number;
  hauteurPage: number;
};

/** Résultat complet de l'audit responsivité. */
export type ReleveResponsivite = {
  ok: true;
  url: string;
  score: number;
  note: string;
  verdict: string;
  /** Les neuf écrans réels, avec leur capture. */
  ecrans: EcranResponsivite[];
  criteres: CritereResponsive[];
  avertissement?: string;
  /** ANCIEN format (avant ce volet) — plus produit. */
  mesures?: MesureLargeur[];
};

function critere(
  libelle: string,
  points: number,
  etat: "ok" | "moyen" | "ko",
  detail: string,
  conseil: string,
): CritereResponsive {
  return {
    libelle,
    etat,
    points,
    obtenu: etat === "ok" ? points : etat === "moyen" ? Math.round(points / 2) : 0,
    detail,
    conseil,
  };
}

/* ------------------------------------------------------------------
 * LES NEUF ÉCRANS RÉELS — les tailles des appareils vendus aujourd'hui
 * (les mêmes familles que l'extension Responsive Viewer), du petit
 * Android (360 px) au grand écran Full HD (1920 px).
 * ------------------------------------------------------------------ */
type Appareil = {
  cle: string;
  nom: string;
  categorie: CategorieAppareil;
  largeur: number;
  hauteur: number;
  ua: string;
};

const UA_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const UA_IPAD =
  "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const UA_PIXEL =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36";
const UA_GALAXY =
  "Mozilla/5.0 (Linux; Android 13; SM-G955U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36";

const APPAREILS: Appareil[] = [
  { cle: "galaxy-s8", nom: "Galaxy S8+", categorie: "mobile", largeur: 360, hauteur: 740, ua: UA_GALAXY },
  { cle: "iphone-se", nom: "iPhone SE", categorie: "mobile", largeur: 375, hauteur: 667, ua: UA_IPHONE },
  { cle: "iphone-14", nom: "iPhone 14", categorie: "mobile", largeur: 390, hauteur: 844, ua: UA_IPHONE },
  { cle: "pixel-7", nom: "Pixel 7", categorie: "mobile", largeur: 412, hauteur: 915, ua: UA_PIXEL },
  { cle: "iphone-14-pro-max", nom: "iPhone 14 Pro Max", categorie: "mobile", largeur: 430, hauteur: 932, ua: UA_IPHONE },
  { cle: "ipad-mini", nom: "iPad mini", categorie: "tablette", largeur: 768, hauteur: 1024, ua: UA_IPAD },
  { cle: "ipad-air", nom: "iPad Air", categorie: "tablette", largeur: 820, hauteur: 1180, ua: UA_IPAD },
  { cle: "ordinateur-1280", nom: "Ordinateur 1280", categorie: "ordinateur", largeur: 1280, hauteur: 800, ua: UA_CHROME },
  { cle: "ecran-1920", nom: "Écran large 1920", categorie: "ordinateur", largeur: 1920, hauteur: 1080, ua: UA_CHROME },
];

/** La hauteur de capture maximale par catégorie (la capture est
 * défilable dans le cadre de l'appareil — inutile de tout prendre). */
function hauteurCaptureMax(a: Appareil): number {
  if (a.categorie === "mobile") return Math.min(2_600, Math.round(a.hauteur * 2.6));
  if (a.categorie === "tablette") return Math.min(2_800, Math.round(a.hauteur * 2.0));
  return Math.min(1_700, Math.round(a.hauteur * 1.5));
}

/** Le budget d'octets d'une capture (l'audit voyage en JSON et
 * s'enregistre — chaque écran reste léger). */
const BUDGET_CAPTURE = 240_000;

/** Mesure + capture d'un appareil. Retourne null si la page n'a pas
 * chargé à cette taille (l'audit continue sans cet écran). Sur
 * l'IPHONE SE, écran mobile de référence de l'audit, la lisibilité
 * et les cibles tactiles sont mesurées au même passage. */
async function mesurerAppareil(
  page: import("puppeteer-core").Page,
  url: string,
  appareil: Appareil,
  delaiRestantMs: number,
): Promise<{ ecran: EcranResponsivite; tactile?: { tailleTexte: number; total: number; petits: number } } | null> {
  const mobile = appareil.categorie !== "ordinateur";
  try {
    await page.setUserAgent(appareil.ua);
    await page.setViewport({
      width: appareil.largeur,
      height: appareil.hauteur,
      deviceScaleFactor: 1,
      isMobile: mobile,
      hasTouch: mobile,
    });
    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: Math.max(8_000, Math.min(20_000, delaiRestantMs - 5_000)),
    });
    /* le rendu se stabilise (animations d'entrée, polices). */
    await new Promise((r) => setTimeout(r, 1_100));

    /* Les mesures de la page : débordement, hauteur, lisibilité et
     * cibles tactiles (ces deux dernières sur l'iPhone SE, l'écran
     * mobile de référence de l'audit). */
    const mesure = await page.evaluate(() => {
      const doc = document.documentElement;
      const corps = getComputedStyle(document.body);
      const interactifs = Array.from(document.querySelectorAll("a, button")).filter((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
      });
      const petits = interactifs.filter((el) => el.getBoundingClientRect().height < 24).length;
      return {
        debordementPx: Math.max(
          0,
          Math.max(doc.scrollWidth, document.body ? document.body.scrollWidth : 0) - doc.clientWidth,
        ),
        hauteurPage: Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0),
        tailleTexte: parseFloat(corps.fontSize) || 16,
        total: interactifs.length,
        petits,
      };
    });

    /* Un passage de défilement réveille les contenus paresseux
     * (images lazy) pour que la capture ne soit pas vide en bas. */
    await page
      .evaluate(async () => {
        const h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
        window.scrollTo(0, h);
        await new Promise((r) => setTimeout(r, 450));
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 350));
      })
      .catch(() => undefined);

    /* La capture : hauteur limitée, JPEG, budget d'octets — si la
     * page est très lourde visuellement, la qualité baisse puis la
     * capture se limite au viewport plutôt que de gonfler l'audit. */
    const hauteurCapture = Math.min(
      hauteurCaptureMax(appareil),
      Math.max(appareil.hauteur, Math.min(mesure.hauteurPage, hauteurCaptureMax(appareil))),
    );
    const prendre = (qualite: number, hauteur: number) =>
      page.screenshot({
        type: "jpeg",
        quality: qualite,
        clip: { x: 0, y: 0, width: appareil.largeur, height: hauteur },
      });
    let tampon = await prendre(68, hauteurCapture);
    let hauteurFinale = hauteurCapture;
    if (tampon.length > BUDGET_CAPTURE) tampon = await prendre(48, hauteurCapture);
    if (tampon.length > BUDGET_CAPTURE * 1.3) {
      tampon = await prendre(48, appareil.hauteur);
      hauteurFinale = appareil.hauteur;
    }

    return {
      ecran: {
        cle: appareil.cle,
        nom: appareil.nom,
        categorie: appareil.categorie,
        largeur: appareil.largeur,
        hauteur: appareil.hauteur,
        debordementPx: mesure.debordementPx,
        hauteurPage: mesure.hauteurPage,
        hauteurCapture: hauteurFinale,
        capture: `data:image/jpeg;base64,${Buffer.from(tampon).toString("base64")}`,
      },
      ...(appareil.cle === "iphone-se" ? { tactile: { tailleTexte: mesure.tailleTexte, total: mesure.total, petits: mesure.petits } } : {}),
    };
  } catch {
    return null;
  }
}

export async function auditerResponsivite(url: string): Promise<ReleveResponsivite> {
  const browser = await ouvrirNavigateur();

  const criteres: CritereResponsive[] = [];
  const ecrans: EcranResponsivite[] = [];
  const ecransManquants: string[] = [];
  /* La lisibilité et les cibles tactiles, mesurées pendant le
   * passage de l'iPhone SE. */
  let tactile: { tailleTexte: number; total: number; petits: number } | null = null;

  /* Neuf écrans, TROIS pages en parallèle : chaque page enchaîne les
   * appareils de sa file — l'audit des neuf écrans tient dans le
   * délai du serveur. */
  const debut = Date.now();
  const DELAI_MAX_MS = 42_000;
  const NB_PAGES = 3;
  const pages: import("puppeteer-core").Page[] = [];
  try {
    for (let i = 0; i < NB_PAGES; i++) pages.push(await browser.newPage());
    let suivante = 0;
    const visites = new Map<string, { ecran: EcranResponsivite; tactile?: { tailleTexte: number; total: number; petits: number } } | null>();
    await Promise.all(
      pages.map(async (page) => {
        for (;;) {
          const i = suivante++;
          if (i >= APPAREILS.length) break;
          const appareil = APPAREILS[i];
          const restant = DELAI_MAX_MS - (Date.now() - debut);
          if (restant < 7_000) {
            visites.set(appareil.cle, null);
            break;
          }
          visites.set(appareil.cle, await mesurerAppareil(page, url, appareil, restant));
        }
      }),
    );
    for (const appareil of APPAREILS) {
      const visite = visites.get(appareil.cle) ?? null;
      if (!visite) {
        ecransManquants.push(appareil.nom);
        continue;
      }
      ecrans.push(visite.ecran);
      if (visite.tactile) tactile = visite.tactile;
    }

    /* ---------- 1. Les débordements, écran par écran ---------- */
    const parCategorie = (c: CategorieAppareil) => ecrans.filter((e) => e.categorie === c);
    const pire = (liste: EcranResponsivite[]): EcranResponsivite | undefined =>
      liste.reduce<EcranResponsivite | undefined>(
        (pireEcran, e) => (!pireEcran || e.debordementPx > pireEcran.debordementPx ? e : pireEcran),
        undefined,
      );

    const mobiles = pire(parCategorie("mobile"));
    if (mobiles) {
      criteres.push(
        mobiles.debordementPx === 0
          ? critere("Aucun débordement sur les mobiles testés (360 à 430 px)", 25, "ok", `Mesuré dans Chrome sur ${parCategorie("mobile").length} mobiles réels : le contenu tient exactement dans l'écran.`, "")
          : mobiles.debordementPx <= 25
            ? critere(`Léger débordement sur mobile (${mobiles.nom}, ${mobiles.largeur} px)`, 25, "moyen", `Mesuré sur ${mobiles.nom} : ${mobiles.debordementPx} px de contenu dépassent de l'écran.`, "Ajuster les éléments trop larges (images, tableaux, largeurs fixes) pour qu'ils tiennent dans l'écran mobile.")
            : critere(`La page déborde de l'écran mobile (${mobiles.nom}, ${mobiles.largeur} px)`, 25, "ko", `Mesuré sur ${mobiles.nom} : ${mobiles.debordementPx} px de contenu dépassent — le visiteur doit faire défiler horizontalement.`, "Corriger les largeurs fixes : images max-width 100 %, tableaux adaptatifs, grilles fluides."),
      );
    }
    const petit = ecrans.find((e) => e.cle === "galaxy-s8");
    if (petit) {
      criteres.push(
        petit.debordementPx === 0
          ? critere("Même les petits mobiles (360 px) sont préservés", 10, "ok", "Mesuré sur Galaxy S8+ : aucun débordement à 360 px.", "")
          : critere("Débordement sur les petits mobiles (360 px)", 10, "ko", `Mesuré sur Galaxy S8+ : ${petit.debordementPx} px dépassent de l'écran des petits mobiles.`, "Tester à 360 px : c'est la largeur la plus courante des téléphones d'entrée de gamme."),
      );
    }
    const tablette = pire(parCategorie("tablette"));
    if (tablette) {
      criteres.push(
        tablette.debordementPx === 0
          ? critere("Aucun débordement en vue tablette (768 et 820 px)", 15, "ok", "Mesuré sur iPad mini et iPad Air : le contenu tient dans l'écran tablette.", "")
          : tablette.debordementPx <= 20
            ? critere(`Léger débordement en vue tablette (${tablette.nom})`, 15, "moyen", `Mesuré sur ${tablette.nom} : ${tablette.debordementPx} px dépassent de l'écran tablette.`, "Ajuster les points de rupture CSS autour de 768–820 px.")
            : critere(`La page déborde en vue tablette (${tablette.nom})`, 15, "ko", `Mesuré sur ${tablette.nom} : ${tablette.debordementPx} px de contenu dépassent de l'écran tablette.`, "Ajouter un point de rupture CSS adapté aux tablettes (768–820 px)."),
      );
    }
    const ordinateur = pire(parCategorie("ordinateur"));
    if (ordinateur) {
      criteres.push(
        ordinateur.debordementPx === 0
          ? critere("Aucun débordement en vue ordinateur (1280 et 1920 px)", 10, "ok", "Mesuré à 1280 et 1920 px : le contenu tient dans l'écran.", "")
          : critere(`Débordement en vue ordinateur (${ordinateur.nom})`, 10, "ko", `Mesuré sur ${ordinateur.nom} : ${ordinateur.debordementPx} px dépassent de l'écran.`, "Vérifier les sections figées en pixels trop larges."),
      );
    }

    /* ---------- 2. Viewport et media queries (code réel) ---------- */
    let html = "";
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(15_000),
        headers: { "User-Agent": UA_CHROME, Accept: "text/html,*/*;q=0.8" },
      });
      if (res.ok) html = await res.text();
    } catch {
      /* le HTML servira de la mesure navigateur */
    }
    const viewport = /<meta[^>]+name=["']viewport["'][^>]+content=["'][^"']*(?:width\s*=\s*device-width|initial-scale)/i.test(html);
    criteres.push(
      viewport
        ? critere("Meta viewport déclarée", 15, "ok", "La page déclare width=device-width : le mobile affiche la page à la taille de son écran.", "")
        : critere("Meta viewport absente", 15, "ko", "Sans meta viewport, le téléphone affiche la page comme un écran de 980 px réduit — illisible.", "Ajouter <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">."),
    );

    /* Media queries : dans le HTML et dans les CSS liées (3 max). */
    let mediaQueries = (html.match(/@media\b/g) ?? []).length;
    const feuilles = [...html.matchAll(/<link\b[^>]*rel=["'][^"']*stylesheet[^"']*["'][^>]*>/gi)]
      .map((m) => m[0].match(/href=["']([^"']+)["']/i)?.[1])
      .filter((v): v is string => Boolean(v))
      .slice(0, 3);
    for (const feuille of feuilles) {
      try {
        const u = new URL(feuille, url).toString();
        const res = await fetch(u, {
          signal: AbortSignal.timeout(6000),
          headers: { "User-Agent": UA_CHROME, Accept: "text/css,*/*;q=0.1" },
        }).catch(() => null);
        if (!res || !res.ok) continue;
        const css = (await res.text()).slice(0, 60_000);
        mediaQueries += (css.match(/@media\b/g) ?? []).length;
      } catch {
        /* CSS inaccessible */
      }
    }
    criteres.push(
      mediaQueries >= 3
        ? critere(`Règles adaptatives présentes (${mediaQueries} @media)`, 15, "ok", "Les feuilles de style contiennent assez de points de rupture pour adapter la mise en page.", "")
        : mediaQueries >= 1
          ? critere(`Peu de règles adaptatives (${mediaQueries} @media)`, 15, "moyen", `${mediaQueries} règle(s) @media seulement : la mise en page s'adapte peu.`, "Ajouter des points de rupture (@media) pour mobile et tablette.")
          : critere("Aucune règle adaptative détectée", 15, "ko", "Aucune media query dans le HTML ni dans les CSS liées : la page garde la même mise en page à toutes les tailles.", "Construire une mise en page fluide (grilles CSS, @media, unités relatives)."),
    );

    /* ---------- 3. Lisibilité et cibles tactiles (mesurées pendant
     *     le passage de l'iPhone SE, à 375 px) ---------- */
    if (tactile) {
      criteres.push(
        tactile.tailleTexte >= 15
          ? critere(`Texte lisible sur mobile (${tactile.tailleTexte} px)`, 5, "ok", "Taille du texte mesurée en vue mobile : confortable.", "")
          : tactile.tailleTexte >= 13
            ? critere(`Texte un peu petit sur mobile (${tactile.tailleTexte} px)`, 5, "moyen", "La taille de base du texte est juste.", "Passer la taille de base du texte à 16 px.")
            : critere(`Texte trop petit sur mobile (${tactile.tailleTexte} px)`, 5, "ko", "La taille de base du texte rend la lecture pénible sur téléphone.", "Passer la taille de base du texte à 16 px."),
      );
      if (tactile.total >= 8) {
        const proportion = (tactile.total - tactile.petits) / tactile.total;
        criteres.push(
          proportion >= 0.85
            ? critere("Cibles tactiles assez grandes", 5, "ok", `${tactile.total - tactile.petits}/${tactile.total} liens et boutons mesurent au moins 24 px de haut.`, "")
            : proportion >= 0.6
              ? critere("Cibles tactiles parfois trop petites", 5, "moyen", `${tactile.petits}/${tactile.total} liens et boutons mesurent moins de 24 px — dur à taper au doigt.`, "Espacer les liens et boutons : au moins 24 px de haut et de marges.")
              : critere("Cibles tactiles trop petites", 5, "ko", `${tactile.petits}/${tactile.total} liens et boutons mesurent moins de 24 px : le doigt rate la cible.`, "Agrandir les liens et boutons à 44 px (recommandation mobile)."),
        );
      }
    }
  } finally {
    await Promise.all(pages.map((p) => p.close().catch(() => undefined)));
  }

  const score = Math.max(
    0,
    Math.min(100, criteres.reduce((s, c) => s + c.obtenu, 0)),
  );
  const verdict =
    score >= 90
      ? "Parfaitement responsive"
      : score >= 75
        ? "Responsive, avec des défauts"
        : score >= 50
          ? "Partiellement responsive"
          : "Non responsive";
  const avertissement =
    ecransManquants.length > 0
      ? `La page n'a pas pu être mesurée sur ${ecransManquants.join(", ")} — les autres écrans ont bien été analysés.`
      : undefined;
  return {
    ok: true,
    url,
    score,
    note: noteDepuisScore(score),
    verdict,
    ecrans,
    criteres,
    avertissement,
  };
}
