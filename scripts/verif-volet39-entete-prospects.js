/* VOLET 39 (30/11/2026) — Vérification navigateur des deux demandes :
 *  1. ENTÊTE DU PANNEAU : espace interne haut/bas réduit de moitié
 *     (16px → 8px attendus).
 *  2. ESPACE PROSPECTS : affichage INSTANTANÉ à la réouverture
 *     (stale-while-revalidate) — on simule l'API GitHub LENTE
 *     (1,5 s d'aller-retour, interceptée côté navigateur puisque le
 *     stockage GitHub n'est pas configuré dans cette sandbox) :
 *     - 1re ouverture : spinner (aucune donnée connue) puis table ;
 *     - navigation vers une autre rubrique puis RETOUR : la table
 *       doit réapparaître en < 250 ms SANS grand spinner, puis se
 *       mettre à jour silencieusement quand la réponse fraîche
 *       (compteur +1) arrive.
 *  3. RÈGLE DE FER : aucun footer dans l'admin (contrôle permanent).
 *  4. Le bouton « Fermer l'espace » reste en entête, icône seule.
 */
const { chromium } = require("playwright");

const BASE = "http://127.0.0.1:3457";
const MDP = "stevens-admin-local";

/* Prospect factice — mêmes champs que ProspectEnregistre (le
 * composant n'affiche qu'une partie, la forme suffit). */
const prospect = (id, nom) => ({
  id,
  nom,
  niche: "Restaurant",
  dirigeant: "Marie Dupont",
  email: "contact@exemple.fr",
  telephone: "+33 6 12 34 56 78",
  adresse: "12 rue de Test",
  localisation: "Cotonou",
  pays: "Bénin",
  siteWeb: "https://exemple.fr",
  horaires: null,
  anciennete: "5 ans",
  employes: "10",
  bio: null,
  qualiteSite: null,
  siteMuet: false,
  reseauxSociaux: null,
  scoreProspect: 72,
  statut: "non-contacte",
  source: "google-maps",
  urlSource: "https://maps.google.com/?q=test",
  importeLe: "2026-11-30T10:00:00.000Z",
});

const lot = (n) => ({
  id: `lot-test-${n}`,
  importeLe: "2026-11-30T10:00:00.000Z",
  intitule: `Lot de test ${n}`,
  prospects: [
    prospect(`lot-test-${n}-001`, "Boulangerie du Marché"),
    prospect(`lot-test-${n}-002`, "Garage Auto Plus"),
    prospect(`lot-test-${n}-003`, "Institut Beauté Zen"),
  ],
});

