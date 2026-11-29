/**
 * SONDE PERFORMANCE — VOLET 33 (29/11/2026)
 * CLS/LCP/FCP sur les pages modifiées (accueil avec hero corrigé,
 * portfolio avec mockups 3D, page projet avec téléphone 3D) —
 * mobile (Moto G-ish 390×844) et desktop (1440).
 */
const { chromium } = require("playwright");

const PAGES = [
  { nom: "accueil", url: "http://localhost:3000/" },
  { nom: "portfolio", url: "http://localhost:3000/#/realisations" },
  { nom: "projet", url: "http://localhost:3000/#/projet/afribayit" },
];
const VIEWPORTS = [
  { nom: "mobile", width: 390, height: 844, mobile: true, cpu: 4 },
  { nom: "desktop", width: 1440, height: 900, mobile: false, cpu: 1 },
];

(async () => {
  const browser = await chromium.launch();
  for (const vp of VIEWPORTS) {
    for (const p of PAGES) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 2,
        isMobile: vp.mobile,
        hasTouch: vp.mobile,
      });
      const page = await ctx.newPage();
      // CDP throttle CPU sur mobile
      if (vp.cpu > 1) {
        const cdp = await ctx.newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: vp.cpu });
      }
      await page.goto(p.url, { waitUntil: "commit" });
      const m = await page.evaluate(() =>
        new Promise((resolve) => {
          let cls = 0;
          const obs = new PerformanceObserver((l) => {
            for (const e of l.getEntries()) if (!e.hadRecentInput) cls += e.value;
          });
          obs.observe({ type: "layout-shift", buffered: true });
          const t = (n) => performance.getEntriesByType("paint").find((x) => x.name === n)?.startTime;
          setTimeout(() => {
            const nav = performance.getEntriesByType("navigation")[0];
            const lcpE = performance.getEntriesByType("LCP").slice(-1)[0] ?? performance.getEntriesByType("largest-contentful-paint").slice(-1)[0];
            resolve({
              fcp: t("first-contentful-paint"),
              lcp: lcpE?.startTime ?? (nav?.domContentLoadedEventEnd ?? 0),
              cls: +cls.toFixed(3),
            });
          }, 4200);
        }),
      );
      // vérif débordement horizontal
      const debord = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      console.log(`${vp.nom.padEnd(8)} ${p.nom.padEnd(10)} FCP ${Math.round(m.fcp)}ms | LCP ${Math.round(m.lcp)}ms | CLS ${m.cls} | débordement H: ${debord}px`);
      await ctx.close();
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
