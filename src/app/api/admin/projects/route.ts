import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import {
  listerProjetsAdmin,
  enregistrerProjet,
  supprimerProjet,
  lireProjet,
  isStorageConfigured,
  lireSupprimesSite,
  lireHeroSite,
  ajouterSupprimesSite,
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
export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json({
      ok: true,
      projets: [],
      stockageConfigure: false,
      erreur: "Stockage GitHub non configuré (GITHUB_DOCS_TOKEN) — voir DEPLOIEMENT.md.",
    });
  }
  try {
    /* `siteSupprimes` : identifiants des projets STATIQUES
     * supprimés définitivement (l'espace admin ne les affiche plus).
     * `hero` : le réglage des mockups épinglés du hero (null =
     * réglage d'origine AFRIBAYIT).
     * VOLET 82 — MODE LÉGER (`?leger=1`, la lenteur de l'espace
     * Portfolio) : la liste part SANS les octets base64 des images
     * (quelques Ko au lieu des mégaoctets) ; chaque vignette et
     * chaque édition se chargent À LA DEMANDE par
     * GET /api/admin/projects/<id>. */
    const leger = req.nextUrl.searchParams.get("leger") === "1";
    const [projets, siteSupprimes, hero] = await Promise.all([
      listerProjetsAdmin(leger),
      lireSupprimesSite().catch(() => [] as string[]),
      lireHeroSite().catch(() => null),
    ]);
    return NextResponse.json({ ok: true, projets, siteSupprimes, ...(hero ? { hero } : {}), stockageConfigure: true });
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

  /* --- LES MOCKUPS ÉPINGLÉS DU HERO : L'ÉTAT COMPLET choisi dans
   * la modale. VOLET 56 — LE MODÈLE INDÉPENDANT PAR APPAREIL
   * (demande de l'éditeur : « on peut désélectionner l'option mobile
   * ou bien l'option desktop et sauvegarder. Donc ce projet ne sera
   * plus sur le mockup qu'on a désélectionné. Et ainsi on peut mettre
   * un projet sur le mockup desktop épinglé et mettre un autre
   * projet sur le mockup mobile épinglé »). Le réglage vit dans
   * portfolio-site/hero.json : chaque appareil porte l'identifiant
   * de SON projet, ou NULL (mockup VIDE — le hero y affiche
   * l'ÉCRAN PAR DÉFAUT, aucun site épinglé). Sans fichier, le hero
   * garde son réglage d'ORIGINE (AFRIBAYIT sur les deux appareils).
   *
   * SÉMANTIQUE : l'appareil COCHÉ épingle CE projet (quitte ou
   * remplace ce qui s'y trouvait) ; l'appareil DÉCOCHÉ qui portait
   * CE projet devient VIDE (null) ; l'appareil décoché qui portait
   * un AUTRE projet reste INTACT. La désélection est donc RÉELLE et
   * PERSISTANTE — la modale rouverte montre l'appareil décoché. */
  if (body?.action === "hero") {
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const bureau = body?.bureau === true;
    const mobile = body?.mobile === true;
    if (!id || !/^[\w-]+$/.test(id)) {
      return NextResponse.json(
        { ok: false, error: "Projet introuvable." },
        { status: 422 },
      );
    }
    try {
      const { lireHeroSite, enregistrerHeroSite } = await import("@/lib/portfolio/stockage");
      /* L'état actuel : le réglage enregistré — ou l'ORIGINE
       * (AFRIBAYIT sur les deux appareils) quand aucun fichier
       * n'existe encore. */
      const actuel = (await lireHeroSite(true)) ?? { desktop: "afribayit", mobile: "afribayit" };
      const etaitBureau = actuel.desktop === id;
      const etaitMobile = actuel.mobile === id;
      /* un projet JAMAIS épinglé doit choisir au moins un appareil ;
       * un projet déjà épinglé peut tout décocher (il quitte les
       * mockups, qui deviennent VIDE — écran par défaut). */
      if (!bureau && !mobile && !etaitBureau && !etaitMobile) {
        return NextResponse.json(
          { ok: false, error: "Choisissez au moins un appareil (ordinateur ou smartphone)." },
          { status: 422 },
        );
      }
      const reglage = {
        desktop: bureau ? id : etaitBureau ? null : actuel.desktop,
        mobile: mobile ? id : etaitMobile ? null : actuel.mobile,
      };
      await enregistrerHeroSite(reglage);
      return NextResponse.json({ ok: true, hero: reglage });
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
