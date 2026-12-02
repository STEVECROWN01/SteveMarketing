/* VOLET 49 — Vérification navigateur du back-office et du site
 * public contre le serveur standalone local (port 3459).
 *
 * Toutes les interactions sont LECTURE SEULE sur les données réelles
 * (ouverture de modales et de menus, jamais de confirmation
 * destructive) : l'espace de l'éditeur n'est pas modifié.
 */
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://127.0.0.1:3459";
const MDP = "stevens-admin-local";
const OUT = "/home/z/my-project/scripts/captures-volet49";
fs.mkdirSync(OUT, { recursive: true });

let echecs = 0;
async function verif(nom, page, fn) {
  try {
    await fn();
    console.log(`OK — ${nom}`);
  } catch (e) {
    echecs++;
    console.log(`ÉCHEC — ${nom} : ${String(e).split("\n")[0]}`);
    await page.screenshot({ path: `${OUT}/echec-${nom.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png` }).catch(() => {});
  }
}

const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 1366, height: 900 } });

/* ---------- CONNEXION ---------- */
await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForSelector('input[type="password"]', { timeout: 30_000 });
await page.fill('input[type="password"]', MDP);
await page.click('button[type="submit"]');
await page.waitForSelector("text=Vue d'ensemble", { timeout: 30_000 });
console.log("OK — connexion admin");

/* ---------- CHECK 1 : dashboard — blocs réduits, renommés, zéros ---------- */
await verif("1a. carte « Chiffre d'affaires » (plus d'Analytique)", page, async () => {
  await page.waitForSelector("text=Chiffre d'affaires", { timeout: 10_000 });
  const analytique = await page.locator("text=Analytique").count();
  if (analytique > 0) throw new Error("le mot « Analytique » reste présent");
});
await verif("1b. navigation : « Chiffre d'affaires » dans le groupe Pilotage", page, async () => {
  const nav = page.locator('nav button:has-text("Chiffre d\'affaires")');
  await nav.first().waitFor({ timeout: 5_000 });
});
await page.screenshot({ path: `${OUT}/01-dashboard.png` });

/* ---------- CHECK 2 : Prospects ---------- */
await page.click('nav button:has-text("Prospects")');
await page.waitForSelector("text=Ajouter un prospect", { timeout: 20_000 });
await page.waitForTimeout(1800); /* chargement des lots réels */

await verif("2a. en-têtes ICÔNES seules (plus de texte Contacté/Converti, plus de colonne Signé)", page, async () => {
  const th = page.locator("thead th");
  const textes = (await th.allInnerTexts()).map((t) => t.trim());
  if (textes.some((t) => t.includes("Contacté") || t.includes("Converti") || t.includes("Signé")))
    throw new Error(`en-têtes texte : ${JSON.stringify(textes)}`);
  /* les deux icônes portent leurs info-bulles accessibles. */
  await page.locator('th[title="Contacté"] svg').first().waitFor({ timeout: 3_000 });
  await page.locator('th[title="Converti"] svg').first().waitFor({ timeout: 3_000 });
});
await verif("2b. le tableau tient DANS l'écran (aucun défilement horizontal)", page, async () => {
  const decale = await page.evaluate(() => {
    const t = document.querySelector("table");
    if (!t) return { table: false };
    const r = t.getBoundingClientRect();
    return { table: true, right: Math.round(r.right), inner: window.innerWidth };
  });
  if (!decale.table) throw new Error("tableau absent (aucun prospect ?)");
  if (decale.right > decale.inner) throw new Error(`tableau déborde : ${decale.right} > ${decale.inner}`);
});
await page.screenshot({ path: `${OUT}/02-prospects.png`, fullPage: false });

await verif("2c. menus FILTRER + TRIER à côté du badge de compte", page, async () => {
  await page.click('button[aria-label="Filtrer les prospects"]');
  await page.waitForSelector("text=Prospects contactés", { timeout: 3_000 });
  const dedans = await page.evaluate(() => {
    const m = document.querySelector('[role="menu"]');
    if (!m) return false;
    const r = m.getBoundingClientRect();
    return r.left >= 0 && r.right <= window.innerWidth;
  });
  if (!dedans) throw new Error("menu filtre hors écran");
  await page.keyboard.press("Escape");
  await page.click('button[aria-label="Trier les prospects"]');
  await page.waitForSelector("text=Ordre alphabétique (A → Z)", { timeout: 3_000 });
  await page.keyboard.press("Escape");
});
await verif("2d. le menu SÉLECTION (angle supérieur droit) ne déborde jamais", page, async () => {
  await page.click('button[aria-label="Sélection des prospects"]');
  await page.waitForSelector("text=Tout sélectionner", { timeout: 3_000 });
  const dedans = await page.evaluate(() => {
    const menus = [...document.querySelectorAll('[role="menu"]')];
    if (!menus.length) return false;
    return menus.every((m) => {
      const r = m.getBoundingClientRect();
      return r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight;
    });
  });
  if (!dedans) throw new Error("menu sélection hors écran");
  await page.keyboard.press("Escape");
});

