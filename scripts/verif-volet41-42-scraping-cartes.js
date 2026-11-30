/* VOLET 41 + 42 (30/11/2026) — Vérification navigateur.
 *
 * VOLET 41 (back-office scraping) :
 *  1. Drop-down des pays : DRAPEAU + INDICATIF « (+33) » (bouton et options) ;
 *  2. Drop-down ouvert près du BAS de l'écran : ENTIÈREMENT VISIBLE
 *     (ouverture vers le haut, hauteur ajustée) ;
 *  3. Champs PAYS + VILLE présents pour les TROIS outils ;
 *  4. Vue résultats réorganisée : titre à gauche, « Nouvelle
 *     recherche » à droite sur la même ligne ; bouton ICÔNE
 *     sélection + Importer sous le titre ; bouton ICÔNE filtre à
 *     droite ; NI tri, NI CSV, NI bouton « Prioritaires » ;
 *  5. Cases de sélection ABSENTES par défaut, visibles après
 *     « Sélectionner un par un » ;
 *  6. Filtre en cases à cocher : rien coché = tout ; « Sans site
 *     web » filtré ;
 *  7. Détails en MODALE ;
 *  8. Import dédoublonné : toast + modale listant les doublons ;
 *  9. Panneau vertical : AUCUNE barre de défilement horizontale.
 *
 * VOLET 42 (accueil public) :
 * 10. Cartes projets : PLUS DE VERRE sur le mockup (pas de
 *     backdrop-filter sur la carte, voile ::after disparu) ; le
 *     verre ne vit que sur la zone du bas ;
 * 11. Bande défilante : le mot-clé « Web Design » est présent.
 */
const { chromium } = require("playwright");

const BASE = "http://127.0.0.1:3457";
const MDP = "stevens-admin-local";

const prospect = (id, nom, over = {}) => ({
  source: "google-maps",
  nom,
  niche: "Restaurant",
  localisation: "Paris, France",
  pays: "France",
  siteWebPresent: true,
  urlSource: "https://www.openstreetmap.org/node/1",
  ...over,
});

const FAUX_RESULTATS = {
  ok: true,
  entreprises: [
    prospect("a", "Bistro Montmartre", { siteWebPresent: false, siteWeb: undefined, email: "contact@bistro.fr" }),
    prospect("b", "Café de Flore", { siteWebPresent: false, siteWeb: undefined, email: undefined }),
    prospect("c", "Restaurant Lyon", { siteWeb: "https://restaurant-lyon.fr", qualiteSite: { score: 30, verdict: "a-refaire", problemes: ["Pas de HTTPS"], plateforme: "Wix", anneeMiseAJour: 2015, poidsKo: 90 } }),
    prospect("d", "Brasserie Lille", { siteWeb: "https://brasserie-lille.fr", email: "bonjour@brasserie-lille.fr", qualiteSite: { score: 80, verdict: "correct", problemes: [], poidsKo: 40 } }),
  ],
  totalTrouvees: 4,
  sansSiteWeb: 2,
  sitesARefaire: 1,
};

const erreurs = [];
const log = (k, v) => console.log(`${k.padEnd(62)} ${v}`);

