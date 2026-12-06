import { NextRequest, NextResponse } from "next/server";
import { lireProjet, lireCapturesLive, isStorageConfigured } from "@/lib/portfolio/stockage";
import { PROJECTS } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/projects/<id>/<desktop|mobile> — IMAGE d'un projet,
 * servie depuis le stockage GitHub privé.
 *
 * Public pour les projets PUBLIÉS uniquement (un brouillon n'est
 * jamais exposé : 404). Cache navigateur/edge long (l'image ne
 * change qu'à la mise à jour du projet — l'URL reste stable, le
 * jeton ?v= la fait varier).
 *
 * VOLET 60 — LES CAPTURES « EN DIRECT » (demande de l'éditeur :
 * les mockups des pages de présentation doivent être EN TEMPS
 * RÉEL) : quand le projet a une CAPTURE AUTOMATIQUE plus récente
 * que sa capture manuelle (portfolio-site/captures-live.json, mise
 * à jour par la recapture périodique du serveur), c'EST ELLE qui
 * est servie — la page reflète ainsi le site RÉEL.
 *
 * Les RÉALISATIONS STATIQUES du site (sans projet admin) y passent
 * AUSSI : leur capture automatique est servie si elle existe, sinon
 * la route REDIRIGE vers le fichier d'origine du site (l'asset
 * statique) — l'URL reste stable pour la page de projet.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; slot: string }> },
) {
  const { id, slot } = await params;
  if (slot !== "desktop" && slot !== "mobile") {
    return NextResponse.json({ ok: false, error: "Emplacement inconnu." }, { status: 404 });
  }
  if (!isStorageConfigured()) {
    return NextResponse.json({ ok: false, error: "Non configuré." }, { status: 404 });
  }
  try {
    const projet = await lireProjet(id);
    if (projet && projet.statut !== "publie") {
      /* brouillon (ou réalisation statique convertie : masquée). */
      return NextResponse.json({ ok: false, error: "Projet introuvable." }, { status: 404 });
    }

    /* La capture AUTOMATIQUE du projet, si elle existe. */
    const captures = await lireCapturesLive().catch(() => ({}));
    const live = captures[id] ?? null;
    const auto = live?.[slot] ?? null;

    /* --- PROJET ADMIN PUBLIÉ : la plus RÉCENTE des deux captures
     *     (automatique vs manuelle — l'heure d'enregistrement du
     *     projet tient lieu d'horodatage de sa capture manuelle). */
    if (projet) {
      const manuelle = slot === "desktop" ? projet.desktop : projet.mobile;
      const instantManuel = projet.updatedAt ? Date.parse(projet.updatedAt) : 0;
      const image =
        auto && (!manuelle || live!.instant >= instantManuel) ? auto : manuelle;
      if (!image?.data) {
        return NextResponse.json({ ok: false, error: "Image introuvable." }, { status: 404 });
      }
      const octets = Buffer.from(image.data, "base64");
      return new NextResponse(new Uint8Array(octets), {
        status: 200,
        headers: {
          "Content-Type": image.mime || "image/webp",
          "Content-Length": String(octets.length),
          "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        },
      });
    }

    /* --- RÉALISATION STATIQUE : sa capture automatique si elle
     *     existe, sinon REDIRECTION vers le fichier d'origine. */
    if (auto?.data) {
      const octets = Buffer.from(auto.data, "base64");
      return new NextResponse(new Uint8Array(octets), {
        status: 200,
        headers: {
          "Content-Type": auto.mime || "image/webp",
          "Content-Length": String(octets.length),
          "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        },
      });
    }
    const statique = (PROJECTS as unknown as Record<string, unknown>[]).find((p) => p.id === id);
    const chemin = statique ? String(statique[slot] ?? "") : "";
    if (chemin.startsWith("/")) {
      return NextResponse.redirect(new URL(chemin, _req.url), 307);
    }
    return NextResponse.json({ ok: false, error: "Projet introuvable." }, { status: 404 });
  } catch (e) {
    console.warn("[projects] image impossible :", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "Image indisponible." }, { status: 502 });
  }
}
