"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Loader2, MessageSquareQuote, RefreshCw, Star, Trash2, X } from "lucide-react";
import { BoutonAction, BoutonIcone, Carte, ModaleConfirmation, Pastille } from "./elements";
import type { AvisClient } from "@/lib/avis/types";

/**
 * ESPACE « AVIS » DU BACK-OFFICE.
 *
 * La gestion des AVIS CLIENTS du site public : les témoignages
 * déposés depuis la page « Laisser un avis » naissent EN ATTENTE —
 * rien ne paraît sur le site tant qu&apos;ils ne sont pas PUBLIÉS
 * d&apos;ici (pas de témoignage non validé, pas de spam).
 *
 * - PUBLIER : l&apos;avis apparaît immédiatement sur le site (note
 *   moyenne dans le hero + section témoignages) ;
 * - RETIRER DU SITE : l&apos;avis quitte le site mais reste
 *   consultable ici, republiable à tout moment ;
 * - SUPPRIMER : retrait définitif du stockage.
 *
 * Le COMPTEUR du panneau vertical compte les avis EN ATTENTE —
 * ceux qui demandent une action.
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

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

export function EspaceAvis({
  toast,
  sessionExpiree,
  onAvisChangent,
}: {
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Le compteur du panneau vertical (avis EN ATTENTE). */
  onAvisChangent?: (attente: number) => void;
}) {
  const [avis, setAvis] = useState<AvisClient[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [actionEnCours, setActionEnCours] = useState<string | null>(null);
  const [suppression, setSuppression] = useState<AvisClient | null>(null);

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
      onAvisChangent?.(liste.filter((a) => a.statut === "en-attente").length);
    } catch {
      setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
    } finally {
      setChargement(false);
    }
  }, [sessionExpiree, onAvisChangent]);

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
      setAvis((anciens) => anciens.map((x) => (x.id === a.id ? { ...x, statut } : x)));
      onAvisChangent?.(
        avis
          .map((x) => (x.id === a.id ? { ...x, statut } : x))
          .filter((x) => x.statut === "en-attente").length,
      );
      toast({
        title: statut === "publie" ? "Avis publié sur le site" : "Avis retiré du site",
        description:
          statut === "publie"
            ? "La note du hero et la section témoignages se mettent à jour."
            : "L'avis reste consultable ici, republiable à tout moment.",
      });
    } catch {
      toast({ title: "Action indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setActionEnCours(null);
    }
  }

  /** SUPPRIMER définitivement un avis. */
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
      const restants = avis.filter((x) => x.id !== suppression.id);
      setAvis(restants);
      onAvisChangent?.(restants.filter((x) => x.statut === "en-attente").length);
      toast({ title: "Avis supprimé", description: "Il a été définitivement retiré." });
      setSuppression(null);
    } catch {
      toast({ title: "Suppression indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setActionEnCours(null);
    }
  }

  const enAttente = avis.filter((a) => a.statut === "en-attente");
  const publies = avis.filter((a) => a.statut === "publie");
  const retires = avis.filter((a) => a.statut === "rejete");
  const noteMoyenne = publies.length > 0 ? Math.round((publies.reduce((s, a) => s + a.note, 0) / publies.length) * 10) / 10 : null;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Avis clients
            <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({avis.length})</span>
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Les témoignages déposés depuis la page « Laisser un avis » du site — publiés ici, ils
            font vivre la note du hero et la section témoignages.
          </p>
        </div>
        <BoutonAction onClick={() => void charger()} disabled={chargement}>
          <RefreshCw className={`h-4 w-4 ${chargement ? "animate-spin" : ""}`} aria-hidden="true" />
          Actualiser
        </BoutonAction>
      </div>

      {/* Le résumé */}
      {noteMoyenne !== null ? (
        <Carte className="mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <Etoiles note={noteMoyenne} />
            <p className="font-display text-2xl font-semibold text-white">{noteMoyenne.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5</p>
          </div>
          <p className="text-sm text-[#c8c8c8]">
            {publies.length} avis publié{publies.length > 1 ? "s" : ""} sur le site
            {enAttente.length > 0 ? (
              <>
                {" — "}
                <span className="font-semibold text-[#ffe9a3]">
                  {enAttente.length} en attente
                </span>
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
          {[
            { titre: "En attente de publication", liste: enAttente, vide: "Aucun avis en attente." },
            { titre: "Publiés sur le site", liste: publies, vide: "Aucun avis publié pour l'heure." },
            { titre: "Retirés du site", liste: retires, vide: "Aucun avis retiré." },
          ].map((groupe) => (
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
                    <Carte key={a.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Etoiles note={a.note} />
                          <p className="text-sm font-medium text-white">{a.nom}</p>
                          {a.entreprise ? <p className="text-xs text-[#c8c8c8]">— {a.entreprise}</p> : null}
                          <Pastille ton={a.statut === "en-attente" ? "alerte" : a.statut === "publie" ? "valide" : "neutre"}>
                            {a.statut === "en-attente" ? "En attente" : a.statut === "publie" ? "Sur le site" : "Retiré"}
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
              L&apos;avis de <strong className="text-white">{suppression.nom}</strong> sera
              définitivement supprimé (il ne pourra plus être republié). Cette action est définitive.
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
