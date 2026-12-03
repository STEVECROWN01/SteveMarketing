import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { chercherEmailDansHtml } from "@/lib/scraping/qualite-site";
import { UA_CHROME } from "@/lib/scraping/qualite-site";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * CHERCHE L'EMAIL DE L'ENTREPRISE sur le site audité — pour
 * PRÉREMPLIR le champ « À » du modal « Email proposé » (demande de
 * l'éditeur : « le champ email de l'entreprise doit être
 * auto-pré-rempli — ça doit chercher l'email de l'entreprise dans
 * le site »). La page d'accueil d'abord, puis la page contact :
 * c'est LA source des emails d'entreprises.
 *
 * POST { url } — réservé à l'espace administrateur authentifié.
 */
const PAGES_CONTACT = ["/contact", "/contact-us", "/contact.html", "/nous-contacter"];

async function lirePage(url: string, timeoutMs: number): Promise<string | null> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": UA_CHROME,
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        "Accept-Language": "fr,fr-FR;q=0.9,en;q=0.6",
      },
    });
    if (!res.ok) return null;
    const texte = await res.text().catch(() => null);
    return texte && texte.length > 200 ? texte : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!/^https?:\/\/.+\..+/.test(url)) {
    return NextResponse.json({ ok: false, error: "URL incomplète." }, { status: 422 });
  }
  let base: URL;
  try {
    base = new URL(url);
  } catch {
    return NextResponse.json({ ok: false, error: "URL invalide." }, { status: 422 });
  }

  const accueil = await lirePage(base.toString(), 9000);
  const emailAccueil = accueil ? chercherEmailDansHtml(accueil) : undefined;
  if (emailAccueil) {
    return NextResponse.json({ ok: true, email: emailAccueil, source: "page d'accueil" });
  }
  for (const chemin of PAGES_CONTACT) {
    const page = await lirePage(new URL(chemin, base).toString(), 6000);
    if (!page) continue;
    const email = chercherEmailDansHtml(page);
    if (email) {
      return NextResponse.json({ ok: true, email, source: `page ${chemin}` });
    }
  }
  return NextResponse.json({ ok: true, email: undefined });
}
