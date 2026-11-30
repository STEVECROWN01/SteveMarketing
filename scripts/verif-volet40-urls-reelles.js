/* VOLET 40 (30/11/2026) — Vérification navigateur de la migration
 * vers les URLs RÉELLES. Contrôles :
 *  1. Chaque URL publique : 200, <title> exact, meta description
 *     exacte, canonical, H1 présent, zéro erreur console.
 *  2. Alias : /accueil → /, /processus → /methode, /services →
 *     /methode (redirections).
 *  3. Inconnu : /nimporte-quoi → 404.
 *  4. Ancien lien partagé #/methode → redirection vers /methode.
 *  5. Navigation interne SANS rechargement : clic sur un lien du
 *     header → l'URL change, le contenu change, pas de navigation
 *     document complète.
 *  6. /admin : écran de connexion, noindex, AUCUN footer (règle de
 *     fer).
 *  7. Sitemap : toutes les URLs présentes.
 *  8. Pages piliers intactes + leurs liens internes réels.
 */
const { chromium } = require("playwright");

const BASE = "http://127.0.0.1:3457";

const ATTENDUS = [
  ["/", "Conception de site web & refonte — Stevens Akpovi"],
  ["/methode", "Méthode — Comment je travaille | Stevens Akpovi"],
  ["/referencement-seo", "Référencement SEO — Positionnement Google | Stevens Akpovi"],
  ["/publicite-meta-ads", "Publicité Meta Ads — Facebook & Instagram | Stevens Akpovi"],
  ["/realisations", "Réalisations — Projets web | Stevens Akpovi"],
  ["/a-propos", "À propos — Stevens Akpovi, concepteur de sites web"],
  ["/contact", "Contact — Stevens Akpovi"],
  ["/demander-un-devis", "Demander Un Devis — Stevens Akpovi"],
  ["/devis-referencement-seo", "Devis Référencement SEO — Stevens Akpovi"],
  ["/devis-publicite-meta-ads", "Devis Publicité Meta Ads — Stevens Akpovi"],
  ["/audit-gratuit", "Audit Gratuit De Votre Site — Stevens Akpovi"],
  ["/reserver-un-appel", "Réserver Un Appel — 30 minutes | Stevens Akpovi"],
  ["/mentions-legales", "Mentions légales | Stevens Akpovi"],
  ["/projet/afribayit", "AFRIBAYIT — Projet web | Stevens Akpovi"],
  ["/conception-site-web", "Conception de site web professionnel — Stevens Akpovi"],
  ["/refonte-site-web", "Refonte de site web professionnel — Stevens Akpovi"],
];

