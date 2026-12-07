import { NextRequest, NextResponse } from "next/server";
import {
  verifySessionToken,
  SESSION_COOKIE,
} from "@/lib/admin-auth";
import {
  isStorageConfigured,
  enregistrerImagesHero,
  lireImagesHero,
  lireImagesHeroDefaut,
  enregistrerImagesHeroDefaut,
} from "@/lib/portfolio/stockage";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * ADMIN — LES IMAGES DU HERO (volet 59, demande de l'éditeur) :
 * « c'est dans ce modal [le visuel du hero, espace Portfolio]
 * qu'on pourra configurer mon image qui est dans le hero du site,
 * l'image version mobile et l'image version desktop ». Chaque
 * version est une DATA URL comprimée par le navigateur (ou null :
 * l'image d'origine du site revient).
 *
 * VOLET 64 — LE GET : la modale ouverte lit D'UN COUP les images
 * ACTUELLES et les images PAR DÉFAUT (demande de l'éditeur : «
 * l'image actuelle sera définie par défaut, et on pourra la
 * restaurer à tout moment »). POST actions :
 * - "enregistrer" : écrit portfolio-site/hero-images.json (le hero
 *   du site suit EN TEMPS RÉEL, sondage) ;
 * - "definir-defaut" : PERSISTE la paire d'images donnée comme
 *   référence par défaut (portfolio-site/hero-images-defaut.json) ;
 * - "restaurer-defaut" : relit la référence par défaut, l'ÉCRIT
 *   dans hero-images.json (restauration effective, un clic) et la
 *   renvoie — works après n'importe quel nombre d'enregistrements.
 */
const TAILLE_MAX = 3_500_000; /* ~3,5 Mo de data URL par image */

function valideImage(v: unknown): v is string | null {
  if (v === null) return true;
  if (typeof v !== "string") return false;
  if (!v.startsWith("data:image/")) return false;
  if (v.length > TAILLE_MAX) return false;
  return true;
}

function nonAutorise() {
  return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
}

function stockageIndisponible() {
  return NextResponse.json(
    { ok: false, error: "Stockage non configuré (GITHUB_DOCS_TOKEN) — voir DEPLOIEMENT.md." },
    { status: 503 },
  );
}

/** GET — les images ACTUELLES du hero + les images PAR DÉFAUT (la
 * modale affiche les premières et garde les secondes pour le bouton
 * de restauration). */
export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return nonAutorise();
  if (!isStorageConfigured()) return stockageIndisponible();
  try {
    const [images, defaut] = await Promise.all([
      lireImagesHero().catch(() => null),
      lireImagesHeroDefaut().catch(() => null),
    ]);
    return NextResponse.json({ ok: true, images, defaut });
  } catch (e) {
    console.error("[admin/hero-images] Lecture impossible :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Lecture impossible." },
      { status: 502 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return nonAutorise();
  if (!isStorageConfigured()) return stockageIndisponible();

  const body = await req.json().catch(() => null);

  /* ---------- VOLET 64 — PERSISTER LA RÉFÉRENCE PAR DÉFAUT ---------- */
  if (body?.action === "definir-defaut") {
    const desktop = body.desktop ?? null;
    const mobile = body.mobile ?? null;
    if (!valideImage(desktop) || !valideImage(mobile)) {
      return NextResponse.json(
        { ok: false, error: "Image par défaut invalide." },
        { status: 422 },
      );
    }
    try {
      await enregistrerImagesHeroDefaut({ desktop, mobile });
      return NextResponse.json({ ok: true, defaut: { desktop, mobile } });
    } catch (e) {
      console.error("[admin/hero-images] Définition du défaut impossible :", e);
      return NextResponse.json(
        { ok: false, error: e instanceof Error ? e.message : "Définition impossible." },
        { status: 502 },
      );
    }
  }

  /* ---------- VOLET 64 — RESTAURER LA RÉFÉRENCE PAR DÉFAUT ---------- */
  if (body?.action === "restaurer-defaut") {
    try {
      let defaut = await lireImagesHeroDefaut(true).catch(() => null);
      if (!defaut) {
        /* Aucune référence persistée (la modale n'a jamais été
         * ouverte depuis ce volet) : les images ACTUELLES deviennent
         * la référence — la restauration est alors neutre mais la
         * référence existe pour la suite. */
        defaut = (await lireImagesHero(true).catch(() => null)) ?? { desktop: null, mobile: null };
        await enregistrerImagesHeroDefaut(defaut);
      }
      await enregistrerImagesHero(defaut);
      return NextResponse.json({ ok: true, images: defaut });
    } catch (e) {
      console.error("[admin/hero-images] Restauration impossible :", e);
      return NextResponse.json(
        { ok: false, error: e instanceof Error ? e.message : "Restauration impossible." },
        { status: 502 },
      );
    }
  }

  /* ---------- ENREGISTRER (comportement d'origine) ---------- */
  if (body?.action !== "enregistrer") {
    return NextResponse.json({ ok: false, error: "Action inconnue." }, { status: 422 });
  }
  const desktop = body.desktop ?? null;
  const mobile = body.mobile ?? null;
  if (!valideImage(desktop) || !valideImage(mobile)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Image invalide (elle doit être un fichier image comprimé, ou vide pour revenir à l'image d'origine).",
      },
      { status: 422 },
    );
  }
  try {
    await enregistrerImagesHero({ desktop, mobile });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[admin/hero-images] Enregistrement impossible :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}
