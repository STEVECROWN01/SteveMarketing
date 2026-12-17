import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { enregistrerFichier, lireFichier, isStorageConfigured } from "@/lib/documents/github";
import { genererXlsx } from "@/lib/xlsx/minimal";
import type { EntrepriseScraped } from "@/lib/scraping/types";
import type { ClasseurProspects, LotProspects, ProspectEnregistre, StatutProspect, ClientEnregistre } from "@/lib/prospects/types";
import { statutLibelle, migrerStatutProspect } from "@/lib/prospects/types";
import { VERDICTS_LIBELLES } from "@/lib/scraping/qualite-site";
import { lireClients, sauvegarderClients } from "@/lib/prospects/stockage-clients";

/* ------------------------------------------------------------------
 * IDENTITÉ D'UN PROSPECT pour le
 * DÉDOUBLONNAGE À L'IMPORT (demande de l'éditeur : « s'il y a des
 * résultats qui existent déjà dans l'espace de prospects, ça doit
 * le dire. Ça va importer tout ce qui n'existe pas encore (…) et
 * tout ce qui existe (…) ça va afficher (…) ces prospects qui
 * existent déjà »).
 *
 * Clé : nom NORMALISÉ (minuscules, sans accents ni ponctuation,
 * sans mentions légales parasites) + le premier identifiant
 * disponible parmi site web (domaine nu), téléphone (chiffres) et
 * email — deux fiches partageant le même nom ET le même site / le
 * même téléphone sont la MÊME entreprise.
 * ------------------------------------------------------------------ */
