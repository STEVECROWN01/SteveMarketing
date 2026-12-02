"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCheck,
  CheckSquare,
  FileText,
  Loader2,
  MapPin,
  RefreshCw,
  Square,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  BoutonAction,
  Carte,
  LigneMenu,
  MenuIcone,
  ModaleConfirmation,
  ModaleContenu,
  Pastille,
} from "./elements";
import { ModaleRapportEntreprise, type FicheEntreprise } from "./RapportEntreprise";
import type { LotProspects, ProspectEnregistre } from "@/lib/prospects/types";

/**
 * ESPACE « PROSPECTS » DU BACK-OFFICE.
 *
 * DERNIÈRES DEMANDES DE L'ÉDITEUR :
 * - PLUS DE DATE VERTICALE sur le côté des lots : seule reste la
 *   ligne d'en-tête du lot (« IMPORT DU … — N prospects »), avec
 *   ses ESPACES INTERNES HAUT ET BAS RÉDUITS DE MOITIÉ ;
 * - la SÉLECTION passe au MENU DÉROULANT de l'espace Scraping :
 *   les cases à cocher sont CACHÉES par défaut, « Tout sélectionner
 *   » / « Sélectionner un par un » les affichent — et le bouton de
 *   SUPPRESSION n'apparaît SOUS LE SOUS-TITRE qu'une fois des
 *   prospects sélectionnés (plus de bouton « Tout supprimer »
 *   permanent en haut à droite) ;
 * - le NOM DE L'ENTREPRISE ouvre LE RAPPORT COMPLET (modale) :
 *   données + analyse du site + vues bureau/mobile + responsivité
 *   écran par écran — LE BOUTON « ANALYSER » DISPARAÎT ; sans site
 *   web, la modale devient la PRÉPARATION DU CONTACT (ce qu'ils
 *   font + les sites à leur proposer) ;
 * - l'ADRESSE est CLIQUABLE et ouvre Google Maps localisé ;
 * - trois colonnes de suivi : CONTACTÉ / CONVERTI / SIGNÉ — les
 *   deux premières s'enregistrent seules (espace + classeur Excel
 *   GitHub) ; SIGNÉ demande le DEVIS correspondant puis le
 *   prospect DEVIENT CLIENT (il quitte cet espace pour l'espace
 *   Clients).
 *
 * Les données restent enregistrées dans le dépôt GitHub privé de
 * stockage du back-office : prospects/prospects.json (source de
 * vérité) et prospects/prospects.xlsx, mis à jour à chaque
 * modification — on ne les perd jamais.
 *
 * AFFICHAGE INSTANTANÉ : pattern « stale-while-revalidate » — les
 * derniers lots lus restent en MÉMOIRE (le panneau se rouvre
 * instantanément tant que le site reste chargé) ; le tableau
 * s'affiche DÈS LA PREMIÈRE IMAGE, les rafraîchissements arrivent
 * en arrière-plan sans jamais le faire disparaître.
 */

/** mémoire des derniers lots lus (partagée entre les
 * montages du panneau tant que la page est chargée). */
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

/** Un devis proposé dans la modale de signature. */
export type DevisPourSignature = {
  numero: string;
  client: string;
  total: number;
  devise: string;
  /** le devis est-il déjà signé (PDF téléversé) ? */
  signe: boolean;
};

