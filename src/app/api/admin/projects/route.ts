import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import {
  listerProjetsAdmin,
  enregistrerProjet,
  supprimerProjet,
  lireProjet,
  isStorageConfigured,
  lireSupprimesSite,
  ajouterSupprimesSite,
  lireHero,
  enregistrerHero,
} from "@/lib/portfolio/stockage";
import { manquesPublication, slugifier, TAILLE_IMAGE_MAX, type ProjetAdmin } from "@/lib/portfolio/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * API ADMIN DU PORTFOLIO — protégée par le
 * cookie de session de l'espace administrateur.
 *
 * GET → tous les projets (brouillons compris) ;
 * POST { projet, statut } → crée OU met à jour (id présent =
 * mise à jour) avec statut « brouillon »
 * ou « publie » (demande de l'éditeur :
 * « enregistrer comme brouillon ou
 * enregistrer et publier directement ») ;
 * DELETE { id } → supprime le projet.
 *
 * La PUBLICATION vérifie les champs obligatoires (nom, catégorie,
 * description, CTA, URL, capture d'ordinateur) ; le brouillon
 * accepte un contenu partiel.
 */

/* ------------------------------------------------------------------
 * MÉMOIRE SERVEUR (l'ouverture de l'espace Portfolio était TROP
 * LENTE : la liste des projets coûte UN aller-retour GitHub PAR
 * fichier JSON). Les dernières lectures restent en mémoire du
 * processus avec un court TTL : les réouvertures de l'espace et
 * le compteur du panneau repartent INSTANTANÉMENT ; chaque
 * ÉCRITURE (publication, suppression…) rafraîchit la mémoire —
 * jamais de donnée périmée après une action.
 * ------------------------------------------------------------------ */
let memoireProjets: { projets: ProjetAdmin[]; siteSupprimes: string[]; instant: number } | null = null;
const TTL_MEMOIRE_MS = 25_000;

/* mémoire du réglage des MOCKUPS ÉPINGLÉS DU HERO (lue avec la
 * liste, rafraîchie après chaque écriture). */
let memoireHero: { desktop: string | null; mobile: string | null } | null = null;

function memoireExpiree(): boolean {
  return !memoireProjets || Date.now() - memoireProjets.instant > TTL_MEMOIRE_MS;
}

/** Rafraîchit la mémoire serveur après une écriture réussie. */
function rafraichirMemoire(apres: "ecriture" | "suppression", projet?: ProjetAdmin, idSupprime?: string): void {
  if (!memoireProjets) return;
  if (apres === "ecriture" && projet) {
    memoireProjets = {
      projets: [projet, ...memoireProjets.projets.filter((p) => p.id !== projet.id)].sort((a, b) =>
        (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""),
      ),
      siteSupprimes: memoireProjets.siteSupprimes,
      instant: Date.now(),
    };
  } else if (apres === "suppression" && idSupprime) {
    memoireProjets = {
      projets: memoireProjets.projets.filter((p) => p.id !== idSupprime),
      siteSupprimes: memoireProjets.siteSupprimes.includes(idSupprime)
        ? memoireProjets.siteSupprimes
        : [...memoireProjets.siteSupprimes, idSupprime],
      instant: Date.now(),
    };
  }
}

export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json({
      ok: true,
      projets: [],
      hero: null,
      stockageConfigure: false,
      erreur: "Stockage GitHub non configuré (GITHUB_DOCS_TOKEN) — voir DEPLOIEMENT.md.",
    });
  }
  try {
    /* mémoire d'abord : réponse INSTANTANÉE tant qu'elle est
     * fraîche (l'ouverture de l'espace n'attend plus la file des
     * lectures GitHub, une par fichier). */
    if (!memoireExpiree()) {
      return NextResponse.json({
        ok: true,
        projets: memoireProjets!.projets,
        siteSupprimes: memoireProjets!.siteSupprimes,
        hero: memoireHero,
        stockageConfigure: true,
      });
    }
    /* `siteSupprimes` : identifiants des projets STATIQUES
     * supprimés définitivement (l'espace admin ne les affiche plus).
     * `hero` : réglage des mockups épinglés du hero de l'accueil. */
    const [projets, siteSupprimes, hero] = await Promise.all([
      listerProjetsAdmin(),
      lireSupprimesSite().catch(() => [] as string[]),
      lireHero().catch(() => null),
    ]);
    memoireProjets = { projets, siteSupprimes, instant: Date.now() };
    memoireHero = hero;
    return NextResponse.json({ ok: true, projets, siteSupprimes, hero, stockageConfigure: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Lecture impossible." },
      { status: 502 },
    );
  }
}

