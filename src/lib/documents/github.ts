/**
 * Stockage des documents — .
 *
 * RÉPONSE À LA QUESTION DE L'ÉDITEUR : « puisque le PostgreSQL de
 * Railway est payant, j'aimerais savoir s'il est possible de
 * stocker les documents dans GitHub » — OUI, et c'est ce qui est
 * implémenté ici : chaque document généré est enregistré en JSON
 * dans le dossier `documents/` d'un DÉPÔT PRIVÉ DÉDIÉ
 * (STEVECROWN01/SteveMarketing-Documents), via l'API GitHub
 * Contents. Le back-office liste, ouvre et télécharge les documents
 * existants à partir de CE dépôt — aucune base de données payante
 * (Railway, Supabase ou autre) n'est nécessaire.
 *
 * Pourquoi un dépôt SÉPARÉ et PRIVÉ : le dépôt du site est PUBLIC —
 * y stocker les documents exposerait les noms, coordonnées et
 * tarifs des clients de l'éditeur. Le dépôt dédié évite aussi de
 * redéployer le site à chaque document enregistré.
 *
 * Variables d'environnement serveur (voir DEPLOIEMENT.md) :
 * GITHUB_DOCS_TOKEN — jeton d'accès GitHub (portée « repo »)
 * GITHUB_DOCS_REPO — dépôt de stockage
 * (défaut : STEVECROWN01/SteveMarketing-Documents)
 * GITHUB_DOCS_BRANCH — branche (défaut : main)
 */

import type { DocumentRecord } from "./types";
import type { PropositionRecord } from "./proposition";
import { buildIdDocument, buildNumero } from "./format";

/** Tout document commercial : gabarit historique OU proposition
 * commerciale v2. */
export type ToutDocument = DocumentRecord | PropositionRecord;

const API = "https://api.github.com";
const DOSSIER = "documents";

function getConfig() {
  return {
    token: process.env.GITHUB_DOCS_TOKEN?.trim() || "",
    repo: process.env.GITHUB_DOCS_REPO?.trim() || "STEVECROWN01/SteveMarketing-Documents",
    branch: process.env.GITHUB_DOCS_BRANCH?.trim() || "main",
  };
}

export function isStorageConfigured(): boolean {
  return Boolean(getConfig().token);
}

/** Configuration de stockage (dépôt, branche, jeton présent) —
 * partagée avec le stockage du PORTFOLIO. */
export function getConfigStockage() {
  return { ...getConfig(), configure: isStorageConfigured() };
}

function messageStockageNonConfigure(): string {
  return (
    "Stockage des documents non configuré — définissez GITHUB_DOCS_TOKEN " +
    "(jeton GitHub avec accès au dépôt privé de stockage) dans les variables " +
    "d'environnement. Voir DEPLOIEMENT.md."
  );
}

/* ------------------------------------------------------------------
 * LE « BUG VERCEL » EXPLIQUÉ ET CORRIGÉ.
 *
 * Mesuré le 30/11 : l'API GitHub renvoie PAR INTERMITTENCE des 404
 * sur les chemins /repos/{owner}/{name}/… alors que le jeton est
 * valide et le dépôt accessible (lecture OK → 404 pendant plusieurs
 * minutes → lecture OK à nouveau, sans rien changer). Le back-office
 * se comportait alors « comme si GITHUB_DOCS_TOKEN n'était pas
 * configuré » : c'est ce bug, côté GitHub — pas un problème de
 * configuration.
 *
 * Les chemins par IDENTIFIANT NUMÉRIQUE (/repositories/{id}/…), eux,
 * ne sont PAS touchés (vérifié : lecture, écriture et suppression
 * fonctionnent pendant la panne). La stratégie :
 * 1. appeler le chemin classique /repos/{repo}/… ;
 * 2. en cas de 404 / 429 / 5xx, rejouer (backoff court) ;
 * 3. si ça persiste, résoudre l'IDENTIFIANT du dépôt (via
 * /user/repos, épargné par la panne) et rappeler via
 * /repositories/{id}/… ;
 * 4. un VRAI 404 (fichier absent) ressort en 404 : le comportement
 * du code appelant ne change pas.
 * ------------------------------------------------------------------ */

/** Identifiant numérique du dépôt de stockage (résolu une fois). */
let cacheIdDepot: string | null = null;