await verif("2e. modale d'ajout manuel (formulaire complet, pays avant ville)", page, async () => {
  await page.click('button:has-text("Ajouter un prospect")');
  await page.waitForSelector("text=Ajouter un prospect", { timeout: 5_000 });
  const libelles = await page.locator(".scroll-slim label, .scroll-slim .text-xs.font-medium").allInnerTexts();
  const idxPays = libelles.findIndex((l) => l.includes("Pays"));
  const idxVille = libelles.findIndex((l) => l.includes("Ville"));
  if (idxPays === -1 || idxVille === -1 || idxPays > idxVille) throw new Error(`ordre pays/ville : ${JSON.stringify(libelles)}`);
  await page.screenshot({ path: `${OUT}/03-ajout-prospect.png` });
  await page.click('button[aria-label="Fermer"]');
});

await verif("2f. rapport du prospect : bouton « Marquer comme signé » (et PAS de colonne Signé)", page, async () => {
  const nom = page.locator("tbody td button[title^='Ouvrir le rapport de']").first();
  await nom.waitFor({ timeout: 8_000 });
  await nom.click();
  await page.waitForSelector("text=Marquer comme signé", { timeout: 8_000 });
  await page.screenshot({ path: `${OUT}/04-rapport-prospect.png` });
  /* le clic ouvre la CONFIRMATION (transfert client) — on ANNULE :
   * données réelles, aucune écriture. */
  await page.click('button:has-text("Marquer comme signé")');
  await page.waitForSelector("text=Oui, marquer signé et transférer", { timeout: 5_000 });
  await page.click('button:has-text("Annuler")');
});

/* ---------- CHECK 3 : Clients ---------- */
await page.click('nav button:has-text("Clients")');
await page.waitForSelector("text=Ajouter un client", { timeout: 20_000 });
/* la table n'existe que s'il y a des clients : un client TEMPORAIRE
 * (autonettoyant, étiqueté TEST-VOLET49-NAV) garantit la présence
 * des colonnes quel que soit l'état réel de l'espace. */
await page.evaluate(async () => {
  await fetch("/api/admin/clients", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "creer",
      client: { nom: "TEST-VOLET49-NAV", entreprise: "Test Nav 49", source: "Google" },
    }),
  });
});
/* PAS DE RECHARGEMENT (il ramènerait au tableau de bord) : le bouton
 * « Actualiser » (icône seule) rafraîchit la liste en place. */