function imageValide(img: unknown): boolean {
  if (img === null || img === undefined) return true; // optionnelle
  if (typeof img !== "object") return false;
  const i = img as { data?: unknown; mime?: unknown };
  return typeof i.data === "string" && i.data.length > 0 && typeof i.mime === "string";
}

export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Stockage GitHub non configuré (GITHUB_DOCS_TOKEN) — voir DEPLOIEMENT.md." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);

  /* --- LES MOCKUPS ÉPINGLÉS DU HERO DE L'ACCUEIL (demande de
   * l'éditeur : depuis l'espace Portfolio, un projet PUBLIÉ peut
   * devenir le mockup ORDINATEUR et/ou SMARTHONE du hero) :
   * POST { action: "hero", id, bureau, mobile } — cocher un appareil
   * fait de CE projet le mockup correspondant (il remplace
   * l'éventuel projet en place) ; décocher un appareil que CE
   * projet occupait libère le mockup. */
  if (body?.action === "hero") {
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id || !/^[\w-]+$/.test(id)) {
      return NextResponse.json({ ok: false, error: "Projet invalide." }, { status: 422 });
    }
    try {
      const [projets, heroActuel] = await Promise.all([
        listerProjetsAdmin().catch(() => [] as ProjetAdmin[]),
        lireHero().catch(() => null),
      ]);
      /* le projet doit être PUBLIÉ : soit un projet admin publié,
       * soit une réalisation STATIQUE encore en ligne. */
      const { PROJECTS } = await import("@/lib/site");
      const statique = (PROJECTS as unknown as { id: string }[]).some((p) => p.id === id);
      const adminPublie = projets.some((p) => p.id === id && p.statut === "publie");
      if (!statique && !adminPublie) {
        return NextResponse.json(
          { ok: false, error: "Seul un projet publié peut être épinglé au hero." },
          { status: 422 },
        );
      }
      const hero = {
        desktop: body.bureau === true ? id : heroActuel?.desktop === id ? null : heroActuel?.desktop ?? null,
        mobile: body.mobile === true ? id : heroActuel?.mobile === id ? null : heroActuel?.mobile ?? null,
      };
      await enregistrerHero(hero);
      memoireHero = hero;
      return NextResponse.json({ ok: true, hero });
    } catch (e) {
      return NextResponse.json(
        { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
        { status: 502 },
      );
    }
  }

  const brut = body?.projet ?? body;
  const statut = body?.statut === "publie" ? "publie" : "brouillon";
  if (!brut || typeof brut !== "object") {
    return NextResponse.json({ ok: false, error: "Projet invalide." }, { status: 422 });
  }

  /* Fusion : un champ ABSENT (non transmis) conserve la valeur
     enregistrée (permet les actions rapides — publier/dépublier —
     sans re-soudoyer le formulaire entier) ; un champ PRÉSENT
     (même vide) prend le dessus (soumission du formulaire). */
  const idFourni = typeof brut.id === "string" && brut.id.trim() ? brut.id.trim() : "";
  const existant = idFourni ? await lire(idFourni) : null;
  const garde = (v: unknown, ancien: string): string =>
    typeof v === "string" ? v : ancien;

  const nom = garde(brut.nom, existant?.nom ?? "").trim();
  const url = garde(brut.url, existant?.url ?? "").trim().replace(/^["']+|["']+$/g, "");
  const urlNormalisee = url && !/^https?:\/\//i.test(url) ? `https://${url}` : url;

  const projetPartiel = {
    nom,
    categorie: garde(brut.categorie, existant?.categorie ?? "").trim(),
    description: garde(brut.description, existant?.description ?? "").trim(),
    cta: garde(brut.cta, existant?.cta ?? "").trim() || "Voir Le Site",
    url: urlNormalisee,
    desktop: (brut.desktop ?? existant?.desktop ?? null) as ProjetAdmin["desktop"],
  };

  /* Publication : champs obligatoires (brouillon : contenu partiel
     accepté, les champs manquants restent vides). */
  if (statut === "publie") {
    const manques = manquesPublication(projetPartiel);
    if (manques.length) {
      return NextResponse.json(
        {
          ok: false,
          error: `Publication impossible — il manque : ${manques.join(", ")}.`,
          manques,
        },
        { status: 422 },
      );
    }
  }
  if (!imageValide(brut.desktop) || !imageValide(brut.mobile)) {
    return NextResponse.json({ ok: false, error: "Image invalide." }, { status: 422 });
  }
  for (const img of [brut.desktop, brut.mobile]) {
    if (img && typeof img.data === "string" && img.data.length > TAILLE_IMAGE_MAX) {
      return NextResponse.json(
        { ok: false, error: "Capture trop lourde après compression — choisissez un fichier plus léger." },
        { status: 422 },
      );
    }
  }

  try {
    const maintenant = new Date().toISOString();
    const projet: ProjetAdmin = {
      id: existant?.id || idFourni || `${slugifier(nom || "projet")}-${maintenant.slice(0, 10)}`,
      nom: projetPartiel.nom,
      categorie: projetPartiel.categorie,
      description: projetPartiel.description,
      cta: projetPartiel.cta,
      url: projetPartiel.url,
      statut,
      desktop: projetPartiel.desktop,
      mobile: (brut.mobile ?? existant?.mobile ?? null) as ProjetAdmin["mobile"],
      traductions: (brut.traductions ?? existant?.traductions ?? null) as ProjetAdmin["traductions"],
      /* `origine` : un projet converti depuis une
       * réalisation STATIQUE du site garde la trace de son origine
       * (sa suppression est définitive : l'original ne réapparaît pas). */
      origine:
        brut.origine === "site" || existant?.origine === "site" ? "site" : null,
      createdAt: existant?.createdAt ?? maintenant,
      updatedAt: maintenant,
    };
    await enregistrerProjet(projet);
    rafraichirMemoire("ecriture", projet);
    return NextResponse.json({ ok: true, projet });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json({ ok: false, error: "Stockage non configuré." }, { status: 503 });
  }
  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.trim() : "";
  /* `site: true` : suppression DÉFINITIVE d'une réalisation
   * STATIQUE du site (l'identifiant est enregistré dans le stockage :
   * le site public et l'espace admin ne l'affichent plus jamais). */
  const depuisSite = body?.site === true;
  if (!id || !/^[\w-]+$/.test(id)) {
    return NextResponse.json({ ok: false, error: "Identifiant invalide." }, { status: 422 });
  }
  try {
    const existant = await lireProjet(id).catch(() => null);
    await supprimerProjet(id);
    /* Cascade : la suppression d'un projet CONVERTI d'une réalisation
     * statique (origine "site") est définitive — l'original statique ne
     * doit pas réapparaître sur le site. */
    if (depuisSite || existant?.origine === "site") {
      await ajouterSupprimesSite([id]);
    }
    rafraichirMemoire("suppression", undefined, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Suppression impossible." },
      { status: 502 },
    );
  }
}

/* Assistant local : lecture tolérante (un identifiant inconnu
   revient à une CRÉATION, jamais à une erreur bloquante). */
async function lire(id: string): Promise<ProjetAdmin | null> {
  try {
    return await lireProjet(id);
  } catch {
    return null;
  }
}
