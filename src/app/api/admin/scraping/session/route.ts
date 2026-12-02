import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { isStorageConfigured, enregistrerFichier, lireFichier } from "@/lib/documents/github";
import type { EntrepriseScraped } from "@/lib/scraping/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * LA SESSION DE SCRAPING SAUVEGARDÉE.
 *
 * Demande de l'éditeur : un bouton « Sauvegarder » garde les
 * résultats de la dernière recherche — on peut quitter l'espace et
 * y REVENIR : les résultats sont toujours là, prêts à être filtrés,
 * détaillés et importés dans l'espace Prospects (l'import reste
 * l'acte qui les transfère définitivement, avec le classeur Excel
 * GitHub).
 *
 * GET  → { ok, session } — la dernière session sauvegardée (null si
 * aucune) ;
 * POST → { action: "sauvegarder", session } — remplace la session
 * enregistrée ;
 * POST → { action: "effacer" } — supprime la session.
 */

const CHEMIN_SESSION = "scraping/session.json";

type SessionScraping = {
  date: string;
  /** L'outil utilisé (google-maps, instagram, linkedin). */
  outil: string;
  /** Le libellé du contexte de recherche (niche, lieu…). */
  contexte: string;
  entreprises: EntrepriseScraped[];
  totalTrouvees: number;
};

export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json({ ok: true, session: null });
  }
  try {
    const tampon = await lireFichier(CHEMIN_SESSION).catch(() => null);
    if (!tampon) return NextResponse.json({ ok: true, session: null });
    const session = JSON.parse(tampon.toString("utf8")) as SessionScraping;
    return NextResponse.json({
      ok: true,
      session:
        Array.isArray(session?.entreprises) && session.entreprises.length > 0 ? session : null,
    });
  } catch {
    return NextResponse.json({ ok: true, session: null });
  }
}

export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Stockage non configuré (voir DEPLOIEMENT.md)." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  const action = typeof body?.action === "string" ? body.action : "";

  try {
    if (action === "effacer") {
      await enregistrerFichier(
        CHEMIN_SESSION,
        Buffer.from(JSON.stringify({ entreprises: [] }, null, 2), "utf8").toString("base64"),
        "scraping : session effacée",
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "sauvegarder") {
      const s = body?.session ?? {};
      const entreprises = Array.isArray(s.entreprises) ? (s.entreprises as EntrepriseScraped[]) : [];
      if (entreprises.length === 0) {
        return NextResponse.json({ ok: false, error: "Aucun résultat à sauvegarder." }, { status: 422 });
      }
      const session: SessionScraping = {
        date: new Date().toISOString(),
        outil: typeof s.outil === "string" ? s.outil : "",
        contexte: typeof s.contexte === "string" ? s.contexte.slice(0, 200) : "",
        entreprises,
        totalTrouvees: Number(s.totalTrouvees) || entreprises.length,
      };
      await enregistrerFichier(
        CHEMIN_SESSION,
        Buffer.from(JSON.stringify(session, null, 2), "utf8").toString("base64"),
        `scraping : session sauvegardée (${entreprises.length} entreprises)`,
      );
      return NextResponse.json({ ok: true, session });
    }

    return NextResponse.json({ ok: false, error: "Action inconnue." }, { status: 422 });
  } catch (e) {
    console.error("[admin/scraping/session] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}
