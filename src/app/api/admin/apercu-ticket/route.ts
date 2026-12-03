import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, signerTicketApercu, SESSION_COOKIE } from "@/lib/admin-auth";

export const runtime = "nodejs";

/**
 * DÉLIVRE UN TICKET D'APERÇU pour l'URL d'un site : la visionneuse
 * de responsivité et les mockups live chargent cette URL dans des
 * iframes sandboxées (qui n'émettent pas le cookie de session) —
 * le ticket signé, valable 10 minutes pour CETTE URL, ouvre le
 * proxy /api/apercu-site en toute sécurité. Réservé à la session
 * administrateur.
 */
export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!/^https?:\/\/.+\..+/.test(url)) {
    return NextResponse.json(
      { ok: false, error: "Indiquez l'URL complète du site (https://…)." },
      { status: 422 },
    );
  }
  try {
    const ticket = signerTicketApercu(url);
    return NextResponse.json({ ok: true, ticket });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Aperçu non configuré sur cet environnement." },
      { status: 503 },
    );
  }
}
