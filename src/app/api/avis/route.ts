import { NextRequest, NextResponse } from "next/server";
import { isStorageConfigured } from "@/lib/documents/github";
import { lireAvis, sauvegarderAvis, resumePublic } from "@/lib/avis/stockage";
import type { AvisClient } from "@/lib/avis/types";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * API PUBLIQUE DES AVIS CLIENTS (aucune session requise — c'est le
 * site public qui l'appelle).
 *
 * GET → le RÉSUMÉ public : note moyenne, nombre d'avis publiés,
 * témoignages publiés (avec leur photo de profil) et lien d'avis
 * Google éventuel. Sert le hero (bloc de preuve sociale au-dessus du
 * titre) et la section témoignages.
 *
 * POST { nom, entreprise?, note, commentaire, site?, photo? } →
 * dépose un NOUVEL AVIS. Il naît « EN ATTENTE » : rien n'apparaît
 * sur le site tant qu'il n'est pas PUBLIÉ depuis le back-office —
 * pas de témoignage non validé, pas de spam. La PHOTO DE PROFIL
 * (data URL JPEG carrée compressée par le navigateur) voyage avec
 * l'avis et s'affichera à gauche du nom dans la carte témoignage.
 */

export async function GET() {
  try {
    const resume = await resumePublic();
    return NextResponse.json(resume, {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
    });
  } catch (e) {
    console.error("[avis] Lecture impossible :", e);
    return NextResponse.json({ ok: false, moyenne: null, total: 0, avis: [] }, { status: 502 });
  }
}

/* Anti-spam élémentaire : au plus 5 avis déposés par minute par
 * processus (la mémoire suffit pour un site de cette taille). */
let horodatagesDepots: number[] = [];
const MAX_DEPOTS_PAR_MINUTE = 5;

/** Une photo de profil valide : data URL image, taille bornée. */
function photoValide(photo: unknown): string | undefined {
  if (typeof photo !== "string" || !photo.startsWith("data:image/")) return undefined;
  /* garde-fou de taille : ~150 Ko maximum de data URL. */
  if (photo.length > 200_000) return undefined;
  return photo.slice(0, 200_000);
}

export async function POST(req: NextRequest) {
  if (!isStorageConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Le recueil d'avis n'est pas encore activé sur le serveur (stockage non configuré). Écrivez plutôt à stevensakpovi@gmail.com — merci !",
      },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  const nom = typeof body?.nom === "string" ? body.nom.trim().slice(0, 80) : "";
  const entreprise =
    typeof body?.entreprise === "string" ? body.entreprise.trim().slice(0, 120) : "";
  const note = Number(body?.note);
  const commentaire =
    typeof body?.commentaire === "string" ? body.commentaire.trim().slice(0, 1200) : "";
  const site = typeof body?.site === "string" ? body.site.trim().slice(0, 300) : "";
  const photo = photoValide(body?.photo);

  if (!nom || !commentaire || commentaire.length < 10) {
    return NextResponse.json(
      { ok: false, error: "Indiquez votre nom et un témoignage (au moins 10 caractères)." },
      { status: 422 },
    );
  }
  if (!Number.isFinite(note) || note < 1 || note > 5) {
    return NextResponse.json({ ok: false, error: "La note doit être entre 1 et 5 étoiles." }, { status: 422 });
  }

  /* Anti-spam : fenêtre glissante d'une minute. */
  const maintenant = Date.now();
  horodatagesDepots = horodatagesDepots.filter((t) => maintenant - t < 60_000);
  if (horodatagesDepots.length >= MAX_DEPOTS_PAR_MINUTE) {
    return NextResponse.json(
      { ok: false, error: "Trop d'avis à la suite — réessayez dans un instant." },
      { status: 429 },
    );
  }
  horodatagesDepots.push(maintenant);

  try {
    const avis = await lireAvis(true);
    const nouveau: AvisClient = {
      id: `avis-${maintenant.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      nom,
      entreprise: entreprise || undefined,
      note: Math.round(note),
      commentaire,
      site: site || undefined,
      photo,
      statut: "en-attente",
      date: new Date().toISOString(),
    };
    avis.unshift(nouveau);
    await sauvegarderAvis(avis);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[avis] Enregistrement impossible :", e);
    return NextResponse.json(
      { ok: false, error: "L'enregistrement a échoué — réessayez dans un instant." },
      { status: 502 },
    );
  }
}
