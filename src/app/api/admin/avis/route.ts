import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { isStorageConfigured } from "@/lib/documents/github";
import { lireAvis, sauvegarderAvis } from "@/lib/avis/stockage";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * GESTION DES AVIS (back-office).
 *
 * GET → TOUS les avis (en attente d'abord, puis publiés, puis
 * retirés, puis supprimés) — le compteur du panneau vertical
 * compte le NOMBRE TOTAL d'avis actifs de l'espace (demande de
 * l'éditeur : il se met à jour EN TEMPS RÉEL) et le paramètre
 * court `compte=1` sert aussi la note « en attente » du tableau de
 * bord.
 *
 * POST { action: "publier", id } → l'avis paraît sur le site
 * (hero + section témoignages) immédiatement ;
 * POST { action: "rejeter", id } → l'avis quitte le site (il reste
 * consultable ici, rempubliable à tout moment) ;
 * POST { action: "supprimer", id } → SUPPRESSION DÉFINITIVE (avec
 * confirmation dans l'interface : l'action est IRRÉVERSIBLE) : l'avis
 * quitte le site ET l'espace actif — il reste consultable UNIQUEMENT
 * via le filtre « Supprimés » de l'espace, sans aucune possibilité de
 * republication.
 */

export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    if (new URL(req.url).searchParams.get("compte") === "1") {
      return NextResponse.json({ ok: true, attente: 0, total: 0 });
    }
    return NextResponse.json({
      ok: true,
      avis: [],
      stockageConfigure: false,
      erreur: "Stockage GitHub non configuré (GITHUB_DOCS_TOKEN) — voir DEPLOIEMENT.md.",
    });
  }
  try {
    const avis = await lireAvis();
    if (new URL(req.url).searchParams.get("compte") === "1") {
      /* le compteur du panneau vertical = NOMBRE TOTAL d'avis actifs
       * (en attente + publiés + retirés — les supprimés ne comptent
       * plus, ils ont quitté l'espace actif) ; `attente` sert à la
       * note du bloc « Avis clients » du tableau de bord. */
      const actifs = avis.filter((a) => a.statut !== "supprime");
      return NextResponse.json({
        ok: true,
        total: actifs.length,
        attente: actifs.filter((a) => a.statut === "en-attente").length,
      });
    }
    /* ordre d'affichage : en attente (à traiter) → publiés →
     * retirés → supprimés (consultables via le filtre). */
    const ordre: Record<string, number> = { "en-attente": 0, publie: 1, rejete: 2, supprime: 3 };
    const tries = [...avis].sort(
      (a, b) => ordre[a.statut] - ordre[b.statut] || b.date.localeCompare(a.date),
    );
    return NextResponse.json({ ok: true, avis: tries, stockageConfigure: true });
  } catch (e) {
    console.error("[admin/avis] Liste impossible :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Lecture impossible." },
      { status: 502 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Stockage des avis non configuré (voir DEPLOIEMENT.md)." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  const action = typeof body?.action === "string" ? body.action : "";
  const id = typeof body?.id === "string" ? body.id : "";

  if (!id || !["publier", "rejeter", "supprimer"].includes(action)) {
    return NextResponse.json({ ok: false, error: "Action inconnue." }, { status: 422 });
  }

  try {
    const avis = await lireAvis(true);
    if (action === "supprimer") {
      /* SUPPRESSION DÉFINITIVE : l'avis passe au statut « supprime »
       * — il quitte le site et l'espace actif pour toujours (aucune
       * republication possible : l'action est IRRÉVERSIBLE) et reste
       * consultable uniquement via le filtre « Supprimés ». */
      const cible = avis.find((a) => a.id === id);
      if (!cible) {
        return NextResponse.json({ ok: false, error: "Avis introuvable." }, { status: 404 });
      }
      if (cible.statut === "supprime") {
        return NextResponse.json({ ok: false, error: "Cet avis est déjà supprimé." }, { status: 422 });
      }
      cible.statut = "supprime";
      await sauvegarderAvis(avis);
      const actifs = avis.filter((a) => a.statut !== "supprime");
      return NextResponse.json({
        ok: true,
        statut: "supprime",
        restants: actifs.length,
        attente: actifs.filter((a) => a.statut === "en-attente").length,
      });
    }
    const cible = avis.find((a) => a.id === id);
    if (!cible) {
      return NextResponse.json({ ok: false, error: "Avis introuvable." }, { status: 404 });
    }
    /* un avis SUPPRIMÉ ne peut plus être republié ni retiré
     * (suppression = irréversible). */
    if (cible.statut === "supprime") {
      return NextResponse.json(
        { ok: false, error: "Cet avis a été définitivement supprimé — il ne peut plus être modifié." },
        { status: 422 },
      );
    }
    cible.statut = action === "publier" ? "publie" : "rejete";
    await sauvegarderAvis(avis);
    return NextResponse.json({ ok: true, statut: cible.statut });
  } catch (e) {
    console.error("[admin/avis] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}
