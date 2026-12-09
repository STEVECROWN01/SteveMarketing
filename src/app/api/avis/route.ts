import { NextRequest, NextResponse } from "next/server";
import { isStorageConfigured } from "@/lib/documents/github";
import { lireAvis, sauvegarderAvis, resumePublic } from "@/lib/avis/stockage";
import type { AvisClient, CriteresAvis } from "@/lib/avis/types";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * API PUBLIQUE DES AVIS CLIENTS (aucune session requise — c'est le
 * site public qui l'appelle).
 *
 * GET → le RÉSUMÉ public : note moyenne, nombre d'avis publiés et
 * témoignages publiés (avec leur photo de profil) — SANS les
 * adresses e-mail (jamais publiques). Sert le hero (bloc de preuve
 * sociale au-dessus du titre) et la section témoignages.
 *
 * POST { nom, email, entreprise?, note, criteres?, commentaire,
 * site?, photo? } → dépose un NOUVEL AVIS. Il naît « EN ATTENTE » :
 * rien n'apparaît sur le site tant qu'il n'est pas APPROUVÉ depuis
 * le back-office. L'E-MAIL est OBLIGATOIRE (moyen de recontacter le
 * client) mais reste PRIVÉ — il n'apparaît jamais sur le site,
 * uniquement dans le back-office. L'ÉVALUATION DÉTAILLÉE (critères
 * notés 1 à 5 : communication, professionnalisme, qualité du
 * travail, respect des délais) voyage avec l'avis. La PHOTO DE
 * PROFIL (data URL JPEG carrée compressée par le navigateur)
 * s'affichera à gauche du nom dans la carte témoignage.
 */

