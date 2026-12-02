import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { isStorageConfigured } from "@/lib/documents/github";
import { lireClients, sauvegarderClients, enfileEcriture } from "@/lib/prospects/stockage-clients";
import type { ClientEnregistre, StatutClient, TravailClient } from "@/lib/prospects/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * L'ESPACE « CLIENTS » DU BACK-OFFICE.
 *
 * Les prospects SIGNÉS (choix du devis correspondant) deviennent
 * CLIENTS : ils disparaissent de l'espace Prospects et vivent ici,
 * avec leurs documents commerciaux liés, le suivi du chantier et le
 * travail livré (URL + captures, publication portfolio).
 *
 * GET → { ok, clients } (du plus récent au plus ancien) ;
 * GET ?compte=1 → { ok, total } (compteur du panneau vertical) ;
 * POST { action: "creer", client } → ajoute un client À LA MAIN
 *   (nom, entreprise, ville, téléphone, email, activité, où il a été
 *   trouvé…) avec rattachement possible à un devis existant ;
 * POST { action: "maj", id, ...champs } → met à jour un client
 *   (statut du chantier, notes…) ;
 * POST { action: "travail", id, travail, publierPortfolio? } →
 *   enregistre le travail livré (URL + captures desktop/mobile) et
 *   le PUBLIE OPTIONNELLEMENT dans le portfolio du site public ;
 * POST { action: "supprimer", id } → retire le client (après
 *   confirmation côté interface).
 */

const STATUTS_VALIDES: StatutClient[] = ["nouveau", "en-cours", "livre", "termine"];

function texte(v: unknown, max = 160): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function nomClient(clients: ClientEnregistre[], id: string): string {
  const c = clients.find((x) => x.id === id);
  return c?.entreprise ?? c?.nom ?? "Client";
}