function normaliserNomEntreprise(nom: string): string {
  return nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(sarl|sa|sas|suarl|eurl|sas|gmbh|ltd|llc|inc|co)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function domaineNu(url?: string): string {
  if (!url) return "";
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function cleProspect(e: { nom: string; siteWeb?: string; telephone?: string; email?: string }): string {
  const nom = normaliserNomEntreprise(e.nom ?? "");
  const identifiant = domaineNu(e.siteWeb) || (e.telephone ?? "").replace(/\D/g, "") || (e.email ?? "").toLowerCase() || "";
  return `${nom}|${identifiant}`;
}

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * L'ESPACE « PROSPECTS » : les résultats de
 * scraping sélectionnés sont importés ici (un LOT par import) et
 * sauvegardés dans le dépôt GitHub privé de stockage du back-office :
 * - prospects/prospects.json — la source de vérité de l'espace ;
 * - prospects/prospects.xlsx — le classeur Excel MIS À JOUR à chaque
 * import (jamais un nouveau fichier), avec la date d'import de
 * chaque ensemble et son séparateur en gras.
 *
 * GET → { ok, lots } (les lots, du plus récent au plus ancien).
 * POST { action: "importer", prospects, intitule? } → importe un lot.
 * POST { action: "statut", id, statut } → met à jour LE STATUT DU
 * MENU DÉROULANT du prospect (« A contacter », « Intéressé », « Pas
 * intéressé », « RDV pris », « Signé », « A relancer » — volet 55 :
 * les deux colonnes à cocher sont devenues cette colonne unique).
 * POST { action: "supprimer", ids } → supprime les prospects
 * SÉLECTIONNÉS (les lots vidés disparaissent).
 * POST { action: "tout-supprimer" } → vide TOUT l'espace.
 */

const CHEMIN_JSON = "prospects/prospects.json";
const CHEMIN_XLSX = "prospects/prospects.xlsx";

/* ------------------------------------------------------------------
 * MÉMOIRE SERVEUR (l'ouverture de l'espace était TROP LENTE :
 * chaque affichage attendait l'aller-retour complet serveur → API
 * GitHub, 1 à 3 secondes mesurées). Les dernières lectures restent
 * en mémoire du processus avec un court TTL : les réouvertures de
 * l'espace, le compteur du panneau et les coches de suivi
 * repartent INSTANTANÉMENT ; chaque ÉCRITEUR rafraîchit la mémoire —
 * jamais de donnée périmée après une modification.
 * ------------------------------------------------------------------ */
let memoireLots: { donnees: LotProspects[]; instant: number } | null = null;
const TTL_MEMOIRE_MS = 25_000;

function expire(inst: number): boolean {
  return Date.now() - inst > TTL_MEMOIRE_MS;
}

/* File d'écritures : les changements de statut du menu déroulant
 * peuvent être rapides et répétés — les écritures GitHub se
 * JOUENT UNE À UNE (jamais deux commits simultanés sur le même
 * fichier : l'API Contents rejetterait la seconde avec un conflit
 * de SHA). */
let chaineEcriture: Promise<unknown> = Promise.resolve();
function enfile<T>(tache: () => Promise<T>): Promise<T> {
  const exec = chaineEcriture.then(tache, tache);
  chaineEcriture = exec.catch(() => undefined);
  return exec;
}

const STATUTS_VALIDES: StatutProspect[] = [
  "a-contacter",
  "interesse",
  "pas-interesse",
  "rdv-pris",
  "signe",
  "a-relancer",
];

/** Lit le classeur enregistré (vide si aucun) — mémoire d'abord
 * (lecture instantanée), GitHub ensuite. Au passage, chaque
 * prospect est MIGRÉ vers le statut du menu déroulant (volet 55 :
 * anciens statuts et anciennes coches « Contacté » / « Converti » →
 * « A contacter », « A relancer », « RDV pris », « Signé »…). */
async function lireClasseur(force = false): Promise<ClasseurProspects> {
  if (!force && memoireLots && !expire(memoireLots.instant)) {
    return { lots: memoireLots.donnees };
  }
  const tampon = await lireFichier(CHEMIN_JSON).catch(() => null);
  if (!tampon) return { lots: [] };
  try {
    const classeur = JSON.parse(tampon.toString("utf8")) as ClasseurProspects;
    const lots = Array.isArray(classeur.lots) ? classeur.lots : [];
    for (const lot of lots) {
      for (const p of lot.prospects) p.statut = migrerStatutProspect(p);
    }
    memoireLots = { donnees: lots, instant: Date.now() };
    return { lots };
  } catch {
    return { lots: [] };
  }
}

/** Date et heure française lisibles : « à 15:42 ». */
function dateFr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Construit le classeur Excel complet (tous les lots). */
function construireXlsx(classeur: ClasseurProspects): Buffer {
  const enTete = [
    "Entreprise",
    "Dirigeant",
    "Email",
    "Téléphone",
    "Adresse",
    "Ville",
    "Pays",
    "Site web",
    "Qualité du site",
    /* nouvelles colonnes : priorité de prospection
       (score composite GoHighLevel) et réseaux sociaux. */
    "Priorité",
    "Réseaux sociaux",
    "Niche",
    /* LE STATUT DU MENU DÉROULANT (volet 55) : « A contacter »,
       « Intéressé », « Pas intéressé », « RDV pris », « Signé »,
       « A relancer » — les anciennes colonnes à cocher ont
       disparu avec les coches du tableau. */
    "Statut",
    "Horaires",
    "Employés",
    "Ancienneté",
    "Importé le",
  ];
  const lignes: (string | number | { v: string | number; gras?: boolean; fond?: boolean })[][] = [enTete];
  /* Du lot le plus RÉCENT au plus ancien : le classeur s'ouvre sur
   * les dernières données importées, chaque lot commence par sa
   * ligne-séparatrice en gras (la fin de l'ensemble précédent). */
  for (const lot of [...classeur.lots].sort((a, b) => b.importeLe.localeCompare(a.importeLe))) {
    lignes.push([
      {
        v: `IMPORT DU ${dateFr(lot.importeLe)} — ${lot.prospects.length} prospect${lot.prospects.length > 1 ? "s" : ""}${lot.intitule ? ` — ${lot.intitule}` : ""}`,
        gras: true,
      },
    ]);
    for (const p of lot.prospects) {
      lignes.push([
        p.nom,
        p.dirigeant ?? "Non trouvé",
        p.email ?? "Non trouvé",
        p.telephone ?? "Non trouvé",
        p.adresse ?? p.localisation ?? "",
        p.localisation ?? "",
        p.pays ?? "",
        p.siteWeb ?? "Sans site web",
        /* le diagnostic du site au moment du scraping :
           score, verdict, plateforme et année. */
        p.qualiteSite
          ? `${p.qualiteSite.score}/100 — ${VERDICTS_LIBELLES[p.qualiteSite.verdict].replace(/^Site /, "")}${p.qualiteSite.plateforme ? ` (${p.qualiteSite.plateforme}` : ""}${p.qualiteSite.anneeMiseAJour ? `, ${p.qualiteSite.anneeMiseAJour}` : ""}${p.qualiteSite.plateforme ? ")" : ""}`
          : p.siteWeb
            ? "Diagnostic indisponible"
            : "Sans site web",
        /* priorité (score composite) + réseaux sociaux. */
        typeof p.scoreProspect === "number" ? `${p.scoreProspect}/100` : "",
        p.reseauxSociaux
          ? Object.entries(p.reseauxSociaux)
              .map(([r]) => r.charAt(0).toUpperCase() + r.slice(1))
              .join(", ")
          : "",
        p.niche ?? "",
        statutLibelle(p.statut),
        p.horaires ?? "",
        p.employes ?? "Non trouvé",
        p.anciennete ?? "Non trouvé",
        dateFr(p.importeLe),
      ]);
    }
  }
  return genererXlsx([
    {
      nom: "Prospects",
      lignes,
      largeurs: [28, 22, 28, 18, 34, 18, 14, 30, 30, 12, 26, 24, 16, 28, 12, 16, 18],
    },
  ]);
}

/** Sauvegarde le classeur : le JSON (source de vérité) et le XLSX,
 * les deux mis à jour — jamais un nouveau fichier. Les DEUX écritures
 * partent EN PARALLÈLE (fichiers distincts : aucun conflit de SHA) —
 * la sauvegarde d'une coche de suivi dure deux fois moins longtemps.
 * La mémoire serveur est rafraîchie immédiatement. */
async function sauvegarderClasseur(classeur: ClasseurProspects): Promise<void> {
  const nb = classeur.lots.reduce((s, l) => s + l.prospects.length, 0);
  memoireLots = { donnees: classeur.lots, instant: Date.now() };
  await Promise.all([
    enregistrerFichier(
      CHEMIN_JSON,
      Buffer.from(JSON.stringify(classeur, null, 2), "utf8").toString("base64"),
      `prospects : mise à jour (${nb} prospects, ${classeur.lots.length} lots)`,
    ),
    enregistrerFichier(
      CHEMIN_XLSX,
      construireXlsx(classeur).toString("base64"),
      `prospects : classeur Excel mis à jour (${nb} prospects)`,
    ),
  ]);
}

/** Construit le prospect enregistré : toutes les données scrapées
 * (le MESSAGE EMAIL, lui, est proposé au niveau de l'AUDIT du site
 * du prospect — plus dans le tableau). L'ÉTOILE « épinglé » et la
 * NOTE PERSONNELLE éventuelles survivent à l'import. */
function versProspectEnregistre(e: EntrepriseScraped, importeLe: string, id: string): ProspectEnregistre {
  const enrichi = e as EntrepriseScraped & { epingle?: boolean; note?: string };
  return {
    id,
    nom: e.nom,
    niche: e.niche,
    nicheProspection: e.nicheProspection,
    dirigeant: e.dirigeant,
    email: e.email,
    telephone: e.telephone,
    adresse: e.adresse ?? e.localisation,
    localisation: e.localisation,
    pays: e.pays,
    siteWeb: e.siteWeb,
    horaires: e.horaires,
    anciennete: e.anciennete,
    employes: e.employes,
    bio: e.bio,
    /* le diagnostic du site suit le prospect.
     * réseaux sociaux + score prospect aussi.
     * le marqueur « site muet » (site cassé) aussi. */
    qualiteSite: e.qualiteSite,
    siteMuet: e.siteMuet,
    reseauxSociaux: e.reseauxSociaux,
    scoreProspect: e.scoreProspect,
    /* étoile « épinglé » (posée depuis le rapport du prospect ou la
     * ligne du tableau) et note personnelle de l'éditeur. */
    epingle: enrichi.epingle ? true : undefined,
    note:
      typeof enrichi.note === "string" && enrichi.note.trim()
        ? enrichi.note.trim().slice(0, 2000)
        : undefined,
    statut: "a-contacter",
    source: e.source,
    urlSource: e.urlSource,
    importeLe,
  };
}

export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Le stockage du back-office n'est pas encore configuré — activez-le pour enregistrer les prospects (jeton GitHub du stockage)." },
      { status: 503 },
    );
  }
  try {
    /* COMPTE SEUL (compteur du panneau vertical) : réponse
     * ultra-légère servie depuis la mémoire serveur quand elle
     * est fraîche — l'ouverture de session ne ralentit pas. */
    if (new URL(req.url).searchParams.get("compte") === "1") {
      const classeur = await lireClasseur();
      const total = classeur.lots.reduce((s, l) => s + l.prospects.length, 0);
      return NextResponse.json({ ok: true, total });
    }
    const classeur = await lireClasseur();
    const lots = [...classeur.lots].sort((a, b) => b.importeLe.localeCompare(a.importeLe));
    return NextResponse.json({ ok: true, lots });
  } catch (e) {
    console.error("[admin/prospects] Liste impossible :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Lecture impossible." },
      { status: 502 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json({ ok: false, error: "Stockage des prospects non configuré (voir DEPLOIEMENT.md)." }, { status: 503 });
  }
  const body = await req.json().catch(() => null);
  const action = typeof body?.action === "string" ? body.action : "";

  try {
    /* --- AJOUT MANUEL d'un prospect (formulaire de l'espace) : il
     * rejoint le lot « Ajout manuel » (créé s'il n'existe pas encore,
     * toujours en tête) — la date et l'heure de l'ajout sont
     * reconnues par l'espace. */
    if (action === "ajouter") {
      const p = body?.prospect as Partial<ProspectEnregistre> | undefined;
      const nom = typeof p?.nom === "string" ? p.nom.trim().slice(0, 160) : "";
      if (!nom) {
        return NextResponse.json({ ok: false, error: "Le nom de l'entreprise est obligatoire." }, { status: 422 });
      }
      const maintenant = new Date().toISOString();
      const classeur = await lireClasseur(true);
      let lot = classeur.lots.find((l) => l.intitule === "Ajout manuel");
      if (!lot) {
        lot = {
          id: `lot-manuel`,
          importeLe: maintenant,
          intitule: "Ajout manuel",
          prospects: [],
        };
        classeur.lots.push(lot);
      } else {
        /* VOLET 84 — le lot « Ajout manuel » VIT AVEC SES AJOUTS
         * (demande de l'éditeur : « peu importe ce que je fais, ce
         * que je viens d'ajouter n'est pas en haut ») : créé une
         * seule fois à sa première utilisation, sa date restait
         * FIGÉE à ce premier jour — le prospect tout frais
         * rejoignait un lot daté d'un ancien jour, qui restait en
         * milieu de tableau même avec le tri « plus récents
         * d'abord ». Chaque ajout RAFRAÎCHIT la date du lot : son
         * entête porte le dernier ajout, et le tri chronologique
         * des lots le ramène NATURELLEMENT EN TÊTE. */
        lot.importeLe = maintenant;
      }
      const prospect: ProspectEnregistre = {
        id: `manuel-${maintenant.replace(/[-:TZ.]/g, "").slice(0, 14)}-${Math.random().toString(36).slice(2, 6)}`,
        nom,
        niche: typeof p?.niche === "string" ? p.niche.trim().slice(0, 160) : "",
        nicheProspection: typeof p?.nicheProspection === "string" ? p.nicheProspection : undefined,
        dirigeant: typeof p?.dirigeant === "string" ? p.dirigeant.trim() || undefined : undefined,
        email: typeof p?.email === "string" ? p.email.trim() || undefined : undefined,
        telephone: typeof p?.telephone === "string" ? p.telephone.trim() || undefined : undefined,
        adresse: typeof p?.adresse === "string" ? p.adresse.trim() || undefined : undefined,
        localisation: typeof p?.localisation === "string" ? p.localisation.trim() || undefined : undefined,
        pays: typeof p?.pays === "string" ? p.pays.trim() || undefined : undefined,
        siteWeb: typeof p?.siteWeb === "string" ? p.siteWeb.trim() || undefined : undefined,
        bio: typeof p?.bio === "string" ? p.bio.trim() || undefined : undefined,
        statut: "a-contacter",
        source: "manuel",
        note: typeof p?.note === "string" && p.note.trim() ? p.note.trim().slice(0, 2000) : undefined,
        epingle: p?.epingle ? true : undefined,
        importeLe: maintenant,
      };
      lot.prospects.unshift(prospect);
      await sauvegarderClasseur(classeur);
      return NextResponse.json({
        ok: true,
        prospect,
        total: classeur.lots.reduce((s, l) => s + l.prospects.length, 0),
      });
    }

    /* --- ÉTOILE « ÉPINGLÉ » : pose ou retire l'étoile du prospect
     * (depuis la ligne du tableau ou l'entête de son rapport). */
    if (action === "epingle") {
      const id = typeof body?.id === "string" ? body.id : "";
      const valeur = Boolean(body?.valeur);
      if (!id) {
        return NextResponse.json({ ok: false, error: "Prospect introuvable." }, { status: 422 });
      }
      await enfile(async () => {
        const classeur = await lireClasseur(true);
        let trouve = false;
        for (const lot of classeur.lots) {
          const p = lot.prospects.find((x) => x.id === id);
          if (p) {
            p.epingle = valeur ? true : undefined;
            trouve = true;
            break;
          }
        }
        if (!trouve) throw new Error("Prospect introuvable.");
        await sauvegarderClasseur(classeur);
      });
      return NextResponse.json({ ok: true });
    }

    /* --- MISE À JOUR DU PROSPECT (le bouton « Éditer » du rapport :
     * TOUTES les zones deviennent modifiables — dirigeant, email,
     * téléphone, adresse, ville, pays, site web, horaires,
     * ancienneté, employés, ce qu'ils font, note Google, nombre
     * d'avis — et la NOTE PERSONNELLE. L'enregistrement garde le
     * rapport ouvert, les zones modifiées s'y affichent à jour. */
    if (action === "maj") {
      const id = typeof body?.id === "string" ? body.id : "";
      const p = (body?.prospect ?? {}) as Record<string, unknown>;
      if (!id) {
        return NextResponse.json({ ok: false, error: "Prospect introuvable." }, { status: 422 });
      }
      await enfile(async () => {
        const classeur = await lireClasseur(true);
        let cible: ProspectEnregistre | undefined;
        for (const lot of classeur.lots) {
          cible = lot.prospects.find((x) => x.id === id);
          if (cible) break;
        }
        if (!cible) throw new Error("Prospect introuvable.");
        const texte = (v: unknown, max: number): string | undefined =>
          typeof v === "string" ? (v.trim().slice(0, max) || undefined) : undefined;
        if (typeof p.nom === "string") cible.nom = p.nom.trim().slice(0, 160) || cible.nom;
        if (typeof p.niche === "string") cible.niche = texte(p.niche, 160) ?? "";
        if (typeof p.dirigeant === "string") cible.dirigeant = texte(p.dirigeant, 160);
        if (typeof p.email === "string") cible.email = texte(p.email, 160);
        if (typeof p.telephone === "string") cible.telephone = texte(p.telephone, 60);
        if (typeof p.adresse === "string") cible.adresse = texte(p.adresse, 300);
        if (typeof p.localisation === "string") cible.localisation = texte(p.localisation, 160);
        if (typeof p.pays === "string") cible.pays = texte(p.pays, 120);
        if (typeof p.siteWeb === "string") cible.siteWeb = texte(p.siteWeb, 300);
        if (typeof p.horaires === "string") cible.horaires = texte(p.horaires, 300);
        if (typeof p.anciennete === "string") cible.anciennete = texte(p.anciennete, 120);
        if (typeof p.employes === "string") cible.employes = texte(p.employes, 120);
        if (typeof p.bio === "string") cible.bio = texte(p.bio, 2000);
        if (typeof p.note === "string") cible.note = texte(p.note, 2000);
        if (p.noteGoogle !== undefined) {
          const n = Number(p.noteGoogle);
          cible.noteGoogle = Number.isFinite(n) && n >= 0 && n <= 5 ? Math.round(n * 10) / 10 : undefined;
        }
        if (p.avisGoogle !== undefined) {
          const n = Number(p.avisGoogle);
          cible.avisGoogle = Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
        }
        await sauvegarderClasseur(classeur);
      });
      return NextResponse.json({ ok: true });
    }

    /* --- NOTE PERSONNELLE : les défauts constatés en visitant le
     * site du prospect (lagunes, failles, détails à corriger) —
     * relue au moment de le contacter. Vide : la note disparaît. */
    if (action === "note") {
      const id = typeof body?.id === "string" ? body.id : "";
      const note = typeof body?.note === "string" ? body.note.trim().slice(0, 2000) : "";
      if (!id) {
        return NextResponse.json({ ok: false, error: "Prospect introuvable." }, { status: 422 });
      }
      await enfile(async () => {
        const classeur = await lireClasseur(true);
        let trouve = false;
        for (const lot of classeur.lots) {
          const p = lot.prospects.find((x) => x.id === id);
          if (p) {
            p.note = note ? note : undefined;
            trouve = true;
            break;
          }
        }
        if (!trouve) throw new Error("Prospect introuvable.");
        await sauvegarderClasseur(classeur);
      });
      return NextResponse.json({ ok: true });
    }

    /* --- Import d'un lot de prospects sélectionnés ---
     * DÉDOUBLONNAGE : ce qui EXISTE DÉJÀ n'est pas
     * réimporté ; la réponse distingue les NOUVEAUX (importés) des
     * DOUBLONS (déjà présents, listés pour l'affichage). */
    if (action === "importer") {
      const brutes = Array.isArray(body?.prospects) ? (body.prospects as EntrepriseScraped[]) : [];
      const valides = brutes.filter((e) => e && typeof e.nom === "string" && e.nom.trim());
      if (valides.length === 0) {
        return NextResponse.json({ ok: false, error: "Aucun prospect sélectionné." }, { status: 422 });
      }
      const classeur = await lireClasseur();
      /* Clés de tout ce qui existe déjà (tous lots confondus). */
      const existantes = new Set<string>();
      for (const lot of classeur.lots) {
        for (const p of lot.prospects) existantes.add(cleProspect(p));
      }
      const nouveaux: EntrepriseScraped[] = [];
      const doublons: { nom: string; localisation?: string; siteWeb?: string }[] = [];
      const vues = new Set<string>();
      for (const e of valides) {
        const cle = cleProspect({ ...e, nom: e.nom.trim() });
        if (existantes.has(cle) || vues.has(cle)) {
          doublons.push({
            nom: e.nom.trim(),
            localisation: e.localisation ?? e.pays,
            siteWeb: e.siteWeb,
          });
          continue;
        }
        vues.add(cle);
        nouveaux.push({ ...e, nom: e.nom.trim() });
      }
      const maintenant = new Date().toISOString();
      const identifiant = `lot-${maintenant.replace(/[-:TZ.]/g, "").slice(0, 14)}`;
      const intitule = typeof body?.intitule === "string" ? body.intitule.trim().slice(0, 120) : "";
      const lot: LotProspects = {
        id: identifiant,
        importeLe: maintenant,
        intitule,
        prospects: nouveaux.map((e, i) =>
          versProspectEnregistre(e, maintenant, `${identifiant}-${String(i + 1).padStart(3, "0")}`),
        ),
      };
      if (lot.prospects.length > 0) classeur.lots.push(lot);
      if (lot.prospects.length > 0) await sauvegarderClasseur(classeur);
      return NextResponse.json({
        ok: true,
        lot,
        total: classeur.lots.reduce((s, l) => s + l.prospects.length, 0),
        /* chiffres du dédoublonnage pour le toast et la
         * liste des doublons pour le panneau. */
        importes: lot.prospects.length,
        ignorers: doublons.length,
        doublons,
      });
    }

    /* --- Mise à jour du suivi d'un prospect --- */
    if (action === "statut") {
      const id = typeof body?.id === "string" ? body.id : "";
      const statut = typeof body?.statut === "string" ? (body.statut as StatutProspect) : "" as StatutProspect;
      if (!id || !STATUTS_VALIDES.includes(statut)) {
        return NextResponse.json({ ok: false, error: "Statut inconnu." }, { status: 422 });
      }
      await enfile(async () => {
        const classeur = await lireClasseur(true);
        let trouve = false;
        for (const lot of classeur.lots) {
          const p = lot.prospects.find((x) => x.id === id);
          if (p) {
            p.statut = statut;
            trouve = true;
            break;
          }
        }
        if (!trouve) throw new Error("Prospect introuvable.");
        await sauvegarderClasseur(classeur);
      });
      return NextResponse.json({ ok: true });
    }

    /* --- SIGNATURE : le prospect DEVIENT CLIENT — choisi dans le
     * rapport OU automatiquement 2 secondes après le choix de
     * « Signé » dans le menu déroulant du tableau (volet 55) ; le
     * prospect est marqué signé, retiré de l'espace Prospects et
     * TRANSFÉRÉ vers l'espace Clients (avec tout son historique). */
    if (action === "signer") {
      const id = typeof body?.id === "string" ? body.id : "";
      const devisNumero = typeof body?.devisNumero === "string" ? body.devisNumero.trim() : "";
      if (!id) {
        return NextResponse.json({ ok: false, error: "Prospect introuvable." }, { status: 422 });
      }
      const resultat = await enfile(async () => {
        const classeur = await lireClasseur(true);
        let prospect: ProspectEnregistre | undefined;
        for (const lot of classeur.lots) {
          prospect = lot.prospects.find((x) => x.id === id);
          if (prospect) break;
        }
        if (!prospect) throw new Error("Prospect introuvable.");
        prospect.signe = true;
        prospect.devisLie = devisNumero || undefined;
        prospect.signeLe = new Date().toISOString();
        prospect.statut = "signe";
        /* le prospect SIGNÉ disparaît de l'espace Prospects… */
        for (const lot of classeur.lots) {
          lot.prospects = lot.prospects.filter((x) => x.id !== id);
        }
        classeur.lots = classeur.lots.filter((l) => l.prospects.length > 0);
        /* …et renaît dans l'espace Clients, avec tout son
         * historique (diagnostic du site, dirigeant, contacts…). */
        const clients = await lireClients(true);
        const client: ClientEnregistre = {
          id: `client-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          creeLe: prospect.signeLe,
          origine: "prospect",
          prospect,
          nom: prospect.dirigeant || prospect.nom,
          entreprise: prospect.nom,
          adresse: prospect.adresse,
          ville: prospect.localisation,
          pays: prospect.pays,
          telephone: prospect.telephone,
          email: prospect.email,
          activite: prospect.niche || prospect.bio,
          source: prospect.source ? `Prospection scraping ${prospect.source}` : "Prospection",
          siteWeb: prospect.siteWeb,
          devisNumero: devisNumero || undefined,
          statut: "nouveau",
        };
        clients.unshift(client);
        await sauvegarderClients(clients);
        await sauvegarderClasseur(classeur);
        return { client, restants: classeur.lots.reduce((s, l) => s + l.prospects.length, 0) };
      });
      return NextResponse.json({
        ok: true,
        client: resultat.client,
        restants: resultat.restants,
      });
    }

    /* --- VOLET 58 — ANNULER LE TRANSFERT (le bouton du toast) : le
       client REVIENT dans l'espace Prospects, comme avant la
       signature. Seul un client TRANSFÉRÉ DEPUIS UN PROSPECT peut
       revenir (son prospect d'origine est conservé en entier) ; il
       retrouve son lot d'origine (reconstitué s'il a disparu), son
       statut redevient « A contacter » et les marques de signature
       sont effacées. --- */
    if (action === "annuler-transfert") {
      const idClient = typeof body?.id === "string" ? body.id.trim() : "";
      if (!idClient) {
        return NextResponse.json({ ok: false, error: "Client introuvable." }, { status: 422 });
      }
      const resultat = await enfile(async () => {
        const clients = await lireClients(true);
        const client = clients.find((x) => x.id === idClient);
        if (!client) throw new Error("Client introuvable.");
        if (client.origine !== "prospect" || !client.prospect) {
          throw new Error("Ce client n'a pas été transféré depuis un prospect.");
        }
        /* le prospect d'origine, NETTOYÉ des marques de signature :
         * il redevient un prospect « A contacter » comme avant. */
        const prospect = { ...client.prospect } as ProspectEnregistre;
        prospect.statut = "a-contacter";
        prospect.signe = undefined;
        prospect.signeLe = undefined;
        prospect.devisLie = undefined;
        /* son lot d'origine : l'identifiant du prospect porte celui
         * du lot (« lot-XXXX-NN ») ; s'il a disparu (vidé puis
         * retiré), un lot de retour le reçoit. */
        const lotOrigine = prospect.id.replace(/-[^-]+$/, "");
        const classeur = await lireClasseur(true);
        let lot = classeur.lots.find((l) => l.id === lotOrigine);
        if (!lot) {
          lot = {
            id: lotOrigine,
            importeLe: new Date().toISOString(),
            intitule: "Retour depuis l'espace Clients",
            prospects: [],
          };
          classeur.lots.unshift(lot);
        }
        /* jamais de doublon : si le prospect y figure déjà (par
         * identifiant), on ne le réajoute pas. */
        if (!lot.prospects.some((x) => x.id === prospect.id)) {
          lot.prospects.push(prospect);
        }
        await sauvegarderClasseur(classeur);
        /* le client quitte l'espace Clients. */
        await sauvegarderClients(clients.filter((x) => x.id !== idClient));
        return { nom: client.entreprise ?? client.nom };
      });
      return NextResponse.json({ ok: true, nom: resultat.nom });
    }

    /* --- SUPPRESSION DES PROSPECTS SÉLECTIONNÉS --- */
    if (action === "supprimer") {
      const ids = Array.isArray(body?.ids)
        ? (body.ids as unknown[]).filter((x): x is string => typeof x === "string" && x.length > 0)
        : [];
      if (ids.length === 0) {
        return NextResponse.json({ ok: false, error: "Aucun prospect sélectionné." }, { status: 422 });
      }
      const classeur = await lireClasseur();
      const aSupprimer = new Set(ids);
      let supprimes = 0;
      for (const lot of classeur.lots) {
        const avant = lot.prospects.length;
        lot.prospects = lot.prospects.filter((p) => !aSupprimer.has(p.id));
        supprimes += avant - lot.prospects.length;
      }
      /* Les lots vidés disparaissent. */
      classeur.lots = classeur.lots.filter((l) => l.prospects.length > 0);
      if (supprimes === 0) {
        return NextResponse.json({ ok: false, error: "Prospects introuvables." }, { status: 404 });
      }
      await sauvegarderClasseur(classeur);
      return NextResponse.json({ ok: true, supprimes, restants: classeur.lots.reduce((s, l) => s + l.prospects.length, 0) });
    }

    /* --- TOUT SUPPRIMER (vider l'espace) --- */
    if (action === "tout-supprimer") {
      const classeur = await lireClasseur();
      const supprimes = classeur.lots.reduce((s, l) => s + l.prospects.length, 0);
      classeur.lots = [];
      await sauvegarderClasseur(classeur);
      return NextResponse.json({ ok: true, supprimes, restants: 0 });
    }

    return NextResponse.json({ ok: false, error: "Action inconnue." }, { status: 422 });
  } catch (e) {
    console.error("[admin/prospects] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}