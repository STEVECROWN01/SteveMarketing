"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  Eye,
  ListFilter,
  Loader2,
  MessageSquareQuote,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import {
  BoutonAction,
  BoutonIcone,
  Carte,
  LigneMenu,
  MenuIcone,
  ModaleConfirmation,
  Pastille,
} from "./elements";
import type { AvisClient, StatutAvis } from "@/lib/avis/types";

/**
 * L'ESPACE « AVIS CLIENTS » DU BACK-OFFICE.
 *
 * Les témoignages déposés depuis la page « Laisser un avis » du
 * site public : chaque avis naît EN ATTENTE, est PUBLIÉ (il paraît
 * sur le site — preuve sociale du hero et section témoignages),
 * peut être RETIRÉ (il quitte le site, rempubliable) ou SUPPRIMÉ
 * DÉFINITIVEMENT (corbeille : aucune action possible, la
 * republication est refusée — irréversible).
 *
 * LES LABELS COURTS (demande de l'éditeur) : « En attente »,
 * « Publiés », « Retirés » — et le badge vert des avis publiés dit
 * simplement « En ligne ».
 *
 * LE FILTRE (bouton icône à côté d'Actualiser — demande de
 * l'éditeur) : Tous les avis / En attente / Publiés / Retirés /
 * Supprimés.
 *
 * Le premier bloc affiche le NOMBRE TOTAL D'AVIS de l'espace (« N
 * avis » — demande de l'éditeur : « il faut simplement mettre tel
 * nombre d'avis ») avec la moyenne réelle à gauche.
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

/** Les critères du filtre. */
type CritereAvis = "tous" | StatutAvis;

/** Le badge et le libellé court de chaque statut. */
const STATUTS_AFFICHAGE: Record<StatutAvis, { libelle: string; badge: string; ton: "neutre" | "valide" | "alerte" }> = {
  "en-attente": { libelle: "En attente", badge: "En attente", ton: "alerte" },
  publie: { libelle: "Publiés", badge: "En ligne", ton: "valide" },
  rejete: { libelle: "Retirés", badge: "Retiré", ton: "neutre" },
  supprime: { libelle: "Supprimés", badge: "Supprimé", ton: "neutre" },
};

