import { NextResponse } from "next/server";
import { isStorageConfigured, lireHeroSite } from "@/lib/portfolio/stockage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/projects/hero — LE RÉGLAGE DES MOCKUPS ÉPINGLÉS DU HERO,
 * EN LÉGER (demande de l'éditeur : « lorsqu'on effectue ce
 * changement, ça doit immédiatement et automatiquement être vu sur
 * le site »).
 *
 * Le site public SONDE ce petit endpoint (toutes les 20 s et au
 * retour sur l'onglet) : la réponse ne contient QUE le réglage —
 * aucune liste de projets, aucune image — et le stockage garde une
 * mémoire courte (15 s) pour ne pas relire GitHub à chaque sondage.
 * L'épinglage d'un projet depuis le back-office apparaît donc sur
 * le hero du site OUVERT, sans rechargement.
 *
 * Réponse : { ok: true, hero: { desktop, mobile } | null } — null
 * quand aucun réglage n'existe (le hero garde son réglage
 * d'origine, AFRIBAYIT).
 */
export async function GET() {
  if (!isStorageConfigured()) {
    return NextResponse.json({ ok: true, hero: null });
  }
  try {
    const hero = await lireHeroSite();
    return NextResponse.json({ ok: true, hero });
  } catch (e) {
    console.warn("[projects/hero] lecture impossible :", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: true, hero: null });
  }
}