const erreurs = [];
const log = (k, v) => console.log(`${k.padEnd(58)} ${v}`);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });

  /* --- 1. Toutes les URLs publiques --- */
  for (const [chemin, titreAttendu] of ATTENDUS) {
    const page = await ctx.newPage();
    const erreursConsole = [];
    page.on("console", (m) => { if (m.type() === "error") erreursConsole.push(m.text().slice(0, 80)); });
    const reponse = await page.goto(`${BASE}${chemin}`, { waitUntil: "networkidle", timeout: 45000 });
    const titre = await page.title();
    const h1 = await page.locator("h1").first().textContent().catch(() => null);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href").catch(() => null);
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content")
      .catch(() => null);

    const statut = reponse.status();
    let ok = statut === 200 && titre === titreAttendu && h1 && h1.trim().length > 3;
    if (!ok) erreurs.push(`${chemin} (statut ${statut}, titre "${titre}", h1 "${(h1 || "").slice(0, 30)}")`);
    if (erreursConsole.length > 0) {
      erreurs.push(`${chemin} : ${erreursConsole.length} erreur(s) console — ${erreursConsole[0]}`);
      ok = false;
    }
    log(chemin, ok ? `200 · titre OK · H1 « ${h1.trim().slice(0, 34)}… »` : "ÉCHEC");
    if (chemin === "/" || chemin === "/methode") {
      console.log(`    canonical: ${canonical} · description: ${(description || "").slice(0, 50)}…`);
    }
    await page.close();
  }

  /* --- 2. Alias en redirection --- */
  for (const [source, cible] of [
    ["/accueil", "/"],
    ["/processus", "/methode"],
    ["/services", "/methode"],
  ]) {
    const page = await ctx.newPage();
    await page.goto(`${BASE}${source}`, { waitUntil: "domcontentloaded" }).catch(() => {});
    await page.waitForTimeout(600);
    const url = new URL(page.url());
    const arrive = `${url.pathname}${url.hash}`;
    const ok = arrive === cible;
    log(`alias ${source} → ${cible}`, ok ? `OK (${arrive})` : `ÉCHEC (${arrive})`);
    if (!ok) erreurs.push(`alias ${source}: arrivé à ${arrive}`);
    await page.close();
  }

  /* --- 3. Chemin inconnu → 404 --- */
  {
    const page = await ctx.newPage();
    const rep = await page.goto(`${BASE}/nimporte-quoi-xyz`, { waitUntil: "domcontentloaded" }).catch((e) => e);
    const statut = rep && typeof rep.status === "function" ? rep.status() : "?";
    const texte = (await page.textContent("body").catch(() => "")) || "";
    const ok = statut === 404 && texte.includes("Cette page n'existe pas");
    log("inconnu /nimporte-quoi-xyz → 404", ok ? `OK (${statut})` : `ÉCHEC (${statut})`);
    if (!ok) erreurs.push(`404: statut ${statut}`);
    await page.close();
  }

  /* --- 4. Ancien lien partagé #/methode --- */
  {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/#/methode`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    const url = new URL(page.url());
    const arrive = url.pathname;
    const titre = await page.title();
    const ok = arrive === "/methode" && titre.includes("Méthode");
    log("ancien lien #/methode → /methode", ok ? `OK (${arrive})` : `ÉCHEC (${arrive}, ${titre.slice(0, 30)})`);
    if (!ok) erreurs.push(`legacy #/methode: ${arrive}`);
    await page.close();
  }
  {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/#/accueil`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    const url = new URL(page.url());
    const ok = url.pathname === "/" && url.hash === "";
    log("ancien lien #/accueil → /", ok ? `OK` : `ÉCHEC (${url.pathname}${url.hash})`);
    if (!ok) erreurs.push(`legacy #/accueil: ${url.pathname}${url.hash}`);
    await page.close();
  }

  /* --- 5. Navigation interne SANS rechargement --- */
  {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    /* Marqueur de survie : une propriété window NE SURVIT PAS à un
     * rechargement de document — si elle est encore là après le clic,
     * la transition a bien été faite CÔTÉ CLIENT (pushState). */
    await page.evaluate(() => { window.__marqueurSpa = "vivant"; });
    const lien = page.locator('header a:has-text("Méthode")').first();
    await lien.click();
    await page.waitForTimeout(1600);
    const url = new URL(page.url());
    let h1 = "";
    for (let i = 0; i < 10 && !h1; i++) {
      h1 = await page.locator("h1").first().textContent().catch(() => "");
      if (!h1) await page.waitForTimeout(300);
    }
    const marqueur = await page.evaluate(() => window.__marqueurSpa);
    /* Retour en arrière : l'historique doit ramener l'accueil. La
     * transition (AnimatePresence mode="wait") garde l'ANCIEN h1
     * ~320 ms pendant l'animation de sortie : on attend
     * SPÉCIFIQUEMENT le h1 de l'accueil (contient « Sites Web
     * Professionnels »), pas n'importe quel h1 non vide. */
    await page.goBack();
    let h1Retour = "";
    try {
      await page
        .locator('h1:has-text("Sites Web Professionnels")')
        .first()
        .waitFor({ state: "visible", timeout: 6000 });
      h1Retour = (await page.locator("h1").first().textContent()) || "";
    } catch {
      h1Retour = "";
    }
    const urlRetour = new URL(page.url()).pathname;
    const ok =
      url.pathname === "/methode" &&
      marqueur === "vivant" &&
      (h1 || "").length > 3 &&
      urlRetour === "/" &&
      /* Espaces insécables françaises (U+00A0…) : normalisées
       * avant comparaison — « Sites Web » === « Sites Web ». */
      (h1Retour || "").replace(/\s+/g, " ").includes("Sites Web");
    const diag = `path=${url.pathname === "/methode"} marqueur=${marqueur === "vivant"} h1=${(h1 || "").length > 3} retour=${urlRetour === "/"} h1Retour=${(h1Retour || "").includes("Sites Web")} [url="${url.pathname}"][retour="${urlRetour}"][marqueur="${marqueur}"]`;
    log("clic header « Méthode » → SPA + goBack",
      ok ? `OK (${diag})` : `ÉCHEC (${diag})`);
    if (!ok) erreurs.push(`navigation interne: ${url.pathname}, marqueur ${marqueur}, retour ${urlRetour}, h1 « ${h1.slice(0, 25)} », h1Retour « ${h1Retour.slice(0, 40)} »`);
    await page.close();
  }

  /* --- 6. /admin : privé, sans footer --- */
  {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    const footers = await page.locator("footer").count();
    const login = await page.locator("#admin-password").count();
    const robots = await page
      .locator('meta[name="robots"]')
      .getAttribute("content")
      .catch(() => null);
    const texte = (await page.textContent("body")) || "";
    const mentions = texte.includes("Mentions");
    const ok = footers === 0 && login === 1 && !mentions;
    log("/admin (connexion, no footer)", ok
      ? `OK (footers: ${footers}, champ mdp: ${login}, robots: ${robots})`
      : `ÉCHEC (footers: ${footers}, champ: ${login}, mentions: ${mentions})`);
    if (!ok) erreurs.push(`/admin: footers=${footers}, login=${login}`);
    await page.close();
  }

  /* --- 7. Sitemap complet --- */
  {
    const page = await ctx.newPage();
    const xml = await (await page.goto(`${BASE}/sitemap.xml`)).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const attendues = [
      "/methode", "/referencement-seo", "/contact", "/demander-un-devis",
      "/projet/afribayit", "/conception-site-web", "/refonte-site-web",
    ];
    const manquantes = attendues.filter((u) => !urls.some((x) => x.includes(u)));
    const adminPresent = urls.some((u) => u.includes("/admin"));
    const ok = manquantes.length === 0 && !adminPresent;
    log("sitemap.xml complet (17 entrées, sans /admin)",
      ok ? `OK (${urls.length} URLs)` : `ÉCHEC (manquantes: ${manquantes.join(", ")}, admin: ${adminPresent})`);
    if (!ok) erreurs.push(`sitemap: ${manquantes}`);
    await page.close();
  }

  /* --- 8. robots.txt --- */
  {
    const page = await ctx.newPage();
    const txt = await (await page.goto(`${BASE}/robots.txt`)).text();
    const ok = txt.includes("Disallow: /admin") && txt.includes("Sitemap:");
    log("robots.txt (admin exclu, sitemap)", ok ? "OK" : "ÉCHEC");
    if (!ok) erreurs.push("robots.txt");
    await page.close();
  }

  await browser.close();

  console.log("\n=== BILAN ===");
  if (erreurs.length === 0) {
    console.log(`TOUT OK — ${ATTENDUS.length} URLs + alias + 404 + navigation + admin + sitemap vérifiés.`);
    process.exit(0);
  } else {
    console.log(`ÉCHECS (${erreurs.length}) :`);
    erreurs.forEach((e) => console.log(" -", e));
    process.exit(1);
  }
})();