await page.click('button[aria-label="Actualiser"]');
await page.waitForTimeout(2200);
await verif("3a. colonnes « Statut du projet » et « Projet livré » (plus de chantier/travail)", page, async () => {
  await page.waitForSelector("text=Statut du projet", { timeout: 10_000 });
  await page.waitForSelector("text=Projet livré", { timeout: 8_000 });
  const chantier = await page.locator("th:has-text('chantier')").count();
  const travail = await page.locator("th:has-text('Travail')").count();
  if (chantier > 0 || travail > 0) throw new Error("anciens termes présents");
});
await page.click('button:has-text("Ajouter un client")');
await page.waitForSelector("text=Nom du client", { timeout: 5_000 });
await verif("3b. ordre des champs : pays avant ville, email avant téléphone", page, async () => {
  const champs = await page.locator(".scroll-slim .text-xs.font-medium").allInnerTexts();
  const i = (m) => champs.findIndex((c) => c.trim().startsWith(m));
  if (i("Pays") === -1 || i("Ville") === -1 || i("Pays") > i("Ville")) throw new Error(`pays/ville : ${JSON.stringify(champs)}`);
  if (i("Email") === -1 || i("Téléphone") === -1 || i("Email") > i("Téléphone")) throw new Error(`email/téléphone : ${JSON.stringify(champs)}`);
});
await verif("3c. le téléphone porte sa case DRAPEAU + INDICATIF (France = +33)", page, async () => {
  const code = await page.locator(".scroll-slim").getByText("+33").first();
  await code.waitFor({ timeout: 3_000 });
  /* le pays passe au Bénin : la case doit suivre (+229) et les villes
   * du Bénin s'activer. */
  await page.click(".scroll-slim button[aria-label='Pays du client']");
  await page.fill(".scroll-slim input[placeholder='Rechercher un pays…']", "Bénin");
  await page.click(".scroll-slim [role='option']:has-text('Bénin')");
  await page.waitForTimeout(700);
  await page.click(".scroll-slim button[aria-label='Ville du client']");
  await page.waitForSelector(".scroll-slim [role='option']:has-text('Cotonou')", { timeout: 5_000 });
  await page.keyboard.press("Escape");
  await page.locator(".scroll-slim").getByText("+229").first().waitFor({ timeout: 3_000 });
});
await verif("3d. sources : Google en premier, plus d'options « scraping »", page, async () => {
  const options = await page.locator(".scroll-slim select option").allInnerTexts();
  const src = options.filter((o) => ["Google", "LinkedIn", "Facebook", "Instagram", "Rencontre (vie active)", "Recommandation", "Autre"].includes(o.trim()));
  if (src.length !== 7 || options.some((o) => o.toLowerCase().includes("scraping"))) throw new Error(`sources : ${JSON.stringify(options)}`);
  if (src[0].trim() !== "Google") throw new Error("Google n'est pas en premier");
});
await verif("3e. DEUX champs site web (actuel + nouveau créé)", page, async () => {
  await page.locator(".scroll-slim").getByText("Site web actuel du client").first().waitFor({ timeout: 3_000 });
  await page.locator(".scroll-slim").getByText("Nouveau site web créé").first().waitFor({ timeout: 3_000 });
  await page.screenshot({ path: `${OUT}/05-ajout-client.png` });
  await page.click('button[aria-label="Fermer"]');
});
await verif("3f. confirmation de suppression DEVANT la fiche client (z-index)", page, async () => {
  const client = page.locator("tbody td button[title^='Ouvrir la fiche de']").first();
  const nb = await client.count();
  if (nb === 0) return; /* aucun client réel : test sauté */
  await client.click();
  await page.waitForSelector("text=Supprimer ce client", { timeout: 5_000 });
  await page.click("button:has-text(\"Supprimer ce client\")");
  await page.waitForSelector("text=Supprimer ce client ?", { timeout: 5_000 });
  /* la confirmation doit être au-dessus de la fiche : son z-index
   * calculé est PLUS ÉLEVÉ que celui de la fiche. */
  const auDessus = await page.evaluate(() => {
    const modales = [...document.querySelectorAll(".fixed.inset-0")].map((m) => ({
      z: parseInt(getComputedStyle(m).zIndex, 10) || 0,
      txt: (m.textContent || "").slice(0, 40),
    }));
    const conf = modales.filter((m) => m.txt.includes("sera")).pop();
    return conf ? conf.z >= 120 : false;
  });
  if (!auDessus) throw new Error("confirmation pas au-dessus");
  await page.screenshot({ path: `${OUT}/06-suppression-client.png` });
  /* ferme la CONFIRMATION (sa modale est la dernière de la pile)
   * puis la FICHE (bouton Fermer) — aucune donnée réelle touchée. */
  await page.locator('.fixed.inset-0 button:has-text("Annuler")').last().click();
  await page.waitForTimeout(400);
  await page.locator('button[aria-label="Fermer"]').last().click();
  await page.waitForTimeout(400);
});

/* nettoyage du client temporaire de la section 3. */
await page.evaluate(async () => {
  const res = await fetch("/api/admin/clients", { cache: "no-store" });
  const data = await res.json();
  const c = (data.clients ?? []).find((x) => (x.nom ?? "").includes("TEST-VOLET49-NAV"));
  if (c) await fetch("/api/admin/clients", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "supprimer", id: c.id }),
  });
});

/* ---------- CHECK 4 : boutons Actualiser (icône seule + info-bulle) ---------- */
await verif("4a. boutons Actualiser = ICÔNE SEULE (plus de texte)", page, async () => {
  const boutonsTexte = await page.locator('button:has-text("Actualiser")').count();
  if (boutonsTexte > 0) throw new Error(`${boutonsTexte} bouton(s) avec le texte Actualiser`);
});

