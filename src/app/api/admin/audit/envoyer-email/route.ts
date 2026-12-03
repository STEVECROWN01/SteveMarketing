import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { envoyerEmailProspection } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * ENVOIE L'EMAIL DE PROSPECTION du modal « Email proposé » de
 * l'espace Audit — par le serveur (Resend), plus par un mailto:
 * silencieux qui ne faisait rien (demande de l'éditeur : « quand
 * on clique sur le bouton envoyer, ça ne marche pas »).
 *
 * POST { a, objet, corps } — réservé à la session administrateur.
 */
export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const a = typeof body?.a === "string" ? body.a.trim() : "";
  const objet = typeof body?.objet === "string" ? body.objet.trim() : "";
  const corps = typeof body?.corps === "string" ? body.corps : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a)) {
    return NextResponse.json({ ok: false, error: "Destinataire invalide." }, { status: 422 });
  }
  if (!objet || !corps.trim()) {
    return NextResponse.json({ ok: false, error: "Objet et message requis." }, { status: 422 });
  }
  const resultat = await envoyerEmailProspection(a, objet, corps);
  if (resultat.ok) {
    return NextResponse.json({ ok: true });
  }
  if (resultat.raison === "non-configure") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "L'envoi direct n'est pas activé sur cet environnement (RESEND_API_KEY absente). L'email a été copié : collez-le dans votre messagerie.",
      },
      { status: 503 },
    );
  }
  if (resultat.raison === "destinataire-refuse") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Le service d'envoi refuse ce destinataire (domaine d'expédition non vérifié). L'email a été copié : collez-le dans votre messagerie.",
      },
      { status: 502 },
    );
  }
  return NextResponse.json(
    { ok: false, error: "Le service d'envoi n'a pas répondu. L'email a été copié : collez-le dans votre messagerie." },
    { status: 502 },
  );
}
