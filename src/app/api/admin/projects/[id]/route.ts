import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { lireProjet, isStorageConfigured } from "@/lib/portfolio/stockage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/admin/projects/<id> — UN projet COMPLET (images base64
 * comprises), réservé à l'espace administrateur authentifié.
 *
 * VOLET 82 — LE COMPAGNON DU MODE LÉGER (la lenteur de l'espace
 * Portfolio) : la liste d'un espace s'affiche désormais SANS les
 * octets des images (GET /api/admin/projects?leger=1 — quelques
 * Ko) ; chaque carte charge SA vignette à la demande par CETTE
 * route, et l'édition d'un projet télécharge CE projet seul —
 * plus jamais toute la collection d'un coup.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Stockage GitHub non configuré." },
      { status: 503 },
    );
  }
  const { id } = await params;
  const identifiant = id.replace(/\.json$/i, "").trim();
  if (!identifiant || !/^[\w-]+$/.test(identifiant)) {
    return NextResponse.json({ ok: false, error: "Identifiant invalide." }, { status: 422 });
  }
  try {
    const projet = await lireProjet(identifiant);
    if (!projet) {
      return NextResponse.json({ ok: false, error: "Projet introuvable." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, projet });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Lecture impossible." },
      { status: 502 },
    );
  }
}