/** Les cinq étoiles jaunes d'une note (remplies au prorata). */
function EtoilesAvis({ note, taille = 4 }: { note: number; taille?: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const part = Math.max(0, Math.min(1, note - (i - 1)));
        if (part >= 1)
          return <Star key={i} fill="#FACC15" strokeWidth={0} className="h-4 w-4" />;
        if (part <= 0) return <Star key={i} className="h-4 w-4 text-[#525252]" strokeWidth={1.5} />;
        return (
          <span key={i} className="relative inline-flex h-4 w-4 items-center justify-center">
            <Star className="absolute h-4 w-4 text-[#525252]" strokeWidth={1.5} />
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.round(part * 100)}%` }}>
              <Star fill="#FACC15" strokeWidth={0} className="h-4 w-4" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** La photo de profil d'un avis — retombe sur les INITIALES du
 * client si l'avis n'a pas de photo (ou qu'elle ne charge pas). */
function PhotoAvis({ avis, taille = 40 }: { avis: AvisClient; taille?: number }) {
  const [cassee, setCassee] = useState(false);
  const style = { width: `${taille}px`, height: `${taille}px` };
  if (avis.photo && !cassee) {
    return (
      <img
        src={avis.photo}
        alt={`Photo de profil de ${avis.nom}`}
        width={taille}
        height={taille}
        loading="lazy"
        onError={() => setCassee(true)}
        className="shrink-0 rounded-full border border-[#e4e4e4]/25 object-cover"
        style={style}
      />
    );
  }
  const initiales = avis.nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m.charAt(0).toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-[#e4e4e4]/12 font-medium text-[#e4e4e4]"
      style={{ ...style, fontSize: `${Math.round(taille * 0.38)}px` }}
    >
      {initiales || "—"}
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
  /** Le compteur « Avis clients » du panneau vertical se met à jour
   * à l'instant (et le badge suit les dépôts publics). */
  onAvisChangent?: (total: number) => void;
}) {
  const [avis, setAvis] = useState<AvisClient[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [critere, setCritere] = useState<CritereAvis>("tous");
  const [actionEnCours, setActionEnCours] = useState<string | null>(null);
  /* La suppression DÉFINITIVE : confirmation obligatoire. */
  const [suppression, setSuppression] = useState<AvisClient | null>(null);
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);

  const charger = useCallback(
    async (silencieux = false) => {
      if (!silencieux) setChargement(true);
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
        /* le compteur du panneau : le TOTAL des avis ACTIFS (sans
         * les supprimés — ils ne sont plus que dans la corbeille). */
        onAvisChangent?.(liste.filter((a) => a.statut !== "supprime").length);
      } catch {
        setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
      } finally {
        if (!silencieux) setChargement(false);
      }
    },
    [sessionExpiree, onAvisChangent],
  );

  useEffect(() => {
    void charger();
  }, [charger]);

  /** publier / retirer / supprimer un avis. */
  async function agir(avisCible: AvisClient, action: "publier" | "rejeter" | "supprimer") {
    if (actionEnCours) return;
    setActionEnCours(avisCible.id);
    try {
      const res = await fetch("/api/admin/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id: avisCible.id }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; statut?: string; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Action impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      if (action === "supprimer") {
        toast({
          title: "Avis supprimé définitivement",
          description: "Il a quitté le site et l'espace actif — il reste consultable dans la corbeille.",
        });
      } else if (action === "publier") {
        toast({ title: "Avis en ligne", description: "La preuve sociale du hero et la section témoignages suivent." });
      } else {
        toast({ title: "Avis retiré du site", description: "Il reste ici, rempubliable à tout moment." });
      }
      await charger(true);
    } catch {
      toast({ title: "Action indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setActionEnCours(null);
    }
  }

  /** La suppression confirmée. */
  async function confirmerSuppression() {
    if (!suppression || suppressionEnCours) return;
    setSuppressionEnCours(true);
    try {
      await agir(suppression, "supprimer");
      setSuppression(null);
    } finally {
      setSuppressionEnCours(false);
    }
  }

  const actifs = useMemo(() => avis.filter((a) => a.statut !== "supprime"), [avis]);
  const groupes = useMemo(
    () => ({
      "en-attente": actifs.filter((a) => a.statut === "en-attente"),
      publie: actifs.filter((a) => a.statut === "publie"),
      rejete: actifs.filter((a) => a.statut === "rejete"),
      supprime: avis.filter((a) => a.statut === "supprime"),
    }),
    [avis, actifs],
  );

  /* la moyenne réelle des avis PUBLIÉS. */
  const moyennePublies = useMemo(() => {
    const publies = groupes.publie;
    if (publies.length === 0) return null;
    return Math.round((publies.reduce((s, a) => s + a.note, 0) / publies.length) * 10) / 10;
  }, [groupes.publie]);

  /** Les avis affichés selon le filtre. */
  const sections: { cle: StatutAvis; liste: AvisClient[] }[] = useMemo(() => {
    if (critere === "tous") {
      return (["en-attente", "publie", "rejete", "supprime"] as StatutAvis[])
        .map((cle) => ({ cle, liste: groupes[cle] }))
        .filter((s) => s.liste.length > 0);
    }
    return [{ cle: critere, liste: groupes[critere] }];
  }, [critere, groupes]);

  const dateFr = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Avis clients
            <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({actifs.length})</span>
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Les témoignages déposés depuis la page « Laisser un avis » du site — publiés ici, ils font
            vivre la preuve sociale du hero et la section témoignages.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* LE FILTRE — bouton icône à côté d'Actualiser (demande de
              l'éditeur). */}
          <MenuIcone
            titre="Filtrer les avis"
            icone={<ListFilter className="h-5 w-5" aria-hidden="true" />}
            compte={critere === "tous" ? 0 : 1}
          >
            {(fermer) => (
              <>
                {(
                  [
                    { cle: "tous", libelle: "Tous les avis", compte: actifs.length },
                    { cle: "en-attente", libelle: "En attente", compte: groupes["en-attente"].length },
                    { cle: "publie", libelle: "Publiés", compte: groupes.publie.length },
                    { cle: "rejete", libelle: "Retirés", compte: groupes.rejete.length },
                    { cle: "supprime", libelle: "Supprimés", compte: groupes.supprime.length },
                  ] as { cle: CritereAvis; libelle: string; compte: number }[]
                ).map((option) => (
                  <LigneMenu
                    key={option.cle}
                    icone={
                      option.cle === critere ? (
                        <CheckCircle2 className="h-4 w-4 text-[#e4e4e4]" aria-hidden="true" />
                      ) : option.cle === "publie" ? (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      ) : option.cle === "rejete" ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : option.cle === "supprime" ? (
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
                      )
                    }
                    libelle={`${option.libelle} — ${option.compte}`}
                    onClick={() => {
                      setCritere(option.cle);
                      fermer();
                    }}
                  />
                ))}
              </>
            )}
          </MenuIcone>
          <BoutonIcone titre="Actualiser" onClick={() => void charger()} disabled={chargement}>
            <RefreshCw className={`h-4 w-4 ${chargement ? "animate-spin" : ""}`} aria-hidden="true" />
          </BoutonIcone>
        </div>
      </div>

      {chargement && avis.length === 0 ? (
        <Carte className="flex items-center justify-center gap-3 px-6 py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">Lecture des témoignages déposés…</p>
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
            Aucun avis pour l&apos;heure — les témoignages déposés depuis la page « Laisser un avis »
            du site paraîtront ici, en attente de publication.
          </p>
        </Carte>
      ) : (
        <>
          {/* LE PREMIER BLOC — la moyenne réelle à gauche, le NOMBRE
              TOTAL D'AVIS à droite (« N avis », simplement — demande
              de l'éditeur). */}
          <Carte className="mb-5 flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="flex items-center gap-3">
              {moyennePublies !== null ? (
                <>
                  <EtoilesAvis note={moyennePublies} />
                  <span className="font-display text-2xl font-semibold text-white">
                    {moyennePublies.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5
                  </span>
                </>
              ) : (
                <span className="text-sm text-[#c8c8c8]">Aucun avis publié pour l&apos;heure</span>
              )}
            </p>
            <p className="text-sm text-[#c8c8c8]">
              <strong className="font-display text-lg font-semibold text-white">{actifs.length}</strong> avis
              {groupes["en-attente"].length > 0 ? ` · ${groupes["en-attente"].length} en attente` : ""}
            </p>
          </Carte>

          {/* LES SECTIONS PAR STATUT — LIBELLÉS COURTS (demande de
              l'éditeur) : « EN ATTENTE », « PUBLIÉS », « RETIRÉS »,
              « SUPPRIMÉS ». */}
          {sections.map((section) => (
            <div key={section.cle} className="mb-6">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]/70">
                {STATUTS_AFFICHAGE[section.cle].libelle} ({section.liste.length})
              </p>
              {section.liste.length === 0 ? (
                <Carte className="px-5 py-6 text-center text-sm text-[#c8c8c8]/70">
                  {section.cle === "en-attente"
                    ? "Aucun avis en attente."
                    : section.cle === "publie"
                      ? "Aucun avis publié."
                      : section.cle === "rejete"
                        ? "Aucun avis retiré."
                        : "Aucun avis supprimé."}
                </Carte>
              ) : (
                <div className="space-y-3">
                  {section.liste.map((a) => {
                    const affichage = STATUTS_AFFICHAGE[a.statut];
                    return (
                      <Carte key={a.id} className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
                        {/* La photo de profil — à gauche. */}
                        <PhotoAvis avis={a} taille={42} />
                        <div className="min-w-[220px] flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <EtoilesAvis note={a.note} />
                            <p className="text-sm font-semibold text-white">{a.nom}</p>
                            {a.entreprise ? (
                              <span className="text-xs text-[#c8c8c8]">— {a.entreprise}</span>
                            ) : null}
                            <Pastille ton={affichage.ton}>{affichage.badge}</Pastille>
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#d9d9d9]">{a.commentaire}</p>
                          {a.site ? (
                            <a
                              href={a.site}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-block break-all text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                            >
                              {a.site.replace(/^https?:\/\//, "")}
                            </a>
                          ) : null}
                          <p className="mt-1.5 text-[11px] text-[#c8c8c8]/60">{dateFr(a.date)}</p>
                        </div>
                        {/* LES ACTIONS — AUCUNE sur un avis supprimé
                            (la suppression est irréversible). */}
                        {a.statut !== "supprime" ? (
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {a.statut === "publie" ? (
                              <BoutonIcone
                                titre="Retirer du site"
                                onClick={() => void agir(a, "rejeter")}
                                disabled={actionEnCours === a.id}
                              >
                                {actionEnCours === a.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                                )}
                              </BoutonIcone>
                            ) : (
                              <BoutonIcone
                                titre="Publier sur le site"
                                ton="valide"
                                onClick={() => void agir(a, "publier")}
                                disabled={actionEnCours === a.id}
                              >
                                {actionEnCours === a.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Eye className="h-4 w-4" aria-hidden="true" />
                                )}
                              </BoutonIcone>
                            )}
                            <BoutonIcone
                              titre="Supprimer définitivement"
                              ton="danger"
                              onClick={() => setSuppression(a)}
                              disabled={actionEnCours === a.id}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </BoutonIcone>
                          </div>
                        ) : null}
                      </Carte>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </>
      )}

      {/* LA SUPPRESSION DÉFINITIVE — MODALE DE CONFIRMATION qui
          prévient : DÉFINITIVE et IRRÉVERSIBLE. */}
      <ModaleConfirmation
        ouvert={suppression !== null}
        titre="Supprimer cet avis ?"
        message={
          suppression ? (
            <>
              <p>
                L&apos;avis de <strong className="text-white">{suppression.nom}</strong> sera supprimé{" "}
                <strong className="text-white">définitivement</strong> : il quittera le site public, la
                preuve sociale du hero et la section témoignages, ainsi que l&apos;espace actif.
              </p>
              <p className="mt-3 rounded-lg border border-[#ea384c]/30 bg-[#ea384c]/10 px-3.5 py-2.5 text-[13px] text-[#ffdede]">
                Cette suppression est <strong>irréversible</strong> : un avis supprimé ne peut plus être
                republié. Il restera consultable uniquement dans la corbeille (filtre « Supprimés »),
                sans aucune action possible.
              </p>
            </>
          ) : null
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={suppressionEnCours}
        onAnnuler={() => setSuppression(null)}
        onConfirmer={() => void confirmerSuppression()}
      />
    </div>
  );
}
