/**
 * PORTFOLIO ÉVOLUTIF — STOCKAGE GITHUB.
 *
 * Même mécanique que les documents commerciaux (lib/documents/
 * github.ts) : chaque projet est un fichier JSON du dossier
 * `portfolio/` du DÉPÔT PRIVÉ (GITHUB_DOCS_REPO), écrit via l'API
 * GitHub Contents. Les images sont EMBARQUÉES dans le JSON (base64,
 * comprimées côté navigateur) : aucun stockage d'objets payant.
 */

import { gh, isStorageConfigured, getConfigStockage } from "@/lib/documents/github";
import type { ImageProjet, ProjetAdmin, ProjetPublic } from "./types";

const DOSSIER = "portfolio";

function messageStockageNonConfigure(): string {
  return (
    "Stockage du portfolio non configuré — définissez GITHUB_DOCS_TOKEN " +
    "(jeton GitHub avec accès au dépôt privé de stockage) dans les variables " +
    "d'environnement. Voir DEPLOIEMENT.md."
  );
}

export { isStorageConfigured, DOSSIER as DOSSIER_PORTFOLIO };

/** Une image VIDÉE DE SES OCTETS pour le mode léger : les
 * dimensions et le MIME restent (réserves de place, attributs
 * width/height), seul `data` (les mégaoctets de base64) part —
 * la vignette complète est chargée À LA DEMANDE par le client
 * (GET /api/admin/projects/<id>). */
function imageLegere(img: ImageProjet | null): ImageProjet | null {
  return img ? { ...img, data: "" } : img;
}

/** Liste TOUS les projets (brouillons compris — espace admin).
 *
 * VOLET 82 — MODE LÉGER (`leger = true`, la lenteur de l'espace
 * Portfolio) : la liste embarquait les images base64 de TOUS les
 * projets — des MÉGAOCTETS téléchargés et analysés à CHAQUE
 * visite de l'espace. En mode léger, chaque image est vidée de
 * ses octets (`data: ""`) : la réponse ne pèse plus que quelques
 * kilooctets, l'espace s'affiche VITE ; chaque carte charge
 * ensuite SA vignette à la demande, et l'édition d'un projet
 * télécharge CE projet seul. */
