import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { enregistrerFichier, lireFichier, isStorageConfigured } from "@/lib/documents/github";
import { genererXlsx } from "@/lib/xlsx/minimal";
import type { EntrepriseScraped } from "@/lib/scraping/types";
import type { ClasseurProspects, ClientEnregistre, LotProspects, ProspectEnregistre, StatutProspect } from "@/lib/prospects/types";
import { statutLibelle } from "@/lib/prospects/types";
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
 * POST { action: "statut", id, statut } → met à jour le suivi d'un
 * prospect (contacté, RDV accepté, RDV tenu, converti…).
 * POST { action: "supprimer", ids } → supprime les prospects
 * SÉLECTIONNÉS (les lots vidés disparaissent) —.
 * POST { action: "tout-supprimer" } → vide TOUT l'espace —.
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

/* File d'écritures : les coches de suivi (Contacté / Converti)
 * peuvent être rapides et répétées — les écritures GitHub se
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
  "non-contacte",
  "contacte",
  "rdv-accepte",
  "rdv-tenu",
  "converti",
  "perdu",
];

/** Lit le classeur enregistré (vide si aucun) — mémoire d'abord
 * (lecture instantanée), GitHub ensuite.
 *
 * ROBUSTESSE : une ERREUR de lecture GitHub (5xx, réseau…) est
 * PROPAGÉE — jamais avalée. Auparavant tout échec se lisait comme
 * « aucun fichier » : la coche de suivi répondait alors « Prospect
 * introuvable » (le message « Enregistrement impossible » vu par
 * l'éditeur) et, pire, un IMPORT aurait pu réécrire le classeur
 * SANS les prospects existants. Seuls le 404 (fichier jamais créé)
 * et le JSON illisible donnent un classeur vide. */
