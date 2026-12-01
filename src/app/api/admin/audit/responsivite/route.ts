import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { auditerResponsivite } from "@/lib/audit/responsivite";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * OUTIL « RESPONSIVITÉ » DE L'AUDIT : la page est chargée à
 * quatre largeurs réelles (360, 375, 768, 1280) dans un vrai
 * Chrome — débordements mesurés, viewport, media queries,
 * lisibilité et cibles tactiles.
 *
 * POST { url } — réservé à l'espace administrateur authentifié.
 */
export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!/^https?:\/\/.+\..+/.test(url)) {
    return NextResponse.json(
      { ok: false, error: "Indiquez l'URL complète de la page (https://…)." },
      { status: 422 },
    );
  }
  try {
    const releve = await auditerResponsivite(url);
    return NextResponse.json(releve);
  } catch (e) {
    console.error("[admin/audit/responsivite] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Analyse impossible." },
      { status: 502 },
    );
  }
}