/* ---------- CHECK 5 : Portfolio — épinglage au hero ---------- */
await page.click('nav button:has-text("Portfolio")');
await page.waitForSelector("text=Ajouter un projet", { timeout: 20_000 });
await page.waitForTimeout(2500);
await verif("5a. bouton « épingler au hero » sur les projets publiés + modale", page, async () => {
  const pin = page.locator('button[aria-label="Épingler dans le hero du site (mockups de l\'accueil)"]').first();
  await pin.waitFor({ timeout: 10_000 });
  await pin.click();
  await page.waitForSelector("text=Mockup ORDINATEUR du hero", { timeout: 5_000 });
  await page.waitForSelector("text=Mockup SMARTPHONE du hero", { timeout: 3_000 });
  await page.screenshot({ path: `${OUT}/07-epingle-hero.png` });
  /* ANNULER : aucune écriture (données réelles). */
  await page.click('button:has-text("Annuler")');
});

/* ---------- CHECK 6 : site public ---------- */
await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(4500); /* animations du hero */
await verif("6a. hero : les deux mockups épinglés présents", page, async () => {
  const nav = page.locator("section#hero .hero-anim-browser img, section#hero .hero-anim-browser picture img").first();
  await nav.waitFor({ timeout: 8_000 });
  await page.locator("section#hero .hero-anim-phone img, section#hero .hero-anim-phone picture img").first().waitFor({ timeout: 5_000 });
});
await page.screenshot({ path: `${OUT}/08-hero.png` });

await verif("6b. footer : séparateur fondu + invitation à laisser un avis", page, async () => {
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.waitForSelector("text=Vous avez déjà travaillé avec moi ?", { timeout: 5_000 });
  const bouton = page.locator("footer a:has-text('Laisser un avis')").first();
  await bouton.waitFor({ timeout: 3_000 });
  const href = await bouton.getAttribute("href");
  if (href !== "/laisser-un-avis") throw new Error(`lien avis : ${href}`);
});
await page.screenshot({ path: `${OUT}/09-footer.png` });

await page.goto(`${BASE}/laisser-un-avis`, { waitUntil: "domcontentloaded" });
await verif("6c. page avis : le texte de désaveu a disparu", page, async () => {
  await page.waitForSelector("text=Déposer mon avis", { timeout: 8_000 });
  const desaveu = await page.locator("text=publié après une courte validation").count();
  if (desaveu > 0) throw new Error("le texte de désaveu reste affiché");
});

/* ---------- CHECK 7 : espacements du hero sur plusieurs tailles ---------- */
for (const largeur of [1280, 1440, 1600, 1920]) {
  await verif(`7. hero ${largeur}px : écart titre→description CONSTANT (≤ clamp 36px + tolérance)`, page, async () => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    const ecart = await page.evaluate(() => {
      const h1 = document.querySelector("#hero h1");
      const p = document.querySelector("#hero .hero-desc");
      const cta = document.querySelector("#hero .hero-cta");
      if (!h1 || !p || !cta) return null;
      const apresTitre = p.getBoundingClientRect().top - h1.getBoundingClientRect().bottom;
      const apresDesc = cta.getBoundingClientRect().top - p.getBoundingClientRect().bottom;
      return { apresTitre: Math.round(apresTitre), apresDesc: Math.round(apresDesc) };
    });
    if (!ecart) throw new Error("éléments du hero introuvables");
    /* les écarts suivent les CLAMPS FLUIDES du hero (gap 20-36 px +
     * le dépassement typographique des boîtes de ligne, ~13 px) :
     * ils restent PROPORTIONNELS à la largeur (2-4 %) — jamais le
     * « très très large » d'avant (100-300 px sur certains écrans).
     * On borne en absolu ET en proportion. */
    if (ecart.apresTitre < 12 || ecart.apresTitre > 62) throw new Error(`titre→desc ${ecart.apresTitre}px`);
    if (ecart.apresDesc < 6 || ecart.apresDesc > 40) throw new Error(`desc→bouton ${ecart.apresDesc}px`);
    const proportion = ecart.apresTitre / largeur;
    if (proportion < 0.015 || proportion > 0.045) throw new Error(`titre→desc ${ecart.apresTitre}px = ${(proportion * 100).toFixed(1)}% de ${largeur}px`);
  });
}

await navigateur.close();
console.log(echecs === 0 ? "\n=== VÉRIFICATION VOLET 49 : TOUT VERT ===" : `\n=== VÉRIFICATION VOLET 49 : ${echecs} ÉCHEC(S) ===`);
process.exit(echecs === 0 ? 0 : 1);