/** La date du lot, en écriture lisible. */
function dateLotFr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${date} ${heure}`;
}

/** Le lien Google Maps qui localise une entreprise. */
export function lienGoogleMaps(p: { nom: string; adresse?: string; localisation?: string; lienLocalisation?: string }): string | undefined {
  if (p.lienLocalisation) return p.lienLocalisation;
  const ou = p.adresse ?? p.localisation;
  if (!ou || !ou.trim()) return undefined;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.nom} ${ou}`.trim())}`;
}

/** Une coche de suivi du tableau. */
function CocheSuivi({
  active,
  onBascule,
  libelle,
  couleur,
  enCours,
}: {
  active: boolean;
  onBascule: () => void;
  libelle: string;
  couleur: string;
  enCours?: boolean;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={active}
      aria-label={libelle}
      title={libelle}
      onClick={onBascule}
      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{
        borderColor: active ? couleur : "rgba(228,228,228,0.35)",
        backgroundColor: active ? couleur : "transparent",
      }}
    >
      {enCours ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-white" aria-hidden="true" />
      ) : active ? (
        <svg viewBox="0 0 20 20" className="h-4 w-4 text-[#1c1c1c]" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
            clipRule="evenodd"
          />
        </svg>
      ) : null}
    </button>
  );
}

export function EspaceProspects({
  toast,
  sessionExpiree,
  onAnalyser,
  rafraichir,
  devis,
  onProspectsChangent,
}: {
  stockageConfigure: boolean;
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Ouvre l'audit du site du prospect (depuis le pied du rapport). */
  onAnalyser: (prospect: ProspectAmorce) => void;
  /** Clé changée par l'appelant pour forcer le rechargement. */
  rafraichir: number;
  /** Les devis du back-office — proposés quand un prospect est coché SIGNÉ. */
  devis: DevisPourSignature[];
  /** Le compteur du panneau vertical se met à jour à l'instant. */
  onProspectsChangent?: (total: number) => void;
}) {
  /* amorcée depuis la mémoire au remontage : le tableau
   * est rendu DÈS LA PREMIÈRE IMAGE ; « chargement » ne vaut vrai
   * que si rien n'est encore connu (première ouverture). */
  const [lots, setLots] = useState<LotProspects[]>(() => cacheLots ?? []);
  const [chargement, setChargement] = useState(() => cacheLots === null);
  const [erreur, setErreur] = useState<string | null>(null);

  /* SÉLECTION façon espace Scraping : les cases à cocher n'apparaissent
   * QU'EN MODE SÉLECTION (menu déroulant) ; le bouton de suppression
   * n'existe qu'une fois des prospects sélectionnés. */
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [modeSelection, setModeSelection] = useState(false);
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);
  const [modaleSelection, setModaleSelection] = useState(false);

  /* le RAPPORT d'entreprise (clic sur le nom) et la MODALE DE
   * SIGNATURE (coche « Signé »). */
  const [rapport, setRapport] = useState<FicheEntreprise | null>(null);
  const [signature, setSignature] = useState<ProspectEnregistre | null>(null);
  const [devisChoisi, setDevisChoisi] = useState<string>("");
  const [signatureEnCours, setSignatureEnCours] = useState(false);

  /* les coches de suivi en attente d'écriture (id → champ). */
  const [suiviEnCours, setSuiviEnCours] = useState<Set<string>>(new Set());

  const charger = useCallback(
    async (silencieux = false) => {
      if (!silencieux) setChargement(true);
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
        const nouveaux = data.lots ?? [];
        setLots(nouveaux);
        cacheLots = nouveaux; /* mémoire à jour */
        onProspectsChangent?.(nouveaux.reduce((s, l) => s + l.prospects.length, 0));
        /* la sélection est conservée : seuls les prospects
         * disparus de la source en sortent ; les toujours-présents
         * restent cochés. */
        setSelection((precedente) => {
          if (precedente.size === 0) return precedente;
          const presents = new Set(nouveaux.flatMap((l) => l.prospects.map((p) => p.id)));
          return new Set([...precedente].filter((id) => presents.has(id)));
        });
      } catch {
        setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
      } finally {
        if (!silencieux) setChargement(false);
      }
    },
    [sessionExpiree, onProspectsChangent],
  );

  useEffect(() => {
    void charger();
  }, [charger, rafraichir]);

  const tous = useMemo(() => lots.flatMap((l) => l.prospects), [lots]);

  /** Met à jour UN prospect dans les lots affichés (et la mémoire). */
  function majProspect(id: string, maj: Partial<ProspectEnregistre>) {
    setLots((anciens) => {
      const nouveaux = anciens.map((lot) => ({
        ...lot,
        prospects: lot.prospects.map((p) => (p.id === id ? { ...p, ...maj } : p)),
      }));
      cacheLots = nouveaux;
      return nouveaux;
    });
  }

  /** COCHE « CONTACTÉ » / « CONVERTI » : enregistrée
   * immédiatement (affichage optimiste) dans l'espace ET dans le
   * classeur Excel GitHub — l'écriture part en file côté serveur. */
  async function basculerSuivi(p: ProspectEnregistre, champ: "contacte" | "converti") {
    const valeur = !(champ === "contacte" ? p.contacte : p.converti);
    const cle = `${p.id}:${champ}`;
    majProspect(p.id, { [champ]: valeur } as Partial<ProspectEnregistre>);
    setSuiviEnCours((s) => new Set([...s, cle]));
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suivi", id: p.id, champ, valeur }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        /* échec : la coche revient à sa valeur d'origine */
        majProspect(p.id, { [champ]: !valeur } as Partial<ProspectEnregistre>);
        toast({
          title: "Enregistrement impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
      }
    } catch {
      majProspect(p.id, { [champ]: !valeur } as Partial<ProspectEnregistre>);
      toast({
        title: "Enregistrement indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setSuiviEnCours((s) => {
        const copie = new Set(s);
        copie.delete(cle);
        return copie;
      });
    }
  }

  /** COCHE « SIGNÉ » : ouvre la modale de choix du devis — la
   * signature elle-même part vers l'espace Clients. */
  function demanderSignature(p: ProspectEnregistre) {
    setSignature(p);
    /* pré-sélection : le devis du client de même nom, sinon aucun */
    const trouve = devis.find((d) =>
      d.client.toLowerCase().includes(p.nom.toLowerCase().slice(0, 10)) ||
      p.nom.toLowerCase().includes(d.client.toLowerCase().slice(0, 10)),
    );
    setDevisChoisi(trouve?.numero ?? "");
  }

  /** CONFIRME LA SIGNATURE : le prospect devient CLIENT — il
   * quitte l'espace Prospects (et le classeur Excel le retient
   * signé, avec son devis). */
  async function confirmerSignature() {
    if (!signature || signatureEnCours) return;
    setSignatureEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "signer", id: signature.id, devisNumero: devisChoisi }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; restants?: number; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Signature impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Le prospect est devenu client",
        description: devisChoisi
          ? `Devis ${devisChoisi} lié — retrouvez-le dans l'espace Clients.`
          : "Retrouvez-le dans l'espace Clients.",
      });
      setSignature(null);
      setDevisChoisi("");
      await charger(true);
    } catch {
      toast({
        title: "Signature indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setSignatureEnCours(false);
    }
  }

  /** SUPPRIME les prospects sélectionnés (après
   * confirmation) : la sélection disparaît des lots (les lots vidés
   * disparaissent), le classeur GitHub est mis à jour. */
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
      await charger(true);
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

  const tousSelectionnes = tous.length > 0 && tous.every((p) => selection.has(p.id));

  function toutSelectionner() {
    setSelection(tousSelectionnes ? new Set() : new Set(tous.map((p) => p.id)));
    setModeSelection(true);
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
            toute sécurité, jamais perdus. Cliquez sur le{" "}
            <strong className="text-white">nom d&apos;une entreprise</strong> pour ouvrir son
            rapport complet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* La SÉLECTION vit dans le MENU DÉROULANT, comme dans
              l'espace Scraping : les cases n'apparaissent qu'en mode
              sélection. */}
          <MenuIcone
            titre="Sélection des prospects"
            icone={<CheckSquare className="h-5 w-5" aria-hidden="true" />}
            compte={selection.size}
            aligne="gauche"
          >
            {(fermer) => (
              <>
                <LigneMenu
                  icone={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
                  libelle={tousSelectionnes ? "Tout désélectionner" : "Tout sélectionner"}
                  note="tous les prospects de l'espace"
                  onClick={() => {
                    toutSelectionner();
                    fermer();
                  }}
                />
                <LigneMenu
                  icone={<Square className="h-4 w-4" aria-hidden="true" />}
                  libelle="Sélectionner un par un"
                  note="affiche les cases à cocher"
                  onClick={() => {
                    setModeSelection(true);
                    fermer();
                  }}
                />
                {modeSelection ? (
                  <LigneMenu
                    icone={<X className="h-4 w-4" aria-hidden="true" />}
                    libelle="Terminer la sélection"
                    note="masque les cases (la sélection est conservée)"
                    onClick={() => {
                      setModeSelection(false);
                      fermer();
                    }}
                  />
                ) : null}
              </>
            )}
          </MenuIcone>
          <BoutonAction onClick={() => void charger()} disabled={chargement}>
            <RefreshCw className={`h-4 w-4 ${chargement ? "animate-spin" : ""}`} aria-hidden="true" />
            Actualiser
          </BoutonAction>
        </div>
      </div>

      {/* La SUPPRESSION n'apparaît SOUS LE SOUS-TITRE qu'une fois
          des prospects sélectionnés (plus de bouton permanent en
          haut à droite, plus de « Tout supprimer »). */}
      {selection.size > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <BoutonAction variant="danger" onClick={() => setModaleSelection(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Supprimer la sélection ({selection.size})
          </BoutonAction>
          <BoutonAction
            onClick={() => {
              setSelection(new Set());
              setModeSelection(false);
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Vider la sélection
          </BoutonAction>
        </div>
      ) : null}

      {/* le grand spinner ne s'affiche plus qu'au TOUT
       * PREMIER chargement (aucune donnée en mémoire) ; ensuite,
       * le tableau reste TOUJOURS à l'écran. */}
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
          {/* rafraîchissement arrière-plan échoué : le
           * tableau reste affiché, un bandeau non bloquant explique
           * que ce sont les dernières données connues. */}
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
          {/* Compteur */}
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#c8c8c8]">
            <Pastille ton="neutre">{tous.length} prospects</Pastille>
            {modeSelection ? (
              <Pastille ton="neutre">sélection : {selection.size}</Pastille>
            ) : null}
          </div>

          {/* Le tableau des prospects — chaque lot d'import commence
              par sa ligne d'en-tête en gras plus claire (espaces
              internes RÉDUITS DE MOITIÉ) ; les cases à cocher
              n'apparaissent QU'EN MODE SÉLECTION ; le nom de
              l'entreprise ouvre son rapport. */}
          <Carte className="overflow-hidden">
            <div className="scroll-slim overflow-x-auto">
              <table className="w-full min-w-[1080px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]">
                    {modeSelection ? <th className="w-10 px-2 py-3" aria-label="Sélection" /> : null}
                    <th className="px-3 py-3">Entreprise</th>
                    <th className="px-2.5 py-3">Dirigeant</th>
                    <th className="px-2.5 py-3">Email</th>
                    <th className="px-2.5 py-3">Téléphone</th>
                    <th className="px-2.5 py-3">Adresse</th>
                    <th className="px-2.5 py-3">Site web</th>
                    <th className="px-2 py-3 text-center">Contacté</th>
                    <th className="px-2 py-3 text-center">Converti</th>
                    <th className="px-2 py-3 text-center">Signé</th>
                  </tr>
                </thead>
                {lots.map((lot) => (
                  <tbody key={lot.id}>
                    {/* L'en-tête du lot : plus claire et en gras, les
                        espaces internes HAUT et BAS réduits de moitié. */}
                    <tr>
                      <td
                        colSpan={modeSelection ? 10 : 9}
                        className="border-t-[3px] border-t-[#e4e4e4] px-4 py-[5px] text-[11px] font-semibold tracking-[0.08em] text-[#e4e4e4]"
                        style={{ background: "rgba(228,228,228,0.07)" }}
                      >
                        IMPORT DU {dateLotFr(lot.importeLe)}
                        {lot.intitule ? ` · ${lot.intitule}` : ""} · {lot.prospects.length} prospect
                        {lot.prospects.length > 1 ? "s" : ""}
                      </td>
                    </tr>
                    {lot.prospects.map((p) => {
                      const maps = lienGoogleMaps(p);
                      return (
                        <tr key={p.id} className="group border-b border-[#e4e4e4]/8 align-top hover:bg-[#e4e4e4]/4">
                          {/* Sélection (mode sélection uniquement) */}
                          {modeSelection ? (
                            <td className="px-2 py-3">
                              <input
                                type="checkbox"
                                checked={selection.has(p.id)}
                                onChange={() => basculerSelection(p.id)}
                                aria-label={`Sélectionner ${p.nom}`}
                                className="h-4 w-4 cursor-pointer accent-[#e4e4e4]"
                              />
                            </td>
                          ) : null}
                          {/* Entreprise — LE NOM OU LE RAPPORT COMPLET */}
                          <td className="max-w-[170px] px-3 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                setRapport({
                                  nom: p.nom,
                                  niche: p.niche,
                                  nicheProspection: p.nicheProspection,
                                  bio: p.bio,
                                  dirigeant: p.dirigeant,
                                  email: p.email,
                                  telephone: p.telephone,
                                  adresse: p.adresse,
                                  localisation: p.localisation,
                                  pays: p.pays,
                                  siteWeb: p.siteWeb,
                                  horaires: p.horaires,
                                  anciennete: p.anciennete,
                                  employes: p.employes,
                                  noteGoogle: p.noteGoogle,
                                  avisGoogle: p.avisGoogle,
                                  lienLocalisation: p.lienLocalisation,
                                  urlSource: p.urlSource,
                                  qualiteSite: p.qualiteSite,
                                  siteMuet: p.siteMuet,
                                  siteProtege: p.siteProtege,
                                  reseauxSociaux: p.reseauxSociaux,
                                  scoreProspect: p.scoreProspect,
                                })
                              }
                              className="cursor-pointer text-left"
                              title={`Ouvrir le rapport de ${p.nom}`}
                            >
                              <p className="text-sm font-medium leading-snug text-white underline decoration-[#e4e4e4]/30 underline-offset-4 transition-colors hover:decoration-[#e4e4e4]">
                                {p.nom}
                              </p>
                            </button>
                            <p className="mt-0.5 text-[11px] text-[#c8c8c8]/70">{p.niche}</p>
                          </td>
                          {/* Dirigeant */}
                          <td className="max-w-[120px] px-2.5 py-3 text-xs">
                            {p.dirigeant ? (
                              <span className="leading-snug text-white">{p.dirigeant}</span>
                            ) : (
                              <span className="italic text-[#c8c8c8]/50">Non trouvé</span>
                            )}
                          </td>
                          {/* Email */}
                          <td className="max-w-[150px] px-2.5 py-3 text-xs">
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
                          <td className="whitespace-nowrap px-3 py-3 text-xs">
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
                          {/* Adresse — CLIQUABLE : Google Maps localisé */}
                          <td className="max-w-[160px] px-2.5 py-3 text-xs leading-snug">
                            {maps ? (
                              <a
                                href={maps}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Ouvrir dans Google Maps"
                                className="inline-flex items-start gap-1 text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                              >
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span className="break-words">{p.adresse ?? p.localisation}</span>
                              </a>
                            ) : (
                              <span className="text-[#c8c8c8]/50">—</span>
                            )}
                          </td>
                          {/* Site web — le diagnostic suit le prospect. */}
                          <td className="max-w-[180px] px-2.5 py-3 text-xs">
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
                                    {p.qualiteSite.score}/100 — {VERDICTS_COURTS[p.qualiteSite.verdict]}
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
                          </td>
                          {/* Contacté */}
                          <td className="px-2 py-3 text-center">
                            <CocheSuivi
                              active={Boolean(p.contacte)}
                              onBascule={() => void basculerSuivi(p, "contacte")}
                              libelle={`Contacté — ${p.nom}`}
                              couleur="#86efac"
                              enCours={suiviEnCours.has(`${p.id}:contacte`)}
                            />
                          </td>
                          {/* Converti */}
                          <td className="px-2 py-3 text-center">
                            <CocheSuivi
                              active={Boolean(p.converti)}
                              onBascule={() => void basculerSuivi(p, "converti")}
                              libelle={`Converti — ${p.nom}`}
                              couleur="#a3c4ff"
                              enCours={suiviEnCours.has(`${p.id}:converti`)}
                            />
                          </td>
                          {/* Signé — ouvre la modale de choix du devis */}
                          <td className="px-2 py-3 text-center">
                            <CocheSuivi
                              active={false}
                              onBascule={() => demanderSignature(p)}
                              libelle={`Signé — ${p.nom} (choisir le devis correspondant)`}
                              couleur="#22c55e"
                            />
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

      {/* LE RAPPORT DE L'ENTREPRISE — clic sur le nom : données
          complètes + analyse du site + vues bureau/mobile +
          responsivité ; SANS site web : la préparation du contact
          (ce qu'ils font + les sites à proposer). */}
      <ModaleRapportEntreprise
        entreprise={rapport}
        onClose={() => setRapport(null)}
        sessionExpiree={sessionExpiree}
        preparationContact={!rapport?.siteWeb}
        surOuvrirAudit={
          rapport?.siteWeb
            ? (e) =>
                onAnalyser({
                  url: e.siteWeb as string,
                  nom: e.nom,
                  dirigeant: e.dirigeant,
                  email: e.email,
                  nicheProspection: e.nicheProspection,
                  niche: e.niche,
                })
            : undefined
        }
      />

      {/* MODALE DE CONFIRMATION — SUPPRESSION DE LA SÉLECTION. */}
      <ModaleConfirmation
        ouvert={modaleSelection}
        titre="Supprimer les prospects sélectionnés ?"
        message={
          <p className="leading-relaxed">
            <strong className="text-white">
              {selection.size} prospect{selection.size > 1 ? "s" : ""}
            </strong>{" "}
            {selection.size > 1 ? "vont être supprimés" : "va être supprimé"} définitivement de
            l&apos;espace Prospects et du classeur enregistré. Cette action est définitive.
          </p>
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={suppressionEnCours}
        onAnnuler={() => setModaleSelection(false)}
        onConfirmer={() => void supprimerSelection()}
      />

      {/* MODALE DE SIGNATURE — LE PROSPECT DEVIENT CLIENT : choisir
          le devis correspondant parmi ceux du back-office. */}
      <ModaleContenu
        ouvert={signature !== null}
        titre="Le prospect est signé — devenu client"
        sousTitre={
          signature
            ? `${signature.nom} quitte l'espace Prospects et rejoint l'espace Clients.`
            : undefined
        }
        onClose={() => {
          setSignature(null);
          setDevisChoisi("");
        }}
        large="max-w-lg"
        pied={
          <>
            <BoutonAction
              onClick={() => {
                setSignature(null);
                setDevisChoisi("");
              }}
              disabled={signatureEnCours}
            >
              Annuler
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void confirmerSignature()} disabled={signatureEnCours}>
              {signatureEnCours ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileText className="h-4 w-4" aria-hidden="true" />
              )}
              Confirmer la signature
            </BoutonAction>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#c8c8c8]">
          À quel devis cette signature correspond-elle ? Le prospect sera enregistré comme client
          avec ce devis lié — ses coordonnées, son diagnostic et son historique le suivent.
        </p>
        {devis.length === 0 ? (
          <p className="mt-3 rounded-lg border border-[#f5b700]/30 bg-[#f5b700]/8 px-3.5 py-3 text-xs leading-relaxed text-[#ffe9a3]">
            Aucun devis dans le back-office pour l&apos;heure — vous pouvez confirmer sans devis
            lié, puis le rattacher plus tard depuis l&apos;espace Clients.
          </p>
        ) : (
          <div className="scroll-slim mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
            {devis.map((d) => {
              const actif = devisChoisi === d.numero;
              return (
                <button
                  key={d.numero}
                  type="button"
                  onClick={() => setDevisChoisi(actif ? "" : d.numero)}
                  aria-pressed={actif}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    actif
                      ? "border-[#22c55e]/60 bg-[#22c55e]/10"
                      : "border-[#e4e4e4]/12 bg-[#1c1c1c] hover:border-[#e4e4e4]/35"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-white">
                      Devis {d.numero}
                      {d.signe ? <span className="ml-2 text-[10px] font-semibold text-[#86efac]">signé</span> : null}
                    </span>
                    <span className="block truncate text-xs text-[#c8c8c8]">{d.client}</span>
                  </span>
                  <span className="shrink-0 text-sm font-medium text-[#e4e4e4]">
                    {d.total.toLocaleString("fr-FR")} {d.devise}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </ModaleContenu>
    </div>
  );
}

/** Les verdicts courts du diagnostic (colonne Site web). */
const VERDICTS_COURTS: Record<string, string> = {
  "a-refaire": "À refaire",
  moyen: "Moyen",
  correct: "Correct",
};
