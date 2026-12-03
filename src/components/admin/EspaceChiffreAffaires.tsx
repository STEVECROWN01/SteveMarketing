"use client";

import React, { useMemo, useState } from "react";
import { Banknote, FileText, Receipt, TrendingUp } from "lucide-react";
import { Carte, Pastille } from "./elements";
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
 * LE BOUTON DE BASCULE € / FCFA (demande de l'éditeur : « ils
 * doivent avoir un bouton sur lequel on peut cliquer et voir sa
 * valeur en francs CFA ») : un seul clic dans l'en-tête bascule tous
 * les montants de l'espace — taux FIXE officiel 1 € = 655,957 FCFA,
 * la conversion est toujours exacte.
 */

/** Le taux fixe officiel : 1 € = 655,957 FCFA. */
const TAUX_FCFA_PAR_EURO = 655.957;

/** Les taux de conversion VERS L'EURO (approximations fixes,
 * documentées — l'euro est la devise de travail de l'éditeur). */
const TAUX_VERS_EURO: Record<string, number> = {
  EUR: 1,
  XOF: 1 / TAUX_FCFA_PAR_EURO,
  XAF: 1 / TAUX_FCFA_PAR_EURO,
  USD: 1 / 1.09,
  GBP: 1 / 0.86,
  CHF: 1 / 0.95,
};

/** Le montant d'un document converti en euros. */
export function montantEur(d: DocumentRecord): number {
  const total = totalDocument(d.items);
  const taux = TAUX_VERS_EURO[d.devise] ?? TAUX_VERS_EURO.XOF;
  return total * taux;
}

/** Le CA FACTURÉ TOTAL (en euros) d'une liste de documents — sert
 * aussi au bloc « Chiffre d'affaires » du tableau de bord. */
export function totalCaEur(documents: { docType: string }[]): number {
  return (documents.filter((d): d is DocumentRecord => d.docType === "facture") as DocumentRecord[]).reduce(
    (s, f) => s + montantEur(f),
    0,
  );
}

/** Un montant affiché selon la devise choisie. */
function formatMontant(euros: number, devise: "EUR" | "XOF"): string {
  if (devise === "XOF") {
    const fcfa = Math.round(euros * TAUX_FCFA_PAR_EURO);
    return `${fcfa.toLocaleString("fr-FR")} FCFA`;
  }
  return `${euros.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

export function EspaceChiffreAffaires({
  documents,
}: {
  /** TOUS les documents du back-office (devis + factures). */
  documents: (DocumentRecord | { docType: string })[];
}) {
  const [devise, setDevise] = useState<"EUR" | "XOF">("EUR");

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
   * convertie depuis sa devise d'origine. */
  const caTotal = useMemo(() => factures.reduce((s, f) => s + montantEur(f), 0), [factures]);

  /* CA DE L'ANNÉE : les factures émises cette année. */
  const annee = new Date().getFullYear();
  const caAnnee = useMemo(
    () => factures.filter((f) => new Date(f.date).getFullYear() === annee).reduce((s, f) => s + montantEur(f), 0),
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

  /* LA COURBE — le CA des 12 DERNIERS MOIS (barres simples,
   * étiquetées, toujours lisibles). */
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
      const d = new Date(f.date);
      const cle = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const cible = liste.find((m) => m.cle === cle);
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

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">Chiffre d&apos;affaires</h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Le pilotage des factures et devis — chaque montant converti depuis sa devise d&apos;origine.
          </p>
        </div>
        {/* LA BASCULE € / FCFA — un clic dans l'en-tête bascule TOUS
            les montants de l'espace (taux fixe officiel). */}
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
              devise === "EUR" ? "bg-white text-[#1c1c1c]" : "text-[#c8c8c8] hover:text-white"
            }`}
          >
            €
          </button>
          <button
            type="button"
            onClick={() => setDevise("XOF")}
            aria-pressed={devise === "XOF"}
            title="Afficher les montants en francs CFA (1 € = 655,957 FCFA)"
            className={`min-h-[34px] cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${
              devise === "XOF" ? "bg-white text-[#1c1c1c]" : "text-[#c8c8c8] hover:text-white"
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
              {kpi.valeur === null ? "—" : formatMontant(kpi.valeur, devise)}
            </p>
            <p className="mt-1 text-xs text-[#c8c8c8]">{kpi.note}</p>
          </Carte>
        ))}
      </div>

      {/* L'ÉVOLUTION DU CHIFFRE D'AFFAIRES — 12 mois. */}
      <Carte className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-white sm:text-lg">
            Évolution du chiffre d&apos;affaires
          </h3>
          <Pastille ton="neutre">12 derniers mois</Pastille>
        </div>
        <div className="flex h-44 items-end gap-1.5 sm:gap-2.5">
          {mois.map((m) => (
            <div key={m.cle} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="text-[10px] font-medium text-[#c8c8c8]/0 transition-colors group-hover:text-[#c8c8c8]">
                {m.total > 0 ? formatMontant(m.total, devise) : ""}
              </span>
              <div
                className="w-full rounded-t-md bg-[#e4e4e4]/25 transition-colors group-hover:bg-[#e4e4e4]/50"
                style={{ height: `${Math.max(3, Math.round((m.total / moisMax) * 100))}%` }}
                title={`${m.libelle} : ${formatMontant(m.total, devise)}`}
              />
              <span className="truncate text-[10px] text-[#c8c8c8]/70">{m.libelle}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-[#c8c8c8]/60">
          Les montants vivent en euros (la devise de travail) — la bascule € / FCFA se fait en haut de
          l&apos;espace, avec un taux fixe de 1 € = 655,957 FCFA.
        </p>
      </Carte>
    </div>
  );
}