export async function listerProjetsAdmin(leger = false): Promise<ProjetAdmin[]> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const res = await gh(
    `/repos/${repo}/contents/${DOSSIER}?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`GitHub (liste portfolio) : ${res.status} ${res.statusText}`);
  const entrees = (await res.json()) as { name: string; type: string }[];
  const fichiers = entrees.filter((e) => e.type === "file" && e.name.endsWith(".json"));
  const projets = await Promise.all(
    fichiers.map(async (f) => {
      const r = await gh(
        `/repos/${repo}/contents/${DOSSIER}/${f.name}?ref=${encodeURIComponent(branch)}`,
        {},
        { facultatif: true },
      );
      if (!r.ok) return null;
      const data = (await r.json()) as { content?: string; encoding?: string };
      if (!data.content) return null;
      const json = Buffer.from(
        data.content,
        data.encoding === "base64" ? "base64" : "utf8",
      ).toString("utf8");
      try {
        return JSON.parse(json) as ProjetAdmin;
      } catch {
        return null;
      }
    }),
  );
  const liste = projets
    .filter((p): p is ProjetAdmin => Boolean(p && p.id))
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  /* MODE LÉGER : les images partent VIDÉES de leurs octets —
   * dimensions et MIME conservés. */
  if (!leger) return liste;
  return liste.map((p) => ({
    ...p,
    desktop: imageLegere(p.desktop),
    mobile: imageLegere(p.mobile),
  }));
}

/** Lit UN projet par identifiant de fichier (brouillons compris). */
export async function lireProjet(id: string): Promise<ProjetAdmin | null> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const nom = id.endsWith(".json") ? id : `${id}.json`;
  const res = await gh(
    `/repos/${repo}/contents/${DOSSIER}/${nom}?ref=${encodeURIComponent(branch)}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub (lecture portfolio) : ${res.status} ${res.statusText}`);
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return null;
  const json = Buffer.from(
    data.content,
    data.encoding === "base64" ? "base64" : "utf8",
  ).toString("utf8");
  return JSON.parse(json) as ProjetAdmin;
}

/** Enregistre (crée ou met à jour) un projet. */
export async function enregistrerProjet(projet: ProjetAdmin): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const chemin = `/repos/${repo}/contents/${DOSSIER}/${projet.id}.json`;
  const existant = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  const sha = existant.ok ? ((await existant.json()) as { sha?: string }).sha : undefined;
  const contenu = Buffer.from(JSON.stringify(projet, null, 2), "utf8").toString("base64");
  const res = await gh(chemin, {
    method: "PUT",
    body: JSON.stringify({
      message: `portfolio : ${projet.statut === "publie" ? "publication" : "brouillon"} ${projet.nom}${sha ? " (mise à jour)" : ""}`,
      content: contenu,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    const texte = await res.text().catch(() => "");
    throw new Error(`GitHub (enregistrement portfolio) : ${res.status} ${texte.slice(0, 200)}`);
  }
}

/** Supprime un projet. */
export async function supprimerProjet(id: string): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const nom = id.endsWith(".json") ? id : `${id}.json`;
  const chemin = `/repos/${repo}/contents/${DOSSIER}/${nom}`;
  const existant = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  if (existant.status === 404) return;
  if (!existant.ok) throw new Error(`GitHub (lecture pour suppression) : ${existant.status}`);
  const sha = ((await existant.json()) as { sha?: string }).sha;
  const res = await gh(chemin, {
    method: "DELETE",
    body: JSON.stringify({
      message: `portfolio : suppression ${nom}`,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`GitHub (suppression) : ${res.status} ${res.statusText}`);
}

/* ------------------------------------------------------------------
 * SUPPRESSION DÉFINITIVE DES PROJETS
 * STATIQUES DU SITE (les réalisations du code, demandée deux fois
 * par l'éditeur : « TOUS les projets affichés dans l'espace doivent
 * être modifiables, supprimables et dépubliables — peu importe le
 * projet, même ceux déjà en ligne »).
 *
 * Un projet statique vit dans le CODE du site : on ne peut pas le
 * retirer du dépôt du site d'ici. Sa suppression est donc ENREGISTRÉE
 * dans un petit fichier du stockage privé (portfolio-site/
 * supprimes.json) : le site public MASQUE les identifiants listés
 * (ils disparaissent du site ET de l'espace — suppression complète),
 * et l'espace admin ne les affiche plus. La DÉPUBLICATION d'un projet
 * statique passe par sa CONVERSION en projet admin « brouillon »
 * (même identifiant, origine "site") : il reste dans l'espace mais
 * quitte le site — voir /api/admin/projects/site.
 * ------------------------------------------------------------------ */

const DOSSIER_SITE = "portfolio-site";

/** Identifiants des projets STATIQUES supprimés définitivement. */
export async function lireSupprimesSite(): Promise<string[]> {
  if (!isStorageConfigured()) return [];
  const { repo, branch } = getConfigStockage();
  const res = await gh(
    `/repos/${repo}/contents/${DOSSIER_SITE}/supprimes.json?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`GitHub (liste projets du site supprimés) : ${res.status}`);
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return [];
  try {
    const json = JSON.parse(
      Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8").toString("utf8"),
    ) as { ids?: string[] };
    return Array.isArray(json.ids) ? json.ids.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Ajoute des identifiants aux projets statiques supprimés (idempotent). */
export async function ajouterSupprimesSite(ids: string[]): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  if (!ids.length) return;
  const { repo, branch } = getConfigStockage();
  const chemin = `/repos/${repo}/contents/${DOSSIER_SITE}/supprimes.json`;
  const existants = await lireSupprimesSite();
  const fusion = Array.from(new Set([...existants, ...ids])).sort();
  if (fusion.length === existants.length) return; // rien à ajouter
  const fichier = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  const sha = fichier.ok ? ((await fichier.json()) as { sha?: string }).sha : undefined;
  const contenu = Buffer.from(JSON.stringify({ ids: fusion }, null, 2), "utf8").toString("base64");
  const res = await gh(chemin, {
    method: "PUT",
    body: JSON.stringify({
      message: `portfolio-site : suppression définitive ${ids.join(", ")}`,
      content: contenu,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`GitHub (enregistrement suppressions site) : ${res.status}`);
}

/** Projet admin → forme PUBLIQUE (URLs d'images servies par l'API,
 * sans les octets). Utilisé par GET /api/projects. */
export function versPublic(p: ProjetAdmin): ProjetPublic {
  const traduction =
    p.traductions && Object.values(p.traductions).some((v) => (v ?? "").trim())
      ? p.traductions
      : null;
  return {
    id: p.id,
    nom: p.nom,
    categorie: p.categorie,
    description: p.description,
    cta: p.cta,
    url: p.url,
    desktop: `/api/projects/${p.id}/desktop`,
    mobile: p.mobile ? `/api/projects/${p.id}/mobile` : null,
    largeurDesktop: p.desktop?.largeur ?? 1440,
    hauteurDesktop: p.desktop?.hauteur ?? 900,
    largeurMobile: p.mobile?.largeur ?? null,
    hauteurMobile: p.mobile?.hauteur ?? null,
    en: traduction,
    ajouteLe: p.createdAt,
  };
}

/* ------------------------------------------------------------------
 * LES MOCKUPS ÉPINGLÉS DU HERO (demande de l'éditeur : « je peux
 * définir le mockup du site qui sera affiché au niveau des mockups
 * épinglés du hero » — ordinateur, smartphone ou les deux).
 *
 * VOLET 56 — LE MODÈLE INDÉPENDANT PAR APPAREIL (demande de
 * l'éditeur : « on peut désélectionner l'option mobile ou bien
 * l'option desktop et sauvegarder. Donc ce projet ne sera plus sur
 * le mockup qu'on a désélectionné. Et ainsi on peut mettre un
 * projet sur le mockup desktop épinglé et mettre un autre projet
 * sur le mockup mobile épinglé ») : chaque appareil porte SON
 * projet — ou AUCUN (null). Un mockup SANS projet affiche
 * L'ÉCRAN PAR DÉFAUT du hero (aucun site n'y est épinglé) : la
 * désélection est RÉELLE et PERSISTANTE (rouvrir la modale du
 * projet montre l'appareil décoché, plus jamais le retour à
 * l'état initial).
 *
 * Le réglage vit dans portfolio-site/hero.json du stockage privé :
 * { desktop: "<id projet>" | null, mobile: "<id projet>" | null }.
 * SANS FICHIER, le hero garde son réglage d'ORIGINE : AFRIBAYIT
 * présenté par les DEUX appareils (le design initial du site).
 * Avec fichier, un champ null signifie « mockup vide — écran par
 * défaut » ; l'identifiant d'un projet l'épingle sur cet appareil.
 * ------------------------------------------------------------------ */

/** Le réglage des mockups épinglés du hero — chaque appareil porte
 * l'identifiant de SON projet, ou null (mockup VIDE : écran par
 * défaut, aucun site épinglé dessus). */
export type ReglageHero = { desktop: string | null; mobile: string | null };

/* MÉMOIRE DU RÉGLAGE HERO (globalThis, TTL court) : le site public
 * SONDOTE le réglage (mise à jour automatique du hero à l'épinglage
 * — demande de l'éditeur) ; la mémoire évite de relire GitHub à
 * chaque sondage. Les écritures rafraîchissent la mémoire à
 * l'instant même. */
type MemoireHero = { donnees: ReglageHero | null; instant: number };
const memoireHeroGlobale = globalThis as unknown as { __memoireHero?: MemoireHero };
const TTL_MEMOIRE_HERO_MS = 15_000;

/** Lit le réglage hero (null si AUCUN fichier — repli origine
 * AFRIBAYIT). `force` : outrepasse la mémoire (écritures du
 * back-office). Un champ null du fichier est un mockup VIDE
 * (écran par défaut) ; l'ancien format (toujours des chaînes)
 * reste lisible tel quel — un identifiant épingle le projet. */
export async function lireHeroSite(force = false): Promise<ReglageHero | null> {
  if (!isStorageConfigured()) return null;
  const memoire = memoireHeroGlobale.__memoireHero;
  if (!force && memoire && Date.now() - memoire.instant <= TTL_MEMOIRE_HERO_MS) {
    return memoire.donnees;
  }
  const { repo, branch } = getConfigStockage();
  const res = await gh(
    `/repos/${repo}/contents/${DOSSIER_SITE}/hero.json?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) {
    memoireHeroGlobale.__memoireHero = { donnees: null, instant: Date.now() };
    return null;
  }
  if (!res.ok) throw new Error(`GitHub (lecture réglage hero) : ${res.status}`);
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return null;
  try {
    const json = JSON.parse(
      Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8").toString("utf8"),
    ) as { desktop?: string | null; mobile?: string | null };
    /* chaque clé doit être présente (identifiant ou null = vide). */
    if (!("desktop" in json) || !("mobile" in json)) return null;
    const reglage: ReglageHero = {
      desktop: typeof json.desktop === "string" && json.desktop ? json.desktop : null,
      mobile: typeof json.mobile === "string" && json.mobile ? json.mobile : null,
    };
    memoireHeroGlobale.__memoireHero = { donnees: reglage, instant: Date.now() };
    return reglage;
  } catch {
    return null;
  }
}

/** Enregistre le réglage hero (idempotent) — la mémoire suit à
 * l'instant. Un champ null laisse l'appareil VIDE (écran par
 * défaut). */
export async function enregistrerHeroSite(reglage: ReglageHero): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const chemin = `/repos/${repo}/contents/${DOSSIER_SITE}/hero.json`;
  const existant = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  const sha = existant.ok ? ((await existant.json()) as { sha?: string }).sha : undefined;
  const contenu = Buffer.from(JSON.stringify(reglage, null, 2), "utf8").toString("base64");
  const decrit = (v: string | null) => (v ? v : "vide (écran par défaut)");
  const res = await gh(chemin, {
    method: "PUT",
    body: JSON.stringify({
      message: `portfolio-site : mockups épinglés du hero (${decrit(reglage.desktop)} / ${decrit(reglage.mobile)})`,
      content: contenu,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`GitHub (enregistrement réglage hero) : ${res.status}`);
  memoireHeroGlobale.__memoireHero = { donnees: reglage, instant: Date.now() };
}

/** Supprime le réglage hero (retour au réglage d'origine). */
export async function supprimerHeroSite(): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const chemin = `/repos/${repo}/contents/${DOSSIER_SITE}/hero.json`;
  const existant = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  if (existant.status === 404) return;
  if (!existant.ok) throw new Error(`GitHub (lecture hero pour suppression) : ${existant.status}`);
  const sha = ((await existant.json()) as { sha?: string }).sha;
  const res = await gh(chemin, {
    method: "DELETE",
    body: JSON.stringify({
      message: "portfolio-site : retour aux mockups d'origine du hero",
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`GitHub (suppression réglage hero) : ${res.status}`);
  memoireHeroGlobale.__memoireHero = { donnees: null, instant: Date.now() };
}

/* ------------------------------------------------------------------
 * LES IMAGES DU HERO (volet 59, demande de l'éditeur : « c'est dans
 * ce modal qu'on pourra configurer mon image qui est dans le hero
 * du site, l'image version mobile et l'image version desktop ») :
 * le PORTRAIT DE L'ÉDITEUR du hero existe en DEUX versions —
 * ORDINATEUR (format vertical, affichée sur les grands écrans) et
 * MOBILE/TABLETTE (format horizontal) — toutes deux configurables
 * depuis le bouton « Synthèse » de l'espace Portfolio du
 * back-office.
 *
 * Le réglage vit dans portfolio-site/hero-images.json du stockage
 * privé : { desktop: "<data URL>" | null, mobile: "<data URL>" |
 * null }. SANS FICHIER (ou champ null), le hero garde SON IMAGE
 * D'ORIGINE (stevens-akpovi-portrait.webp / -long.webp) : le site
 * ne peut jamais afficher une image cassée. L'enregistrement se
 * voit sur le site EN TEMPS RÉEL (sondage du hero, comme les
 * mockups épinglés — demande de l'éditeur : « ça doit se mettre à
 * jour automatiquement mon image qui est dans le hero du site…
 * automatiquement comme les mockups épinglés du hero »).
 * ------------------------------------------------------------------ */

/** Les images du hero — chaque champ est une DATA URL (image
 * comprimée par le navigateur) ou null (image d'origine du site). */
export type ImagesHero = { desktop: string | null; mobile: string | null };

/* MÉMOIRE DES IMAGES HERO (globalThis, TTL court) : le site public
 * SONDE les images (mise à jour automatique du hero) ; la mémoire
 * évite de relire GitHub à chaque sondage. Les écritures
 * rafraîchissent la mémoire à l'instant même. */
type MemoireImagesHero = { donnees: ImagesHero | null; instant: number };
const memoireImagesHeroGlobale = globalThis as unknown as {
  __memoireImagesHero?: MemoireImagesHero;
};
const TTL_MEMOIRE_IMAGES_HERO_MS = 15_000;

/** Lit les images du hero (null si AUCUN fichier — images
 * d'origine). `force` : outrepasse la mémoire. */
export async function lireImagesHero(force = false): Promise<ImagesHero | null> {
  if (!isStorageConfigured()) return null;
  const memoire = memoireImagesHeroGlobale.__memoireImagesHero;
  if (!force && memoire && Date.now() - memoire.instant <= TTL_MEMOIRE_IMAGES_HERO_MS) {
    return memoire.donnees;
  }
  const { repo, branch } = getConfigStockage();
  const res = await gh(
    `/repos/${repo}/contents/${DOSSIER_SITE}/hero-images.json?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) {
    memoireImagesHeroGlobale.__memoireImagesHero = { donnees: null, instant: Date.now() };
    return null;
  }
  if (!res.ok) throw new Error(`GitHub (lecture images hero) : ${res.status}`);
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return null;
  try {
    const json = JSON.parse(
      Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8").toString("utf8"),
    ) as { desktop?: string | null; mobile?: string | null };
    const images: ImagesHero = {
      desktop: typeof json.desktop === "string" && json.desktop ? json.desktop : null,
      mobile: typeof json.mobile === "string" && json.mobile ? json.mobile : null,
    };
    memoireImagesHeroGlobale.__memoireImagesHero = { donnees: images, instant: Date.now() };
    return images;
  } catch {
    return null;
  }
}

/** Enregistre les images du hero — la mémoire suit à l'instant. Un
 * champ null rend l'image d'ORIGINE au hero. */
export async function enregistrerImagesHero(images: ImagesHero): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const chemin = `/repos/${repo}/contents/${DOSSIER_SITE}/hero-images.json`;
  const existant = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  const sha = existant.ok ? ((await existant.json()) as { sha?: string }).sha : undefined;
  const contenu = Buffer.from(JSON.stringify(images, null, 2), "utf8").toString("base64");
  const decrit = (v: string | null) => (v ? "personnalisée" : "d'origine");
  const res = await gh(chemin, {
    method: "PUT",
    body: JSON.stringify({
      message: `portfolio-site : images du hero (ordinateur ${decrit(images.desktop)} / mobile ${decrit(images.mobile)})`,
      content: contenu,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`GitHub (enregistrement images hero) : ${res.status}`);
  memoireImagesHeroGlobale.__memoireImagesHero = { donnees: images, instant: Date.now() };
}

/* ------------------------------------------------------------------
 * VOLET 64 — LES IMAGES DU HERO « PAR DÉFAUT » (demande de
 * l'éditeur : un bouton « Restaurer l'image par défaut » dans la
 * modale du visuel du hero — « l'image actuelle sera définie par
 * défaut, et on pourra la restaurer à tout moment », y compris
 * après plusieurs enregistrements).
 *
 * Le réglage vit dans portfolio-site/hero-images-defaut.json : la
 * PAIRE d'images (desktop, mobile — data URL ou null = image
 * d'origine du site) figée comme référence. La PREMIÈRE ouverture
 * de la modale après ce volet PERSISTE les images alors en place
 * (les « images actuelles » de l'éditeur) : le bouton les restaure
 * d'un clic, quels que soient les enregistrements intermédiaires.
 * ------------------------------------------------------------------ */

/* MÉMOIRE des images par défaut (globalThis, TTL court) — la
 * modale les relit à chaque ouverture sans marteler GitHub. */
type MemoireImagesHeroDefaut = { donnees: ImagesHero | null; instant: number };
const memoireImagesDefautGlobale = globalThis as unknown as {
  __memoireImagesHeroDefaut?: MemoireImagesHeroDefaut;
};

/** Lit les images du hero PAR DÉFAUT (null si aucun fichier —
 * aucune référence figée). `force` : outrepasse la mémoire. */
export async function lireImagesHeroDefaut(force = false): Promise<ImagesHero | null> {
  if (!isStorageConfigured()) return null;
  const memoire = memoireImagesDefautGlobale.__memoireImagesHeroDefaut;
  if (!force && memoire && Date.now() - memoire.instant <= TTL_MEMOIRE_IMAGES_HERO_MS) {
    return memoire.donnees;
  }
  const { repo, branch } = getConfigStockage();
  const res = await gh(
    `/repos/${repo}/contents/${DOSSIER_SITE}/hero-images-defaut.json?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) {
    memoireImagesDefautGlobale.__memoireImagesHeroDefaut = { donnees: null, instant: Date.now() };
    return null;
  }
  if (!res.ok) throw new Error(`GitHub (lecture images hero par défaut) : ${res.status}`);
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return null;
  try {
    const json = JSON.parse(
      Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8").toString("utf8"),
    ) as { desktop?: string | null; mobile?: string | null };
    const images: ImagesHero = {
      desktop: typeof json.desktop === "string" && json.desktop ? json.desktop : null,
      mobile: typeof json.mobile === "string" && json.mobile ? json.mobile : null,
    };
    memoireImagesDefautGlobale.__memoireImagesHeroDefaut = { donnees: images, instant: Date.now() };
    return images;
  } catch {
    return null;
  }
}

/** Enregistre les images du hero PAR DÉFAUT — la mémoire suit à
 * l'instant. */
export async function enregistrerImagesHeroDefaut(images: ImagesHero): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const chemin = `/repos/${repo}/contents/${DOSSIER_SITE}/hero-images-defaut.json`;
  const existant = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  const sha = existant.ok ? ((await existant.json()) as { sha?: string }).sha : undefined;
  const contenu = Buffer.from(JSON.stringify(images, null, 2), "utf8").toString("base64");
  const res = await gh(chemin, {
    method: "PUT",
    body: JSON.stringify({
      message: `portfolio-site : images du hero par défaut (${images.desktop ? "ordinateur personnalisée" : "ordinateur d'origine"} / ${images.mobile ? "mobile personnalisée" : "mobile d'origine"})`,
      content: contenu,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`GitHub (enregistrement images hero par défaut) : ${res.status}`);
  memoireImagesDefautGlobale.__memoireImagesHeroDefaut = { donnees: images, instant: Date.now() };
}

/* ------------------------------------------------------------------
 * LES CAPTURES AUTOMATIQUES « EN DIRECT » DES PROJETS (volet 60,
 * demande de l'éditeur : « sur un de mes projets réalisés, j'ai
 * récemment effectué des modifications sur le site. Mais quand je
 * viens sur mon portfolio… je vois que ça garde la version ancienne.
 * Ça ne s'est pas actualisé. Ça doit être automatisé en temps
 * réel ») : le serveur RECAPTURE PÉRIODIQUEMENT les sites réels des
 * projets (Chromium — même moteur que la capture manuelle du
 * back-office) et range le résultat dans portfolio-site/
 * captures-live.json. La page de présentation d'un projet sert
 * TOUJOURS la capture la plus récente (automatique ou manuelle) et
 * l'échange SANS RECHARGEMENT (sondage léger de /api/projects/<id>/
 * live, comme les mockups épinglés du hero).
 *
 * Le fichier mappe chaque identifiant de projet à SES captures
 * automatiques — les projets STATIQUES (réalisations du code) comme
 * les projets admin : les mockups des pages de présentation
 * reflètent ainsi le site RÉEL, automatiquement.
 * ------------------------------------------------------------------ */

/** Les captures automatiques d'un projet — l'heure de prise
 * (`instant`, epoch ms) départage capture auto et capture manuelle. */
export type CaptureLive = {
  desktop: ImageProjet | null;
  mobile: ImageProjet | null;
  /** Instant de la prise (epoch ms). */
  instant: number;
};

/** Le fichier complet : identifiant du projet → ses captures auto. */
export type FichierCapturesLive = Record<string, CaptureLive>;

/* MÉMOIRE DES CAPTURES LIVE (globalThis, TTL court) : la page de
 * projet sonde /api/projects/<id>/live toutes les 20 s ; la mémoire
 * évite de relire GitHub à chaque sondage. Les écritures
 * rafraîchissent la mémoire à l'instant même. */
type MemoireCapturesLive = { donnees: FichierCapturesLive; instant: number };
const memoireCapturesLiveGlobale = globalThis as unknown as {
  __memoireCapturesLive?: MemoireCapturesLive;
};
const TTL_MEMOIRE_CAPTURES_LIVE_MS = 20_000;

/** Lit le fichier des captures automatiques (objet VIDE si aucun
 * fichier ou illisible — jamais de page cassée). `force` :
 * outrepasse la mémoire (écritures). */
export async function lireCapturesLive(force = false): Promise<FichierCapturesLive> {
  if (!isStorageConfigured()) return {};
  const memoire = memoireCapturesLiveGlobale.__memoireCapturesLive;
  if (!force && memoire && Date.now() - memoire.instant <= TTL_MEMOIRE_CAPTURES_LIVE_MS) {
    return memoire.donnees;
  }
  const { repo, branch } = getConfigStockage();
  const res = await gh(
    `/repos/${repo}/contents/${DOSSIER_SITE}/captures-live.json?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) {
    memoireCapturesLiveGlobale.__memoireCapturesLive = { donnees: {}, instant: Date.now() };
    return {};
  }
  if (!res.ok) throw new Error(`GitHub (lecture captures live) : ${res.status}`);
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return {};
  try {
    const json = JSON.parse(
      Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8").toString("utf8"),
    ) as FichierCapturesLive;
    const captures =
      json && typeof json === "object" && !Array.isArray(json)
        ? Object.fromEntries(
            Object.entries(json).filter(([, v]) => v && typeof v === "object" && typeof v.instant === "number"),
          )
        : {};
    memoireCapturesLiveGlobale.__memoireCapturesLive = { donnees: captures, instant: Date.now() };
    return captures;
  } catch {
    return {};
  }
}

/** Enregistre (fusionne) les captures automatiques d'UN projet — la
 * mémoire suit à l'instant. */
export async function enregistrerCaptureLive(id: string, capture: CaptureLive): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfigStockage();
  const chemin = `/repos/${repo}/contents/${DOSSIER_SITE}/captures-live.json`;
  const existant = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  const sha = existant.ok ? ((await existant.json()) as { sha?: string }).sha : undefined;
  const actuelles = await lireCapturesLive(true);
  const fusion: FichierCapturesLive = { ...actuelles, [id]: capture };
  const contenu = Buffer.from(JSON.stringify(fusion, null, 2), "utf-8").toString("base64");
  const res = await gh(chemin, {
    method: "PUT",
    body: JSON.stringify({
      message: `portfolio-site : capture automatique en direct du projet ${id}`,
      content: contenu,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) throw new Error(`GitHub (enregistrement capture live) : ${res.status}`);
  memoireCapturesLiveGlobale.__memoireCapturesLive = { donnees: fusion, instant: Date.now() };
}