async function resoudreIdDepot(): Promise<string | null> {
  if (cacheIdDepot) return cacheIdDepot;
  const { token, repo } = getConfig();
  try {
    const res = await fetch(`${API}/user/repos?per_page=100`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "SteveMarketing-back-office",
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const depots = (await res.json()) as { full_name?: string; id?: number }[];
    const cherche = repo.toLowerCase();
    const trouve = depots.find((d) => (d.full_name ?? "").toLowerCase() === cherche);
    if (trouve?.id) {
      cacheIdDepot = String(trouve.id);
      return cacheIdDepot;
    }
  } catch {
    /* réseau : on retentera au prochain appel */
  }
  return null;
}

/** Appel brut à l'API GitHub Contents — EXPORTÉ pour le
 * stockage du PORTFOLIO (mêmes dépôt privé, jeton et branche que
 * les documents commerciaux).
 *
 * VOLET 82 — LE CACHE ÉTAG DES LECTURES (la lenteur de l'espace
 * Portfolio) : chaque appel de liste télécharge TOUS les fichiers
 * JSON du dossier (les images sont EMBARQUÉES en base64 : des
 * mégaoctets par projet) ; l'éditeur qui REVENAIT dans l'espace
 * re-téléchargeait TOUT à chaque visite. Les GET sont désormais
 * CONDITIONNELS : la première lecture mémorise l'ETag et le corps
 * de la réponse (par instance de fonction, limité en volume) ;
 * les lectures suivantes envoient « If-None-Match » — GitHub
 * répond 304 SANS CORPS (quelques octets au lieu des mégaoctets)
 * et le corps CACHÉ est resservi tel quel. AUTO-CORRECTIF : dès
 * qu'un fichier change (écriture), son ETag change aussi → GitHub
 * répond 200 avec le nouveau corps → le cache se rafraîchit.
 * Seules les lectures (GET) sont cachées, jamais les écritures.
 * Le paramètre anti-cache « t=… » des anciennes URL est retiré de
 * la REQUÊTE (il neutralisait l'ETag en rendant chaque URL
 * unique) : GitHub l'ignorait de toute façon.
 *
 * VOLET 82 (complément du 17/12) — options.facultatif : quand
 * l'appelant déclare que l'ABSENCE (404) est une réponse NORMALE
 * (fichier pas encore créé, projet supprimé, réglage revenu à
 * son état d'origine…), le 404 n'est PLUS rejoué : une seule
 * tentative. La cascade anti-panne coûtait MESURÉ ~3 s de
 * pauses (700+600+1500 ms) + 4 aller-retours pour CHAQUE fichier
 * absent, à CHAQUE requête — le pire cas étant PUBLIC :
 * portfolio-site/supprimes.json (absent de la production) faisait
 * patienter ~3-4 s chaque appel de /api/projects, donc chaque
 * visite de la section Réalisations. Les autres statuts transitoires
 * (429/5xx — micro-pannes GitHub) gardent leurs reprises ; les
 * lectures de SHA AVANT écriture (existence critique) restent
 * en mode complet. */
type EntreeCacheEtag = { etag: string; corps: string };
const cacheEtag = new Map<string, EntreeCacheEtag>();
const TAILLE_MAX_CACHE_ETAG = 48;

/** Le chemin DÉPOUILLÉ du paramètre anti-cache « t=… » — la clé
 * de cache ET l'URL réellement appelée. */
function cheminNettoyeEtag(chemin: string): string {
  const sansT = chemin.replace(/([?&])t=\d+/, "");
  return sansT.replace(/[?&]$/, "");
}

/** Une lecture cachable : GET sans corps (jamais les écritures). */
function estLectureCachable(init: RequestInit): boolean {
  const methode = (init.method ?? "GET").toUpperCase();
  return methode === "GET" && !init.body;
}

export async function gh(
  chemin: string,
  init: RequestInit = {},
  options: { facultatif?: boolean } = {},
): Promise<Response> {
  const { token, repo } = getConfig();
  const lecture = estLectureCachable(init);
  const cle = lecture ? cheminNettoyeEtag(chemin) : "";
  const enCache = cle ? cacheEtag.get(cle) : undefined;
  const tete = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    ...(enCache ? { "If-None-Match": enCache.etag } : {}),
    ...(init.headers ?? {}),
  };
  const appeler = async (c: string): Promise<Response> => {
    const url = cle ? cheminNettoyeEtag(c) : c;
    const res = await fetch(`${API}${url}`, { ...init, headers: tete, cache: "no-store" });
    /* 304 NON MODIFIÉ : le corps caché est resservi — un statut 200
     * pour l'appelant, avec le JSON d'origine. */
    if (res.status === 304 && enCache) {
      return new Response(enCache.corps, {
        status: 200,
        headers: { "Content-Type": "application/json", "X-Cache-Etag": "hit" },
      });
    }
    /* 200 : mémorisation ETag + corps (taille bornée par le nombre
     * d'entrées ; les corps restent ceux des fichiers réels). */
    if (res.status === 200 && cle) {
      const etag = res.headers.get("etag");
      if (etag) {
        const corps = await res.clone().text();
        if (cacheEtag.size >= TAILLE_MAX_CACHE_ETAG) {
          const premiere = cacheEtag.keys().next();
          if (!premiere.done) cacheEtag.delete(premiere.value);
        }
        cacheEtag.set(cle, { etag, corps });
      }
    }
    return res;
  };
  const transitoire = (s: number) =>
    [429, 500, 502, 503, 504].includes(s) || (s === 404 && !options.facultatif);

  /* 1er essai : chemin classique. */
  let res = await appeler(chemin);
  if (!transitoire(res.status)) return res;

  /* 2e essai : rejoué après une courte pause (micro-panne). */
  await new Promise((r) => setTimeout(r, 700));
  res = await appeler(chemin);
  if (!transitoire(res.status)) return res;

  /* 3e essai : par l'IDENTIFIANT du dépôt — ces chemins ne sont pas
   * touchés par la panne (voir le bloc commentaire ci-dessus). */
  if (chemin.startsWith(`/repos/${repo}`)) {
    const id = await resoudreIdDepot();
    if (id) {
      await new Promise((r) => setTimeout(r, 600));
      res = await appeler(chemin.replace(`/repos/${repo}`, `/repositories/${id}`));
      return res; /* 200…404 définitif : la réponse fait foi */
    }
  }

  /* Repli : dernier essai sur le chemin classique. */
  await new Promise((r) => setTimeout(r, 1500));
  return appeler(chemin);
}