export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }
  if (!isStorageConfigured()) {
    if (new URL(req.url).searchParams.get("compte") === "1") {
      return NextResponse.json({ ok: true, total: 0 });
    }
    return NextResponse.json({
      ok: true,
      clients: [],
      stockageConfigure: false,
      erreur: "Stockage GitHub non configuré (GITHUB_DOCS_TOKEN) — voir DEPLOIEMENT.md.",
    });
  }
  try {
    const clients = await lireClients();
    if (new URL(req.url).searchParams.get("compte") === "1") {
      return NextResponse.json({ ok: true, total: clients.length });
    }
    return NextResponse.json({ ok: true, clients, stockageConfigure: true });
  } catch (e) {
    console.error("[admin/clients] Liste impossible :", e);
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
      { ok: false, error: "Stockage des clients non configuré (voir DEPLOIEMENT.md)." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  const action = typeof body?.action === "string" ? body.action : "";

  try {
    /* --- AJOUT D'UN CLIENT À LA MAIN --- */
    if (action === "creer") {
      const c = body?.client ?? body;
      const nom = texte(c.nom);
      if (!nom) {
        return NextResponse.json(
          { ok: false, error: "Le nom du client est indispensable." },
          { status: 422 },
        );
      }
      const client: ClientEnregistre = {
        id: `client-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        creeLe: new Date().toISOString(),
        origine: "manuel",
        nom,
        entreprise: texte(c.entreprise) || undefined,
        ville: texte(c.ville) || undefined,
        pays: texte(c.pays) || undefined,
        telephone: texte(c.telephone) || undefined,
        email: texte(c.email) || undefined,
        activite: texte(c.activite, 300) || undefined,
        source: texte(c.source) || undefined,
        siteWeb: texte(c.siteWeb, 300) || undefined,
        /* le NOUVEAU SITE CRÉÉ pour ce client (vide tant que le site
         * n'est pas livré) — champ distinct du site actuel (demande
         * de l'éditeur). */
        nouveauSiteWeb: texte(c.nouveauSiteWeb, 300) || undefined,
        devisNumero: texte(c.devisNumero) || undefined,
        statut: "nouveau",
        notes: texte(c.notes, 2000) || undefined,
      };
      const clients = await lireClients(true);
      clients.unshift(client);
      await sauvegarderClients(clients);
      return NextResponse.json({ ok: true, client, total: clients.length });
    }

    /* --- MISE À JOUR (statut du chantier, notes, coordonnées…) --- */
    if (action === "maj") {
      const id = texte(body?.id, 80);
      if (!id) return NextResponse.json({ ok: false, error: "Client introuvable." }, { status: 422 });
      const c = body?.client ?? body;
      const majStatut = texte(c.statut, 20) as StatutClient | "";
      await enfileEcriture(async () => {
        const clients = await lireClients(true);
        const client = clients.find((x) => x.id === id);
        if (!client) throw new Error("Client introuvable.");
        if (majStatut && STATUTS_VALIDES.includes(majStatut)) client.statut = majStatut;
        if (typeof c.notes === "string") client.notes = c.notes.trim().slice(0, 2000) || undefined;
        if (typeof c.devisNumero === "string")
          client.devisNumero = c.devisNumero.trim().slice(0, 40) || undefined;
        if (typeof c.ville === "string") client.ville = c.ville.trim().slice(0, 120) || undefined;
        if (typeof c.telephone === "string")
          client.telephone = c.telephone.trim().slice(0, 60) || undefined;
        if (typeof c.email === "string") client.email = c.email.trim().slice(0, 160) || undefined;
        if (typeof c.activite === "string")
          client.activite = c.activite.trim().slice(0, 300) || undefined;
        if (typeof c.siteWeb === "string") client.siteWeb = c.siteWeb.trim().slice(0, 300) || undefined;
        if (typeof c.nouveauSiteWeb === "string")
          client.nouveauSiteWeb = c.nouveauSiteWeb.trim().slice(0, 300) || undefined;
        await sauvegarderClients(clients);
      });
      return NextResponse.json({ ok: true });
    }

    /* --- TRAVAIL LIVRÉ : URL + captures desktop/mobile, avec
     * publication OPTIONNELLE dans le portfolio du site public. --- */
    if (action === "travail") {
      const id = texte(body?.id, 80);
      const t = body?.travail ?? {};
      const url = texte(t.url, 300);
      if (!id) return NextResponse.json({ ok: false, error: "Client introuvable." }, { status: 422 });
      if (!url) return NextResponse.json({ ok: false, error: "URL du travail manquante." }, { status: 422 });

      /* Publication portfolio (optionnelle) : le projet est créé
       * PUBLIÉ dans le portfolio du site public (même stockage que
       * l'espace Portfolio — captures, titre, description). */
      let publie = false;
      if (body?.publierPortfolio === true) {
        const { enregistrerProjet } = await import("@/lib/portfolio/stockage");
        const { slugifier } = await import("@/lib/portfolio/types");
        const bureau = t.desktop && typeof t.desktop.data === "string" ? t.desktop : null;
        const mobile = t.mobile && typeof t.mobile.data === "string" ? t.mobile : null;
        if (!bureau) {
          return NextResponse.json(
            { ok: false, error: "Publication impossible : capture ordinateur manquante." },
            { status: 422 },
          );
        }
        const clientsPourNom = await lireClients(true);
        const maintenant = new Date().toISOString();
        await enregistrerProjet({
          id: slugifier(texte(t.titre, 80) || url),
          nom: texte(t.titre, 80) || url,
          categorie: texte(t.titre, 80) || url,
          description:
            texte(t.description, 400) || `${nomClient(clientsPourNom, id)} — ${url}`,
          cta: "Voir Le Site",
          url,
          statut: "publie",
          desktop: bureau,
          mobile,
          createdAt: maintenant,
          updatedAt: maintenant,
        });
        publie = true;
      }

      await enfileEcriture(async () => {
        const clients = await lireClients(true);
        const client = clients.find((x) => x.id === id);
        if (!client) throw new Error("Client introuvable.");
        const travail: TravailClient = {
          url,
          titre: texte(t.titre, 120) || undefined,
          description: texte(t.description, 600) || undefined,
          desktop: t.desktop && typeof t.desktop.data === "string" ? t.desktop : null,
          mobile: t.mobile && typeof t.mobile.data === "string" ? t.mobile : null,
          publiePortfolio: publie || client.travail?.publiePortfolio,
          ajouteLe: new Date().toISOString(),
        };
        client.travail = travail;
        if (client.statut === "nouveau" || client.statut === "en-cours") client.statut = "livre";
        await sauvegarderClients(clients);
      });
      return NextResponse.json({ ok: true, publie });
    }

    /* --- RETRAIT D'UN CLIENT (confirmation côté interface) --- */
    if (action === "supprimer") {
      const id = texte(body?.id, 80);
      if (!id) return NextResponse.json({ ok: false, error: "Client introuvable." }, { status: 422 });
      const restants = await enfileEcriture(async () => {
        const clients = await lireClients(true);
        const apres = clients.filter((x) => x.id !== id);
        if (apres.length === clients.length) throw new Error("Client introuvable.");
        await sauvegarderClients(apres);
        return apres;
      });
      return NextResponse.json({ ok: true, restants: restants.length });
    }

    return NextResponse.json({ ok: false, error: "Action inconnue." }, { status: 422 });
  } catch (e) {
    console.error("[admin/clients] Erreur :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}
