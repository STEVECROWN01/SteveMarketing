import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { scraperInstagram } from "@/lib/scraping/instagram";
import { enrichirSites } from "@/lib/scraping/qualite-site";
import { filtrerCiblagePreuve } from "@/lib/scraping/ciblage";
import { PAYS_MONDE } from "@/lib/scraping/pays";
import type { ResultatScraping } from "@/lib/scraping/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * OUTIL DE SCRAPING « INSTAGRAM » : pages
 * d'entreprises Instagram avec nom, bio (ce que fait l'entreprise),
 * catégorie/niche, localisation, email, téléphone, site web et
 * abonnés — et le FILTRE « avec site web / sans site web ».
 *
 * DÉCOUVERTE : @comptes collés, moteurs de recherche (extraits
 * conservés en repli) et PIVOT GOOGLE MAPS (fiches du lieu qui
 * publient leur lien Instagram — y compris les vendeurs sans site
 * web) — l'outil ne demande jamais de coller des URL.
 *
 * Les sites des prospects sont ANALYSÉS AUTOMATIQUEMENT pendant le
 * scraping (diagnostic « vu comme un client », échéance bornée) ;
 * le filtre « avec site web » diagnostique tout le lot.
 *
 * POST { recherche, pays?, ville?, filtreSite?, limite? } → ResultatScraping.
 * Réservé à l'espace administrateur authentifié.
 */
export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const recherche = typeof body?.recherche === "string" ? body.recherche.trim() : "";
  /* PAYS (et VILLE) de ciblage : ils activent le pivot Google Maps
   * et toute entreprise prouvant un AUTRE pays est ensuite exclue
   * des résultats en silence (aucune bande « résultats écartés »). */
  const paysCible = typeof body?.pays === "string" ? body.pays.trim() : "";
  const villeCible = typeof body?.ville === "string" ? body.ville.trim() : "";
  const lieu = [villeCible, paysCible].filter(Boolean).join(", ");
  const codePays = PAYS_MONDE.find((p) => p.nom === paysCible)?.code ?? "";
  const filtre = body?.filtreSite === "avec" || body.filtreSite === "sans" ? body.filtreSite : "tous";
  const limite = Math.min(40, Math.max(3, Number(body?.limite) || 25));
  /* clé de la niche du fichier de prospection d'origine de
   * la recherche (ex. « #11 ») : suit chaque entreprise scrapée
   * pour adapter son message personnalisé. */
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
    /* ÉCHÉANCE : le serveur distant plafonne la requête à 60 s. */
    const debut = Date.now();
    const { entreprises, avertissement } = await scraperInstagram({
      recherche,
      lieu: lieu || undefined,
      codePays: codePays || undefined,
      limite,
      echeanceMs: debut + 34_000,
    });
    /* CIBLAGE PAR PREUVE : toute entreprise dont la fiche montre un
     * AUTRE pays que la cible est écartée. */
    const gardees = filtrerCiblagePreuve(entreprises, {
      pays: paysCible || undefined,
    }).gardees;
    for (const e of gardees) e.nicheProspection = nicheProspection;
    /* ANALYSE AUTOMATIQUE des sites pendant le scraping : le filtre
     * « avec site web » (sites cassés ou désuets) exige de
     * diagnostiquer TOUT le lot ; sinon les premiers, dans
     * l'échéance (la fiche « Voir détails » complète à la demande). */
    await enrichirSites(
      gardees,
      filtre === "avec"
        ? { max: gardees.length, parallele: 6, echeanceMs: debut + 50_000 }
        : { max: 10, parallele: 5, echeanceMs: debut + 46_000 },
    );
    const sansSiteWeb = gardees.filter((e) => !e.siteWebPresent).length;
    /* TOUS les résultats trouvés partent vers l'espace (le filtre
     * « avec / sans site web » n'élimine plus les fiches côté
     * serveur : le menu de filtre côté client prend le relais —
     * voir la route google-maps). */
    const reponse: ResultatScraping & { entreprises: typeof gardees } = {
      ok: true,
      entreprises: gardees,
      totalTrouvees: gardees.length,
      sansSiteWeb,
      avertissement: avertissement || undefined,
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