let nbAppels = 0;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  /* Interception de l'API prospects : 1,5 s de latence simulée
   * (l'aller-retour serveur → API GitHub mesuré en production) ;
   * le 2e appel renvoie UN prospect de plus (l'« import frais »). */
  await page.route("**/api/admin/prospects", async (route) => {
    nbAppels += 1;
    await new Promise((r) => setTimeout(r, 1500));
    const lots = nbAppels === 1 ? [lot(1)] : [lot(2), lot(1)];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, lots }),
    });
  });

  const resultats = { erreurs: [] };
  const log = (k, v) => console.log(`${k} : ${v}`);

  /* --- Connexion --- */
  await page.goto(`${BASE}/#/admin`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1500);
  const champ = await page.$("#admin-password");
  if (champ) {
    await champ.type(MDP);
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2500);
  }
  const connecte = (await page.textContent("body")).includes("BACK-OFFICE") || (await page.textContent("body")).includes("Back-office");
  log("Connexion admin", connecte ? "OK" : "ÉCHEC");
  if (!connecte) resultats.erreurs.push("connexion");

  /* --- 1. Entête du panneau : padding mesuré --- */
  const entete = await page.evaluate(() => {
    const aside = document.querySelector('aside[aria-label="Navigation du back-office"]');
    const tete = aside ? aside.firstElementChild : null;
    if (!tete) return null;
    const cs = getComputedStyle(tete);
    const rect = tete.getBoundingClientRect();
    return {
      paddingTop: cs.paddingTop,
      paddingBottom: cs.paddingBottom,
      hauteur: Math.round(rect.height),
    };
  });
  log("Entête — padding top", entete?.paddingTop);
  log("Entête — padding bottom", entete?.paddingBottom);
  log("Entête — hauteur totale", `${entete?.hauteur}px (attendu ~60)`);
  const moitieOk =
    entete && entete.paddingTop === "8px" && entete.paddingBottom === "8px";
  log("Espacement réduit de moitié (16→8)", moitieOk ? "OK" : "ÉCHEC");
  if (!moitieOk) resultats.erreurs.push("entete-padding");

  /* --- Bouton Fermer l'espace toujours en entête, icône seule --- */
  const fermer = await page.evaluate(() => {
    const aside = document.querySelector('aside[aria-label="Navigation du back-office"]');
    const tete = aside ? aside.firstElementChild : null;
    if (!tete) return null;
    const btn = tete.querySelector('button[aria-label="Fermer l\'espace"]');
    if (!btn) return null;
    const svg = btn.querySelector("svg");
    return { present: true, texte: btn.textContent.trim(), aIcone: Boolean(svg) };
  });
  log("Bouton « Fermer l'espace » en entête", fermer?.present ? "OK" : "ÉCHEC");
  log("Bouton sans texte (icône seule)", fermer && fermer.texte === "" && fermer.aIcone ? "OK" : "ÉCHEC");
  if (!fermer?.present || fermer.texte !== "") resultats.erreurs.push("bouton-fermer");

  /* --- 2. Espace Prospects : 1re ouverture (spinner attendu) --- */
  const ouvrirProspects = () =>
    page.evaluate(() => {
      const boutons = [...document.querySelectorAll("aside nav button")];
      const cible = boutons.find((b) => b.textContent.includes("Prospects"));
      if (cible) cible.click();
      return Boolean(cible);
    });
  const ouvrirTableau = () =>
    page.evaluate(() => {
      const boutons = [...document.querySelectorAll("aside nav button")];
      const cible = boutons.find((b) => b.textContent.includes("Tableau de bord"));
      if (cible) cible.click();
      return Boolean(cible);
    });

  if (!(await ouvrirProspects())) {
    log("Ouverture rubrique Prospects", "ÉCHEC");
    resultats.erreurs.push("rubrique-introuvable");
  }
  await page.waitForTimeout(300);
  const spinner1 = await page.evaluate(() =>
    document.body.innerText.includes("Lecture des prospects enregistrés")
  );
  log("1re ouverture — spinner visible (aucune donnée connue)", spinner1 ? "OK" : "ÉCHEC");
  if (!spinner1) resultats.erreurs.push("spinner-1re-ouverture");

  /* Attente de l'arrivée de la table (latence simulée 1,5 s). */
  await page.waitForFunction(
    () => document.body.innerText.includes("Boulangerie du Marché"),
    { timeout: 15000 }
  );
  log("1re ouverture — table affichée après la réponse", "OK (3 prospects)");

  /* --- Navigation ailleurs, puis RETOUR : instantané attendu --- */
  await ouvrirTableau();
  await page.waitForTimeout(700);
  const encours = await page.evaluate(() =>
    document.body.innerText.includes("Boulangerie du Marché")
  );
  log("Rubrique Tableau de bord (table quittée)", encours ? "ÉCHEC (table encore là)" : "OK");

  /* On revient : chrono — la table doit apparaître quasi aussitôt,
   * bien AVANT la fin de l'aller-retour simulé de 1,5 s. */
  const t0 = Date.now();
  await ouvrirProspects();
  let instantane = false;
  await page.waitForFunction(
    () => document.body.innerText.includes("Boulangerie du Marché"),
    { timeout: 5000 }
  ).then(() => { instantane = true; }).catch(() => { instantane = false; });
  const delai = Date.now() - t0;
  log("Retour — table réapparue en", `${delai} ms (budget < 250 ms)`);
  log("Retour — affichage instantané depuis la mémoire", instantane && delai < 250 ? "OK" : "ÉCHEC");
  if (!instantane || delai >= 250) resultats.erreurs.push("retour-instantane");

  /* Pendant le rafraîchissement arrière-plan : PAS de grand spinner. */
  const spinnerPendantRetour = await page.evaluate(() =>
    document.body.innerText.includes("Lecture des prospects enregistrés")
  );
  log("Retour — grand spinner absent (table jamais remplacée)", spinnerPendantRetour ? "ÉCHEC" : "OK");
  if (spinnerPendantRetour) resultats.erreurs.push("spinner-au-retour");

  /* La réponse fraîche (2e lot, compteur 6) doit arriver sans action. */
  await page.waitForFunction(
    () => document.body.innerText.includes("Lot de test 2"),
    { timeout: 10000 }
  );
  const compteur = await page.evaluate(() => {
    const h2 = [...document.querySelectorAll("h2")].find((h) => h.textContent.includes("Prospects"));
    return h2 ? h2.textContent.trim() : "";
  });
  log("Mise à jour silencieuse (lot frais arrivé)", compteur.includes("(6)") ? `OK — ${compteur}` : `ÉCHEC — ${compteur}`);
  if (!compteur.includes("(6)")) resultats.erreurs.push("maj-silencieuse");

  /* --- 3. RÈGLE DE FER : aucun footer dans l'admin --- */
  const footers = await page.evaluate(() => ({
    nb: document.querySelectorAll("footer").length,
    mentions: document.body.innerText.includes("Mentions"),
  }));
  log("Règle de fer — footers dans l'admin", footers.nb === 0 ? "OK (0)" : `ÉCHEC (${footers.nb})`);
  if (footers.nb > 0) resultats.erreurs.push("footer-admin");

  /* --- Captures visuelles --- */
  await page.screenshot({ path: "/tmp/render/volet39-entete-et-prospects.png" });

  /* Zoom entête pour vérification visuelle de l'espacement. */
  const aside = await page.$('aside[aria-label="Navigation du back-office"]');
  if (aside) await aside.screenshot({ path: "/tmp/render/volet39-entete.png" });

  await browser.close();

  console.log("\n=== BILAN ===");
  if (resultats.erreurs.length === 0) {
    console.log("TOUT OK — volet 39 vérifié (entête + prospects instantané + règle footer).");
    process.exit(0);
  } else {
    console.log("ÉCHECS :", resultats.erreurs.join(", "));
    process.exit(1);
  }
})();