export async function GET() {
  try {
    const resume = await resumePublic();
    return NextResponse.json(resume, {
      /* TEMPS RÉEL (demande de l'éditeur, volet 55) : AUCUN cache —
       * la note, le compteur « — N clients satisfaits » et les
       * témoignages suivent le back-office à l'instant (la réponse
       * part de la mémoire du processus, jamais de GitHub). */
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    console.error("[avis] Lecture impossible :", e);
    return NextResponse.json({ ok: false, moyenne: null, total: 0, avis: [] }, { status: 502 });
  }
}

/* Anti-spam élémentaire : au plus 5 avis déposés par minute par
 * processus (la mémoire suffit pour un site de cette taille). */
let horodatagesDepots: number[] = [];
const MAX_DEPOTS_PAR_MINUTE = 5;

/** Un critère noté de 1 à 5 — ou 0, « non évalué » (demande de
 * l'éditeur : les étoiles du formulaire partent VIDES, chaque
 * critère se note d'un clic ; un critère non touché reste 0, il
 * n'est JAMAIS inventé à la place du client). */
function critereValide(valeur: unknown): number {
  const n = Number(valeur);
  return Number.isFinite(n) && n >= 0 && n <= 5 ? Math.round(n) : 0;
}

/** L'évaluation détaillée (les QUATRE critères, 0 = non évalué). */
function criteresValides(brut: unknown): CriteresAvis | undefined {
  if (!brut || typeof brut !== "object") return undefined;
  const c = brut as Record<string, unknown>;
  return {
    communication: critereValide(c.communication),
    professionnalisme: critereValide(c.professionnalisme),
    qualite: critereValide(c.qualite),
    delais: critereValide(c.delais),
  };
}

/** Une adresse e-mail à un VRAI FORMAT (volet 68 — demande de
 * l'éditeur : « il ne faut pas que l'utilisateur tape juste
 * quelque chose et le système va accepter ») : partie locale
 * classique, domaine à points, TLD d'au moins deux lettres. */
function emailValide(email: unknown): string {
  if (typeof email !== "string") return "";
  const nettoye = email.trim().toLowerCase().slice(0, 160);
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(
    nettoye,
  )
    ? nettoye
    : "";
}

/** Une URL de site livré VALIDE (volet 68) — champ optionnel : vide
 * = absence ; un point = format invalide ; sinon l'URL NORMÉE (le
 * schéma https:// est ajouté s'il manque, pour un lien cliquable). */
function urlSiteValide(site: unknown): { valeur: string; valide: boolean } {
  if (typeof site !== "string" || site.trim() === "") return { valeur: "", valide: true };
  const nettoye = site.trim().slice(0, 300);
  const conforme = /^(https?:\/\/)?([\w-]+\.)+[A-Za-z]{2,}(:\d+)?(\/[^\s]*)?$/.test(nettoye);
  return {
    valeur: /^https?:\/\//i.test(nettoye) ? nettoye : `https://${nettoye}`,
    valide: conforme,
  };
}

/** Une photo de profil valide : data URL image, taille bornée. */
function photoValide(photo: unknown): string | undefined {
  if (typeof photo !== "string" || !photo.startsWith("data:image/")) return undefined;
  /* garde-fou de taille : ~150 Ko maximum de data URL. */
  if (photo.length > 200_000) return undefined;
  return photo.slice(0, 200_000);
}

export async function POST(req: NextRequest) {
  if (!isStorageConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Le recueil d'avis n'est pas encore activé sur le serveur (stockage non configuré). Écrivez plutôt à stevensakpovi@gmail.com — merci !",
      },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  const nom = typeof body?.nom === "string" ? body.nom.trim().slice(0, 80) : "";
  const entreprise =
    typeof body?.entreprise === "string" ? body.entreprise.trim().slice(0, 120) : "";
  const note = Number(body?.note);
  const commentaire =
    typeof body?.commentaire === "string" ? body.commentaire.trim().slice(0, 1200) : "";
  const siteUrl = urlSiteValide(body?.site);
  const photo = photoValide(body?.photo);
  const email = emailValide(body?.email);

  if (!nom || !commentaire || commentaire.length < 10) {
    return NextResponse.json(
      { ok: false, error: "Indiquez votre nom et un témoignage (au moins 10 caractères)." },
      { status: 422 },
    );
  }
  if (!Number.isFinite(note) || note < 1 || note > 5) {
    return NextResponse.json({ ok: false, error: "La note doit être entre 1 et 5 étoiles." }, { status: 422 });
  }
  /* L'E-MAIL EST OBLIGATOIRE (demande de l'éditeur) : il ne sera
   * jamais publié — il sert uniquement à recontacter le client. */
  if (!email) {
    return NextResponse.json(
      { ok: false, error: "Indiquez une adresse e-mail valide — elle ne sera jamais publiée." },
      { status: 422 },
    );
  }
  /* L'URL DU SITE LIVRÉ (volet 68) : optionnelle, mais un VRAI
   * format si elle est remplie — le même contrôle que le
   * formulaire, en renfort côté serveur. */
  if (!siteUrl.valide) {
    return NextResponse.json(
      { ok: false, error: "L'adresse du site livré n'est pas valide (ex. : https://monsite.com)." },
      { status: 422 },
    );
  }

  /* Anti-spam : fenêtre glissante d'une minute. */
  const maintenant = Date.now();
  horodatagesDepots = horodatagesDepots.filter((t) => maintenant - t < 60_000);
  if (horodatagesDepots.length >= MAX_DEPOTS_PAR_MINUTE) {
    return NextResponse.json(
      { ok: false, error: "Trop d'avis à la suite — réessayez dans un instant." },
      { status: 429 },
    );
  }
  horodatagesDepots.push(maintenant);

  try {
    const avis = await lireAvis(true);
    /* LA NOTE RÉELLE, À UNE DÉCIMALE (demande de l'éditeur) : le
     * formulaire envoie la note TOTALE calculée — la moyenne des
     * critères évalués. 4,8 reste 4,8 : fini l'arrondi à l'entier
     * qui affichait « 5/5 » sur le site après approbation. */
    const noteConservee = Math.round(note * 10) / 10;
    const nouveau: AvisClient = {
      id: `avis-${maintenant.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      nom,
      entreprise: entreprise || undefined,
      note: noteConservee,
      commentaire,
      site: siteUrl.valeur || undefined,
      photo,
      email,
      criteres: criteresValides(body?.criteres),
      statut: "en-attente",
      date: new Date().toISOString(),
    };
    avis.unshift(nouveau);
    await sauvegarderAvis(avis);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[avis] Enregistrement impossible :", e);
    return NextResponse.json(
      { ok: false, error: "L'enregistrement a échoué — réessayez dans un instant." },
      { status: 502 },
    );
  }
}
