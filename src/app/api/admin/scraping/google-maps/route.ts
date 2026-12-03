import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { scraperGoogleMaps } from "@/lib/scraping/google-maps";
import { enrichirSites } from "@/lib/scraping/qualite-site";
import { PAYS_MONDE } from "@/lib/scraping/pays";
import type { ResultatScraping } from "@/lib/scraping/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * OUTIL DE SCRAPING « GOOGLE MAPS » : les VRAIES fiches Google
 * Maps (nom, note et avis Google, catégorie, adresse complète,
 * téléphone, site web, horaires) par lieu et par niche.
 *
 * LA REQUÊTE PORTE LE CIBLAGE : « pharmacie Cotonou, Bénin » ne
 * renvoie QUE des fiches de pharmacies de Cotonou — ce qui est
 * scrapé est ce qui est affiché, RIEN d'autre (demande de
 * l'éditeur : « ce n'est pas normal qu'un système scrape ce qu'on
 * ne lui demande pas »). Plus aucune fiche hors cible, plus de
 * bande « résultats écartés ».
 *
 * - `nicheProspection` : la clé de la niche du fichier de
 *   prospection d'origine (ex. « #11 ») suit chaque entreprise
 *   scrapée — elle sert à adapter le message personnalisé de
 *   l'espace Prospects ;
 * - le site web des fiches est son URL PRINCIPALE (la racine du
 *   domaine, pas une page interne) ; une page Facebook ou
 *   Instagram à la place du site n'est PAS un site web (l'entreprise
 *   reste un prospect « sans site ») ;
 * - l'EMAIL et le nom du DIRIGEANT sont recherchés sur le site des
 *   entreprises qui en ont un (« s'il le trouve ») ;
 * - chaque site diagnostiqué reçoit plateforme, année, HTTPS,
 *   mobile, score 0-100 et verdict — le filtre « avec site web » ne
 *   retient que les sites CASSÉS ou DÉSUETS.
 *
 * POST { niche, lieu, pays?, filtreSite?, limite?, nicheProspection? } → ResultatScraping.
 * Réservé à l'espace administrateur authentifié.
 */
export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const niche = typeof body?.niche === "string" ? body.niche.trim() : "";
  const lieu = typeof body?.lieu === "string" ? body.lieu.trim() : "";
  const paysCible = typeof body?.pays === "string" ? body.pays.trim() : "";
  const filtre = body?.filtreSite === "avec" || body?.filtreSite === "sans" ? body.filtreSite : "tous";
  const limite = Math.min(60, Math.max(5, Number(body?.limite) || 40));
  const nicheProspection =
    typeof body?.nicheProspection === "string" && /^#\d{1,2}$/.test(body.nicheProspection.trim())
      ? body.nicheProspection.trim()
      : undefined;
  if (!niche || !lieu) {
    return NextResponse.json(
      { ok: false, error: "Indiquez la niche (ce que font les entreprises) et le lieu (ville, pays)." },
      { status: 422 },
    );
  }

  try {
    /* ÉCHÉANCE : le serveur distant plafonne la requête à 60 s —
     * la collecte des fiches puis le diagnostic des sites se
     * partagent le temps ; ce qui manque de budget est complété à
     * l'ouverture de la fiche « Voir détails ». */
    const debut = Date.now();
    /* Le PAYS de la recherche : la requête Google Maps porte le
     * lieu (« pharmacie Cotonou, Bénin ») et le CODE du pays sert
     * à formater les téléphones en international (+229…). */
    const codePays = PAYS_MONDE.find((p) => p.nom === paysCible)?.code ?? "";
    const { entreprises, avertissement } = await scraperGoogleMaps({
      niche,
      lieu,
      limite,
      codePays,
      echeanceMs: debut + (filtre === "avec" ? 26_000 : 20_000),
    });
    for (const e of entreprises) e.nicheProspection = nicheProspection;
    /* ANALYSE AUTOMATIQUE de chaque entreprise qui a un site :
     * diagnostic complet (plateforme, année, HTTPS, mobile, score,
     * verdict, problèmes) + email de la page + nom du dirigeant —
     * le filtre « avec site web » (sites cassés ou désuets) exige
     * de diagnostiquer TOUS les sites ; sinon les premiers du lot,
     * dans l'échéance. */
    await enrichirSites(
      entreprises,
      filtre === "avec"
        ? { max: entreprises.length, parallele: 6, echeanceMs: debut + 50_000 }
        : { max: 10, parallele: 5, echeanceMs: debut + 42_000 },
    );
    const sansSiteWeb = entreprises.filter((e) => !e.siteWebPresent).length;
    const sitesARefaire = entreprises.filter((e) => e.qualiteSite?.verdict === "a-refaire").length;
    /* TOUS les résultats trouvés partent vers l'espace (demande de
     * l'éditeur : « le scraping doit présenter les résultats du
     * scraping, tel nombre trouvé ») : le filtre « avec / sans site
     * web » du formulaire N'ÉLIMINE PLUS les fiches côté serveur —
     * l'espace de résultats les affiche TOUS et le MENU DE FILTRE
     * côté client propose « Sans site web » / « Site à refaire »
     * (précochés selon le choix du formulaire) pour ne voir que la
     * sélection, SANS rien perdre : le compteur affiche le nombre
     * TROUVÉ, le menu explique ce qui est affiché. */
    const reponse: ResultatScraping & { entreprises: typeof entreprises; sitesARefaire: number } = {
      ok: true,
      entreprises,
      totalTrouvees: entreprises.length,
      sansSiteWeb,
      sitesARefaire,
      avertissement: avertissement || undefined,
    };
    return NextResponse.json(reponse);
  } catch (e) {
    console.error("[admin/scraping/google-maps] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Scraping impossible." },
      { status: 502 },
    );
  }
}
