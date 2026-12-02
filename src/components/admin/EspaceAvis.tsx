"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Filter, Loader2, MessageSquareQuote, RefreshCw, Star, Trash2, X } from "lucide-react";
import { BoutonAction, BoutonActualiser, BoutonIcone, Carte, LigneMenu, MenuIcone, ModaleConfirmation, Pastille } from "./elements";
import type { AvisClient } from "@/lib/avis/types";

/**
 * ESPACE « AVIS » DU BACK-OFFICE.
 *
 * La gestion des AVIS CLIENTS du site public : les témoignages
 * déposés depuis la page « Laisser un avis » naissent EN ATTENTE —
 * rien ne paraît sur le site tant qu'ils ne sont pas PUBLIÉS
 * d'ici (pas de témoignage non validé, pas de spam).
 *
 * - PUBLIER : l'avis apparaît immédiatement sur le site (preuve
 *   sociale du hero + section témoignages) ;
 * - RETIRER : l'avis quitte le site mais reste consultable ici,
 *   republiable à tout moment ;
 * - SUPPRIMER (demande de l'éditeur) : une MODALE DE CONFIRMATION
 *   prévient que l'action est DÉFINITIVE ET IRRÉVERSIBLE — l'avis
 *   quitte le site et l'espace actif, il ne reste consultable que
 *   via le FILTRE « Supprimés ».
 *
 * LE FILTRE (demande de l'éditeur : « il doit y avoir un bouton
 * icône de filtre à côté du bouton d'actualisation ») : tous les
 * avis, ou uniquement les en attente / publiés / retirés /
 * supprimés.
 *
 * LE PREMIER BLOC affiche le TOTAL D'AVIS de l'espace (« tel nombre
 * d'avis, simplement » — demande de l'éditeur) : en attente +
 * publiés + retirés ; les supprimés ne comptent plus.
 *
 * Le COMPTEUR du panneau vertical (prop `onAvisChangent`) suit le
 * NOMBRE TOTAL d'avis actifs — il se met à jour en temps réel.
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

/** Les valeurs du FILTRE des avis. */
type FiltreAvis = "tous" | "en-attente" | "publie" | "rejete" | "supprime";

