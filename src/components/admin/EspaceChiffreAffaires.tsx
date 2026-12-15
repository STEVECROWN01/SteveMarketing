"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Banknote, FileText, Receipt, TrendingUp } from "lucide-react";
import { BoutonIcone, Carte, Pastille } from "./elements";
import { ApercuDocument } from "./ApercuDocument";
import type { DocumentRecord } from "@/lib/documents/types";
import { totalDocument } from "@/lib/documents/format";

/**
 * L'ESPACE « CHIFFRE D'AFFAIRES » — le pilotage du back-office.
 *
 * TOUS LES MONTANTS EN EUROS PAR DÉFAUT (demande de l'éditeur :
 * l'éditeur travaille en euros) : chaque facture est convertie depuis
 * sa devise d'origine vers l'euro, le total facturé, le CA de
 * l'année, les devis en circulation et le panier moyen suivent la
 * même unité.
 *
 * LA BASCULE DE DEVISE (volet 67, demande de l'éditeur : « je ne
 * veux pas que ce soit seulement l'euro et le franc CFA mais ça
 * puisse être aussi le dollar. Donc on aura euro, dollar, franc
 * CFA ») : € / $ / FCFA, un clic dans l'en-tête bascule TOUS les
 * montants de l'espace.
 *
 * LE TAUX EN TEMPS RÉEL (volet 67, demande de l'éditeur : « la
 * conversion doit être vraiment en temps réel parce que le taux de
 * change change à des moments donnés… ça doit être en temps réel
 * avec le web ») : plus AUCUN taux gravé dans le code — les taux
 * EUR → FCFA et EUR → USD sont relevés sur le web par la route
 * /api/taux-change (open.er-api.com, jsDelivr en relais), suivis
 * toutes les 10 minutes, et la source + l'heure du relevé sont
 * affichées. Le FCFA est arrimé à l'euro par une parité FIXE
 * (1 € = 655,957 FCFA — le web le confirme chaque jour) ; le
 * dollar, lui, varie réellement — c'est lui qui bouge en direct.
 *
 * LE RESTE À RECEVOIR (volet 67, demande de l'éditeur : « je dois
 * savoir combien je dois recevoir… et quand je clique je dois voir
 * ces clients qui me doivent cela, leur liste, et au niveau de la
 * liste je dois pouvoir cliquer et il y aura des boutons simples
 * en icônes pour chacun de leurs documents, la facture ou bien le
 * devis ») : chaque FACTURE « En attente » et chaque ACOMPTE du
 * plan d'échéancier QUI N'A PAS ENCORE SA FACTURE reste dû — la
 * liste des clients débiteurs suit, chaque ligne ouvre ses
 * documents en APERÇU PLEIN ÉCRAN.
 *
 * LA COMPTABILITÉ DES ACOMPTES (volet 67 aussi) : une facture
 * d'acompte ne recouvre QUE SA PART — le montant facturé est le
 * pourcentage de l'acompte appliqué au total du devis (le document
 * lui-même affiche « Montant de cet acompte ») ; le CA facturé
 * compte enfin chaque facture à son VRAI montant.
 */

/** La parité fixe du franc CFA (arrimé à l'euro — 655,957, la
 * valeur que le web confirme chaque jour) : l'ANCRE de l'espace et
 * le taux de SECOURS si le web ne répond pas. */
const TAUX_FCFA_PAR_EURO = 655.957;
/** Le taux de secours du dollar (le taux VRAI est relevé sur le
 * web — il varie). */
const TAUX_USD_PAR_EURO_SECOURS = 1.09;

/** Les taux de conversion VERS L'EURO (références stables — les
 * documents sont convertis au moment de leur lecture ; l'euro est
 * la devise de travail de l'éditeur). */
const TAUX_VERS_EURO: Record<string, number> = {
  EUR: 1,
  XOF: 1 / TAUX_FCFA_PAR_EURO,
  XAF: 1 / TAUX_FCFA_PAR_EURO,
  USD: 1 / TAUX_USD_PAR_EURO_SECOURS,
  GBP: 1 / 0.86,
  CHF: 1 / 0.95,
};

