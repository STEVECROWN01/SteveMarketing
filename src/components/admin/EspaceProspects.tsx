"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Globe, Loader2, RefreshCw, Trash2, Users } from "lucide-react";
import { BoutonAction, Carte, ModaleContenu, Pastille } from "./elements";
import type { LotProspects, ProspectEnregistre } from "@/lib/prospects/types";
import { VERDICTS_LIBELLES } from "@/lib/scraping/qualite-site";

/**
 * VOLET 29 (28/11/2026) — ESPACE « PROSPECTS » DU BACK-OFFICE.
 *
 * VOLET 35 (30/11/2026) — SIMPLIFICATION DEMANDÉE PAR L'ÉDITEUR :
 *  - les colonnes SUIVI et AUDIT disparaissent du tableau ;
 *  - le bouton ANALYSER apparaît AU SURVOL de la rangée du prospect :
 *    le contenu de la rangée se GRISSE légèrement et le bouton
 *    s'affiche par-dessus — uniquement pour les entreprises QUI ONT
 *    UN SITE WEB (c'est le site qu'on analyse) ;
 *  - on peut SÉLECTIONNER des prospects pour les supprimer, ou TOUT
 *    SUPPRIMER — chaque suppression demande une CONFIRMATION par
 *    modale d'avertissement.
 *
 * Les données restent enregistrées dans le dépôt GitHub privé de
 * stockage du back-office : prospects/prospects.json (source de
 * vérité) et prospects/prospects.xlsx, mis à jour à chaque
 * modification — on ne les perd jamais.
 *
 * VOLET 39 (30/11/2026) — AFFICHAGE INSTANTANÉ (demande de
 * l'éditeur : « quand on ouvre l'espace des prospects, ça prend
 * trop de temps pour s'afficher »). Cause mesurée : chaque
 * ouverture attendait l'aller-retour complet serveur → API
 * GitHub (1 à 3 s de spinner), même quand les données venaient
 * d'être lues. Correctif « stale-while-revalidate » :
 *  - les derniers lots lus restent en MÉMOIRE (portée module :
 *  le panneau se rouvre instantanément tant que le site reste
 *  chargé) ;
 *  - à l'ouverture, le tableau s'affiche IMMÉDIATEMENT depuis
 *  cette mémoire, et un rafraîchissement SILENCIEUX vers GitHub
 *  part en arrière-plan — les données fraîches (dernier import
 *  du scraping compris) remplacent les anciennes dès qu'elles
 *  arrivent, sans jamais faire disparaître le tableau ;
 *  - le grand spinner ne s'affiche plus que au TOUT PREMIER
 *  chargement (aucune donnée connue) ;
 *  - la sélection est préservée sur les rafraîchissements (seuls
 *  les prospects disparus de la source en sortent) ;
 *  - si le rafraîchissement échoue alors que des données
 *  s'affichent, le tableau RESTE et un bandeau explique que les
 *  dernières données connues sont affichées.
 */

/** VOLET 39 — mémoire des derniers lots lus (partagée entre les
 *  montages du panneau tant que la page est chargée). */
let cacheLots: LotProspects[] | null = null;

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

/** Le prospect passé à l'audit (pour l'email personnalisé). */
export type ProspectAmorce = {
  url: string;
  nom: string;
  dirigeant?: string;
  email?: string;
  nicheProspection?: string;
  niche?: string;
};