/** Les étoiles d'une note. */
function Etoiles({ note }: { note: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${note} sur 5 étoiles`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i <= Math.round(note) ? "fill-[#f5b700] text-[#f5b700]" : "text-[#c8c8c8]/40"}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

/** Les initiales d'un nom (« Marie D. » → « MD »). */
function initiales(nom: string): string {
  const parties = nom
    .trim()
    .split(/\s+/)
    .filter((p) => /[a-zA-ZÀ-ÿ0-9]/.test(p))
    .slice(0, 2);
  if (parties.length === 0) return "?";
  return parties.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

/** La photo de profil d'un avis (ou ses initiales), dans les cartes —
 * repli propre si la photo ne charge pas. */
function PhotoAvis({ avis }: { avis: AvisClient }) {
  const [photoOk, setPhotoOk] = useState(true);
  if (avis.photo && photoOk) {
    return (
      <img
        src={avis.photo}
        alt={avis.nom}
        width={72}
        height={72}
        loading="lazy"
        onError={() => setPhotoOk(false)}
        className="h-9 w-9 shrink-0 rounded-full border border-[#e4e4e4]/20 object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 select-none items-center justify-center rounded-full border border-[#e4e4e4]/20 bg-[#2f2f2f] text-[11px] font-medium text-[#e4e4e4]"
    >
      {initiales(avis.nom)}
    </span>
  );
}

export function EspaceAvis({
  toast,
  sessionExpiree,
  onAvisChangent,
}: {
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Le compteur du panneau vertical : le NOMBRE TOTAL d'avis
   * actifs de l'espace (et les en attente pour le tableau de bord). */
  onAvisChangent?: (compte: { total: number; attente: number }) => void;
}) {
  const [avis, setAvis] = useState<AvisClient[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [actionEnCours, setActionEnCours] = useState<string | null>(null);
  const [suppression, setSuppression] = useState<AvisClient | null>(null);
  const [filtre, setFiltre] = useState<FiltreAvis>("tous");

  /** Annonce le compte courant au panneau vertical. */
  const annoncer = useCallback(
    (liste: AvisClient[]) => {
      const actifs = liste.filter((a) => a.statut !== "supprime");
      onAvisChangent?.({
        total: actifs.length,
        attente: actifs.filter((a) => a.statut === "en-attente").length,
      });
    },
    [onAvisChangent],
  );

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch("/api/admin/avis", { cache: "no-store" });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; avis?: AvisClient[]; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setErreur(data?.error ?? "Lecture impossible.");
        return;
      }
      const liste = data.avis ?? [];
      setAvis(liste);
      annoncer(liste);
    } catch {
      setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
    } finally {
      setChargement(false);
    }
  }, [sessionExpiree, annoncer]);

  useEffect(() => {
    void charger();
  }, [charger]);

  /** PUBLIER / RETIRER DU SITE un avis. */
  async function changerStatut(a: AvisClient, statut: "publie" | "rejete") {
    setActionEnCours(a.id);
    try {
      const res = await fetch("/api/admin/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: statut === "publie" ? "publier" : "rejeter", id: a.id }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Action impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      const nouveaux = avis.map((x) => (x.id === a.id ? { ...x, statut } : x));
      setAvis(nouveaux);
      annoncer(nouveaux);
      toast({
        title: statut === "publie" ? "Avis en ligne" : "Avis retiré du site",
        description:
          statut === "publie"
            ? "La preuve sociale du hero et la section témoignages se mettent à jour."
            : "L'avis reste consultable ici, republiable à tout moment.",
      });
    } catch {
      toast({ title: "Action indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setActionEnCours(null);
    }
  }

  /** SUPPRIMER définitivement un avis (après confirmation). */
  async function supprimerAvis() {
    if (!suppression || actionEnCours) return;
    setActionEnCours(suppression.id);
    try {
      const res = await fetch("/api/admin/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "supprimer", id: suppression.id }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Suppression impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      const nouveaux = avis.map((x) => (x.id === suppression.id ? { ...x, statut: "supprime" as const } : x));
      setAvis(nouveaux);
      annoncer(nouveaux);
      toast({
        title: "Avis supprimé définitivement",
        description: "Il a quitté le site et l'espace actif — cette action est irréversible.",
      });
      setSuppression(null);
    } catch {
      toast({ title: "Suppression indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setActionEnCours(null);
    }
  }

  /* Les comptes par statut (les supprimés sont hors espace actif). */
  const enAttente = avis.filter((a) => a.statut === "en-attente");
  const publies = avis.filter((a) => a.statut === "publie");
  const retires = avis.filter((a) => a.statut === "rejete");
  const supprimes = avis.filter((a) => a.statut === "supprime");
  const actifs = avis.filter((a) => a.statut !== "supprime");
  const noteMoyenne = publies.length > 0 ? Math.round((publies.reduce((s, a) => s + a.note, 0) / publies.length) * 10) / 10 : null;

  /* Les groupes affichés selon le FILTRE choisi. */
  const groupes: { titre: string; liste: AvisClient[]; vide: string }[] =
    filtre === "tous"
      ? [
          { titre: "En attente", liste: enAttente, vide: "Aucun avis en attente." },
          { titre: "Publiés", liste: publies, vide: "Aucun avis publié pour l'heure." },
          { titre: "Retirés", liste: retires, vide: "Aucun avis retiré." },
        ]
      : filtre === "en-attente"
        ? [{ titre: "En attente", liste: enAttente, vide: "Aucun avis en attente." }]
        : filtre === "publie"
          ? [{ titre: "Publiés", liste: publies, vide: "Aucun avis publié pour l'heure." }]
          : filtre === "rejete"
            ? [{ titre: "Retirés", liste: retires, vide: "Aucun avis retiré." }]
            : [{ titre: "Supprimés", liste: supprimes, vide: "Aucun avis supprimé." }];

  /* Le libellé du filtre courant (info-bulle du bouton). */
  const libelleFiltre: Record<FiltreAvis, string> = {
    tous: "Tous les avis",
    "en-attente": "En attente",
    publie: "Publiés",
    rejete: "Retirés",
    supprime: "Supprimés",
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Avis clients
            <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({actifs.length})</span>
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Les témoignages déposés depuis la page « Laisser un avis » du site — publiés ici, ils
            font vivre la preuve sociale du hero et la section témoignages.
          </p>
        </div>
        {/* LE FILTRE (bouton icône) À CÔTÉ DU BOUTON D'ACTUALISATION
            (demande de l'éditeur) — mêmes menus déroulants que le
            reste du back-office : jamais hors de l'écran. */}
        <div className="flex items-center gap-2">
          <MenuIcone
            titre={`Filtrer les avis (${libelleFiltre[filtre].toLowerCase()})`}
            icone={<Filter className="h-4 w-4" aria-hidden="true" />}
            largeur="w-64"
            compte={filtre === "tous" ? 0 : groupes[0]?.liste.length ?? 0}
          >
            {(fermer) => (
              <>
                {(
                  [
                    { cle: "tous" as FiltreAvis, libelle: "Tous les avis", note: `${actifs.length} avis actifs` },
                    { cle: "en-attente" as FiltreAvis, libelle: "En attente", note: `${enAttente.length} à valider` },
                    { cle: "publie" as FiltreAvis, libelle: "Publiés", note: `${publies.length} en ligne` },
                    { cle: "rejete" as FiltreAvis, libelle: "Retirés", note: `${retires.length} hors ligne` },
                    { cle: "supprime" as FiltreAvis, libelle: "Supprimés", note: `${supprimes.length} définitivement supprimés` },
                  ] as { cle: FiltreAvis; libelle: string; note: string }[]
                ).map((option) => (
                  <LigneMenu
                    key={option.cle}
                    icone={filtre === option.cle ? <Check className="h-4 w-4 text-[#e4e4e4]" aria-hidden="true" /> : <span className="inline-block h-4 w-4" aria-hidden="true" />}
                    libelle={option.libelle}
                    note={option.note}
                    onClick={() => {
                      setFiltre(option.cle);
                      fermer();
                    }}
                  />
                ))}
              </>
            )}
          </MenuIcone>
          <BoutonActualiser onClick={() => void charger()} enCours={chargement} />
        </div>
      </div>

      {/* Le résumé : LE NOMBRE TOTAL D'AVIS de l'espace (demande de
          l'éditeur : « il faut simplement mettre tel nombre d'avis » —
          en attente + publiés + retirés, tout) à droite, la moyenne
          réelle des avis EN LIGNE à gauche. */}
      {avis.length > 0 ? (
        <Carte className="mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            {noteMoyenne !== null ? (
              <>
                <Etoiles note={noteMoyenne} />
                <p className="font-display text-2xl font-semibold text-white">{noteMoyenne.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5</p>
              </>
            ) : (
              <p className="text-sm text-[#c8c8c8]">Aucun avis en ligne pour l&apos;instant.</p>
            )}
          </div>
          <p className="text-sm text-[#c8c8c8]">
            <span className="font-semibold text-white">
              {actifs.length} avis
            </span>
            {enAttente.length > 0 ? (
              <>
                {" — "}
                <span className="font-semibold text-[#ffe9a3]">{enAttente.length} en attente</span>
              </>
            ) : null}
          </p>
        </Carte>
      ) : null}

      {chargement ? (
        <Carte className="flex items-center justify-center gap-3 px-6 py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">Lecture des avis…</p>
        </Carte>
      ) : erreur && avis.length === 0 ? (
        <Carte className="p-8 text-center">
          <p className="text-sm text-[#ffdede]">{erreur}</p>
          <div className="mt-4">
            <BoutonAction onClick={() => void charger()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Réessayer
            </BoutonAction>
          </div>
        </Carte>
      ) : avis.length === 0 ? (
        <Carte className="p-10 text-center">
          <MessageSquareQuote className="mx-auto h-8 w-8 text-[#c8c8c8]/50" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#c8c8c8]">
            Aucun avis pour l&apos;heure — la page « Laisser un avis » du site les recueillera.
          </p>
        </Carte>
      ) : (
        <div className="space-y-6">
          {groupes.map((groupe) => (
            <div key={groupe.titre}>
              <p className="mb-2.5 text-xs font-semibold tracking-[0.16em] text-[#8a8a8a] uppercase">
                {groupe.titre} ({groupe.liste.length})
              </p>
              {groupe.liste.length === 0 ? (
                <p className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-4 py-3 text-xs text-[#c8c8c8]/60">
                  {groupe.vide}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {groupe.liste.map((a) => (
                    <Carte key={a.id} className={`flex flex-wrap items-start justify-between gap-3 p-4 ${a.statut === "supprime" ? "opacity-70" : ""}`}>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          {/* la photo de profil du client, à gauche du nom */}
                          <PhotoAvis avis={a} />
                          <Etoiles note={a.note} />
                          <p className="text-sm font-medium text-white">{a.nom}</p>
                          {a.entreprise ? <p className="text-xs text-[#c8c8c8]">— {a.entreprise}</p> : null}
                          <Pastille
                            ton={a.statut === "en-attente" ? "alerte" : a.statut === "publie" ? "valide" : "neutre"}
                            title={a.statut === "publie" ? "Cet avis est visible sur le site" : a.statut === "en-attente" ? "Cet avis attend votre validation" : a.statut === "rejete" ? "Cet avis a été retiré du site" : "Cet avis a été définitivement supprimé"}
                          >
                            {a.statut === "en-attente" ? "En attente" : a.statut === "publie" ? "En ligne" : a.statut === "rejete" ? "Retiré" : "Supprimé"}
                          </Pastille>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#d9d9d9]">{a.commentaire}</p>
                        <p className="mt-1.5 text-[11px] text-[#c8c8c8]/60">
                          {new Date(a.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                          {a.site ? (
                            <>
                              {" — "}
                              <a href={a.site} target="_blank" rel="noopener noreferrer" className="underline decoration-[#c8c8c8]/40 underline-offset-2 hover:decoration-[#c8c8c8]">
                                {a.site.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                              </a>
                            </>
                          ) : null}
                        </p>
                      </div>
                      {/* Un avis SUPPRIMÉ n'a plus AUCUNE action :
                          la suppression est irréversible (demande de
                          l'éditeur) — il reste consultable ici. */}
                      {a.statut !== "supprime" ? (
                        <div className="flex shrink-0 items-center gap-1.5">
                          {a.statut !== "publie" ? (
                            <BoutonIcone
                              titre={a.statut === "en-attente" ? "Publier sur le site" : "Republier sur le site"}
                              ton="valide"
                              onClick={() => void changerStatut(a, "publie")}
                              disabled={actionEnCours === a.id}
                            >
                              {actionEnCours === a.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Check className="h-4 w-4" aria-hidden="true" />
                              )}
                            </BoutonIcone>
                          ) : (
                            <BoutonIcone
                              titre="Retirer du site"
                              onClick={() => void changerStatut(a, "rejete")}
                              disabled={actionEnCours === a.id}
                            >
                              {actionEnCours === a.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <X className="h-4 w-4" aria-hidden="true" />
                              )}
                            </BoutonIcone>
                          )}
                          <BoutonIcone titre="Supprimer définitivement" ton="danger" onClick={() => setSuppression(a)}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </BoutonIcone>
                        </div>
                      ) : null}
                    </Carte>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ModaleConfirmation
        ouvert={suppression !== null}
        titre="Supprimer cet avis ?"
        message={
          suppression ? (
            <p className="leading-relaxed">
              Voulez-vous vraiment supprimer l&apos;avis de{" "}
              <strong className="text-white">{suppression.nom}</strong> ? Cet avis sera
              définitivement supprimé — il quittera le site et l&apos;espace actif, et ne pourra
              plus être republié. <strong className="text-[#ffdede]">Cette action est irréversible.</strong>
            </p>
          ) : null
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={actionEnCours === suppression?.id}
        onAnnuler={() => setSuppression(null)}
        onConfirmer={() => void supprimerAvis()}
      />
    </div>
  );
}