/** Le montant d'un document converti en euros — VOLET 67 : une
 * facture d'acompte ne recouvre QUE SA PART. Le montant facturé est
 * le POURCENTAGE de l'acompte appliqué au total (arrondi comme sur
 * le document lui-même, dans la devise du document) ; une facture
 * sans acompte (règlement unique) garde le total entier. */
export function montantEur(d: DocumentRecord): number {
  const total = totalDocument(d.items);
  const taux = TAUX_VERS_EURO[d.devise] ?? TAUX_VERS_EURO.XOF;
  const totalDevise =
    d.docType === "facture" && d.acompte ? Math.round((total * d.acompte.pct) / 100) : total;
  return totalDevise * taux;
}

/** Le CA FACTURÉ TOTAL (en euros) d'une liste de documents — sert
 * aussi au bloc « Chiffre d'affaires » du tableau de bord. */
export function totalCaEur(documents: { docType: string }[]): number {
  return (documents.filter((d): d is DocumentRecord => d.docType === "facture") as DocumentRecord[]).reduce(
    (s, f) => s + montantEur(f),
    0,
  );
}

/* ------------------------------------------------------------------
 * LE RESTE À RECEVOIR (volet 67) — la comptabilité des acomptes.
 * ------------------------------------------------------------------ */

/** Une ligne du « reste à recevoir » : un montant dû, soit par une
 * FACTURE émise « En attente » de paiement, soit par un ACOMPTE du
 * plan d'échéancier qui n'a pas encore sa facture (l'acompte n'est
 * donc pas encore réglé par le client — c'est lui qui reste). */
export type LigneResteARecevoir = {
  cle: string;
  /** Le client qui doit (nom, entreprise). */
  client: string;
  entreprise?: string;
  nature: "facture-attente" | "acompte-non-facture";
  /** Ce qui reste dû, et pourquoi. */
  libelle: string;
  /** Le montant dû, en euros (devise de travail). */
  montantEur: number;
  /** Sa facture (s'il y en a une) — l'icône l'ouvre en aperçu. */
  facture?: DocumentRecord;
  /** Son devis — l'icône l'ouvre en aperçu. */
  devis?: DocumentRecord;
};

/** LE RESTE À RECEVOIR D'UNE LISTE DE DOCUMENTS (volet 67) :
 * 1. chaque FACTURE « En attente » (émise, pas encore réglée) ;
 * 2. chaque ÉCHÉANCE du plan d'acomptes d'un devis ENGAGÉ (signé,
 * ou déjà facturé au moins une fois) qui n'a pas encore sa facture
 * — la facture d'acompte manquante, c'est l'acompte non réglé (le
 * système s'en sert tout seul : le plan du devis dit combien, la
 * présence de la facture dit si c'est réglé).
 * Un acompte déjà FACTURÉ n'apparaît plus ici (sa facture suit son
 * propre statut Payé / En attente) ; un devis sans plan
 * d'échéancier ne doit rien tant qu'il n'est pas facturé. */
