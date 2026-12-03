/* VOLET 44 (30/11/2026) — Vérification navigateur COMPLÈTE du
 * back-office après la grande refonte, contre le serveur standalone
 * local (http://localhost:3000).
 *
 * Contrôles :
 *   CONNEXION  — POST /api/admin/login (cookie stevens_admin_session)
 *                puis /admin sans repasser par le formulaire ;
 *   CHECK A    — sélecteur de source : badge vert « Prospection »
 *                ABSENT ; bouton « Google Maps » + chevron en haut à
 *                droite (aria-label « Source du scraping ») ;
 *   CHECK B    — menu du bouton : Google Maps / Instagram / LinkedIn
 *                (menuitemradio) ; la description de l'outil suit le
 *                choix ; PLUS AUCUNE rangée role=tablist ;
 *   CHECK C    — drapeaux RÉELS (img https://flagcdn.com/…) dans le
 *                dropdown des pays (> 5), choix France puis Paris ;
 *   CHECK D    — scraping réel Google Maps « entreprise · Paris,
 *                France » (modale de niche → « Scraper sans préciser
 *                la niche ») :
 *       D1 — boutons « Voir les détails » sans AUCUNE icône <svg> ;
 *       D2 — au moins un bouton « Analyser le site » ;
 *       D3 — modale de détails : bloc adresse avec <a> (google.com/
 *            maps pour une fiche Google Maps) + molette qui fait
 *            DÉFILER le contenu de la modale ;
 *       D4 — menu du bouton filtre : 4 options (Sans site web / Site
 *            à refaire / Avec email / Avec téléphone), comptes
 *            avant/après « Avec téléphone » ;
 *       D5 — menu du bouton sélection (bord gauche ≥ bord droit du
 *            panneau vertical), « Sélectionner un par un » → cases
 *            simples (pas de svg, ~20 px) ; cochée : svg + fond
 *            rgb(34, 197, 94) ;
 *       D6 — modale « Analyse du site — … » : état de chargement,
 *            puis résultats (Note globale / Performance /
 *            Référencement) ou erreur, bouton « Sauvegarder dans
 *            l'outil Audit » (SANS cliquer) ;
 *   CHECK E    — molette sur la navigation du panneau vertical (ou,
 *            sans débordement, sur le contenu principal) ;
 *   CHECK F    — Portfolio : bouton dropdown « Tous les projets (N) »
 *                et menu à trois options (Tous les projets / Projets
 *                publiés / Brouillons).
 *
 * Chaque contrôle est isolé (try/catch + capture d'échec
 * 99-echec-<check>.png) : un échec n'interrompt pas les suivants.
 */
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://localhost:3000";
const MDP = "TestScraper2026!";
const OUT = "/home/z/my-project/scripts/captures-volet44";
fs.mkdirSync(OUT, { recursive: true });

/* ---------------- utilitaires ---------------- */
const resultats = [];
const info = (m) => console.log(`        ${m}`);
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const slug = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

