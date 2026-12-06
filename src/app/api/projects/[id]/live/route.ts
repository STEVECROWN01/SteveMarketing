import { NextResponse } from "next/server";
import { isStorageConfigured, lireCapturesLive } from "@/lib/portfolio/stockage";
import { projetCapturable, rafraichirCaptureLive, lireEtatRecapture } from "@/lib/portfolio/captures-live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/* LA RECAPTURE SYNCHRONE partage la durée de vie de CETTE invocation
 * (20 à 40 s, Chromium à froid compris — même marge que la capture
 * manuelle du back-office). Le travail APRÈS la réponse (after())
 * a été mesuré en production : l'hébergeur coupe le travail de fond
 * ~30 s après la réponse, la capture mourait en plein vol — la
 * page déclenche donc la capture par ?capturer=1 et le navigateur
 * maintient la requête ouverte, la fonction garde sa marge. */
export const maxDuration = 60;

/**
 * GET /api/projects/<id>/live — L'ÉTAT DE LA CAPTURE AUTOMATIQUE
 * « EN DIRECT » d'un projet (volet 60, demande de l'éditeur : les
 * mockups des pages de présentation des projets doivent être EN
 * TEMPS RÉEL — le serveur recapture périodiquement les sites
 * réels).
 *
 * Réponse LÉGÈRE (aucun octet d'image) : { ok, capturable, instant,
 * desktop: {largeur, hauteur} | null, mobile: {…} | null,
 * recapture }. `instant` (epoch ms) sert de JETON DE FRAÎCHEUR : la
 * page de projet le sonde (au montage, toutes les 20 s, au retour
 * sur l'onglet) et sert l'image par /api/projects/<id>/<slot>?v=
 * <instant> — quand une recapture atterrit, l'image change SANS
 * RECHARGEMENT. `capturable` dit si le projet peut être recapturé
 * (visible : publié / statique non supprimé) ; `recapture` porte
 * l'état de la dernière tentative (en cours, instant de départ,
 * erreur éventuelle — un échec n'est jamais silencieux).
 *
 * GET /api/projects/<id>/live?capturer=1 — LA RECAPTURE ELLE-MÊME,
 * SYNCHRONE : la page la déclenche quand son sondage voit une
 * capture absente ou périmée (TTL d'une heure, verrou par projet) ;
 * la requête reste ouverte le temps de la capture (le navigateur
 * l'attend sans bloquer le sondage), et le sondage suivant voit la
 * nouvelle capture. Les erreurs sont servies dans `recapture`
 * (jamais de page cassée).
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const capturer = new URL(req.url).searchParams.get("capturer") === "1";
  const vide = NextResponse.json({
    ok: true,
    capturable: false,
    instant: null,
    desktop: null,
    mobile: null,
  });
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

    /* LA RECAPTURE SYNCHRONE — demandée explicitement (?capturer=1)
     * par la page : la fonction reste en vie le temps de la prise
     * (TTL et verrou dans lib/portfolio/captures-live.ts — une
     * recapture par heure et par projet au plus). */
    if (capturer) {
      await rafraichirCaptureLive(id, projet.url).catch(() => null);
      const fraiches = await lireCapturesLive(true).catch(() => ({}));
      const nouvelle = fraiches[id] ?? null;
      return NextResponse.json({
        ok: true,
        capturable: true,
        recapture: lireEtatRecapture(id),
        instant: typeof nouvelle?.instant === "number" ? nouvelle.instant : null,
        desktop: nouvelle?.desktop
          ? { largeur: nouvelle.desktop.largeur, hauteur: nouvelle.desktop.hauteur }
          : null,
        mobile: nouvelle?.mobile
          ? { largeur: nouvelle.mobile.largeur, hauteur: nouvelle.mobile.hauteur }
          : null,
      });
    }

    return NextResponse.json({
      ok: true,
      capturable: true,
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
