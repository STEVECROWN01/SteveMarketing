import { NextResponse } from "next/server";
import { isStorageConfigured, lireImagesHero } from "@/lib/portfolio/stockage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/hero-images — LES IMAGES DU HERO (le portrait de
 * l'éditeur), EN LÉGER pour le sondage du site public (volet 59).
 *
 * Le hero SONDE ce petit endpoint (au montage, toutes les 20 s et au
 * retour sur l'onglet — même mécanique que /api/projects/hero des
 * mockups épinglés) : une image configurée depuis le bouton
 * « Synthèse » de l'espace Portfolio apparaît sur le hero du site
 * OUVERT, sans rechargement (demande de l'éditeur : « ça doit se
 * mettre à jour automatiquement mon image qui est dans le hero du
 * site… automatiquement comme les mockups épinglés du hero »).
 *
 * Réponse : { ok: true, images: { desktop, mobile } | null } —
 * chaque champ est une DATA URL ou null (image d'origine du site) ;
 * `images: null` quand AUCUNE configuration n'existe (le hero garde
 * ses images d'origine : portrait vertical sur ordinateur, photo
 * horizontale sur mobile et tablette).
 */
export async function GET() {
  if (!isStorageConfigured()) {
    return NextResponse.json({ ok: true, images: null });
  }
  try {
    const images = await lireImagesHero();
    return NextResponse.json({ ok: true, images });
  } catch (e) {
    console.warn("[hero-images] lecture impossible :", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: true, images: null });
  }
}
