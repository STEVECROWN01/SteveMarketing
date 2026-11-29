/**
 * DIAGNOSTIC HERO MOBILE (29/11/2026)
 * Demande de l'éditeur : « Le hero du site n'est pas responsive sur
 * mobile actuellement !!!!! mais pourquoi encore ça ??? corrige ça
 * vite !!! »
 * Captures du hero sur 6 largeurs mobiles + tablette, mesure des
 * débordements horizontaux, éléments coupés, chevauchements.
 */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const BASE = "http://localhost:3000";
const OUT = "/tmp/hero-diagnostic";
const SIZES = [
  [320, 568],   // iPhone SE 1
  [360, 640],   // Android petit
  [375, 667],   // iPhone SE 2/8
  [390, 844],   // iPhone 12-15
  [414, 896],   // iPhone XR/11
  [768, 1024],  // tablette portrait
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const rapports = [];

  for (const [w, h] of SIZES) {
    const page = await browser.newPage({
      viewport: { width: w, height: h },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    await page.goto(BASE, { waitUntil: "networkidle" });
    // attendre la fin des animations d'arrivée (4 s) + ajustement 2,4 s
    await page.waitForTimeout(3000);

    const mesures = await page.evaluate(() => {
      const r = {};
      const doc = document.documentElement;
      r.scrollW = doc.scrollWidth;
      r.clientW = doc.clientWidth;
      r.debordement = doc.scrollWidth - doc.clientWidth;
      const hero = document.querySelector("#hero");
      if (!hero) return { ...r, erreur: "hero introuvable" };
      r.heroH = hero.scrollHeight;
      r.heroViewportH = window.innerHeight;
      r.heroDepasseEcran = hero.scrollHeight - window.innerHeight;
      // éléments qui débordent du viewport horizontal
      const horsEcran = [];
      hero.querySelectorAll("*").forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.width > 0 && (b.left < -1 || b.right > window.innerWidth + 1)) {
          const st = getComputedStyle(el);
          if (st.visibility !== "hidden" && st.display !== "none") {
            horsEcran.push({
              tag: el.tagName.toLowerCase(),
              cls: String(el.className).slice(0, 60),
              left: Math.round(b.left),
              right: Math.round(b.right),
              vw: window.innerWidth,
            });
          }
        }
      });
      r.horsEcran = horsEcran.slice(0, 8);
      // éléments visuels clés
      const img = hero.querySelector("figure:not(.hero-portrait) img");
      if (img) {
        const b = img.getBoundingClientRect();
        r.image = { top: Math.round(b.top), h: Math.round(b.height), w: Math.round(b.width) };
      }
      const h1 = hero.querySelector("h1");
      if (h1) {
        const b = h1.getBoundingClientRect();
        r.h1 = { bottom: Math.round(b.bottom), h: Math.round(b.height) };
      }
      const cta = hero.querySelector(".hero-cta");
      if (cta) {
        const b = cta.getBoundingClientRect();
        r.cta = { bottom: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width), vw: window.innerWidth };
      }
      const reassurance = hero.querySelector("a[href*='calendly'], [class*='reassurance'], [class*='Reassurance']");
      const derniers = hero.querySelectorAll("p, div, span");
      let maxBottom = 0;
      derniers.forEach((el) => {
        const b = el.getBoundingClientRect();
        if (b.height > 0 && b.bottom > maxBottom && b.bottom < hero.scrollHeight + 200) {
          const st = getComputedStyle(el);
          if (st.visibility !== "hidden" && el.textContent.trim().length > 0) maxBottom = b.bottom;
        }
      });
      r.contenuMaxBottom = Math.round(maxBottom);
      return r;
    });

    await page.screenshot({ path: path.join(OUT, `hero-${w}x${h}.png`) });
    rapports.push({ viewport: `${w}x${h}`, ...mesures });
    await page.close();
  }

  await browser.close();
  console.log(JSON.stringify(rapports, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
