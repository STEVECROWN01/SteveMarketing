import { NextResponse } from "next/server";
import { after } from "next/server";
import { isStorageConfigured, lireCapturesLive } from "@/lib/portfolio/stockage";
import { projetCapturable, rafraichirCaptureLive, lireEtatRecapture } from "@/lib/portfolio/captures-live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/* La recapture part APRÈS la réponse (after()) mais PARTAGE la
 * durée de vie de l'invocation : sans cette marge, l'hébergeur
 * tuerait la capture Chromium au délai par défaut (10 s) — elle
 * demande 20 à 40 s (même marge que la capture manuelle du
 * back-office). */
export const maxDuration = 60;

/**
 * GET /api/projects/<id>/live — L'ÉTAT DE LA CAPTURE AUTOMATIQUE
 * « EN DIRECT » d'un projet (volet 60, demande de l'éditeur : les
 * mockups des pages de présentation des projets doivent être EN
 * TEMPS RÉEL — le serveur recapture périodiquement les sites
 * réels).
 *
 * Réponse LÉGÈRE (aucun octet d'image) : { ok, instant, desktop:
 * {largeur, hauteur} | null, mobile: {…} | null }. `instant`
 * (epoch ms) sert de JETON DE FRAÎCHEUR : la page de projet le
 * sonde (au montage, toutes les 20 s, au retour sur l'onglet) et
 * sert l'image par /api/projects/<id>/<slot>?v=<instant> — quand
 * une recapture atterrit, l'image change SANS RECHARGEMENT.
 *
 * LA RECAPATURE AUTOMATIQUE part APRÈS la réponse (after()) :
 * seulement si le projet est visible (publié / statique non
 * supprimé) et si sa dernière prise dépasse le TTL (une recapture
 * par heure et par projet — voir lib/portfolio/captures-live.ts) ;
 * le sondage suivant (20 s) voit la nouvelle capture. Les erreurs
 * sont silencieuses : l'état actuel reste servi.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const vide = NextResponse.json({ ok: true, instant: null, desktop: null, mobile: null });
  if (!id || !isStorageConfigured()) return vide;
  try {
    const [captures, projet] = await Promise.all([
      lireCapturesLive().catch(() => ({})),
      projetCapturable(id).catch(() => null),
    ]);
    /* Projet invisible (brouillon, réalisation statique supprimée) :
     * aucun état annoncé, aucune recapture. */
    if (!projet) return vide;
    const capture = captures[id] ?? null;
    /* LA RECAPATURE EN ARRIÈRE-PLAN — après la réponse : le visiteur
     * reçoit d'abord l'état actuel, la capture se fait derrière. */
    after(async () => {
      await rafraichirCaptureLive(id, projet.url).catch(() => null);
    });
    return NextResponse.json({
      ok: true,
      /* L'état de la dernière tentative de recapture (par instance)
       * — la raison d'un instant qui reste null, quand il y en a
       * une. */
      recapture: lireEtatRecapture(id),
      instant: typeof capture?.instant === "number" ? capture.instant : null,
      desktop: capture?.desktop
        ? { largeur: capture.desktop.largeur, hauteur: capture.desktop.hauteur }
        : null,
      mobile: capture?.mobile
        ? { largeur: capture.mobile.largeur, hauteur: capture.mobile.hauteur }
        : null,
    });
  } catch (e) {
    console.warn("[projects/live] état impossible :", e instanceof Error ? e.message : e);
    return vide;
  }
}