async function verifier(page, nom, fn) {
  const t0 = Date.now();
  try {
    await fn();
    resultats.push({ nom, ok: true });
    console.log(`PASS  ${nom}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  } catch (e) {
    const msg = String((e && e.message) || e).split("\n")[0];
    resultats.push({ nom, ok: false, erreur: msg });
    console.log(`FAIL  ${nom} — ${msg}`);
    try {
      await page.screenshot({ path: `${OUT}/99-echec-${slug(nom)}.png` });
    } catch {}
  }
}

async function capture(page, nom, options = {}) {
  await page.screenshot({ path: `${OUT}/${nom}`, ...options });
  info(`capture → ${nom}`);
}

/** Attend la fermeture des toasts (le viewport Radix est fixé en bas
 * à droite — il pourrait couvrir les boutons des dernières cartes). */
async function attendreToasts(page, max = 9000) {
  const t0 = Date.now();
  while (Date.now() - t0 < max) {
    const n = await page.locator('li[role="status"]').count().catch(() => 0);
    if (n === 0) return;
    await page.waitForTimeout(400).catch(() => {});
  }
}

/** Le compteur « N affichée(s) » de la vue résultats. */
async function lireCompteAffichees(page) {
  return await page.evaluate(() => {
    const span = [...document.querySelectorAll("span")].find((s) =>
      /affichée/.test(s.textContent || ""),
    );
    const m = span ? (span.textContent || "").match(/(\d+)\s*affichée/) : null;
    return m ? Number(m[1]) : null;
  });
}

/* ---------------- déroulé ---------------- */
(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);

  const journal = [];
  page.on("response", (r) => {
    if (r.url().includes("/api/admin/")) {
      journal.push(`${r.status()} ${r.request().method()} ${r.url().replace(BASE, "")}`);
    }
  });

  /* ============ CONNEXION ============ */
  let connexion = "POST /api/admin/login puis /admin";
  await verifier(page, "CONNEXION admin", async () => {
    const res = await context.request.post(`${BASE}/api/admin/login`, {
      data: { password: MDP },
    });
    assert(res.ok(), `POST /api/admin/login → ${res.status()}`);
    await page.goto(`${BASE}/admin`, { waitUntil: "load", timeout: 60000 });
    try {
      await page.waitForSelector('aside[aria-label="Navigation du back-office"]', {
        state: "visible",
        timeout: 15000,
      });
    } catch {
      /* repli : le formulaire de connexion s'affiche → on le remplit */
      connexion = "formulaire de connexion (repli)";
      await page.fill("#admin-password", MDP);
      await page
        .getByRole("button", { name: /Ouvrir|Se connecter|Entrer/i })
        .first()
        .click();
      await page.waitForSelector('aside[aria-label="Navigation du back-office"]', {
        state: "visible",
        timeout: 15000,
      });
    }
    info(`voie utilisée : ${connexion}`);
  });

  /* ============ ESPACE SCRAPING ============ */
  await verifier(page, "NAVIGATION vers l'espace Scraping", async () => {
    await page
      .locator('aside[aria-label="Navigation du back-office"]')
      .getByRole("button", { name: "Scraping", exact: true })
      .click();
    await page.waitForSelector('h2:has-text("Scraping")', { state: "visible" });
    await page.waitForSelector('button[aria-label="Source du scraping"]', {
      state: "visible",
    });
  });

  /* ============ CHECK A — sélecteur de source ============ */
  await verifier(page, "CHECK A — bouton source (badge Prospection absent)", async () => {
    /* le badge vert « Prospection » vivait dans l'espace Scraping :
       on cherche le texte exact DANS LE CONTENU PRINCIPAL (le titre
       de groupe « Prospection » du panneau vertical est légitime). */
    const badge = await page.evaluate(() => {
      const main = document.querySelector("main");
      if (!main) return -1;
      return [...main.querySelectorAll("*")].filter(
        (el) => (el.textContent || "").trim() === "Prospection" && el.children.length === 0,
      ).length;
    });
    assert(badge === 0, `${badge} élément(s) avec le texte exact « Prospection » dans le contenu principal`);
    info('texte exact « Prospection » (ancien badge vert) dans le contenu : 0 occurrence');

    const btn = page.locator('button[aria-label="Source du scraping"]');
    assert((await btn.count()) === 1, "bouton « Source du scraping » introuvable");
    const texte = (await btn.innerText()).trim();
    assert(texte.includes("Google Maps"), `libellé du bouton : « ${texte} » (Google Maps attendu)`);
    const chevrons = await btn.locator("svg").count();
    assert(chevrons >= 1, "pas de chevron <svg> dans le bouton source");
    const box = await btn.boundingBox();
    assert(box && box.x > 1440 / 2, `bouton source à x=${box && box.x} (zone haute droite attendue)`);
    info(`bouton source : « ${texte} » + ${chevrons} chevron <svg>, bbox x=${box.x.toFixed(0)} y=${box.y.toFixed(0)} (moitié droite de l'écran)`);
    await capture(page, "01-scraping-form.png", { fullPage: true });
  });

  /* ============ CHECK B — menu des trois outils ============ */
  await verifier(page, "CHECK B — menu Google Maps / Instagram / LinkedIn", async () => {
    const btn = page.locator('button[aria-label="Source du scraping"]');
    await btn.click();
    const menu = page.locator('div[role="menu"]');
    await menu.waitFor({ state: "visible" });
    const options = menu.getByRole("menuitemradio");
    assert((await options.count()) === 3, `${await options.count()} options (3 attendues)`);
    const libelles = [];
    for (const o of await options.all()) libelles.push((await o.innerText()).split("\n")[0].trim());
    for (const attendu of ["Google Maps", "Instagram", "LinkedIn"]) {
      assert(libelles.some((l) => l === attendu), `option « ${attendu} » absente : ${libelles.join(" / ")}`);
    }
    info(`menu ouvert : ${libelles.join(" · ")}`);
    await capture(page, "02-menu-source.png");

    await menu.getByRole("menuitemradio", { name: "LinkedIn" }).click();
    await page.waitForTimeout(400);
    const apresLi = (await btn.innerText()).trim();
    assert(apresLi === "LinkedIn", `libellé après choix LinkedIn : « ${apresLi} »`);
    const descLi = await page.getByText("Pages d'entreprises LinkedIn", { exact: false }).count();
    assert(descLi > 0, "la description « Pages d'entreprises LinkedIn » n'est pas affichée");
    info('choix « LinkedIn » → libellé du bouton « LinkedIn », description « Pages d\'entreprises LinkedIn » affichée');

    await btn.click();
    await page.locator('div[role="menu"]').getByRole("menuitemradio", { name: "Google Maps" }).click();
    await page.waitForTimeout(400);
    const apresGm = (await btn.innerText()).trim();
    assert(apresGm === "Google Maps", `libellé après retour : « ${apresGm} »`);
    info(`retour à « Google Maps » : libellé « ${apresGm} »`);

    const tablists = await page.locator('[role="tablist"]').count();
    assert(tablists === 0, `${tablists} role=tablist encore présent(s) (ancienne rangée de boutons)`);
    info("role=tablist (ancienne rangée de 3 boutons) : 0 occurrence");
  });

  /* ============ CHECK C — drapeaux + France/Paris ============ */
  await verifier(page, "CHECK C — drapeaux flagcdn, France puis Paris", async () => {
    await page.locator('button[aria-label="Pays des entreprises"]').click();
    const recherche = page.locator('input[placeholder^="Rechercher un pays"]');
    await recherche.waitFor({ state: "visible" });
    const drapeaux = await page
      .locator('ul[role="listbox"] img[src^="https://flagcdn.com/"]')
      .count();
    assert(drapeaux > 5, `seulement ${drapeaux} <img> flagcdn.com dans la liste (> 5 attendus)`);
    info(`dropdown pays ouvert : ${drapeaux} drapeaux <img src="https://flagcdn.com/…"> dans la liste`);

    await recherche.fill("France");
    await page.waitForTimeout(400);
    const ligneFrance = page.locator('ul[role="listbox"] li:has(span:text-is("France"))');
    await ligneFrance.waitFor({ state: "visible" });
    const srcFrance = await ligneFrance.locator("img").first().getAttribute("src");
    info(`recherche « France » : drapeau de la ligne → ${srcFrance}`);
    await capture(page, "03-dropdown-pays.png");
    await ligneFrance.locator('button[role="option"]').click();
    await page.waitForTimeout(400);
    /* ANOMALIE CONSTATÉE : le clic sur une option démonte le panneau
       (React) puis le <label> du Champ retransmet le clic au BOUTON
       déclencheur → le dropdown se ROUVRE immédiatement. On le
       referme par un clic hors du combo (comme le ferait l'éditeur). */
    let rouvert = await page.locator("ul[role='listbox']").count();
    if (rouvert > 0) {
      info("anomalie : le dropdown pays se ROUVRE après la sélection (clic retransmis par le <label> du Champ au bouton déclencheur)");
      await page.locator('h2:has-text("Scraping")').click({ position: { x: 10, y: 5 } });
      await page.waitForTimeout(300);
    }
    assert((await page.locator("ul[role='listbox']").count()) === 0, "le dropdown pays reste ouvert après sélection");
    const textePays = await page.locator('button[aria-label="Pays des entreprises"]').innerText();
    assert(/France/.test(textePays), `bouton pays : « ${textePays.replace(/\n/g, " ")} »`);
    const drapeauBouton = await page
      .locator('button[aria-label="Pays des entreprises"] img[src^="https://flagcdn.com/"]')
      .count();
    assert(drapeauBouton === 1, "le bouton pays n'affiche pas son drapeau img");
    info(`pays sélectionné : « ${textePays.replace(/\n/g, " ").trim()} » (drapeau dans le bouton : ${drapeauBouton})`);

    /* la ville ne s'active qu'après le pays ; la liste charge
       /villes-monde.json (475 Ko) — on attend les options. */
    const btnVille = page.locator('button[aria-label="Ville du pays choisi"]');
    await btnVille.waitFor({ state: "visible" });
    await btnVille.click();
    const rechercheVille = page.locator('input[placeholder^="Rechercher une ville"]');
    await rechercheVille.waitFor({ state: "visible" });
    await page.locator('ul[role="listbox"] button[role="option"]').first().waitFor({
      state: "visible",
      timeout: 20000,
    });
    await rechercheVille.fill("Paris");
    await page.waitForTimeout(400);
    const ligneParis = page.locator('ul[role="listbox"] li:has(span:text-is("Paris"))');
    await ligneParis.waitFor({ state: "visible" });
    await ligneParis.locator('button[role="option"]').click();
    await page.waitForTimeout(400);
    rouvert = await page.locator("ul[role='listbox']").count();
    if (rouvert > 0) {
      info("anomalie : le dropdown ville se ROUVRE aussi après la sélection (même retransmission du clic par le <label>)");
      await page.locator('h2:has-text("Scraping")').click({ position: { x: 10, y: 5 } });
      await page.waitForTimeout(300);
    }
    assert((await page.locator("ul[role='listbox']").count()) === 0, "le dropdown ville reste ouvert après sélection");
    const texteVille = await btnVille.innerText();
    assert(/Paris/.test(texteVille), `bouton ville : « ${texteVille.replace(/\n/g, " ")} »`);
    info(`ville sélectionnée : « ${texteVille.replace(/\n/g, " ").trim()} »`);
  });

  /* ============ CHECK D — scraping réel ============ */
  let nbCartes = 0;
  await verifier(page, "CHECK D — scraping Google Maps (Paris, France)", async () => {
    assert(
      (await page.locator("ul[role='listbox']").count()) === 0,
      "un dropdown reste ouvert et couvre le formulaire",
    );
    await page.getByRole("button", { name: "Scraper", exact: true }).click();
    const modale = page.locator('div[role="dialog"]').filter({ hasText: "Préciser la niche" });
    await modale.waitFor({ state: "visible" });
    info('modale « Préciser la niche ? » ouverte');
    await page.getByRole("button", { name: "Scraper sans préciser la niche" }).click();
    await page.waitForSelector('h2:has-text("Résultats du scraping")', {
      state: "visible",
      timeout: 90000,
    });
    nbCartes = await page.getByRole("button", { name: "Voir les détails", exact: true }).count();
    assert(nbCartes > 0, "aucune carte de résultat (« Voir les détails »)");
    const compte = await lireCompteAffichees(page);
    info(`vue résultats affichée : ${nbCartes} cartes « Voir les détails », compteur affichées = ${compte}`);
    await attendreToasts(page);
  });

  /* ============ CHECK D1 — « Voir les détails » sans icône ============ */
  await verifier(page, "CHECK D1 — « Voir les détails » sans icône <svg>", async () => {
    const mesure = await page.evaluate(() => {
      return [...document.querySelectorAll("button")]
        .filter((b) => (b.textContent || "").trim() === "Voir les détails")
        .map((b) => b.querySelectorAll("svg").length);
    });
    assert(
      mesure.length > 0 && mesure.every((n) => n === 0),
      `boutons avec svg : ${mesure.join(", ")}`,
    );
    info(`${mesure.length} boutons « Voir les détails », svg internes : ${mesure.join(", ") || "aucun"} (icône flèche retirée)`);
  });

  /* ============ CHECK D2 — « Analyser le site » ============ */
  await verifier(page, "CHECK D2 — boutons « Analyser le site »", async () => {
    const analyseurs = await page.getByRole("button", { name: "Analyser le site" }).count();
    assert(analyseurs > 0, "aucun bouton « Analyser le site » (résultats avec site attendus)");
    info(`${analyseurs} boutons « Analyser le site » (prospects avec un site web)`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await capture(page, "04-resultats.png");
  });

  /* ============ CHECK D3 — modale de détails + molette ============ */
  await verifier(page, "CHECK D3 — modale détails (lien adresse + molette)", async () => {
    /* on prend la première carte dont le bloc adresse porte un lien
       (les fiches Google Maps en ont presque toujours un : on essaie
       jusqu'à 3 cartes avant de déclarer l'échec). */
    let ouvert = false;
    let mesureAdresse = null;
    for (let i = 0; i < Math.min(3, nbCartes) && !ouvert; i++) {
      await page
        .getByRole("button", { name: "Voir les détails", exact: true })
        .nth(i)
        .click();
      const dlg = page.locator('div[role="dialog"]');
      await dlg.waitFor({ state: "visible" });
      await page.waitForTimeout(500);
      mesureAdresse = await page.evaluate(() => {
        const dlg = document.querySelector('div[role="dialog"]');
        if (!dlg) return null;
        const etiquette = [...dlg.querySelectorAll("p")].find(
          (p) => (p.textContent || "").trim() === "Adresse de localisation",
        );
        if (!etiquette) return { present: false };
        const bloc = etiquette.closest("div");
        const lien = bloc ? bloc.querySelector("a") : null;
        return {
          present: true,
          lienPresent: Boolean(lien),
          href: lien ? lien.getAttribute("href") : null,
          texte: (bloc ? bloc.textContent || "" : "").trim().replace(/\s+/g, " ").slice(0, 90),
        };
      });
      if (mesureAdresse && mesureAdresse.present && mesureAdresse.lienPresent) {
        ouvert = true;
        info(`carte n°${i + 1} : bloc « Adresse de localisation » = « ${mesureAdresse.texte} »`);
      } else {
        info(`carte n°${i + 1} : sans lien d'adresse → on essaie la suivante`);
        await page.locator('div[role="dialog"] button[aria-label="Fermer"]').click();
        await page.waitForTimeout(300);
      }
    }
    assert(ouvert, "aucune des premières fiches n'a de lien dans son bloc adresse");
    assert(
      mesureAdresse.href && mesureAdresse.href.includes("google.com/maps"),
      `href d'adresse : ${mesureAdresse.href} (google.com/maps attendu)`,
    );
    info(`lien d'adresse : ${mesureAdresse.href}`);

    /* molette DANS la modale : le contenu scroll-slim doit défiler. */
    const defile = await page.evaluate(() => {
      const dlg = document.querySelector('div[role="dialog"]');
      const contenu = dlg ? dlg.querySelector("div.scroll-slim") : null;
      if (!contenu) return null;
      const r = contenu.getBoundingClientRect();
      return {
        scrollHeight: contenu.scrollHeight,
        clientHeight: contenu.clientHeight,
        scrollTop: contenu.scrollTop,
        cx: r.x + r.width / 2,
        cy: r.y + Math.min(r.height / 2, 220),
      };
    });
    assert(defile, "contenu scroll-slim de la modale introuvable");
    if (defile.scrollHeight > defile.clientHeight) {
      const avant = defile.scrollTop;
      await page.mouse.move(defile.cx, defile.cy);
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(300);
      const apres = await page.evaluate(
        () => document.querySelector('div[role="dialog"] div.scroll-slim').scrollTop,
      );
      assert(apres > avant, `molette modale : scrollTop ${avant} → ${apres} (aucune augmentation)`);
      info(`modale : scrollHeight ${defile.scrollHeight} > clientHeight ${defile.clientHeight} ; molette 400 px → scrollTop ${avant} → ${apres} (défile)`);
    } else {
      info(`modale sans débordement (scrollHeight ${defile.scrollHeight} ≤ clientHeight ${defile.clientHeight}) — test molette non applicable`);
    }
    await capture(page, "05-modale-details.png");
    await page.locator('div[role="dialog"] button[aria-label="Fermer"]').click();
    await page.waitForTimeout(300);
  });

  /* ============ CHECK D4 — menu du filtre ============ */
  await verifier(page, "CHECK D4 — menu filtre (4 options)", async () => {
    const avant = await lireCompteAffichees(page);
    await page.locator('button[aria-label="Filtrer les résultats"]').click();
    const menu = page.locator('div[role="menu"]');
    await menu.waitFor({ state: "visible" });
    const cases = menu.getByRole("menuitemcheckbox");
    const n = await cases.count();
    const libelles = [];
    for (const c of await cases.all()) {
      libelles.push((await c.innerText()).split("\n")[0].trim());
    }
    assert(n === 4, `${n} options dans le menu filtre (4 attendues)`);
    for (const attendu of ["Sans site web", "Site à refaire", "Avec email", "Avec téléphone"]) {
      assert(
        libelles.some((l) => l === attendu),
        `option « ${attendu} » absente : ${libelles.join(" / ")}`,
      );
    }
    info(`menu filtre : ${libelles.join(" · ")} ; compteur avant : ${avant} affichée(s)`);
    await capture(page, "06-menu-filtre.png");

    await menu.getByRole("menuitemcheckbox", { name: "Avec téléphone" }).click();
    await page.waitForTimeout(300);
    const pendant = await lireCompteAffichees(page);
    assert(
      pendant !== null && avant !== null && pendant <= avant,
      `compteur : ${avant} → ${pendant} (une baisse était attendue)`,
    );
    info(`« Avec téléphone » coché : ${avant} → ${pendant} affichée(s)`);

    /* le menu reste OUVERT après un clic d'option (cases à cocher) :
       on décoche « Avec téléphone » directement dans le menu pour
       restaurer la liste complète (les contrôles D5/D6 ont besoin
       des cartes), puis on ferme le menu par un clic neutre. */
    await menu.getByRole("menuitemcheckbox", { name: "Avec téléphone" }).click();
    await page.waitForTimeout(300);
    /* fermeture du menu : clic sur le titre (élément neutre). */
    await page.locator('h2:has-text("Résultats du scraping")').click({ position: { x: 10, y: 5 } });
    await page.waitForTimeout(300);
    const restaure = await lireCompteAffichees(page);
    info(`« Avec téléphone » décoché : ${pendant} → ${restaure} affichée(s) (liste restaurée)`);
  });

  /* ============ CHECK D5 — menu sélection + cases ============ */
  await verifier(page, "CHECK D5 — menu sélection + cases à cocher", async () => {
    await page.locator('button[aria-label="Sélection des prospects"]').click();
    const menu = page.locator('div[role="menu"]');
    await menu.waitFor({ state: "visible" });
    const items = menu.getByRole("menuitem");
    const libelles = [];
    for (const it of await items.all()) {
      libelles.push((await it.innerText()).split("\n")[0].trim());
    }
    for (const attendu of ["Tout sélectionner", "Sélectionner un par un"]) {
      assert(
        libelles.some((l) => l === attendu),
        `élément « ${attendu} » absent : ${libelles.join(" / ")}`,
      );
    }
    info(`menu sélection : ${libelles.join(" · ")}`);

    /* le menu ne doit plus déborder vers le panneau vertical : son
       bord gauche ≥ bord droit du panneau (~282 px). */
    const boxMenu = await menu.boundingBox();
    const boxPanneau = await page
      .locator('aside[aria-label="Navigation du back-office"]')
      .boundingBox();
    const boxNav = await page
      .locator('aside[aria-label="Navigation du back-office"] nav')
      .boundingBox();
    const bordDroitPanneau = boxPanneau.x + boxPanneau.width;
    assert(
      boxMenu.x >= bordDroitPanneau - 1,
      `menu à x=${boxMenu.x} < bord droit du panneau (${bordDroitPanneau})`,
    );
    info(`bord gauche du menu : x=${boxMenu.x.toFixed(0)} (largeur ${boxMenu.width.toFixed(0)}) ≥ bord droit du panneau vertical ${bordDroitPanneau.toFixed(0)} (nav : x=${boxNav.x.toFixed(0)}, largeur ${boxNav.width.toFixed(0)})`);
    await capture(page, "07-menu-selection.png");

    await menu.getByRole("menuitem", { name: "Sélectionner un par un" }).click();
    const caseCoche = page.locator('button[aria-label^="Sélectionner "]').first();
    await caseCoche.waitFor({ state: "visible" });
    const avant = await caseCoche.evaluate((b) => ({
      svg: b.querySelectorAll("svg").length,
      hauteur: getComputedStyle(b).height,
      largeur: getComputedStyle(b).width,
      fond: getComputedStyle(b).backgroundColor,
      presse: b.getAttribute("aria-pressed"),
    }));
    assert(avant.svg === 0, `case non cochée contient ${avant.svg} <svg> (0 attendu)`);
    assert(
      /20px/.test(avant.hauteur),
      `hauteur de la case non cochée : ${avant.hauteur} (~20 px attendus)`,
    );
    info(`case non cochée : svg=${avant.svg}, ${avant.hauteur} × ${avant.largeur}, fond ${avant.fond}, aria-pressed=${avant.presse}`);
    await capture(page, "08-cases-selection.png");

    await caseCoche.click();
    await page.waitForTimeout(300);
    const cochant = await page.locator('button[aria-label^="Désélectionner "]').first();
    const apres = await cochant.evaluate((b) => ({
      svg: b.querySelectorAll("svg").length,
      fond: getComputedStyle(b).backgroundColor,
      presse: b.getAttribute("aria-pressed"),
    }));
    assert(apres.svg >= 1, "la case cochée n'a pas de <svg> (coche absente)");
    assert(
      apres.fond === "rgb(34, 197, 94)",
      `fond de la case cochée : ${apres.fond} (rgb(34, 197, 94) attendu)`,
    );
    info(`case cochée : svg=${apres.svg}, fond ${apres.fond} (#22c55e), aria-pressed=${apres.presse}`);
  });

  /* ============ CHECK D6 — modale d'analyse du site ============ */
  await verifier(page, "CHECK D6 — modale « Analyse du site »", async () => {
    const boutons = page.getByRole("button", { name: "Analyser le site" });
    const total = await boutons.count();
    assert(total > 0, "aucun bouton « Analyser le site »");
    let etat = null;
    let essais = 0;
    const essaisMax = Math.min(3, total);
    const suites = [];
    for (let i = 0; i < essaisMax && etat !== "resultats"; i++) {
      essais++;
      await boutons.nth(i).click();
      const dlg = page.locator('div[role="dialog"]').filter({ hasText: "Analyse du site —" });
      await dlg.waitFor({ state: "visible" });
      await page.waitForTimeout(400);
      const titre = (await dlg.locator("h3").innerText()).trim();
      if (i === 0) {
        const texteInitial = await dlg.innerText();
        const enCharge =
          /Analyse de la performance/.test(texteInitial) ||
          /Capture de la page/.test(texteInitial) ||
          /Analyse du site/.test(texteInitial);
        assert(enCharge, `état de chargement absent de la modale : « ${texteInitial.slice(0, 120)} »`);
        info(`modale ouverte (prospect n°${i + 1} : ${titre.slice(0, 60)}) — état de chargement : « ${(texteInitial.match(/Analyse [^\n]+/) || ["?"])[0]} »`);
        await capture(page, "09-modale-analyse.png");
      } else {
        info(`essai n°${i + 1} sur un autre prospect : ${titre.slice(0, 60)}`);
      }
      const t0 = Date.now();
      etat = null;
      while (Date.now() - t0 < 120000) {
        const erreurs = await dlg.locator('p[class*="ff8080"]').count();
        if (erreurs > 0) {
          etat = "erreur";
          break;
        }
        const texte = await dlg.innerText().catch(() => "");
        /* ATTENTION : le libellé de tuile porte la classe Tailwind
         * « uppercase » → innerText renvoie « NOTE GLOBAL » (le
         * text-transform CSS est répercuté par innerText). Le test
         * doit donc être INSENSIBLE À LA CASSE. */
        if (/note globale/i.test(texte)) {
          etat = "resultats";
          break;
        }
        await page.waitForTimeout(1500);
      }
      if (etat === "resultats") {
        const scores = await page.evaluate(() => {
          const dlg = document.querySelector('div[role="dialog"]');
          if (!dlg) return [];
          /* textContent n'est PAS affecté par text-transform, mais on
           * normalise quand même (robustesse). */
          const norm = (s) => (s || "").trim().toLowerCase();
          const LIBELLES = {
            "note globale": "Note globale",
            performance: "Performance",
            référencement: "Référencement",
          };
          return [...dlg.querySelectorAll("p")]
            .filter((p) => norm(p.textContent) in LIBELLES)
            .map((p) => {
              const m = (p.parentElement.innerText || "").match(/(\d+)\s*\/\s*100/);
              return {
                libelle: LIBELLES[norm(p.textContent)],
                valeur: m ? Number(m[1]) : null,
              };
            });
        });
        const parLibelle = Object.fromEntries(scores.map((s) => [s.libelle, s.valeur]));
        info(
          `résultats en ${((Date.now() - t0) / 1000).toFixed(0)} s (essai ${essais} : ${titre.slice(0, 40)}) : Note globale ${parLibelle["Note globale"]}/100 · Performance ${parLibelle["Performance"]}/100 · Référencement ${parLibelle["Référencement"]}/100`,
        );
        assert(
          scores.length === 3 &&
            scores.every((s) => typeof s.valeur === "number"),
          `tuiles de notes incomplètes : ${JSON.stringify(scores)}`,
        );
        const sauvegarder = await dlg
          .getByRole("button", { name: "Sauvegarder dans l'outil Audit" })
          .count();
        assert(sauvegarder === 1, "bouton « Sauvegarder dans l'outil Audit » absent du pied");
        info("pied de modale : bouton « Sauvegarder dans l'outil Audit » présent (non cliqué)");
        await dlg.locator('button[aria-label="Fermer"]').click();
        await page.waitForTimeout(300);
      } else if (etat === "erreur") {
        const messageErreur = await dlg
          .locator('p[class*="ff8080"]')
          .first()
          .innerText()
          .catch(() => "?");
        suites.push(`essai ${essais} (${titre.slice(0, 30)}) : erreur — « ${messageErreur} »`);
        info(`essai ${essais} : erreur après ${((Date.now() - t0) / 1000).toFixed(0)} s — « ${messageErreur} »`);
        await dlg.locator('button[aria-label="Fermer"]').click();
        await page.waitForTimeout(400);
      } else {
        suites.push(`essai ${essais} (${titre.slice(0, 30)}) : toujours en chargement après 120 s`);
        info(`essai ${essais} : ${((Date.now() - t0) / 1000).toFixed(0)} s sans résultat ni erreur (site externe très lent) — on passe au prospect suivant`);
        await dlg.locator('button[aria-label="Fermer"]').click().catch(() => {});
        await page.waitForTimeout(400);
      }
    }
    if (etat !== "resultats") {
      assert(
        false,
        `aucune analyse aboutie sur ${essais} prospect(s) : ${suites.join(" ; ")}`,
      );
    }
    assert((await page.locator('div[role="dialog"]').count()) === 0, "la modale d'analyse n'est pas fermée");
  });

  /* ============ CHECK E — molette sur le panneau vertical ============ */
  await verifier(page, "CHECK E — molette (panneau vertical ou contenu)", async () => {
    assert(
      (await page.locator('div[role="dialog"]').count()) === 0,
      "une modale est encore ouverte (elle couvrirait le panneau)",
    );
    const nav = page.locator('aside[aria-label="Navigation du back-office"] nav');
    const dims = await nav.evaluate((n) => ({
      scrollHeight: n.scrollHeight,
      clientHeight: n.clientHeight,
      scrollTop: n.scrollTop,
    }));
    info(
      `navigation du panneau : scrollHeight ${dims.scrollHeight}, clientHeight ${dims.clientHeight}, scrollTop ${dims.scrollTop}`,
    );
    if (dims.scrollHeight > dims.clientHeight) {
      const box = await nav.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 300));
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(300);
      const apres = await nav.evaluate((n) => n.scrollTop);
      assert(apres > dims.scrollTop, `molette panneau : scrollTop ${dims.scrollTop} → ${apres}`);
      info(`molette 500 px sur le panneau vertical : scrollTop ${dims.scrollTop} → ${apres} (défile)`);
    } else {
      info("la navigation ne déborde pas à ce viewport — test du contenu principal");
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(200);
      const avant = await page.evaluate(() => window.scrollY);
      await page.mouse.move(720, 450);
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(300);
      const apres = await page.evaluate(() => window.scrollY);
      const deborde = await page.evaluate(
        () => document.scrollingElement.scrollHeight > document.scrollingElement.clientHeight,
      );
      info(`contenu principal : scrollY ${avant} → ${apres} (débordement : ${deborde})`);
      assert(apres > avant, `molette contenu principal : scrollY ${avant} → ${apres}`);
    }
  });

  /* ============ CHECK F — filtre du Portfolio ============ */
  await verifier(page, "CHECK F — filtre dropdown du Portfolio", async () => {
    await page
      .locator('aside[aria-label="Navigation du back-office"]')
      .getByRole("button", { name: "Portfolio" })
      .click();
    await page.locator('h2:has-text("Portfolio")').waitFor({ state: "visible" });
    const btn = page.locator('button[aria-label="Filtrer les projets par statut"]');
    await btn.waitFor({ state: "visible" });
    /* les projets chargent depuis l'API : on laisse le compteur se
       poser (au moins une seconde). */
    await page.waitForTimeout(1500);
    const libelleInitial = (await btn.innerText()).replace(/\n/g, " ").trim();
    assert(
      /Tous les projets/.test(libelleInitial),
      `libellé du bouton filtre : « ${libelleInitial} »`,
    );
    assert(/\(\d+\)/.test(libelleInitial), `pas de compteur entre parenthèses : « ${libelleInitial} »`);
    info(`bouton filtre : « ${libelleInitial} »`);
    await capture(page, "10-portfolio-filtre.png");

    await btn.click();
    const menu = page.locator('div[role="menu"]');
    await menu.waitFor({ state: "visible" });
    const options = menu.getByRole("menuitemradio");
    const n = await options.count();
    const libelles = [];
    for (const o of await options.all()) {
      libelles.push((await o.innerText()).split("\n")[0].trim());
    }
    assert(n === 3, `${n} options (3 attendues) : ${libelles.join(" / ")}`);
    for (const attendu of ["Tous les projets", "Projets publiés", "Brouillons"]) {
      assert(
        libelles.some((l) => l === attendu),
        `option « ${attendu} » absente : ${libelles.join(" / ")}`,
      );
    }
    info(`menu du filtre : ${libelles.join(" · ")}`);
    await capture(page, "11-portfolio-menu.png");

    await menu.getByRole("menuitemradio", { name: "Brouillons" }).click();
    await page.waitForTimeout(400);
    const libelleBrouillons = (await btn.innerText()).replace(/\n/g, " ").trim();
    assert(/Brouillons/.test(libelleBrouillons) && !/Tous les projets/.test(libelleBrouillons),
      `libellé après « Brouillons » : « ${libelleBrouillons} »`);
    info(`choix « Brouillons » → bouton : « ${libelleBrouillons} »`);

    await btn.click();
    await page.locator('div[role="menu"]').getByRole("menuitemradio", { name: "Tous les projets" }).click();
    await page.waitForTimeout(400);
    const libelleRetour = (await btn.innerText()).replace(/\n/g, " ").trim();
    assert(/Tous les projets/.test(libelleRetour), `libellé restauré : « ${libelleRetour} »`);
    info(`retour à « Tous les projets » → bouton : « ${libelleRetour} »`);
  });

  await browser.close();

  /* ---------------- résumé ---------------- */
  console.log("\n================ RÉSUMÉ VOLET 44 ================");
  let echecs = 0;
  for (const r of resultats) {
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.nom}${r.ok ? "" : ` — ${r.erreur}`}`);
    if (!r.ok) echecs++;
  }
  console.log(
    `------------------------------------------------\n${resultats.length - echecs}/${resultats.length} contrôles OK · captures dans ${OUT}`,
  );
  console.log("\nJournal des réponses API admin :");
  for (const l of journal.slice(-40)) console.log(`  ${l}`);
  process.exit(echecs > 0 ? 1 : 0);
})().catch((e) => {
  console.error("ERREUR FATALE :", e);
  process.exit(2);
});
