import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { capturerPage } from "@/lib/audit/capture";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * VOLET 35 (30/11/2026) — CAPTURES DE LA PAGE (bureau + mobile).
 *
 * Remplace l'ancien outil « design » (supprimé à la demande de
 * l'éditeur) : plus aucune analyse de structure / design /
 * copywriting / conversion — la page est capturée en vue BUREAU
 * (1280 × 800) et en vue MOBILE (390 × 844), présentées en mockups
 * côte à côte.
 *
 * Sert aussi aux DÉTAILS D'UN PROSPECT du scraping (mockups du site
 * de l'entreprise).
 *
 * POST { url } → { ok, url, captures: { bureau, mobile } } — réservé
 * à l'espace administrateur authentifié.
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
    const captures = await capturerPage(url);
    return NextResponse.json({ ok: true, url, captures });
  } catch (e) {
    console.error("[admin/audit/capture] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Capture impossible." },
      { status: 502 },
    );
  }
}