/**
 * CAPTURES DE CONTRÔLE — VOLET 33 (29/11/2026)
 * Hero mobile (correctif chevauchement), page Portfolio (mockups
 * ordinateur 3D), page projet (téléphone 3D), section réalisations
 * de l'accueil (taille augmentée).
 */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const OUT = "/tmp/captures-volet33";
const BASE = "http://localhost:3000";

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();

  const capturer = async (nom, url, viewport, opts = {}) => {
    const page = await browser.newPage({
      viewport,
      deviceScaleFactor: opts.dsf ?? 1.5,
      isMobile: opts.mobile ?? false,
      hasTouch: opts.mobile ?? false,
    });
    await page.goto(BASE + url, { waitUntil: "networkidle" });
    if (opts.scrollSelector) {
      await page.evaluate((sel) => {
        document.querySelector(sel)?.scrollIntoView({ block: "start" });
      }, opts.scrollSelector);
    }
    if (opts.dscroll !== undefined) await page.evaluate((y) => window.scrollBy(0, y), opts.dscroll);
    await page.waitForTimeout(opts.attente ?? 2600);
    await page.screenshot({ path: path.join(OUT, nom + ".png"), fullPage: opts.fullPage ?? false });
    await page.close();
    console.log("✓", nom);
  };

  // 1. HERO mobile — correctif chevauchement image/description
  await capturer("hero-390", "/", { width: 390, height: 844 }, { mobile: true, dsf: 2, attente: 3600 });
  await capturer("hero-375", "/", { width: 375, height: 667 }, { mobile: true, dsf: 2, attente: 3600 });
  await capturer("hero-320", "/", { width: 320, height: 568 }, { mobile: true, dsf: 2, attente: 3600 });

  // 2. PORTFOLIO — mockups ordinateur 3D (desktop)
  await capturer("portfolio-1440", "/#/realisations", { width: 1440, height: 900 }, { scrollSelector: "section[aria-label] article", attente: 3200 });
  // (premier projet visible)
  // portfolio mobile
  await capturer("portfolio-375", "/#/realisations", { width: 375, height: 844 }, { mobile: true, dsf: 2, dscroll: 600, attente: 3200 });

  // 3. PAGE PROJET — téléphone 3D (desktop + mobile)
  await capturer("projet-1440", "/#/projet/afribayit", { width: 1440, height: 900 }, { scrollSelector: "#le-site", attente: 3200 });
  await capturer("projet-375", "/#/projet/afribayit", { width: 375, height: 844 }, { mobile: true, dsf: 2, scrollSelector: "#le-site", attente: 3200 });

  // 4. ACCUEIL — section réalisations (taille mockups desktop)
  await capturer("accueil-realisations-1440", "/", { width: 1440, height: 900 }, { scrollSelector: "#realisations", attente: 3200 });
  await capturer("accueil-realisations-1024", "/", { width: 1024, height: 768 }, { scrollSelector: "#realisations", attente: 3200 });

  await browser.close();
  console.log("TERMINÉ — captures dans " + OUT);
})().catch((e) => { console.error(e); process.exit(1); });
