import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { isStorageConfigured, enregistrerImagesHero } from "@/lib/portfolio/stockage";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * ADMIN — LES IMAGES DU HERO (volet 59, demande de l'éditeur) :
 * « c'est dans ce modal [Synthèse, espace Portfolio] qu'on pourra
 * configurer mon image qui est dans le hero du site, l'image version
 * mobile et l'image version desktop ». Chaque version est une DATA
 * URL comprimée par le navigateur (ou null : l'image d'origine du
 * site revient).
 *
 * POST { action: "enregistrer", desktop: dataUrl | null, mobile:
 * dataUrl | null } → écrit portfolio-site/hero-images.json du dépôt
 * privé ; le site public suit EN TEMPS RÉEL (sondage du hero).
 */
const TAILLE_MAX = 3_500_000; /* ~3,5 Mo de data URL par image */

function valideImage(v: unknown): v is string | null {
  if (v === null) return true;
  if (typeof v !== "string") return false;
  if (!v.startsWith("data:image/")) return false;
  if (v.length > TAILLE_MAX) return false;
  return true;
}

export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Stockage non configuré (GITHUB_DOCS_TOKEN) — voir DEPLOIEMENT.md." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  if (body?.action !== "enregistrer") {
    return NextResponse.json({ ok: false, error: "Action inconnue." }, { status: 422 });
  }
  const desktop = body.desktop ?? null;
  const mobile = body.mobile ?? null;
  if (!valideImage(desktop) || !valideImage(mobile)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Image invalide (elle doit être un fichier image comprimé, ou vide pour revenir à l'image d'origine).",
      },
      { status: 422 },
    );
  }
  try {
    await enregistrerImagesHero({ desktop, mobile });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[admin/hero-images] Enregistrement impossible :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}