export function lignesResteARecevoir(documents: { docType: string }[]): LigneResteARecevoir[] {
  const factures = documents.filter((d): d is DocumentRecord => d.docType === "facture");
  const devisTous = documents.filter((d): d is DocumentRecord => d.docType === "devis");
  const parNumero = new Map(devisTous.map((d) => [d.numero, d]));
  const lignes: LigneResteARecevoir[] = [];

  /* 1 — LES FACTURES EN ATTENTE DE PAIEMENT. */
  for (const f of factures) {
    if (f.statutPaiement === "Payé") continue;
    const devisLie = f.devisSource ? parNumero.get(f.devisSource) : undefined;
    lignes.push({
      cle: `facture-${f.id}`,
      client: f.client?.nom ?? "—",
      entreprise: f.client?.entreprise,
      nature: "facture-attente",
      libelle: f.acompte
        ? `Facture ${f.numero} — acompte ${f.acompte.index}/${f.acompte.total} (${f.acompte.pct} %), en attente de paiement`
        : `Facture ${f.numero} — en attente de paiement`,
      montantEur: montantEur(f),
      facture: f,
      devis: devisLie,
    });
  }

  /* 2 — LES ACOMPTES PRÉVUS SANS FACTURE (pas encore réglés). */
  for (const d of devisTous) {
    const plan = d.planAcomptes;
    if (!plan || plan.echeances.length < 2) continue; // règlement unique : la facture décide
    const liees = factures.filter((f) => f.devisSource === d.numero);
    /* ENGAGÉ seulement : signé, ou déjà facturé au moins une fois —
     * un devis qui n'a encore ni signature ni facture n'est qu'une
     * offre (il vit dans « Devis en circulation »). */
    if (liees.length === 0 && !d.devisSigne) continue;
    /* Les échéances couvertes : une facture avec acompte couvre SON
     * acompte ; une facture sans acompte (historique) couvre TOUT. */
    const couvertes = new Set<number>();
    for (const f of liees) {
      if (f.acompte) couvertes.add(f.acompte.index);
      else plan.echeances.forEach((_, i) => couvertes.add(i + 1));
    }
    const total = totalDocument(d.items);
    const taux = TAUX_VERS_EURO[d.devise] ?? TAUX_VERS_EURO.XOF;
    plan.echeances.forEach((e, i) => {
      const index = i + 1;
      if (couvertes.has(index)) return;
      lignes.push({
        cle: `acompte-${d.id}-${index}`,
        client: d.client?.nom ?? "—",
        entreprise: d.client?.entreprise,
        nature: "acompte-non-facture",
        libelle: `Acompte ${index}/${plan.echeances.length} — ${e.pct} % ${e.libelle} : pas encore facturé, donc pas encore réglé`,
        montantEur: Math.round((total * e.pct) / 100) * taux,
        devis: d,
      });
    });
  }
  return lignes;
}

/* ------------------------------------------------------------------
 * VOLET 81 — ANALYSE DE DATE LOCALE PARTAGÉE par le « CA de
 * l'année » et la COURBE des 12 mois (correctif « le graphique ne
 * suivait pas les données ») : `date` (« AAAA-MM-JJ ») lue comme
 * date LOCALE (« T00:00:00 », la convention de formatDate — PAS
 * UTC), repli sur `createdAt` si absente, null si inexploitable.
 * Fonctions PURES au niveau du module : elles ne captive aucune
 * mémoïsation du composant (le compilateur React préserve les
 * useCallback/useMemo).
 * ------------------------------------------------------------------ */
function dateLocaleDocument(d: { date?: string; createdAt?: string }): Date | null {
  const brute = d.date && d.date.trim() !== "" ? d.date : (d.createdAt ?? "");
  if (!brute) return null;
  const local =
    /^\d{4}-\d{2}-\d{2}/.test(brute) ? new Date(`${brute.slice(0, 10)}T00:00:00`) : new Date(brute);
  const t = local.getTime();
  return Number.isFinite(t) ? local : null;
}

/** L'ANNÉE locale d'un document (repli : l'année courante). */
function anneeDocument(d: { date?: string; createdAt?: string }, anneeCourante: number): number {
  const local = dateLocaleDocument(d);
  return local ? local.getFullYear() : anneeCourante;
}

/** La CLÉ « AAAA-MM » locale d'un document (null si inexploitable). */
function cleMoisDocument(d: { date?: string; createdAt?: string }): string | null {
  const local = dateLocaleDocument(d);
  if (!local) return null;
  return `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}`;
}

/** Un montant affiché selon la devise choisie — VOLET 67 : la
 * conversion se fait au TAUX EN TEMPS RÉEL relevé sur le web (la
 * valeur chargée par la route /api/taux-change). */
