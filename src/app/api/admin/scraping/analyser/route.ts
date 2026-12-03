import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { lireSite, analyserPageSite } from "@/lib/scraping/qualite-site";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * ANALYSE AUTOMATIQUE D'UN SITE DE PROSPECT — le même diagnostic
 * « vu comme un client » que celui du scraping (CTA contact sans
 * scroller, confiance, clarté, localisation, responsivité,
 * performance mesurée, SEO de base), à la demande du modal
 * « Voir détails » quand le lot de scraping a dépassé son budget
 * d'analyse avant d'atteindre ce prospect.
 *
 * POST { url } — réservé à la session administrateur.
 */
export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!/^https?:\/\/.+\..+/.test(url)) {
    return NextResponse.json({ ok: false, error: "URL incomplète." }, { status: 422 });
  }
  try {
    const page = await lireSite(url);
    if (!page) {
      return NextResponse.json({ ok: true, etat: "muet" });
    }
    if ("protege" in page) {
      return NextResponse.json({ ok: true, etat: "protege" });
    }
    const qualiteSite = await analyserPageSite(page.html, {
      https: page.https,
      tailleOctets: page.taille,
      url,
      ttfbMs: page.ttfbMs,
    });
    return NextResponse.json({ ok: true, etat: "lue", qualiteSite });
  } catch (e) {
    console.error("[admin/scraping/analyser] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Analyse impossible." },
      { status: 502 },
    );
  }
}
