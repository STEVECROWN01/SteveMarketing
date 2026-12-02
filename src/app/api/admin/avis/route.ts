import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { isStorageConfigured } from "@/lib/documents/github";
import { lireAvis, sauvegarderAvis } from "@/lib/avis/stockage";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * GESTION DES AVIS (back-office).
 *
 * GET → TOUS les avis (en attente d'abord, puis publiés, puis
 * rejetés) — le compteur du panneau vertical compte les avis EN
 * ATTENTE (ceux qui demandent une action).
 *
 * POST { action: "publier", id } → l'avis paraît sur le site
 * (hero + section témoignages) immédiatement ;
 * POST { action: "rejeter", id } → l'avis quitte le site (il reste
 * consultable ici, rempubliable à tout moment) ;
 * POST { action: "supprimer", id } → l'avis est définitivement
 * retiré du stockage.
 */

export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    if (new URL(req.url).searchParams.get("compte") === "1") {
      return NextResponse.json({ ok: true, attente: 0 });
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
      return NextResponse.json({ ok: true, attente: avis.filter((a) => a.statut === "en-attente").length });
    }
    /* ordre d'affichage : en attente (à traiter) → publiés → rejetés. */
    const ordre: Record<string, number> = { "en-attente": 0, publie: 1, rejete: 2 };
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

  if (!id || !["publier", "rejeter", "supprimer"].includes(action)) {
    return NextResponse.json({ ok: false, error: "Action inconnue." }, { status: 422 });
  }

  try {
    const avis = await lireAvis(true);
    if (action === "supprimer") {
      const apres = avis.filter((a) => a.id !== id);
      if (apres.length === avis.length) {
        return NextResponse.json({ ok: false, error: "Avis introuvable." }, { status: 404 });
      }
      await sauvegarderAvis(apres);
      return NextResponse.json({ ok: true, restants: apres.length });
    }
    const cible = avis.find((a) => a.id === id);
    if (!cible) {
      return NextResponse.json({ ok: false, error: "Avis introuvable." }, { status: 404 });
    }
    cible.statut = action === "publier" ? "publie" : "rejete";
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
