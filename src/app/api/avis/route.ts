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
 * témoignages publiés et lien d'avis Google éventuel. Sert le hero
 * (note au-dessus du titre) et la section témoignages.
 *
 * POST { nom, entreprise?, note, commentaire, site? } → dépose un
 * NOUVEL AVIS. Il naît « EN ATTENTE » : rien n'apparaît sur le site
 * tant qu'il n'est pas PUBLIÉ depuis le back-office — pas de
 * témoignage non validé, pas de spam.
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
  /* PHOTO DE PROFIL (optionnelle) : data URL image compressée côté
   * navigateur (≈ 15-25 Ko). On valide la nature et la taille —
   * jamais d'octets arbitraires dans le stockage. */
  const photo = typeof body?.photo === "string" ? body.photo.trim() : "";
  const photoValide =
    photo.length > 0 &&
    photo.startsWith("data:image/") &&
    photo.length <= 400_000;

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
      photo: photoValide ? photo : undefined,
      statut: "en-attente",
      date: new Date().toISOString(),
    };
    avis.unshift(nouveau);
    await sauvegarderAvis(avis);
    return NextResponse.json({
      ok: true,
      message:
        "Merci pour votre avis ! Il apparaîtra sur le site dès sa validation — quelques minutes suffisent en général.",
    });
  } catch (e) {
    console.error("[avis] Enregistrement impossible :", e);
    return NextResponse.json(
      { ok: false, error: "L'enregistrement a échoué — réessayez dans un instant." },
      { status: 502 },
    );
  }
}