/** Liste tous les documents enregistrés (plus récents d'abord). */
export async function listDocuments(): Promise<ToutDocument[]> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfig();

  const res = await gh(
    `/repos/${repo}/contents/${DOSSIER}?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) return []; // dossier pas encore créé : aucun document
  if (!res.ok) {
    throw new Error(`GitHub (liste) : ${res.status} ${res.statusText}`);
  }
  const entrees = (await res.json()) as { name: string; type: string }[];
  const fichiers = entrees.filter((e) => e.type === "file" && e.name.endsWith(".json"));

  const documents = await Promise.all(
    fichiers.map(async (f) => {
      const r = await gh(
        `/repos/${repo}/contents/${DOSSIER}/${f.name}?ref=${encodeURIComponent(branch)}`,
        {},
        { facultatif: true },
      );
      if (!r.ok) return null;
      const data = (await r.json()) as { content?: string; encoding?: string };
      if (!data.content) return null;
      const json = Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8").toString("utf8");
      try {
        return JSON.parse(json) as ToutDocument;
      } catch {
        return null;
      }
    }),
  );
  return documents
    .filter((d): d is ToutDocument => Boolean(d))
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

/** Enregistre (crée ou met à jour) un document. */
export async function saveDocument(document: ToutDocument): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfig();
  const chemin = `/repos/${repo}/contents/${DOSSIER}/${document.id}.json`;

  // SHA du fichier existant (mise à jour) — 404 = création.
  const existant = await gh(`${chemin}?ref=${encodeURIComponent(branch)}`);
  const sha = existant.ok ? ((await existant.json()) as { sha?: string }).sha : undefined;

  const contenu = Buffer.from(JSON.stringify(document, null, 2), "utf8").toString("base64");
  const res = await gh(chemin, {
    method: "PUT",
    body: JSON.stringify({
      message: `documents : ${document.docType} ${document.numero}${sha ? " (mise à jour)" : ""}`,
      content: contenu,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    const texte = await res.text().catch(() => "");
    throw new Error(`GitHub (enregistrement) : ${res.status} ${texte.slice(0, 200)}`);
  }
}

/** Récupère un document par son identifiant de fichier. */
export async function getDocument(id: string): Promise<ToutDocument | null> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfig();
  const nomFichier = id.endsWith(".json") ? id : `${id}.json`;
  const res = await gh(`/repos/${repo}/contents/${DOSSIER}/${nomFichier}?ref=${encodeURIComponent(branch)}`, {}, { facultatif: true });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub (lecture) : ${res.status} ${res.statusText}`);
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return null;
  const json = Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8").toString("utf8");
  return JSON.parse(json) as DocumentRecord;
}

/** Supprime un document enregistré. */
export async function deleteDocument(id: string): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const nomFichier = id.endsWith(".json") ? id : `${id}.json`;
  await supprimerFichier(`${DOSSIER}/${nomFichier}`, `documents : suppression ${nomFichier}`);
}

