/**
 * DIAGNOSTIC HERO MOBILE — PROFONDEUR (29/11/2026)
 * Trouve PRÉCISÉMENT quels éléments font déborder le hero sous le fold
 * mobile, et pourquoi hero.scrollHeight est bien plus grand que le
 * dernier contenu visible.
 */
const { chromium } = require("playwright");

const SIZES = [[375, 667], [390, 844]];

(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of SIZES) {
    const page = await browser.newPage({
      viewport: { width: w, height: h },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    await page.waitForTimeout(3000);

    const rapport = await page.evaluate(() => {
      const hero = document.querySelector("#hero");
      const out = { viewport: `${window.innerWidth}x${window.innerHeight}`, heroScrollH: hero.scrollHeight };
      // 1. Trousver TOUS les descendants du hero avec leur bottom
      const items = [];
      hero.querySelectorAll("*").forEach((el) => {
        const st = getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden") return;
        const b = el.getBoundingClientRect();
        if (b.height === 0 && b.width === 0) return;
        items.push({
          tag: el.tagName.toLowerCase(),
          cls: String(el.className).slice(0, 50),
          top: Math.round(b.top),
          bottom: Math.round(b.bottom),
          h: Math.round(b.height),
          txt: (el.textContent || "").trim().slice(0, 30),
        });
      });
      // trier par bottom décroissant, garder le top 12
      items.sort((a, b) => b.bottom - a.bottom);
      out.plusBas = items.slice(0, 12);
      // 2. marges internes du conteneur
      const container = hero.querySelector(".container-site");
      const cs = getComputedStyle(container);
      out.container = {
        padding: `${cs.paddingTop} / ${cs.paddingBottom}`,
        h: Math.round(container.getBoundingClientRect().height),
      };
      // 3. bloc visuel et sa position
      const visual = hero.querySelector(".hero-visual");
      const vb = visual.getBoundingClientRect();
      const vst = getComputedStyle(visual);
      out.visual = {
        top: Math.round(vb.top), bottom: Math.round(vb.bottom), h: Math.round(vb.height),
        margin: `${vst.marginTop} ${vst.marginBottom}`, transform: vst.transform,
      };
      // 4. zones flex haut/bas
      const zones = hero.querySelectorAll(".order-1, .order-3");
      out.zones = [...zones].map((z) => {
        const b = z.getBoundingClientRect();
        return { cls: String(z.className).slice(0, 30), top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) };
      });
      return out;
    });
    console.log(JSON.stringify(rapport, null, 1));
    await page.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