async function lireClasseur(force = false): Promise<ClasseurProspects> {
  if (!force && memoireLots && !expire(memoireLots.instant)) {
    return { lots: memoireLots.donnees };
  }
  const tampon = await lireFichier(CHEMIN_JSON);
  if (!tampon) return { lots: [] };
  try {
    const classeur = JSON.parse(tampon.toString("utf8")) as ClasseurProspects;
    const lots = Array.isArray(classeur.lots) ? classeur.lots : [];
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
    "Statut",
    "Horaires",
    "Employés",
    "Ancienneté",
    /* suivi commercial en colonnes : coches Contacté /
       Converti + l'étoile « épinglé » (favori). La colonne Signé a
       disparu avec la colonne du tableau : un prospect signé QUITTE
       l'espace pour devenir client — la colonne restait vide. */
    "Contacté",
    "Converti",
    "Épinglé",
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
        p.contacte ? "Oui" : "",
        p.converti ? "Oui" : "",
        p.epingle ? "Oui" : "",
        dateFr(p.importeLe),
      ]);
    }
  }
  return genererXlsx([
    {
      nom: "Prospects",
      lignes,
      largeurs: [28, 22, 28, 18, 34, 18, 14, 30, 30, 12, 26, 24, 16, 28, 12, 16, 18, 11, 11, 11, 18],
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
 * du prospect — plus dans le tableau). */
function versProspectEnregistre(e: EntrepriseScraped, importeLe: string, id: string): ProspectEnregistre {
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
    /* note + avis Google et lien Google Maps : la
     * réputation et la localisation suivent le prospect. */
    noteGoogle: e.noteGoogle,
    avisGoogle: e.avisGoogle,
    lienLocalisation: e.lienLocalisation,
    siteProtege: e.siteProtege,
    /* le diagnostic du site suit le prospect.
     * réseaux sociaux + score prospect aussi.
     * le marqueur « site muet » (site cassé) aussi. */
    qualiteSite: e.qualiteSite,
    siteMuet: e.siteMuet,
    reseauxSociaux: e.reseauxSociaux,
    scoreProspect: e.scoreProspect,
    statut: "non-contacte",
    source: e.source,
    urlSource: e.urlSource,
    /* l'étoile « épinglé pour moi » posée dans les résultats de
     * scraping SURVIT À L'IMPORT (demande de l'éditeur). */
    epingle: e.epingle || undefined,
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
      const classeur = await lireClasseur();
      let trouve = false;
      for (const lot of classeur.lots) {
        const p = lot.prospects.find((x) => x.id === id);
        if (p) {
          p.statut = statut;
          trouve = true;
          break;
        }
      }
      if (!trouve) {
        return NextResponse.json({ ok: false, error: "Prospect introuvable." }, { status: 404 });
      }
      await sauvegarderClasseur(classeur);
      return NextResponse.json({ ok: true });
    }

    /* --- SUIVI EN COLONNES : coche « Contacté » ou « Converti »
     * d'un prospect — chaque coche est AUTO-ENREGISTRÉE dans
     * l'espace ET dans le classeur Excel GitHub (demande de
     * l'éditeur). L'écriture est mise en FILE pour ne jamais
     * croiser deux commits GitHub sur le même fichier.
     *
     * ROBUSTESSE (correctif « Enregistrement impossible ») : si la
     * relecture GitHub ne trouve pas le prospect — micro-panne 404
     * intermittente de l'API Contents — on REJOUE la lecture une
     * seconde fois après une courte pause AVANT de déclarer l'échec
     * (un prospect affiché dans le tableau EXISTE : un « introuvable
     * » traduit une lecture ratée, pas une disparition). */
    if (action === "suivi") {
      const id = typeof body?.id === "string" ? body.id : "";
      const champ = body?.champ === "contacte" || body?.champ === "converti" ? body.champ : "";
      const valeur = Boolean(body?.valeur);
      if (!id || !champ) {
        return NextResponse.json({ ok: false, error: "Suivi inconnu." }, { status: 422 });
      }
      await enfile(async () => {
        for (let essai = 0; essai < 2; essai++) {
          const classeur = await lireClasseur(true);
          let trouve = false;
          for (const lot of classeur.lots) {
            const p = lot.prospects.find((x) => x.id === id);
            if (p) {
              if (champ === "contacte") {
                p.contacte = valeur;
                if (valeur) p.statut = "contacte";
              } else {
                p.converti = valeur;
                if (valeur) p.statut = "converti";
              }
              trouve = true;
              break;
            }
          }
          if (trouve) {
            await sauvegarderClasseur(classeur);
            return;
          }
          if (essai === 0) {
            await new Promise((r) => setTimeout(r, 800));
            continue;
          }
          throw new Error("Prospect introuvable.");
        }
      });
      return NextResponse.json({ ok: true });
    }

    /* --- ÉTOILE « ÉPINGLÉ POUR MOI » : bascule du favori d'un
     * prospect (déposée depuis l'espace Prospects — celle des
     * résultats de scraping voyage avec l'import). Même file
     * d'écriture que le suivi. */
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
            p.epingle = valeur || undefined;
            trouve = true;
            break;
          }
        }
        if (!trouve) throw new Error("Prospect introuvable.");
        await sauvegarderClasseur(classeur);
      });
      return NextResponse.json({ ok: true });
    }

    /* --- AJOUT MANUEL D'UN PROSPECT (demande de l'éditeur : « il
     * doit avoir un bouton ajouter un prospect pour que nous
     * soyons capables d'ajouter un prospect manuellement ») : le
     * formulaire complet de l'espace (entreprise, dirigeant,
     * email, téléphone, adresse, ville, pays, site web…) crée un
     * LOT D'AJOUT d'un prospect — la DATE ET L'HEURE d'ajout sont
     * reconnues par le système (l'horodatage du lot). */
    if (action === "ajouter") {
      const p = body?.prospect ?? body;
      const nom = typeof p?.nom === "string" ? p.nom.trim().slice(0, 160) : "";
      if (!nom) {
        return NextResponse.json({ ok: false, error: "Le nom de l'entreprise est indispensable." }, { status: 422 });
      }
      const texte = (v: unknown, max = 300): string | undefined =>
        typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;
      const siteWeb = texte(p.siteWeb);
      const maintenant = new Date().toISOString();
      const identifiant = `lot-${maintenant.replace(/[-:TZ.]/g, "").slice(0, 14)}`;
      const prospect: ProspectEnregistre = {
        id: `${identifiant}-001`,
        nom,
        niche: texte(p.niche, 160) ?? "",
        dirigeant: texte(p.dirigeant),
        email: texte(p.email, 200),
        telephone: texte(p.telephone, 60),
        adresse: texte(p.adresse),
        localisation: texte(p.localisation, 120),
        pays: texte(p.pays, 80),
        siteWeb: siteWeb && !/^https?:\/\//i.test(siteWeb) ? `https://${siteWeb}` : siteWeb,
        statut: "non-contacte",
        source: "manuel",
        epingle: Boolean(p.epingle) || undefined,
        importeLe: maintenant,
      };
      const classeur = await lireClasseur(true);
      /* le prospect rejoint un LOT « Ajout manuel » : la ligne
       * d'en-tête du lot porte la date et l'heure d'ajout. */
      classeur.lots.push({
        id: identifiant,
        importeLe: maintenant,
        intitule: "Ajout manuel",
        prospects: [prospect],
      });
      await sauvegarderClasseur(classeur);
      return NextResponse.json({
        ok: true,
        prospect,
        total: classeur.lots.reduce((s, l) => s + l.prospects.length, 0),
      });
    }

    /* --- SIGNATURE : le prospect DEVIENT CLIENT — la modale a
     * demandé le DEVIS correspondant ; le prospect est marqué
     * signé, retiré de l'espace Prospects et TRANSFÉRÉ vers
     * l'espace Clients (avec tout son historique). */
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
        prospect.converti = true;
        prospect.contacte = prospect.contacte ?? true;
        prospect.devisLie = devisNumero || undefined;
        prospect.signeLe = new Date().toISOString();
        prospect.statut = "converti";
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
          ville: prospect.localisation,
          pays: prospect.pays,
          telephone: prospect.telephone,
          email: prospect.email,
          activite: prospect.niche || prospect.bio,
          source:
            prospect.source === "manuel"
              ? "Ajout manuel"
              : prospect.source
                ? `Prospection scraping ${prospect.source}`
                : "Prospection",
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