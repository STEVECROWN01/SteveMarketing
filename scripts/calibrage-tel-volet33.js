/**
 * CALIBRAGE DU MOCKUP TÉLÉPHONE 3D (VOLET 33, 29/11/2026)
 * Demande historique de l'éditeur (17/11/2026) : « la hauteur du
 * mockup téléphone doit être à la même hauteur que le mockup
 * desktop » — recalibrée pour le smartphone 3D (Mockups3D.tsx).
 * Mesure sur 5 largeurs (1024 → 1920) de l'écart de hauteur
 * [téléphone − bureau] ; la constante de la classe
 * lg:w-[calc((62.5%_-_2px)/2.724)] est ajustée jusqu'à écart ≤ 1 px.
 */
const { chromium } = require("playwright");

const LARGEURS = [1024, 1180, 1280, 1440, 1600, 1920];

(async () => {
  const browser = await chromium.launch();
  let pires = { ecart: 0, w: 0 };
  const lignes = [];
  for (const w of LARGEURS) {
    const page = await browser.newPage({ viewport: { width: w, height: 1000 } });
    await page.goto("http://localhost:3000/#/projet/afribayit", {
      waitUntil: "networkidle",
    });
    await page.waitForTimeout(1800);
    const m = await page.evaluate(() => {
      // le mockup bureau = figure BrowserMockup (premier Reveal de la rangée)
      const bureau = document.querySelector("#le-site figure");
      // le téléphone 3D = .mock3d-scene-tel — on mesure la SCÈNE
      // (hauteur de MISE EN PAGE) et NON le cadre : le cadre est
      // TOURNÉ en 3D (rotateX/rotateY + perspective), son bounding
      // rect est gonflé de ~10 px par la rotation — mesurer la
      // scène compare les hauteurs de layout, comme le bureau plat.
      const tel = document.querySelector(".mock3d-scene-tel");
      if (!bureau || !tel) return { erreur: !bureau ? "bureau" : "tel" };
      const bb = bureau.getBoundingClientRect();
      const bt = tel.getBoundingClientRect();
      // largeur utile de la rangée (flex)
      const rangee = bureau.closest("div.mt-12");
      const rb = rangee ? rangee.getBoundingClientRect() : null;
      return {
        bureau: { h: Math.round(bb.height), w: Math.round(bb.width), top: Math.round(bb.top) },
        tel: { h: Math.round(bt.height), w: Math.round(bt.width), top: Math.round(bt.top) },
        rangee: rb ? Math.round(rb.width) : null,
      };
    });
    if (m.erreur) { console.log(`W=${w}: introuvable (${m.erreur})`); await page.close(); continue; }
    const ecart = m.tel.h - m.bureau.h;
    lignes.push(
      `W=${w}: bureau ${m.bureau.w}×${m.bureau.h} | tél ${m.tel.w}×${m.tel.h} | écart H tél−bureau = ${ecart >= 0 ? "+" : ""}${ecart}px | topΔ=${m.tel.top - m.bureau.top}px`,
    );
    if (Math.abs(ecart) > Math.abs(pires.ecart)) pires = { ecart, w };
    await page.close();
  }
  await browser.close();
  console.log(lignes.join("\n"));
  console.log(`\nPIRE ÉCART: ${pires.ecart >= 0 ? "+" : ""}${pires.ecart}px @ ${pires.w}px`);
  if (Math.abs(pires.ecart) > 1) {
    const sens = pires.ecart > 0 ? "réduire" : "augmenter";
    console.log(`→ ${sens} la constante (-2px) dans lg:w-[calc((62.5%_-_2px)/2.724)]`);
  } else {
    console.log("→ CALIBRAGE OK (écart ≤ 1 px partout)");
  }
})().catch((e) => { console.error(e); process.exit(1); });
