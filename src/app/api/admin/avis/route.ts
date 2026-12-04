import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { isStorageConfigured } from "@/lib/documents/github";
import { lireAvis, sauvegarderAvis } from "@/lib/avis/stockage";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * GESTION DES AVIS (back-office).
 *
 * GET → TOUS les avis actifs (en attente d'abord, puis publiés,
 * puis retirés — le terme « désapprouvé » a disparu au profit de
 * « RETIRÉ », demande de l'éditeur). Il n'y a PLUS DE CORBEILLE
 * (demande de l'éditeur) : la suppression est définitive — l'avis
 * disparaît du site ET du back-office. Les TÉMOIGNAGES PAR DÉFAUT
 * vivent dans le classeur (volet 55) : ils arrivent ici comme
 * n'importe quel avis, manipulables pareillement.
 *
 * GET ?compte=1 → le COMPTEUR du panneau vertical : { total, attente }
 * — le total compte TOUS les avis du classeur (en attente + publiés
 * + retirés) ; « attente » est le nombre d'avis qui demandent
 * une action.
 *
 * LE CYCLE DES AVIS (demande de l'éditeur) :
 * POST { action: "publier", id } → l'avis paraît sur le site (hero +
 * section témoignages) immédiatement ;
 * POST { action: "desapprouver", id } → l'avis est RETIRÉ du site
 * mais RESTE dans le back-office (section « Retirés ») — remis en
 * ligne à tout moment ;
 * POST { action: "modifier", id, commentaire } → MODIFIE LE
 * TÉMOIGNAGE (volet 59, demande de l'éditeur : « tous les
 * témoignages qui sont dans l'espace d'avis clients dans le back
 * office doivent être modifiables avec un icône […] cela nous
 * permettra de corriger les fautes ») : le TEXTE du témoignage se
 * corrige — l'avis garde son statut (en attente, publié ou retiré)
 * et peut ensuite être publié, retiré, etc. normalement ;
 * POST { action: "supprimer", id } → SUPPRESSION DÉFINITIVE ET
 * IRRÉVERSIBLE : l'avis est retiré du classeur ENTIEREMENT — du
 * site public ET du back-office. La confirmation par modale est
 * obligatoire côté interface.
 */

export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    if (new URL(req.url).searchParams.get("compte") === "1") {
      return NextResponse.json({ ok: true, total: 0, attente: 0 });
    }
    return NextResponse.json({
      ok: true,
      avis: [],
      stockageConfigure: false,
      erreur: "Stockage GitHub non configuré (GITHUB_DOCS_TOKEN) — voir DEPLOIEMENT.md.",
    });
  }
  try {
    const avis = await lireAvis();
    if (new URL(req.url).searchParams.get("compte") === "1") {
      return NextResponse.json({
        ok: true,
        total: avis.length,
        attente: avis.filter((a) => a.statut === "en-attente").length,
      });
    }
    /* ordre d'affichage : en attente (à traiter) → publiés →
     * retirés. */
    const ordre: Record<string, number> = { "en-attente": 0, publie: 1, desapprouve: 2 };
    const tries = [...avis].sort(
      (a, b) => ordre[a.statut] - ordre[b.statut] || b.date.localeCompare(a.date),
    );
    return NextResponse.json({ ok: true, avis: tries, stockageConfigure: true });
  } catch (e) {
    console.error("[admin/avis] Liste impossible :", e);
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
    return NextResponse.json(
      { ok: false, error: "Stockage des avis non configuré (voir DEPLOIEMENT.md)." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  const action = typeof body?.action === "string" ? body.action : "";
  const id = typeof body?.id === "string" ? body.id : "";

  if (!id || !["publier", "desapprouver", "supprimer", "modifier"].includes(action)) {
    return NextResponse.json({ ok: false, error: "Action inconnue." }, { status: 422 });
  }

  /* LA MODIFICATION DU TÉMOIGNAGE (volet 59) — valider le texte
   * AVANT de toucher au classeur : un témoignage ne peut pas devenir
   * vide. */
  if (action === "modifier") {
    const commentaire = typeof body?.commentaire === "string" ? body.commentaire.trim() : "";
    if (commentaire.length < 3) {
      return NextResponse.json(
        { ok: false, error: "Le témoignage ne peut pas être vide (3 caractères au moins)." },
        { status: 422 },
      );
    }
    if (commentaire.length > 2000) {
      return NextResponse.json(
        { ok: false, error: "Le témoignage est trop long (2000 caractères au maximum)." },
        { status: 422 },
      );
    }
  }

  try {
    const avis = await lireAvis(true);
    const cible = avis.find((a) => a.id === id);
    if (!cible) {
      return NextResponse.json({ ok: false, error: "Avis introuvable." }, { status: 404 });
    }

    if (action === "supprimer") {
      /* SUPPRESSION DÉFINITIVE ET IRRÉVERSIBLE (demande de
       * l'éditeur) : l'avis est retiré du classeur ENTIÈREMENT — il
       * disparaît du site public ET du back-office. Plus de
       * corbeille, plus de retour possible. */
      const restants = avis.filter((a) => a.id !== id);
      await sauvegarderAvis(restants);
      return NextResponse.json({ ok: true, statut: "supprime", restants: restants.length });
    }

    /* LA CORRECTION DU TÉMOIGNAGE (volet 59) : SEUL le texte change —
     * l'avis garde son statut (publié, en attente ou retiré) et toute
     * la présentation (nom, note, e-mail, critères…) : la correction
     * se voit sur le site en temps réel si l'avis est publié. */
    if (action === "modifier") {
      cible.commentaire = (body.commentaire as string).trim().slice(0, 2000);
      await sauvegarderAvis(avis);
      return NextResponse.json({ ok: true, statut: cible.statut, modifie: true });
    }

    cible.statut = action === "publier" ? "publie" : "desapprouve";
    await sauvegarderAvis(avis);
    return NextResponse.json({ ok: true, statut: cible.statut });
  } catch (e) {
    console.error("[admin/avis] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}
