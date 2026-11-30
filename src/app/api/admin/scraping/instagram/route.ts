import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { scraperInstagram } from "@/lib/scraping/instagram";
import { appliquerFiltreSite } from "@/lib/scraping/extraction";
import { enrichirSites } from "@/lib/scraping/qualite-site";
import { filtrerCiblagePreuve, noteCiblage } from "@/lib/scraping/ciblage";
import type { ResultatScraping } from "@/lib/scraping/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * VOLET 27 (28/11/2026) — OUTIL DE SCRAPING « INSTAGRAM » : pages
 * d'entreprises Instagram avec nom, bio (ce que fait l'entreprise),
 * catégorie/niche, localisation, email, téléphone, site web et
 * abonnés — et le FILTRE « avec site web / sans site web ».
 *
 * POST { recherche, filtreSite?, limite? } → ResultatScraping.
 *  - recherche : mots-clés / niche (découverte) OU @comptes / liens
 *    instagram.com collés directement ;
 * Réservé à l'espace administrateur authentifié.
 */
export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const recherche = typeof body?.recherche === "string" ? body.recherche.trim() : "";
  /* VOLET 41 — PAYS (et VILLE) de ciblage : ils entrent dans la
   * RECHERCHE (les comptes du pays ciblé remontent en priorité) et
   * toute entreprise qui prouve un AUTRE pays est ÉCARTÉE du
   * résultat (demande de l'éditeur : cibler la France ne doit plus
   * renvoyer d'entreprises du Gabon ou de Chine). */
  const paysCible = typeof body?.pays === "string" ? body.pays.trim() : "";
  const villeCible = typeof body?.ville === "string" ? body.ville.trim() : "";
  const rechercheCiblee = [recherche, villeCible, paysCible].filter(Boolean).join(" ");
  const filtre = body?.filtreSite === "avec" || body?.filtreSite === "sans" ? body.filtreSite : "tous";
  const limite = Math.min(40, Math.max(3, Number(body?.limite) || 25));
  /* VOLET 29 — clé de la niche du fichier de prospection d'origine de
   *  la recherche (ex. « #11 ») : suit chaque entreprise scrapée
   *  pour adapter son message personnalisé. */
  const nicheProspection =
    typeof body?.nicheProspection === "string" && /^#\d{1,2}$/.test(body.nicheProspection.trim())
      ? body.nicheProspection.trim()
      : undefined;
  if (!recherche) {
    return NextResponse.json(
      { ok: false, error: "Indiquez une recherche : mots-clés, @comptes ou liens Instagram." },
      { status: 422 },
    );
  }

  try {
    const { entreprises, avertissement } = await scraperInstagram({ recherche: rechercheCiblee, limite });
    /* VOLET 41 — CIBLAGE PAR PREUVE : la recherche porte déjà le
     * pays ; on écarte en plus toute entreprise dont la fiche
     * montre un AUTRE pays que la cible. */
    const ciblage = filtrerCiblagePreuve(entreprises, {
      pays: paysCible || undefined,
      ville: villeCible || undefined,
    });
    const gardees = ciblage.gardees;
    const noteStrict = noteCiblage(ciblage, paysCible, villeCible);
    for (const e of gardees) e.nicheProspection = nicheProspection;
    /* VOLET 35 — le filtre « avec site web » ne retient que les
     * sites CASSÉS ou DÉSUETS : diagnostic de TOUS les sites avant
     * de filtrer (voir appliquerFiltreSite). */
    if (filtre === "avec") {
      await enrichirSites(gardees, { max: gardees.length, parallele: 6, budgetMs: 44_000 });
    }
    const sansSiteWeb = gardees.filter((e) => !e.siteWebPresent).length;
    const resultats = appliquerFiltreSite(gardees, filtre);
    const reponse: ResultatScraping & { entreprises: typeof resultats } = {
      ok: true,
      entreprises: resultats,
      totalTrouvees: gardees.length,
      sansSiteWeb,
      avertissement: [
        avertissement,
        noteStrict,
        filtre === "avec"
          ? "Filtre « avec site web » : seules les entreprises dont le site est cassé ou désuet (diagnostic défavorable, ou site qui ne répond pas) sont listées — les sites sains et optimisés sont écartés."
          : undefined,
      ]
        .filter(Boolean)
        .join(" "),
    };
    return NextResponse.json(reponse);
  } catch (e) {
    console.error("[admin/scraping/instagram] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Scraping impossible." },
      { status: 502 },
    );
  }
}