(async () => {
  const browser = await chromium.launch();

  /* ============ VOLET 42 — ACCUEIL PUBLIC ============ */
  {
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
    await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(1200);

    const marque = await page.evaluate(() => document.body.innerText.toLowerCase().includes("web design"));
    log("42 · bande défilante contient « Web Design »", marque ? "OK" : "ÉCHEC");
    if (!marque) erreurs.push("marquee-web-design");

    const carte = await page.evaluate(() => {
      const carte = document.querySelector("#realisations a.group");
      if (!carte) return null;
      const cs = getComputedStyle(carte);
      const apres = getComputedStyle(carte, "::after");
      const image = carte.querySelector("img");
      const zoneBas = carte.querySelector(".carte-ice-bas");
      return {
        carteBlur: cs.backdropFilter || cs.webkitBackdropFilter || "none",
        voileApres: apres.backgroundImage !== "none" && apres.backgroundImage !== "",
        imagePresente: Boolean(image),
        basClasse: Boolean(zoneBas),
        basBlur: zoneBas ? getComputedStyle(zoneBas).backdropFilter || "none" : "absente",
      };
    });
    const okCarte =
      carte &&
      (carte.carteBlur === "none" || carte.carteBlur.includes("none")) &&
      !carte.voileApres &&
      carte.imagePresente &&
      carte.basClasse &&
      carte.basBlur.includes("blur");
    log(
      "42 · carte projet : mockup NET (pas de verre), zone bas en verre",
      okCarte ? "OK" : `ÉCHEC ${JSON.stringify(carte)}`
    );
    if (!okCarte) erreurs.push("carte-verre");
    await page.screenshot({ path: "/tmp/render/volet42-cartes.png" });
    await page.close();
  }

  /* ============ VOLET 41 — BACK-OFFICE ============ */
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });

  /* Interceptions API (le stockage GitHub n'est pas configuré dans
   * la sandbox : les réponses sont simulées, conformes au contrat). */
  await ctx.route("**/api/admin/scraping/**", async (route) => {
    await new Promise((r) => setTimeout(r, 400));
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FAUX_RESULTATS) });
  });
  await ctx.route("**/api/admin/audit/capture", async (route) => {
    const gif = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, captures: { bureau: gif, mobile: gif } }),
    });
  });
  await ctx.route("**/api/admin/prospects", async (route) => {
    const req = route.request();
    if (req.method() === "POST") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          lot: { id: "lot-x", importeLe: new Date().toISOString(), intitule: "", prospects: [] },
          total: 5,
          importes: 2,
          ignorers: 2,
          doublons: [
            { nom: "Bistro Montmartre", localisation: "Paris, France" },
            { nom: "Café de Flore", localisation: "Paris, France" },
          ],
        }),
      });
    } else {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, lots: [] }) });
    }
  });

  const page = await ctx.newPage();

  /* Connexion */
  await page.goto(`${BASE}/admin`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1500);
  const champ = await page.$("#admin-password");
  if (champ) {
    await champ.type(MDP);
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2500);
  }
  const connecte = (await page.textContent("body")).includes("Back-office");
  log("41 · connexion admin", connecte ? "OK" : "ÉCHEC");
  if (!connecte) {
    console.log("connexion impossible — abandon");
    await browser.close();
    process.exit(1);
  }

  /* Panneau vertical : AUCUN débordement horizontal (règle volet 41). */
  const panneau = await page.evaluate(() => {
    const nav = document.querySelector('aside[aria-label="Navigation du back-office"] nav');
    if (!nav) return null;
    return { deborde: nav.scrollWidth > nav.clientWidth + 1, sw: nav.scrollWidth, cw: nav.clientWidth };
  });
  log(
    "41 · panneau vertical sans barre de défilement horizontale",
    panneau && !panneau.deborde ? `OK (${panneau.sw} ≤ ${panneau.cw})` : `ÉCHEC ${JSON.stringify(panneau)}`
  );
  if (!panneau || panneau.deborde) erreurs.push("panneau-overflow");

  /* Espace Scraping */
  await page.evaluate(() => {
    const boutons = [...document.querySelectorAll("aside nav button")];
    const cible = boutons.find((b) => b.textContent.includes("Scraping"));
    if (cible) cible.click();
  });
  await page.waitForTimeout(900);

  /* 1. Drop-down des pays : drapeau + indicatif */
  await page.click('button[aria-label="Pays des entreprises"]');
  await page.waitForTimeout(400);
  const optionsPays = await page.evaluate(() => {
    const pays = [...document.querySelectorAll('[role="listbox"] li button')].map((b) => b.textContent.trim());
    return {
      france: pays.find((p) => p.includes("France")) || "",
      chine: pays.find((p) => p.includes("Chine")) || "",
      benin: pays.find((p) => p.includes("Bénin")) || "",
      nbOptions: pays.length,
    };
  });
  const okDrapeaux =
    optionsPays.france.includes("🇫🇷") &&
    optionsPays.france.includes("(+33)") &&
    optionsPays.chine.includes("🇨🇳") &&
    optionsPays.chine.includes("(+86)") &&
    optionsPays.benin.includes("🇧🇯") &&
    optionsPays.benin.includes("(+229)");
  log(
    "41 · pays : drapeau + indicatif (🇫🇷 France (+33), 🇨🇳 (+86), 🇧🇯 (+229))",
    okDrapeaux ? "OK" : `ÉCHEC ${JSON.stringify(optionsPays)}`
  );
  if (!okDrapeaux) erreurs.push("drapeaux");

  /* Sélection de la France */
  await page.click('button[role="option"]:has-text("France")');
  await page.waitForTimeout(600);
  const boutonPays = await page.textContent('button[aria-label="Pays des entreprises"]');
  const okBouton = boutonPays.includes("France") && boutonPays.includes("(+33)") && boutonPays.includes("🇫🇷");
  log("41 · bouton pays : « 🇫🇷 France (+33) »", okBouton ? "OK" : `ÉCHEC « ${boutonPays.trim()} »`);
  if (!okBouton) erreurs.push("bouton-pays");

  /* 2. Drop-down près du bas de l'écran : ENTIÈREMENT visible */
  await page.evaluate(() => {
    const champ = [...document.querySelectorAll("label")].find((l) => l.textContent.includes("Ville"));
    (champ || document.body).scrollIntoView({ block: "end" });
  });
  await page.waitForTimeout(400);
  await page.click('button[aria-label="Ville du pays choisi"]');
  await page.waitForTimeout(500);
  const visibilite = await page.evaluate(() => {
    const panneauListe = document.querySelector('[role="listbox"]')?.closest("div.absolute");
    if (!panneauListe) return null;
    const r = panneauListe.getBoundingClientRect();
    return {
      haut: Math.round(r.top),
      bas: Math.round(r.bottom),
      hauteur: Math.round(r.height),
      dansEcran: r.top >= 0 && r.bottom <= window.innerHeight,
      versLeHaut: r.bottom <= window.innerHeight / 2 + 200,
    };
  });
  log(
    "41 · drop-down ville près du bas : ENTIÈREMENT visible",
    visibilite && visibilite.dansEcran
      ? `OK (panneau ${visibilite.hauteur}px, y ${visibilite.haut}→${visibilite.bas}, vers le haut : ${visibilite.versLeHaut})`
      : `ÉCHEC ${JSON.stringify(visibilite)}`
  );
  if (!visibilite || !visibilite.dansEcran) erreurs.push("dropdown-visible");
  await page.keyboard.press("Escape");
  await page.click("body", { position: { x: 700, y: 100 } }).catch(() => {});
  await page.waitForTimeout(300);

  /* 3. Pays + Ville pour les TROIS outils */
  const outilsPays = [];
  for (const outil of ["Instagram", "LinkedIn", "Google Maps"]) {
    await page.click(`button[role="tab"]:has-text("${outil}")`);
    await page.waitForTimeout(400);
    const champs = await page.evaluate(() => ({
      pays: [...document.querySelectorAll("label")].some((l) => l.textContent.trim().startsWith("Pays")),
      ville: [...document.querySelectorAll("label")].some((l) => l.textContent.trim().startsWith("Ville")),
    }));
    outilsPays.push(outil && champs.pays && champs.ville);
    log(`41 · ${outil} : champs Pays + Ville présents`, champs.pays && champs.ville ? "OK" : `ÉCHEC ${JSON.stringify(champs)}`);
    if (!champs.pays || !champs.ville) erreurs.push(`pays-ville-${outil}`);
  }
  /* Retour sur Google Maps pour la suite. */
  await page.click('button[role="tab"]:has-text("Google Maps")');
  await page.waitForTimeout(400);

  /* Choix catégorie + niche + scraping (réponse simulée). */
  await page.evaluate(() => {
    const sel = [...document.querySelectorAll("select")];
    const cat = sel.find((s) => [...s.options].some((o) => o.text.includes("Choisir une catégorie")));
    if (cat) {
      cat.selectedIndex = 1;
      cat.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const sel = [...document.querySelectorAll("select")];
    const niche = sel.find((s) => [...s.options].some((o) => o.text.includes("Choisir une niche")));
    if (niche && niche.options.length > 1) {
      niche.selectedIndex = 1;
      niche.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  await page.waitForTimeout(300);
  await page.click('button:has-text("Scraper")');
  await page.waitForFunction(() => document.body.innerText.includes("Résultats du scraping"), { timeout: 15000 });
  await page.waitForTimeout(600);

  /* 4. Organisation de la vue résultats */
  const organisation = await page.evaluate(() => {
    const h2 = document.querySelector("h2");
    const nouvelle = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Nouvelle recherche"));
    const sel = document.querySelector('button[aria-label="Sélection des prospects"]');
    const imp = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Importer"));
    const filtre = document.querySelector('button[aria-label="Filtrer les résultats"]');
    const texte = document.body.innerText;
    return {
      titreGauche: h2 ? h2.getBoundingClientRect().left : -1,
      nouvelleDroite: nouvelle ? nouvelle.getBoundingClientRect().right : -1,
      memeLigne:
        h2 && nouvelle
          ? Math.abs(h2.getBoundingClientRect().top - nouvelle.getBoundingClientRect().top) < 40
          : false,
      selection: Boolean(sel),
      importBouton: Boolean(imp),
      filtreBouton: Boolean(filtre),
      triAbsent: !texte.includes("Trier par"),
      csvAbsent: !texte.includes("CSV"),
      prioritairesAbsent: !texte.includes("Prioritaires ("),
      nbCases: [...document.querySelectorAll('button[aria-pressed]')].filter((b) =>
        (b.getAttribute("aria-label") || "").includes("Sélectionner ")
      ).length,
    };
  });
  const okOrg =
    organisation.titreGauche >= 0 &&
    organisation.titreGauche < organisation.nouvelleDroite - 400 &&
    organisation.memeLigne &&
    organisation.selection &&
    organisation.importBouton &&
    organisation.filtreBouton &&
    organisation.triAbsent &&
    organisation.csvAbsent &&
    organisation.prioritairesAbsent &&
    organisation.nbCases === 0;
  log(
    "41 · vue résultats : titre gauche / nouvelle recherche droite / menus icônes / ni tri ni CSV ni Prioritaires",
    okOrg ? "OK" : `ÉCHEC ${JSON.stringify(organisation)}`
  );
  if (!okOrg) erreurs.push("organisation-resultats");

  /* 5. Sélection : un par un → cases ; tout sélectionner */
  await page.click('button[aria-label="Sélection des prospects"]');
  await page.waitForTimeout(300);
  await page.click('button[role="menuitem"]:has-text("Sélectionner un par un")');
  await page.waitForTimeout(400);
  const casesVisibles = await page.evaluate(
    () =>
      [...document.querySelectorAll('button[aria-pressed]')].filter((b) =>
        /^(Dé)?[Ss]électionner /.test(b.getAttribute("aria-label") || "")
      ).length
  );
  log("41 · cases de sélection visibles en mode « un par un »", casesVisibles === 4 ? "OK (4)" : `ÉCHEC (${casesVisibles})`);
  if (casesVisibles !== 4) erreurs.push("cases-un-par-un");

  await page.click('button[aria-label="Sélectionner Bistro Montmartre"]');
  await page.waitForTimeout(300);
  const badge1 = await page.textContent('button[aria-label="Sélection des prospects"]');
  log("41 · 1 prospect sélectionné (badge du bouton)", badge1.includes("1") ? "OK" : `ÉCHEC « ${badge1.trim()} »`);
  if (!badge1.includes("1")) erreurs.push("badge-selection");

  /* Tout sélectionner via le menu. */
  await page.click('button[aria-label="Sélection des prospects"]');
  await page.waitForTimeout(300);
  await page.click('button[role="menuitem"]:has-text("Tout sélectionner")');
  await page.waitForTimeout(400);
  const nbSelectionnees = await page.evaluate(
    () =>
      [...document.querySelectorAll('button[aria-pressed="true"]')].filter((b) =>
        /^(Dé)?[Ss]électionner /.test(b.getAttribute("aria-label") || "")
      ).length
  );
  log("41 · « Tout sélectionner » → 4 sélectionnées", nbSelectionnees === 4 ? "OK" : `ÉCHEC (${nbSelectionnees})`);
  if (nbSelectionnees !== 4) erreurs.push("tout-selectionner");

  /* 6. Filtre : « Sans site web » */
  await page.click('button[aria-label="Filtrer les résultats"]');
  await page.waitForTimeout(300);
  await page.click('button[role="menuitemcheckbox"]:has-text("Sans site web")');
  await page.waitForTimeout(400);
  /* Le menu de filtre RESTE OUVERT après une coche (on peut en cocher
   * plusieurs) : on le referme par un clic extérieur avant de mesurer. */
  await page.click("h2");
  await page.waitForTimeout(300);
  const apresFiltre = await page.evaluate(() => ({
    affichees: document.body.innerText.match(/(\d+) affichée/)?.[1] ?? "?",
    bistro: document.body.innerText.includes("Bistro Montmartre"),
    lyon: document.body.innerText.includes("Restaurant Lyon"),
  }));
  log(
    "41 · filtre « Sans site web » : 2 affichées (sans site uniquement)",
    apresFiltre.affichees === "2" && apresFiltre.bistro && !apresFiltre.lyon
      ? "OK"
      : `ÉCHEC ${JSON.stringify(apresFiltre)}`
  );
  if (apresFiltre.affichees !== "2" || !apresFiltre.bistro || apresFiltre.lyon) erreurs.push("filtre-sans-site");

  /* Décocher → tout réapparaît. */
  await page.click('button[aria-label="Filtrer les résultats"]');
  await page.waitForTimeout(300);
  await page.click('button[role="menuitemcheckbox"]:has-text("Sans site web")');
  await page.waitForTimeout(400);
  await page.click("h2");
  await page.waitForTimeout(300);
  const retour = await page.evaluate(() => document.body.innerText.match(/(\d+) affichée/)?.[1] ?? "?");
  log("41 · filtre décoché : tous les résultats reviennent", retour === "4" ? "OK" : `ÉCHEC (${retour})`);
  if (retour !== "4") erreurs.push("filtre-retour");

  /* 7. Détails en MODALE */
  await page.click('button:has-text("Voir les détails"):below(h2)');
  await page.waitForTimeout(700);
  const modale = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) return { ouvert: false };
    return {
      ouvert: true,
      dirigeant: dialog.textContent.includes("Dirigeant / propriétaire"),
      email: dialog.textContent.includes("Email"),
      fermer: Boolean(dialog.querySelector('button[aria-label="Fermer"]')),
    };
  });
  log(
    "41 · détails en MODALE (dirigeant, email, fermeture)",
    modale.ouvert && modale.dirigeant && modale.email ? "OK" : `ÉCHEC ${JSON.stringify(modale)}`
  );
  if (!modale.ouvert || !modale.dirigeant || !modale.email) erreurs.push("modale-details");
  await page.click('[role="dialog"] button[aria-label="Fermer"]');
  await page.waitForTimeout(400);

  /* 8. Import dédoublonné : toast + modale des doublons */
  await page.click('button:has-text("Importer")');
  await page.waitForFunction(() => document.body.innerText.includes("Prospects déjà enregistrés"), { timeout: 10000 });
  await page.waitForTimeout(500);
  const importResultat = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const texte = document.body.innerText;
    return {
      modaleDoublons: Boolean(dialog && dialog.textContent.includes("Prospects déjà enregistrés")),
      listeBistro: Boolean(dialog && dialog.textContent.includes("Bistro Montmartre")),
      listeFlore: Boolean(dialog && dialog.textContent.includes("Café de Flore")),
      toast: texte.includes("2 prospects importés") || texte.includes("existaient déjà"),
    };
  });
  log(
    "41 · import dédoublonné : toast (2 importés — 2 existaient déjà) + modale des doublons",
    importResultat.modaleDoublons && importResultat.listeBistro && importResultat.listeFlore && importResultat.toast
      ? "OK"
      : `ÉCHEC ${JSON.stringify(importResultat)}`
  );
  if (!importResultat.modaleDoublons || !importResultat.listeBistro) erreurs.push("import-doublons");
  await page.screenshot({ path: "/tmp/render/volet41-resultats.png" });

  await browser.close();

  console.log("\n=== BILAN ===");
  if (erreurs.length === 0) {
    console.log("TOUT OK — volets 41 et 42 vérifiés au navigateur.");
    process.exit(0);
  } else {
    console.log(`ÉCHECS (${erreurs.length}) : ${erreurs.join(", ")}`);
    process.exit(1);
  }
})();
