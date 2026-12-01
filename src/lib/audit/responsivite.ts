/**
 * OUTIL « RESPONSIVITÉ » DE L'AUDIT — l'adaptation réelle du site
 * aux écrans, mesurée dans un VRAI Chrome.
 *
 * Demande de l'éditeur : « pour ce système d'analyse de
 * responsivité, on va copier l'extension Responsive Viewer… notre
 * outil d'analyse doit vraiment pouvoir vérifier ça » — à part
 * l'audit performance et l'audit SEO, il y a désormais l'AUDIT
 * RESPONSIVITÉ :
 * - la page est chargée à QUATRE LARGEURS réelles (360, 375, 768,
 *   1280 px) et le DÉBORDEMENT HORIZONTAL est mesuré à chaque
 *   fois (l'indicateur n° 1 d'un site non responsive : le contenu
 *   dépasse de l'écran et oblige à scroller horizontalement) ;
 * - la meta viewport et les règles @media des CSS liées sont
 *   vérifiées dans le code réel ;
 * - la lisibilité (taille du texte) et les cibles tactiles
 *   (liens et boutons trop petits au doigt) sont mesurées en vue
 *   mobile ;
 * - le score sur 100 additionne les critères, chaque critère
 *   explique ce qui a été mesuré et comment corriger.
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

/** La mesure d'une largeur d'écran. */
export type MesureLargeur = {
  /** Largeur testée (px). */
  largeur: number;
  /** Libellé de l'appareil (« Mobile · 375 px »). */
  appareil: string;
  /** Débordement horizontal mesuré (px) — 0 = parfait. */
  debordementPx: number;
  /** Hauteur totale de la page à cette largeur (px). */
  hauteurPage: number;
};

/** Résultat complet de l'audit responsivité. */
export type ReleveResponsivite = {
  ok: true;
  url: string;
  score: number;
  note: string;
  verdict: string;
  mesures: MesureLargeur[];
  criteres: CritereResponsive[];
  avertissement?: string;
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

/** Les largeurs testées et leur libellé d'appareil. */
const LARGEURS: { largeur: number; appareil: string }[] = [
  { largeur: 360, appareil: "Petit mobile · 360 px" },
  { largeur: 375, appareil: "Mobile · 375 px" },
  { largeur: 768, appareil: "Tablette · 768 px" },
  { largeur: 1280, appareil: "Ordinateur · 1280 px" },
];

/** Mesure le débordement horizontal d'une page à une largeur. */
async function mesurer(
  page: import("puppeteer-core").Page,
  url: string,
  largeur: number,
): Promise<{ debordementPx: number; hauteurPage: number } | null> {
  try {
    await page.setViewport({ width: largeur, height: 800 });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 35_000 });
    await new Promise((r) => setTimeout(r, 1500));
    return await page.evaluate(() => {
      const doc = document.documentElement;
      const scrollW = Math.max(doc.scrollWidth, document.body ? document.body.scrollWidth : 0);
      return {
        debordementPx: Math.max(0, scrollW - doc.clientWidth),
        hauteurPage: Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0),
      };
    });
  } catch {
    return null;
  }
}

