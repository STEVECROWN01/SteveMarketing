/**
 * VOLET 35 (30/11/2026) — CAPTURES DE LA PAGE AUDITÉE.
 *
 * Demande de l'éditeur : l'analyse « structure / design / copywriting
 * / conversion » est SUPPRIMÉE du système d'audit — on ne garde que
 * l'audit PERFORMANCE, l'audit SEO et la CAPTURE DE LA PAGE, en
 * mockup bureau ET mobile, même hauteur, côte à côte.
 *
 * Cette fonction remplace l'ancien « audit design » : la page est
 * chargée dans un vrai Chrome (Puppeteer) DEUX FOIS — une fois en
 * vue bureau (1280 × 800), une fois en vue mobile (390 × 844) — et
 * chaque vue est capturée en JPEG (data URL), sans aucune note ni
 * analyse.
 */
import { ouvrirNavigateur } from "./navigateur";

/** Les deux captures d'une page : vue bureau et vue mobile. */
export type CapturesPage = {
  /** Capture en vue bureau (1280 × 800, JPEG data URL). */
  bureau: string;
  /** Capture en vue mobile (390 × 844, JPEG data URL). */
  mobile: string;
};

/** Capture la page en vue BUREAU puis en vue MOBILE. */
export async function capturerPage(url: string): Promise<CapturesPage> {
  const browser = await ouvrirNavigateur();

  const capturer = async (largeur: number, hauteur: number): Promise<string> => {
    const page = await browser.newPage();
    try {
      await page.setViewport({ width: largeur, height: hauteur });
      await page.goto(url, { waitUntil: "load", timeout: 45000 });
      try {
        await page.waitForNetworkIdle({ idleTime: 800, timeout: 6000 });
      } catch {
        /* le contenu est déjà là */
      }
      /* le rendu se stabilise (animations d'entrée). */
      await new Promise((r) => setTimeout(r, 900));
      const capture = String(
        await page.screenshot({ type: "jpeg", quality: 72, encoding: "base64" }),
      );
      return `data:image/jpeg;base64,${capture}`;
    } finally {
      await page.close().catch(() => undefined);
    }
  };

  try {
    const [bureau, mobile] = await Promise.all([capturer(1280, 800), capturer(390, 844)]);
    return { bureau, mobile };
  } catch (e) {
    /* L'une des deux vues peut échouer sur un site capricieux : on
     * retente la vue manquante SEULE, puis on renvoie ce qu'on a. */
    try {
      const bureau = await capturer(1280, 800);
      const mobile = await capturer(390, 844);
      return { bureau, mobile };
    } catch {
      throw e instanceof Error ? e : new Error("La page n'a pas pu être capturée.");
    }
  }
}