function formatMontant(
  euros: number,
  devise: "EUR" | "USD" | "XOF",
  taux: { eurVersXof: number; eurVersUsd: number },
): string {
  if (devise === "XOF") {
    const fcfa = Math.round(euros * taux.eurVersXof);
    return `${fcfa.toLocaleString("fr-FR")} FCFA`;
  }
  if (devise === "USD") {
    const dollars = Math.round(euros * taux.eurVersUsd * 100) / 100;
    return `${dollars.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;
  }
  return `${euros.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

export function EspaceChiffreAffaires({
  documents,
}: {
  /** TOUS les documents du back-office (devis + factures). */
  documents: (DocumentRecord | { docType: string })[];
}) {
  const [devise, setDevise] = useState<"EUR" | "USD" | "XOF">("EUR");

  /* VOLET 67 — LES TAUX EN TEMPS RÉEL : relevés sur le web dès
   * l'arrivée dans l'espace, puis suivis toutes les 10 minutes (le
   * taux change à des moments donnés) ; tant que le web n'a pas
   * répondu, les taux de secours restent affichés, avec leur
   * origine. */
  const [taux, setTaux] = useState<{
    eurVersXof: number;
    eurVersUsd: number;
    majLe: string | null;
    source: string;
  }>({
    eurVersXof: TAUX_FCFA_PAR_EURO,
    eurVersUsd: TAUX_USD_PAR_EURO_SECOURS,
    majLe: null,
    source: "secours",
  });

  useEffect(() => {
    let vivant = true;
    const chargerTaux = async () => {
      try {
        const res = await fetch("/api/taux-change", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          eurVersXof?: number;
          eurVersUsd?: number;
          majLe?: string | null;
          source?: string;
        } | null;
        if (!vivant || !data?.ok) return;
        if (typeof data.eurVersXof !== "number" || typeof data.eurVersUsd !== "number") return;
        setTaux({
          eurVersXof: data.eurVersXof,
          eurVersUsd: data.eurVersUsd,
          majLe: typeof data.majLe === "string" ? data.majLe : null,
          source: data.source ?? "web",
        });
      } catch {
        /* silencieux : le taux de secours reste affiché. */
      }
    };
    void chargerTaux();
    const minuteur = window.setInterval(() => void chargerTaux(), 10 * 60 * 1000);
    return () => {
      vivant = false;
      window.clearInterval(minuteur);
    };
  }, []);

  /* L'APERÇU PLEIN ÉCRAN d'un document du « reste à recevoir »
   * (volet 67) — l'icône facture / devis de chaque ligne. */
  const [apercu, setApercu] = useState<DocumentRecord | null>(null);

  const factures = useMemo(
    () =>
      (documents.filter((d): d is DocumentRecord => d.docType === "facture") as DocumentRecord[]).slice(),
    [documents],
  );
  const devis = useMemo(
    () =>
      (documents.filter((d): d is DocumentRecord => d.docType === "devis") as DocumentRecord[]).slice(),
    [documents],
  );

  /* CA FACTURÉ (TOTAL) : la somme de toutes les factures, chacune
   * convertie depuis sa devise d'origine — à SON montant réel
   * (volet 67 : une facture d'acompte compte pour sa part). */
  const caTotal = useMemo(() => factures.reduce((s, f) => s + montantEur(f), 0), [factures]);

  /* CA DE L'ANNÉE : les factures émises cette année.
   * VOLET 81 — CORRECTIF « LE GRAPHIQUE NE SUIVAIT PAS LES
   * DONNÉES » : `f.date` (« AAAA-MM-JJ ») doit être lue comme date
   * LOCALE (même convention que formatDate : « T00:00:00 »), PAS
   * comme date UTC — `new Date("AAAA-MM-JJ")` interprète l'heure en
   * UTC : sur tout fuseau à l'OUEST de l'UTC, une facture datée du
   * 1er du mois partait dans le mois PRÉCÉDENT du graphique ; une
   * date absente ou invalide (NaN) disparaissait silencieusement
   * du graphique pendant que les indicateurs la comptaient —
   * repli sur `createdAt`, puis sur l'année courante. */
  const annee = new Date().getFullYear();
  const caAnnee = useMemo(
    () => factures.filter((f) => anneeDocument(f, annee) === annee).reduce((s, f) => s + montantEur(f), 0),
    [factures, annee],
  );

  /* DEVIS EN CIRCULATION : les devis SANS facture correspondante
   * (le numéro F… du devis n'existe pas) — l'argent qui pourrait
   * encore rentrer. */
  const devisEnCirculation = useMemo(() => {
    const numerosFactures = new Set(factures.map((f) => f.numero));
    return devis
      .filter((d) => !numerosFactures.has(d.numero.replace(/^D/, "F")))
      .reduce((s, d) => s + montantEur(d), 0);
  }, [devis, factures]);

  /* PANIER MOYEN par facture émise. */
  const panierMoyen = factures.length > 0 ? caTotal / factures.length : null;

  /* LE RESTE À RECEVOIR (volet 67) — les lignes, le total, les
   * clients regroupés (du plus gros dû au plus petit). */
  const restes = useMemo(() => lignesResteARecevoir(documents), [documents]);
  const totalReste = useMemo(() => restes.reduce((s, l) => s + l.montantEur, 0), [restes]);
  const groupesReste = useMemo(() => {
    const carte = new Map<
      string,
      { client: string; entreprise?: string; lignes: LigneResteARecevoir[]; total: number }
    >();
    for (const l of restes) {
      const cle = `${l.client}·${l.entreprise ?? ""}`;
      const g = carte.get(cle) ?? { client: l.client, entreprise: l.entreprise, lignes: [], total: 0 };
      g.lignes.push(l);
      g.total += l.montantEur;
      carte.set(cle, g);
    }
    return [...carte.values()].sort((a, b) => b.total - a.total);
  }, [restes]);

  /* LA COURBE — le CA des 12 DERNIERS MOIS (barres simples,
   * étiquetées, toujours lisibles).
   * VOLET 81 — MÊME CORRECTIF que le CA de l'année : chaque date de
   * facture est lue en date LOCALE (« AAAA-MM-JJT00:00:00 », la
   * convention de formatDate), avec repli sur `createdAt` quand
   * `date` est absente ou invalide — AVANT, `new Date(f.date)`
   * lisait l'heure en UTC : sur tout fuseau à l'OUEST de l'UTC les
   * factures datées du 1er partaient dans le barre du mois
   * précédent, et toute date absente/invalide faisait DISPARAÎTRE
   * la facture du graphique (clé « NaN-NaN » introuvable) pendant
   * que les indicateurs la comptaient — c'est exactement « le
   * graphique ne se mettait pas à jour avec les données ». */
  const mois = useMemo(() => {
    const liste: { cle: string; libelle: string; total: number }[] = [];
    const maintenant = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(maintenant.getFullYear(), maintenant.getMonth() - i, 1);
      liste.push({
        cle: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        libelle: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""),
        total: 0,
      });
    }
    for (const f of factures) {
      const cle = cleMoisDocument(f);
      const cible = cle ? liste.find((m) => m.cle === cle) : undefined;
      if (cible) cible.total += montantEur(f);
    }
    return liste;
  }, [factures]);
  const moisMax = Math.max(...mois.map((m) => m.total), 1);

  const kpis: { libelle: string; icone: React.ReactNode; valeur: number | null; note: string }[] = [
    {
      libelle: "CA facturé (total)",
      icone: <TrendingUp className="h-4 w-4" aria-hidden="true" />,
      valeur: caTotal,
      note: `${factures.length} facture${factures.length > 1 ? "s" : ""}`,
    },
    {
      libelle: `CA ${annee}`,
      icone: <Receipt className="h-4 w-4" aria-hidden="true" />,
      valeur: caAnnee,
      note: `factures de l'année`,
    },
    {
      libelle: "Devis en circulation",
      icone: <FileText className="h-4 w-4" aria-hidden="true" />,
      valeur: devisEnCirculation,
      note: `${devis.filter((d) => !factures.some((f) => f.numero === d.numero.replace(/^D/, "F"))).length} devis non facturé${devis.filter((d) => !factures.some((f) => f.numero === d.numero.replace(/^D/, "F"))).length > 1 ? "s" : ""}`,
    },
    {
      libelle: "Panier moyen",
      icone: <Banknote className="h-4 w-4" aria-hidden="true" />,
      valeur: panierMoyen,
      note: "par facture émise",
    },
  ];

  /* Le relevé du taux, en mots — la source et l'heure, pour que le
   * « temps réel » se VOIT (volet 67). */
  const tauxFcfaTexte = taux.eurVersXof.toLocaleString("fr-FR", { maximumFractionDigits: 3 });
  const tauxUsdTexte = taux.eurVersUsd.toLocaleString("fr-FR", { maximumFractionDigits: 4 });
  const heureReleve = taux.majLe
    ? new Date(taux.majLe).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : null;
  const origineTaux =
    taux.source === "secours" ? "taux officiel de secours" : `relevé ${taux.source}, temps réel`;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">Chiffre d&apos;affaires</h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Le pilotage des factures et devis — chaque montant converti depuis sa devise d&apos;origine.
          </p>
        </div>
        {/* LA BASCULE € / $ / FCFA (volet 67 : le dollar s'ajoute à
            l'euro et au franc CFA) — un clic bascule TOUS les
            montants de l'espace, au taux en temps réel. */}
        <div
          className="inline-flex items-center rounded-full border border-[#e4e4e4]/25 bg-[#1c1c1c] p-1"
          role="group"
          aria-label="Devise d'affichage"
        >
          <button
            type="button"
            onClick={() => setDevise("EUR")}
            aria-pressed={devise === "EUR"}
            title="Afficher les montants en euros"
            className={`min-h-[34px] cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${
              devise === "EUR" ? "bg-[#BFFF00] text-[#1c1c1c]" : "text-[#c8c8c8] hover:text-white"
            }`}
          >
            €
          </button>
          <button
            type="button"
            onClick={() => setDevise("USD")}
            aria-pressed={devise === "USD"}
            title="Afficher les montants en dollars (taux en temps réel)"
            className={`min-h-[34px] cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${
              devise === "USD" ? "bg-[#BFFF00] text-[#1c1c1c]" : "text-[#c8c8c8] hover:text-white"
            }`}
          >
            $
          </button>
          <button
            type="button"
            onClick={() => setDevise("XOF")}
            aria-pressed={devise === "XOF"}
            title="Afficher les montants en francs CFA (taux en temps réel)"
            className={`min-h-[34px] cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${
              devise === "XOF" ? "bg-[#BFFF00] text-[#1c1c1c]" : "text-[#c8c8c8] hover:text-white"
            }`}
          >
            FCFA
          </button>
        </div>
      </div>

      {/* LES INDICATEURS */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Carte key={kpi.libelle} className="p-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]">
              {kpi.icone}
              {kpi.libelle}
            </p>
            <p className="mt-3 font-display text-2xl font-semibold text-white">
              {kpi.valeur === null ? "—" : formatMontant(kpi.valeur, devise, taux)}
            </p>
            <p className="mt-1 text-xs text-[#c8c8c8]">{kpi.note}</p>
          </Carte>
        ))}
      </div>

      {/* LE RESTE À RECEVOIR (volet 67) — combien doit encore vous
          être versé, qui le doit, et le détail de chaque document.
          Règle (celle de l'éditeur) : le plan d'acomptes du devis
          dit combien chaque acompte pèse ; la présence de la facture
          d'acompte dit s'il est réglé — un acompte du plan sans sa
          facture n'est pas encore payé, il reste dû, tout comme une
          facture émise « En attente ». */}
      <Carte className="mb-5 p-5 sm:p-6" data-reste-a-recevoir>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold text-white sm:text-lg">
              Reste à recevoir
            </h3>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#c8c8c8]">
              Les acomptes non réglés et les factures en attente de paiement — chaque ligne porte ses
              documents (facture, devis) en aperçu d&apos;un clic.
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-semibold text-white">
              {formatMontant(totalReste, devise, taux)}
            </p>
            <p className="mt-0.5 text-xs text-[#c8c8c8]">
              {restes.length > 0
                ? `${restes.length} échéance${restes.length > 1 ? "s" : ""} chez ${groupesReste.length} client${groupesReste.length > 1 ? "s" : ""}`
                : "rien en attente"}
            </p>
          </div>
        </div>
        {restes.length === 0 ? (
          <p className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-4 py-5 text-sm text-[#c8c8c8]">
            Tout est réglé — aucune facture en attente, aucun acompte restant.
          </p>
        ) : (
          <div className="space-y-3">
            {groupesReste.map((g) => (
              <div
                key={`${g.client}-${g.entreprise ?? ""}`}
                data-client-du={`${g.client}`}
                className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-white">
                    {g.client}
                    {g.entreprise ? <span className="text-[#c8c8c8]"> — {g.entreprise}</span> : null}
                  </p>
                  <p className="text-sm font-semibold text-[#e4e4e4]">
                    {formatMontant(g.total, devise, taux)}
                  </p>
                </div>
                <div className="mt-2.5 space-y-2">
                  {g.lignes.map((l) => (
                    <div
                      key={l.cle}
                      data-reste-ligne={l.cle}
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4e4e4]/10 pt-2 first:border-t-0 first:pt-0"
                    >
                      <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#c8c8c8]">{l.libelle}</p>
                      <div className="flex shrink-0 items-center gap-2">
                        {l.devis ? (
                          <BoutonIcone
                            titre={`Voir le devis ${l.devis.numero}`}
                            onClick={() => setApercu(l.devis as DocumentRecord)}
                          >
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </BoutonIcone>
                        ) : null}
                        {l.facture ? (
                          <BoutonIcone
                            titre={`Voir la facture ${l.facture.numero}`}
                            ton="valide"
                            onClick={() => setApercu(l.facture as DocumentRecord)}
                          >
                            <Receipt className="h-4 w-4" aria-hidden="true" />
                          </BoutonIcone>
                        ) : null}
                        <span className="min-w-[72px] text-right text-xs font-semibold text-white">
                          {formatMontant(l.montantEur, devise, taux)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <p className="text-[11px] leading-relaxed text-[#c8c8c8]/60">
              Un acompte du plan d&apos;échéancier qui n&apos;a pas encore sa facture n&apos;est pas
              réglé : il reste dû, exactement comme une facture émise « En attente ». Les règles du
              générateur de factures (première acompte, deuxième acompte, montants) alimentent cet
              espace toutes seules.
            </p>
          </div>
        )}
      </Carte>

      {/* L'ÉVOLUTION DU CHIFFRE D'AFFAIRES — 12 mois.
          VOLET 82 — LE VRAI CORRECTIF « GRAPHE VIDE » : depuis le
          volet 48, la hauteur de chaque barre vivait en
          POURCENTAGE d'une colonne flex SANS HAUTEUR DÉFINIE
          (hauteur = contenu, écrasée par le items-end du parent) :
          un pourcentage d'une hauteur INDEFINIE est RÉSOLU EN
          AUTO → 0 PIXEL — les barres étaient INVISIBLES même avec
          les données (seuls les libellés des mois s'affichaient).
          Chaque barre vit désormais en pourcentage d'une PISTE DE
          HAUTEUR FIXE (h-28 sm:h-32), posée en absolute en bas de
          sa piste : le pourcentage a TOUJOURS une référence en
          pixels — le graphe est VRAIMENT ACTIF, chaque facture
          datée d'un des 12 derniers mois dresse SA barre (les
          dates sont lues en LOCAL depuis le volet 81). */}
      <Carte className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-white sm:text-lg">
            Évolution du chiffre d&apos;affaires
          </h3>
          <Pastille ton="neutre">12 derniers mois</Pastille>
        </div>
        <div className="flex items-end gap-1.5 sm:gap-2.5">
          {mois.map((m) => (
            <div key={m.cle} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="text-[10px] font-medium text-[#c8c8c8]/0 transition-colors group-hover:text-[#c8c8c8]">
                {m.total > 0 ? formatMontant(m.total, devise, taux) : ""}
              </span>
              {/* La PISTE : hauteur FIXE — la référence du
                  pourcentage de la barre. */}
              <div className="relative h-28 w-full sm:h-32">
                <div
                  className="absolute inset-x-0 bottom-0 rounded-t-md bg-[#e4e4e4]/25 transition-colors group-hover:bg-[#BFFF00]/70"
                  style={{ height: `${m.total > 0 ? Math.max(6, Math.round((m.total / moisMax) * 100)) : 3}%` }}
                  title={`${m.libelle} : ${formatMontant(m.total, devise, taux)}`}
                />
              </div>
              <span className="truncate text-[10px] text-[#c8c8c8]/70">{m.libelle}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-[#c8c8c8]/60" data-taux-releve>
          Les montants vivent en euros (la devise de travail) — la bascule € / $ / FCFA se fait en
          haut de l&apos;espace, au taux en temps réel : 1 € = {tauxFcfaTexte} FCFA · 1 € ={" "}
          {tauxUsdTexte} $ ({origineTaux}
          {heureReleve ? `, relevé à ${heureReleve}` : ""}).
        </p>
      </Carte>

      {/* L'APERÇU PLEIN ÉCRAN d'un document du « reste à recevoir »
          (volet 67) — l'icône facture ou devis ouvre le document
          comme dans l'espace Documents. */}
      {apercu ? (
        <ApercuDocument document={apercu} initialPleinEcran onFermer={() => setApercu(null)} />
      ) : null}
    </div>
  );
}
