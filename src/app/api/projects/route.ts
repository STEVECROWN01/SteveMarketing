import { NextResponse } from "next/server";
import { listerProjetsAdmin, versPublic, isStorageConfigured, lireSupprimesSite, lireHero } from "@/lib/portfolio/stockage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/projects — PROJETS PUBLIÉS du portfolio évolatif
 *, pour le site public.
 *
 * Public (aucune authentification — ce sont des contenus publiés).
 * Réponse : { ok, projets: ProjetPublic[] } — les images sont des
 * URLs servies par /api/projects/<id>/<desktop|mobile>. Les
 * BROUILLONS sont exclus. Si le stockage n'est pas configuré ou
 * inaccessible, la réponse est une liste VIDE (le site retombe sur
 * ses quatre projets statiques — jamais de page cassée).
 *
 * `hero` : le réglage des DEUX MOCKUPS ÉPINGLÉS du hero de l'accueil
 * (identifiants des projets choisis depuis l'espace Portfolio —
 * null si jamais configuré : le hero garde son réglage d'origine).
 */
export async function GET() {
  if (!isStorageConfigured()) {
    return NextResponse.json({ ok: true, projets: [], hero: null });
  }
  try {
    const [projets, hero] = await Promise.all([
      listerProjetsAdmin(),
      lireHero().catch(() => null),
    ]);
    /* `statiquesMasques` : identifiants des réalisations
     * STATIQUES retirées du site (supprimées définitivement, ou
     * converties en brouillon) : le site public ne les affiche plus. */
    const supprimes = await lireSupprimesSite().catch(() => [] as string[]);
    const convertisBrouillons = projets
      .filter((p) => p.origine === "site" && p.statut !== "publie")
      .map((p) => p.id);
    return NextResponse.json({
      ok: true,
      projets: projets.filter((p) => p.statut === "publie").map(versPublic),
      statiquesMasques: Array.from(new Set([...supprimes, ...convertisBrouillons])),
      hero,
    });
  } catch (e) {
    console.warn("[projects] liste impossible :", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: true, projets: [], statiquesMasques: [], hero: null });
  }
}