export async function auditerResponsivite(url: string): Promise<ReleveResponsivite> {
  const browser = await ouvrirNavigateur();
  const page = await browser.newPage();
  await page.setUserAgent(UA_CHROME);

  const criteres: CritereResponsive[] = [];
  const mesures: MesureLargeur[] = [];
  let avertissement: string | undefined;

  try {
    /* ---------- 1. Les débordements aux quatre largeurs ---------- */
    for (const { largeur, appareil } of LARGEURS) {
      const m = await mesurer(page, url, largeur);
      if (!m) {
        avertissement = `La page n'a pas pu être mesurée à ${largeur} px.`;
        continue;
      }
      mesures.push({ largeur, appareil, debordementPx: m.debordementPx, hauteurPage: m.hauteurPage });
    }

    const a360 = mesures.find((m) => m.largeur === 360)?.debordementPx;
    const a375 = mesures.find((m) => m.largeur === 375)?.debordementPx;
    const a768 = mesures.find((m) => m.largeur === 768)?.debordementPx;
    const a1280 = mesures.find((m) => m.largeur === 1280)?.debordementPx;

    if (typeof a375 === "number") {
      criteres.push(
        a375 === 0
          ? critere("Aucun débordement en vue mobile (375 px)", 25, "ok", "Mesuré dans Chrome : le contenu tient exactement dans l'écran mobile.", "")
          : a375 <= 25
            ? critere("Léger débordement en vue mobile (375 px)", 25, "moyen", `Mesuré : ${a375} px de contenu dépassent de l'écran mobile.`, "Ajuster les éléments trop larges (images, tableaux, largeurs fixes) pour qu'ils tiennent dans 375 px.")
            : critere("La page déborde de l'écran mobile", 25, "ko", `Mesuré : ${a375} px de contenu dépassent de l'écran — le visiteur doit faire défiler horizontalement.`, "Corriger les largeurs fixes : images max-width 100 %, tableaux adaptatifs, grilles fluides."),
      );
    }
    if (typeof a360 === "number") {
      criteres.push(
        a360 === 0
          ? critere("Même les petits mobiles (360 px) sont préservés", 10, "ok", "Mesuré : aucun débordement à 360 px.", "")
          : critere("Débordement sur les petits mobiles (360 px)", 10, "ko", `Mesuré : ${a360} px dépassent de l'écran des petits mobiles.`, "Tester à 360 px : c'est la largeur la plus courante des téléphones d'entrée de gamme."),
      );
    }
    if (typeof a768 === "number") {
      criteres.push(
        a768 === 0
          ? critere("Aucun débordement en vue tablette (768 px)", 15, "ok", "Mesuré : le contenu tient dans l'écran tablette.", "")
          : a768 <= 20
            ? critere("Léger débordement en vue tablette (768 px)", 15, "moyen", `Mesuré : ${a768} px dépassent de l'écran tablette.`, "Ajuster les points de rupture CSS autour de 768 px.")
            : critere("La page déborde en vue tablette", 15, "ko", `Mesuré : ${a768} px de contenu dépassent de l'écran tablette.`, "Ajouter un point de rupture CSS adapté aux tablettes (768 px)."),
      );
    }
    if (typeof a1280 === "number") {
      criteres.push(
        a1280 === 0
          ? critere("Aucun débordement en vue ordinateur (1280 px)", 10, "ok", "Mesuré : le contenu tient dans l'écran ordinateur.", "")
          : critere("Débordement en vue ordinateur (1280 px)", 10, "ko", `Mesuré : ${a1280} px dépassent de l'écran ordinateur.`, "Vérifier les sections figées en pixels trop larges pour 1280 px."),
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

    /* ---------- 3. Lisibilité et cibles tactiles (vue 375) ---------- */
    try {
      await page.setViewport({ width: 375, height: 800 });
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 35_000 });
      await new Promise((r) => setTimeout(r, 1200));
      const tactique = await page.evaluate(() => {
        const corps = getComputedStyle(document.body);
        const tailleTexte = parseFloat(corps.fontSize) || 16;
        const interactifs = Array.from(document.querySelectorAll("a, button")).filter((el) => {
          const r = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
        });
        const petits = interactifs.filter((el) => {
          const r = el.getBoundingClientRect();
          return r.height < 24;
        }).length;
        return {
          tailleTexte,
          total: interactifs.length,
          petits,
        };
      });
      criteres.push(
        tactique.tailleTexte >= 15
          ? critere(`Texte lisible sur mobile (${tactique.tailleTexte} px)`, 5, "ok", "Taille du texte mesurée en vue mobile : confortable.", "")
          : tactique.tailleTexte >= 13
            ? critere(`Texte un peu petit sur mobile (${tactique.tailleTexte} px)`, 5, "moyen", "La taille de base du texte est juste.", "Passer la taille de base du texte à 16 px.")
            : critere(`Texte trop petit sur mobile (${tactique.tailleTexte} px)`, 5, "ko", "La taille de base du texte rend la lecture pénible sur téléphone.", "Passer la taille de base du texte à 16 px."),
      );
      if (tactique.total >= 8) {
        const proportion = (tactique.total - tactique.petits) / tactique.total;
        criteres.push(
          proportion >= 0.85
            ? critere("Cibles tactiles assez grandes", 5, "ok", `${tactique.total - tactique.petits}/${tactique.total} liens et boutons mesurent au moins 24 px de haut.`, "")
            : proportion >= 0.6
              ? critere("Cibles tactiles parfois trop petites", 5, "moyen", `${tactique.petits}/${tactique.total} liens et boutons mesurent moins de 24 px — dur à taper au doigt.`, "Espacer les liens et boutons : au moins 24 px de haut et de marges.")
              : critere("Cibles tactiles trop petites", 5, "ko", `${tactique.petits}/${tactique.total} liens et boutons mesurent moins de 24 px : le doigt rate la cible.`, "Agrandir les liens et boutons à 44 px (recommandation mobile)."),
        );
      }
    } catch {
      /* mesure tactique impossible : non bloquant */
    }
  } finally {
    await page.close().catch(() => undefined);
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
  return {
    ok: true,
    url,
    score,
    note: noteDepuisScore(score),
    verdict,
    mesures,
    criteres,
    avertissement,
  };
}
