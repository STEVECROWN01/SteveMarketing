import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { scraperLinkedIn, maximumEmployes } from "@/lib/scraping/linkedin";
import { enrichirSites } from "@/lib/scraping/qualite-site";
import { filtrerCiblagePreuve } from "@/lib/scraping/ciblage";
import { PAYS_MONDE } from "@/lib/scraping/pays";
import type { ResultatScraping } from "@/lib/scraping/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * OUTIL DE SCRAPING « LINKEDIN » : pages
 * d'entreprises LinkedIn avec nom, description (ce que fait
 * l'entreprise), industrie/niche, siège/localisation, nombre
 * d'employés, site web, type — et les FILTRES :
 * - « avec site web / sans site web » (prospection) ;
 * - « employés minimum » (ex. ≥ 5 employés — les fourchettes
 *   LinkedIn « 2-10 employés » sont retenues si leur maximum
 *   atteint le seuil : c'est une prospection, à vérifier au contact).
 *
 * DÉCOUVERTE : URL collées, PIVOT GOOGLE MAPS (fiches du lieu —
 * le chemin fiable depuis les serveurs distants) puis moteurs de
 * recherche — l'outil ne demande jamais de coller des URL.
 *
 * Les sites des prospects sont ANALYSÉS AUTOMATIQUEMENT pendant le
 * scraping (diagnostic « vu comme un client », échéance bornée) ;
 * le filtre « avec site web » diagnostique tout le lot.
 *
 * POST { recherche, pays?, ville?, filtreSite?, minEmployes?, limite? } → ResultatScraping.
 * Réservé à l'espace administrateur authentifié.
 */
export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const recherche = typeof body?.recherche === "string" ? body.recherche.trim() : "";
  /* PAYS (et VILLE) de ciblage : ils activent le pivot Google Maps
   * (fiches d'entreprises du lieu) et toute entreprise prouvant un
   * AUTRE pays est écartée (voir ciblage.ts). */
  const paysCible = typeof body?.pays === "string" ? body.pays.trim() : "";
  const villeCible = typeof body?.ville === "string" ? body.ville.trim() : "";
  const lieu = [villeCible, paysCible].filter(Boolean).join(", ");
  const codePays = PAYS_MONDE.find((p) => p.nom === paysCible)?.code ?? "";
  const filtre = body?.filtreSite === "avec" || body.filtreSite === "sans" ? body.filtreSite : "tous";
  const minEmployes = Math.max(0, Math.min(100000, Number(body?.minEmployes) || 0));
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
      { ok: false, error: "Indiquez une recherche : mots-clés, nom d'entreprise ou URL LinkedIn." },
      { status: 422 },
    );
  }

  try {
    /* ÉCHÉANCE : le serveur distant plafonne la requête à 60 s —
     * la découverte (pivot + moteurs) se termine à mi-course pour
     * laisser le temps du diagnostic des sites. */
    const debut = Date.now();
    const { entreprises, avertissement } = await scraperLinkedIn({
      recherche,
      lieu: lieu || undefined,
      codePays: codePays || undefined,
      limite,
      echeanceMs: debut + 34_000,
    });
    /* CIBLAGE PAR PREUVE : toute entreprise dont la fiche
     * montre un AUTRE pays que la cible est écartée — ce qui est
     * scrapé est ce qui est affiché (aucune bande « résultats
     * écartés »). */
    let candidates = filtrerCiblagePreuve(entreprises, {
      pays: paysCible || undefined,
    }).gardees;
    for (const e of candidates) e.nicheProspection = nicheProspection;
    let note = avertissement || undefined;
    if (minEmployes > 0) {
      candidates = candidates.filter((e) => maximumEmployes(e.employes) >= minEmployes);
    }
    /* ANALYSE AUTOMATIQUE des sites pendant le scraping : le filtre
     * « avec site web » (sites cassés ou désuets) exige de
     * diagnostiquer TOUT le lot ; sinon les premiers, dans
     * l'échéance (la fiche « Voir détails » complète à la demande). */
    await enrichirSites(
      candidates,
      filtre === "avec"
        ? { max: candidates.length, parallele: 6, echeanceMs: debut + 50_000 }
        : { max: 10, parallele: 5, echeanceMs: debut + 46_000 },
    );
    const sansSiteWeb = candidates.filter((e) => !e.siteWebPresent).length;
    /* TOUS les résultats trouvés partent vers l'espace (le filtre
     * « avec / sans site web » n'élimine plus les fiches côté
     * serveur : le menu de filtre côté client prend le relais —
     * voir la route google-maps). */
    const reponse: ResultatScraping & { entreprises: typeof candidates } = {
      ok: true,
      entreprises: candidates,
      totalTrouvees: entreprises.length,
      sansSiteWeb,
      avertissement: note || undefined,
    };
    return NextResponse.json(reponse);
  } catch (e) {
    console.error("[admin/scraping/linkedin] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Scraping impossible." },
      { status: 502 },
    );
  }
}
