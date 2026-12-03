import { NextResponse } from "next/server";
import { listerProjetsAdmin, versPublic, isStorageConfigured, lireSupprimesSite, lireHeroSite } from "@/lib/portfolio/stockage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/projects — PROJETS PUBLIÉS du portfolio évolatif
 *, pour le site public.
 *
 * Public (aucune authentification — ce sont des contenus publiés).
 * Réponse : { ok, projets: ProjetPublic[], statiquesMasques, hero } —
 * les images sont des URLs servies par /api/projects/<id>/<desktop|
 * mobile>. Les BROUILLONS sont exclus. `hero` porte le réglage des
 * DEUX MOCKUPS ÉPINGLÉS du hero de l'accueil (ordinateur et
 * smartphone — demande de l'éditeur) : { desktop: id, mobile: id },
 * omis quand aucun réglage n'existe (le hero garde son réglage
 * d'origine). Si le stockage n'est pas configuré ou inaccessible, la
 * réponse est une liste VIDE (le site retombe sur ses quatre
 * projets statiques — jamais de page cassée).
 */
export async function GET() {
  if (!isStorageConfigured()) {
    return NextResponse.json({ ok: true, projets: [] });
  }
  try {
    const projets = await listerProjetsAdmin();
    /* `statiquesMasques` : identifiants des réalisations
     * STATIQUES retirées du site (supprimées définitivement, ou
     * converties en brouillon) : le site public ne les affiche plus. */
    const supprimes = await lireSupprimesSite().catch(() => [] as string[]);
    const convertisBrouillons = projets
      .filter((p) => p.origine === "site" && p.statut !== "publie")
      .map((p) => p.id);
    /* `hero` : le réglage des mockups épinglés de l'accueil. */
    const hero = await lireHeroSite().catch(() => null);
    return NextResponse.json({
      ok: true,
      projets: projets.filter((p) => p.statut === "publie").map(versPublic),
      statiquesMasques: Array.from(new Set([...supprimes, ...convertisBrouillons])),
      ...(hero ? { hero } : {}),
    });
  } catch (e) {
    console.warn("[projects] liste impossible :", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: true, projets: [], statiquesMasques: [] });
  }
}