/* ------------------------------------------------------------------
 * FICHIERS AVANCÉS DANS LE DÉPÔT PRIVÉ.
 *
 * Utilisé par le PORTFOLIO (projets), les DEVIS SIGNÉS (PDF
 * téléversés) et les DEMANDES du site (formulaires publics) : un
 * même jeu de primitives dossiers/fichiers sur l'API Contents.
 * `chemin` / `dossier` sont les chemins DANS LE DÉPÔT (ex.
 * « demandes/gh-xxx.json », « devis-signes/devis-d2600001.pdf ») —
 * l'URL complète /repos/<repo>/contents/<chemin> est construite
 * ici.
 * ------------------------------------------------------------------ */

/** Enregistre (crée ou met à jour) un fichier du dépôt privé.
 * `contenuBase64` SANS préfixe data:. */
export async function enregistrerFichier(
  chemin: string,
  contenuBase64: string,
  message: string,
): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfig();
  const url = `/repos/${repo}/contents/${chemin}`;

  /* ANTI-409 (cohérence à terme de l'API Contents) : la lecture du
   * SHA peut servir une version PÉRIMÉE juste après une écriture
   * (mesuré : quelques secondes) — le PUT part alors avec un SHA
   * dépassé et GitHub répond 409. Deux tentatives de suite : le SHA
   * est RELU à chaque échec, l'écriture finit par passer. */
  for (let tentative = 0; tentative < 3; tentative++) {
    const existant = await gh(`${url}?ref=${encodeURIComponent(branch)}&t=${Date.now()}`);
    const sha = existant.ok ? ((await existant.json()) as { sha?: string }).sha : undefined;

    const res = await gh(url, {
      method: "PUT",
      body: JSON.stringify({
        message,
        content: contenuBase64,
        branch,
        ...(sha ? { sha } : {}),
      }),
    });
    if (res.ok) return;
    if (res.status !== 409 || tentative === 2) {
      const texte = await res.text().catch(() => "");
      throw new Error(`GitHub (enregistrement fichier) : ${res.status} ${texte.slice(0, 200)}`);
    }
    /* 409 : le fichier a bougé entre la lecture du SHA et l'écriture
     * — une courte pause puis on relit le SHA à jour. */
    await new Promise((r) => setTimeout(r, 600 + tentative * 700));
  }
}

/** Lit un fichier du dépôt privé (binaire ou texte). */
export async function lireFichier(chemin: string): Promise<Buffer | null> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfig();
  const res = await gh(
    `/repos/${repo}/contents/${chemin}?ref=${encodeURIComponent(branch)}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub (lecture fichier) : ${res.status} ${res.statusText}`);
  const data = (await res.json()) as { content?: string; encoding?: string };
  if (!data.content) return null;
  return Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8");
}

/** Supprime un fichier du dépôt privé (silencieux si absent). */
export async function supprimerFichier(chemin: string, message: string): Promise<void> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfig();
  const url = `/repos/${repo}/contents/${chemin}`;

  const existant = await gh(`${url}?ref=${encodeURIComponent(branch)}`);
  if (existant.status === 404) return;
  if (!existant.ok) throw new Error(`GitHub (lecture pour suppression) : ${existant.status}`);
  const sha = ((await existant.json()) as { sha?: string }).sha;

  const res = await gh(url, {
    method: "DELETE",
    body: JSON.stringify({
      message,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    throw new Error(`GitHub (suppression fichier) : ${res.status} ${res.statusText}`);
  }
}

/** Liste les entrées d'un dossier du dépôt privé (nom + type, tels
 * que renvoyés par l'API Contents). */
export async function listerDossier(
  dossier: string,
): Promise<{ name: string; type: string }[]> {
  if (!isStorageConfigured()) throw new Error(messageStockageNonConfigure());
  const { repo, branch } = getConfig();
  const res = await gh(
    `/repos/${repo}/contents/${dossier}?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
    {},
    { facultatif: true },
  );
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`GitHub (liste dossier) : ${res.status} ${res.statusText}`);
  return (await res.json()) as { name: string; type: string }[];
}

/** Complète un document partiel en enregistrement complet
 * (identifiant, numéro, horodatages) — gabarit historique comme
 * proposition commerciale v2. */
export function completerDocument<
  T extends {
    docType: "proposition" | "devis" | "facture";
    numeroClient: number;
    numero?: string;
    id?: string;
    createdAt?: string;
  },
>(d: T): T & { numero: string; id: string; createdAt: string; updatedAt: string } {
  const maintenant = new Date().toISOString();
  const numero = d.numero || buildNumero(Number(d.numeroClient) || 1, d.docType);
  return {
    ...d,
    numero,
    id: d.id || buildIdDocument(d.docType, numero),
    createdAt: d.createdAt || maintenant,
    updatedAt: maintenant,
  };
}