/** La date du lot, en écriture lisible. */
function dateLotFr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${date} ${heure}`;
}

function texteOu(texte?: string, replique = "Non trouvé"): string {
  return texte && texte.trim() ? texte : replique;
}

export function EspaceProspects({
  toast,
  sessionExpiree,
  onAnalyser,
  rafraichir,
}: {
  stockageConfigure: boolean;
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Ouvre l'audit du site du prospect — l'URL est PRÉREMPLIE et
   *  l'email personnalisé y sera proposé à partir du rapport. */
  onAnalyser: (prospect: ProspectAmorce) => void;
  /** Clé changée par l'appelant pour forcer le rechargement. */
  rafraichir: number;
}) {
  /* VOLET 39 — amorcée depuis la mémoire au remontage : le tableau
   *  est rendu DÈS LA PREMIÈRE IMAGE ; « chargement » ne vaut vrai
   *  que si rien n'est encore connu (première ouverture). */
  const [lots, setLots] = useState<LotProspects[]>(() => cacheLots ?? []);
  const [chargement, setChargement] = useState(() => cacheLots === null);
  const [erreur, setErreur] = useState<string | null>(null);

  /* VOLET 35 — SÉLECTION pour la suppression + modales de
   * confirmation (« Supprimer la sélection » / « Tout supprimer »). */
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);
  const [modaleSelection, setModaleSelection] = useState(false);
  const [modaleTout, setModaleTout] = useState(false);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const res = await fetch("/api/admin/prospects", { cache: "no-store" });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; lots?: LotProspects[]; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setErreur(data?.error ?? "Lecture impossible.");
        return;
      }
      setLots(data.lots ?? []);
      cacheLots = data.lots ?? []; /* VOLET 39 : mémoire à jour */
      /* VOLET 39 — la sélection est conservée : seuls les prospects
       *  disparus de la source en sortent (suppression, autre
       *  onglet) ; les toujours-présents restent cochés. */
      setSelection((precedente) => {
        if (precedente.size === 0) return precedente;
        const presents = new Set((data.lots ?? []).flatMap((l) => l.prospects.map((p) => p.id)));
        return new Set([...precedente].filter((id) => presents.has(id)));
      });
    } catch {
      setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
    } finally {
      setChargement(false);
    }
  }, [sessionExpiree]);

  useEffect(() => {
    void charger();
  }, [charger, rafraichir]);

  const tous = useMemo(() => lots.flatMap((l) => l.prospects), [lots]);

  /** VOLET 35 — SUPPRIME les prospects sélectionnés (après
   *  confirmation) : la sélection disparaît des lots (les lots vidés
   *  disparaissent), le classeur GitHub est mis à jour. */
  async function supprimerSelection() {
    if (suppressionEnCours || selection.size === 0) return;
    setSuppressionEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "supprimer", ids: [...selection] }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; supprimes?: number; restants?: number; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Suppression impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: `${data.supprimes ?? 0} prospect${(data.supprimes ?? 0) > 1 ? "s" : ""} supprimé${(data.supprimes ?? 0) > 1 ? "s" : ""}`,
        description: `${data.restants ?? 0} prospect${(data.restants ?? 0) > 1 ? "s" : ""} restant${(data.restants ?? 0) > 1 ? "s" : ""} dans l'espace.`,
      });
      setModaleSelection(false);
      await charger();
    } catch {
      toast({
        title: "Suppression indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setSuppressionEnCours(false);
    }
  }

  /** VOLET 35 — TOUT SUPPRIMER (après confirmation) : l'espace est
   *  vidé, le classeur GitHub est mis à jour. */
  async function toutSupprimer() {
    if (suppressionEnCours) return;
    setSuppressionEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "tout-supprimer" }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; supprimes?: number; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Suppression impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Tous les prospects ont été supprimés",
        description: `${data.supprimes ?? 0} prospect${(data.supprimes ?? 0) > 1 ? "s" : ""} retiré${(data.supprimes ?? 0) > 1 ? "s" : ""} de l'espace.`,
      });
      setModaleTout(false);
      await charger();
    } catch {
      toast({
        title: "Suppression indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setSuppressionEnCours(false);
    }
  }

  function basculerSelection(id: string) {
    setSelection((s) => {
      const copie = new Set(s);
      if (copie.has(id)) copie.delete(id);
      else copie.add(id);
      return copie;
    });
  }

  function basculerLot(lot: LotProspects) {
    const ids = lot.prospects.map((p) => p.id);
    const toutesCochees = ids.length > 0 && ids.every((id) => selection.has(id));
    setSelection((s) => {
      const copie = new Set(s);
      for (const id of ids) {
        if (toutesCochees) copie.delete(id);
        else copie.add(id);
      }
      return copie;
    });
  }

  const tousSelectionnes = tous.length > 0 && tous.every((p) => selection.has(p.id));

  function basculerTout() {
    setSelection(tousSelectionnes ? new Set() : new Set(tous.map((p) => p.id)));
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Prospects
            <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({tous.length})</span>
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Tous les prospects importés depuis le scraping, par lots d&apos;import — enregistrés en
            toute sécurité, jamais perdus. Survolez un prospect qui a un site web pour lancer son
            audit.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BoutonAction onClick={() => void charger()} disabled={chargement}>
            <RefreshCw className={`h-4 w-4 ${chargement ? "animate-spin" : ""}`} aria-hidden="true" />
            Actualiser
          </BoutonAction>
          {/* VOLET 35 — SUPPRESSION : sélection + tout supprimer,
              toujours avec confirmation. */}
          {selection.size > 0 ? (
            <BoutonAction onClick={() => setModaleSelection(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Supprimer la sélection ({selection.size})
            </BoutonAction>
          ) : null}
          {tous.length > 0 ? (
            <BoutonAction onClick={() => setModaleTout(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Tout supprimer
            </BoutonAction>
          ) : null}
        </div>
      </div>

      {/* VOLET 39 — le grand spinner ne s'affiche plus qu'au TOUT
       *  PREMIER chargement (aucune donnée en mémoire) ; ensuite,
       *  le tableau reste TOUJOURS à l'écran : les rafraîchissements
       *  se font en arrière-plan (seule l'icône du bouton Actualiser
       *  tourne) et remplacent les données sans faire disparaître la
       *  table. */}
      {chargement && lots.length === 0 ? (
        <Carte className="flex items-center justify-center gap-3 px-6 py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">Lecture des prospects enregistrés…</p>
        </Carte>
      ) : erreur && lots.length === 0 ? (
        <Carte className="p-8 text-center">
          <p className="text-sm text-[#ffdede]">{erreur}</p>
          <div className="mt-4">
            <BoutonAction onClick={() => void charger()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Réessayer
            </BoutonAction>
          </div>
        </Carte>
      ) : lots.length === 0 ? (
        <Carte className="p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-[#c8c8c8]/50" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#c8c8c8]">
            Aucun prospect pour l&apos;heure — scrapez des entreprises dans l&apos;espace Scraping,
            sélectionnez-les puis importez-les ici.
          </p>
        </Carte>
      ) : (
        <>
          {/* VOLET 39 — rafraîchissement arrière-plan échoué : le
           *  tableau reste affiché, un bandeau non bloquant explique
           *  que ce sont les dernières données connues. */}
          {erreur ? (
            <Carte className="mb-4 flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <p className="text-sm text-[#ffdede]">
                {erreur} Les dernières données connues restent affichées.
              </p>
              <BoutonAction onClick={() => void charger()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Réessayer
              </BoutonAction>
            </Carte>
          ) : null}
          {/* Compteur + sélection globale */}
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#c8c8c8]">
            <Pastille ton="neutre">{tous.length} prospects</Pastille>
            <button
              type="button"
              onClick={basculerTout}
              className="min-h-[28px] cursor-pointer rounded-full border border-[#e4e4e4]/25 px-3 py-1 text-[11px] font-medium text-[#c8c8c8] transition-colors hover:border-[#e4e4e4]/60 hover:text-white"
            >
              {tousSelectionnes ? "Désélectionner tout" : "Sélectionner tout"}
            </button>
          </div>

          {/* Le tableau des prospects — chaque lot d'import commence
              par sa ligne-séparatrice en gras plus claire, et sa
              date/heure d'importation en VERTICAL. VOLET 35 : plus de
              colonnes Suivi ni Audit — le bouton Analyser apparaît AU
              SURVOL de la rangée (contenu légèrement grisé). */}
          <Carte className="overflow-hidden">
            <div className="scroll-slim overflow-x-auto">
              <table className="w-full min-w-[1040px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]">
                    <th className="w-9 px-1 py-3" aria-label="Date d'import du lot" />
                    <th className="w-10 px-2 py-3" aria-label="Sélection pour suppression" />
                    <th className="px-4 py-3">Entreprise</th>
                    <th className="px-3 py-3">Dirigeant</th>
                    <th className="px-3 py-3">Email</th>
                    <th className="px-3 py-3">Téléphone</th>
                    <th className="px-3 py-3">Adresse</th>
                    <th className="px-3 py-3">Site web</th>
                  </tr>
                </thead>
                {lots.map((lot) => (
                  <tbody key={lot.id}>
                    {/* La ligne-séparatrice : plus claire et en gras
                        que les autres — la limite du lot précédent. */}
                    <tr>
                      {/* La date et l'heure d'importation du lot,
                          en écriture VERTICALE, au début du bloc. */}
                      <td
                        rowSpan={lot.prospects.length + 1}
                        className="border-t-[3px] border-t-[#e4e4e4] px-0.5 py-2 align-middle"
                        style={{
                          background: "rgba(228,228,228,0.07)",
                          writingMode: "vertical-rl",
                          transform: "rotate(180deg)",
                          whiteSpace: "nowrap",
                          fontSize: "9.5px",
                          letterSpacing: "0.06em",
                          color: "#e4e4e4",
                          fontWeight: 600,
                          textAlign: "center",
                          width: "36px",
                        }}
                      >
                        {dateLotFr(lot.importeLe)}
                      </td>
                      <td
                        colSpan={7}
                        className="border-t-[3px] border-t-[#e4e4e4] px-4 py-2.5 text-[11px] font-semibold tracking-[0.08em] text-[#e4e4e4]"
                        style={{ background: "rgba(228,228,228,0.07)" }}
                      >
                        <span className="flex flex-wrap items-center justify-between gap-3">
                          <span>
                            IMPORT DU {dateLotFr(lot.importeLe)}
                            {lot.intitule ? ` · ${lot.intitule}` : ""} · {lot.prospects.length} prospect
                            {lot.prospects.length > 1 ? "s" : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() => basculerLot(lot)}
                            className="cursor-pointer rounded-full border border-[#e4e4e4]/25 px-2.5 py-1 text-[10px] font-semibold tracking-normal normal-case transition-colors hover:border-[#e4e4e4] hover:text-white"
                          >
                            {lot.prospects.length > 0 && lot.prospects.every((p) => selection.has(p.id))
                              ? "Désélectionner le lot"
                              : "Sélectionner le lot"}
                          </button>
                        </span>
                      </td>
                    </tr>
                    {lot.prospects.map((p) => {
                      const analyse = Boolean(p.siteWeb);
                      return (
                        <tr key={p.id} className="group border-b border-[#e4e4e4]/8 align-top hover:bg-[#e4e4e4]/4">
                          {/* Sélection pour suppression (VOLET 35) */}
                          <td className="px-2 py-3 transition-opacity group-hover:opacity-60">
                            <input
                              type="checkbox"
                              checked={selection.has(p.id)}
                              onChange={() => basculerSelection(p.id)}
                              aria-label={`Sélectionner ${p.nom} pour suppression`}
                              className="h-4 w-4 cursor-pointer accent-[#e4e4e4]"
                            />
                          </td>
                          {/* Entreprise */}
                          <td className="max-w-[210px] px-4 py-3 transition-opacity group-hover:opacity-60">
                            <p className="text-sm font-medium leading-snug text-white">{p.nom}</p>
                            <p className="mt-0.5 text-[11px] text-[#c8c8c8]/70">{p.niche}</p>
                          </td>
                          {/* Dirigeant */}
                          <td className="max-w-[150px] px-3 py-3 text-xs transition-opacity group-hover:opacity-60">
                            {p.dirigeant ? (
                              <span className="leading-snug text-white">{p.dirigeant}</span>
                            ) : (
                              <span className="italic text-[#c8c8c8]/50">Non trouvé</span>
                            )}
                          </td>
                          {/* Email */}
                          <td className="max-w-[190px] px-3 py-3 text-xs transition-opacity group-hover:opacity-60">
                            {p.email ? (
                              <a
                                href={`mailto:${p.email}`}
                                className="break-words text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                              >
                                {p.email}
                              </a>
                            ) : (
                              <span className="italic text-[#c8c8c8]/50">Non trouvé</span>
                            )}
                          </td>
                          {/* Téléphone */}
                          <td className="whitespace-nowrap px-3 py-3 text-xs transition-opacity group-hover:opacity-60">
                            {p.telephone ? (
                              <a
                                href={`tel:${p.telephone.replace(/\s+/g, "")}`}
                                className="text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                              >
                                {p.telephone}
                              </a>
                            ) : (
                              <span className="italic text-[#c8c8c8]/50">Non trouvé</span>
                            )}
                          </td>
                          {/* Adresse */}
                          <td className="max-w-[200px] px-3 py-3 text-xs leading-snug text-[#c8c8c8] transition-opacity group-hover:opacity-60">
                            {texteOu(p.adresse, "—")}
                          </td>
                          {/* Site web — VOLET 32 : le diagnostic suit le
                              prospect. VOLET 35 : AU SURVOL de la rangée,
                              le bouton ANALYSER apparaît par-dessus le
                              contenu grisé — uniquement si l'entreprise
                              a un site web. */}
                          <td className="relative max-w-[230px] px-3 py-3 text-xs">
                            <div className="pr-1 transition-opacity group-hover:opacity-60">
                              {p.siteWeb ? (
                                <>
                                  <a
                                    href={p.siteWeb}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 break-all text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                                  >
                                    {p.siteWeb.replace(/^https?:\/\//, "").replace(/\/$/, "").slice(0, 30)}
                                  </a>
                                  {p.qualiteSite ? (
                                    <span
                                      className="mt-1 block text-[10px] font-medium"
                                      style={{
                                        color:
                                          p.qualiteSite.verdict === "a-refaire"
                                            ? "#ff8080"
                                            : p.qualiteSite.verdict === "moyen"
                                              ? "#ffe9a3"
                                              : "#86efac",
                                      }}
                                      title={p.qualiteSite.problemes.join(" · ")}
                                    >
                                      {p.qualiteSite.score}/100 — {VERDICTS_LIBELLES[p.qualiteSite.verdict].replace(/^Site /, "")}
                                      {p.qualiteSite.plateforme ? ` · ${p.qualiteSite.plateforme}` : ""}
                                    </span>
                                  ) : p.siteMuet ? (
                                    <span className="mt-1 block text-[10px] font-medium text-[#ff8080]">
                                      Site muet — il ne répond pas
                                    </span>
                                  ) : null}
                                </>
                              ) : (
                                <span className="text-[#c8c8c8]/50">Sans site web</span>
                              )}
                            </div>
                            {analyse ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onAnalyser({
                                    url: p.siteWeb as string,
                                    nom: p.nom,
                                    dirigeant: p.dirigeant,
                                    email: p.email,
                                    nicheProspection: p.nicheProspection,
                                    niche: p.niche,
                                  })
                                }
                                title={`Analyser le site de ${p.nom} (audit complet)`}
                                aria-label={`Analyser le site de ${p.nom} (audit complet)`}
                                className="absolute right-2 top-1/2 z-10 hidden -translate-y-1/2 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#1c1c1c] shadow-[0_8px_28px_rgba(0,0,0,0.55)] transition-opacity group-hover:flex hover:bg-[#f5f5f5] focus-visible:flex focus-visible:outline-2 focus-visible:outline-offset-2 lg:flex lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
                              >
                                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                                Analyser
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                ))}
              </table>
            </div>
          </Carte>
        </>
      )}

      {/* MODALE DE CONFIRMATION — SUPPRESSION DE LA SÉLECTION
          (VOLET 35 : « le bouton de suppression doit être accompagné
          d'un modal d'avertissement, de confirmation du moins »). */}
      <ModaleContenu
        ouvert={modaleSelection}
        titre="Supprimer les prospects sélectionnés ?"
        sousTitre={`${selection.size} prospect${selection.size > 1 ? "s" : ""} vont être supprimé${selection.size > 1 ? "s" : ""} définitivement de l'espace Prospects.`}
        onClose={() => setModaleSelection(false)}
        large="max-w-lg"
        pied={
          <>
            <BoutonAction onClick={() => setModaleSelection(false)} disabled={suppressionEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void supprimerSelection()} disabled={suppressionEnCours}>
              {suppressionEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
              Supprimer définitivement
            </BoutonAction>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#c8c8c8]">
          Cette action est <strong className="text-white">définitive</strong> : les prospects
          sélectionnés seront retirés du tableau et du classeur enregistré (les lots vidés
          disparaissent). Les autres prospects restent en place.
        </p>
      </ModaleContenu>

      {/* MODALE DE CONFIRMATION — TOUT SUPPRIMER. */}
      <ModaleContenu
        ouvert={modaleTout}
        titre="Tout supprimer ?"
        sousTitre={`${tous.length} prospect${tous.length > 1 ? "s" : ""} et ${lots.length} lot${lots.length > 1 ? "s" : ""} d'import vont être supprimés définitivement.`}
        onClose={() => setModaleTout(false)}
        large="max-w-lg"
        pied={
          <>
            <BoutonAction onClick={() => setModaleTout(false)} disabled={suppressionEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void toutSupprimer()} disabled={suppressionEnCours}>
              {suppressionEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
              Tout supprimer définitivement
            </BoutonAction>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#c8c8c8]">
          Cette action est <strong className="text-white">définitive</strong> : l&apos;espace
          Prospects sera entièrement vidé (tous les lots, toutes les coordonnées). Pour retrouver
          des prospects, il faudra les réimporter depuis l&apos;espace Scraping.
        </p>
      </ModaleContenu>
    </div>
  );
}