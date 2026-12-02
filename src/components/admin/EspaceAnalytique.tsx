"use client";

import React, { useMemo, useState } from "react";
import { BarChart3, FileText, Receipt, TrendingUp, Wallet } from "lucide-react";
import { Carte } from "./elements";
import type { ToutDocument } from "@/lib/documents/github";
import type { DocumentRecord } from "@/lib/documents/types";
import { totalDocument, convertirDevise, TAUX_EUR_XOF } from "@/lib/documents/format";

/**
 * ESPACE « CHIFFRE D'AFFAIRES » DU BACK-OFFICE (ex-« Analytique » :
 * renommé à la demande de l'éditeur).
 *
 * La vue des REVENUS à partir des documents réels : l'évolution du
 * chiffre d'affaires FACTURÉ (courbe mois par mois + cumul de
 * l'année), le montant des devis EN CIRCULATION (signés ou en
 * attente, pas encore facturés), le panier moyen et le détail des
 * factures d'ACOMPTES (chaque acompte facturé porte son échéancier
 * — démarrage, mi-parcours, mise en ligne).
 *
 * DEVISES (demande de l'éditeur : « il faut que les montants soient
 * en euros parce que nous travaillons en euros. Mais au niveau des
 * montants affichés, ils doivent avoir un bouton sur lequel on peut
 * cliquer et voir sa valeur en francs CFA ») : tous les montants
 * sont affichés EN EUROS par défaut ; le BOUTON DE BASCULE € / FCFA
 * de l'en-tête les fait passer en francs CFA d'un clic (et
 * inversement) — taux FIXE officiel 1 € = 655,957 FCFA, la
 * conversion est toujours exacte.
 *
 * Aucune donnée saisie à la main : TOUT se lit dans les devis et
 * les factures du back-office.
 */

/** Une facture avec son montant, sa date et son acompte éventuel. */
type FactureAnalysee = {
  id: string;
  numero: string;
  client: string;
  montant: number;
  devise: string;
  date: Date;
  acompte?: { index: number; total: number; pct: number; libelle: string };
};

const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** Formate un montant « à la française » dans la devise affichée
 * (sans décimales si entier — les euros gardent leurs centimes
 * quand ils en ont, le franc CFA n'en a jamais). */
function montantFr(n: number, devise: string): string {
  const arrondi = Number.isInteger(n) ? n.toLocaleString("fr-FR") : n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (devise === "XOF") return `${Math.round(n).toLocaleString("fr-FR")} FCFA`;
  return `${arrondi} €`;
}

export function EspaceAnalytique({ documents }: { documents: ToutDocument[] }) {
  /* La devise d'affichage : EUROS par défaut (l'éditeur travaille
   * en euros), basculable en francs CFA par le bouton de l'en-tête. */
  const [deviseAffichee, setDeviseAffichee] = useState<"EUR" | "XOF">("EUR");

  /* Les factures et devis, analysés une seule fois (montants dans
   * leur devise d'ORIGINE — la conversion se fait à l'affichage). */
  const { factures, devis, facturesAcomptes } = useMemo(() => {
    const f: FactureAnalysee[] = [];
    const d: { id: string; numero: string; client: string; montant: number; devise: string; date: Date; facture: boolean; signe: boolean; planAcomptes?: { echeances: unknown[] } }[] = [];
    for (const doc of documents) {
      const type = (doc as { docType?: string }).docType;
      const items = (doc as { items?: { quantite: number; prixUnitaire: number }[] }).items ?? [];
      const montant = totalDocument(items);
      const devise = (doc as { devise?: string }).devise ?? "XOF";
      const client = (doc as { client?: { nom?: string } }).client?.nom ?? "—";
      const date = new Date(doc.createdAt);
      if (type === "facture") {
        const acompte = (doc as { acompte?: { index: number; total: number; pct: number; libelle: string } }).acompte;
        f.push({ id: doc.id, numero: doc.numero, client, montant, devise, date, acompte });
      } else if (type === "devis") {
        const docRec = doc as DocumentRecord;
        d.push({
          id: doc.id,
          numero: doc.numero,
          client,
          montant,
          devise,
          date,
          facture: Boolean(docRec.devisSigne),
          signe: Boolean(docRec.devisSigne),
          planAcomptes: docRec.planAcomptes,
        });
      }
    }
    const facturesAcomptes = f.filter((x) => x.acompte);
    return { factures: f, devis: d, facturesAcomptes };
  }, [documents]);

  /** Convertit un montant de sa devise d'origine vers la devise
   * affichée (EUR ↔ XOF au taux fixe). */
  const vers = useMemo(
    () => (n: number, de: string) => convertirDevise(n, de, deviseAffichee),
    [deviseAffichee],
  );

  /* Les numéros de devis déjà facturés (au moins une facture). */
  const devisFactures = useMemo(() => {
    const numeros = new Set<string>();
    for (const doc of documents) {
      if ((doc as { docType?: string }).docType !== "facture") continue;
      const source = (doc as { devisSource?: string }).devisSource;
      if (source) numeros.add(source);
      /* les factures d'acomptes reprennent le numéro du devis. */
      const m = /^(F\d+)-\d+$/.exec(doc.numero);
      if (m) {
        const racine = `D${m[1].slice(1)}`;
        numeros.add(racine);
      }
    }
    return numeros;
  }, [documents]);

  /* Le chiffre d'affaires MOIS PAR MOIS (12 derniers mois) + cumul —
   * chaque facture est convertie vers la devise affichée AVANT
   * l'agrégation. */
  const serie = useMemo(() => {
    const maintenant = new Date();
    const mois: { cle: string; label: string; annee: number; mois: number; montant: number; cumul: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(maintenant.getFullYear(), maintenant.getMonth() - i, 1);
      mois.push({
        cle: `${d.getFullYear()}-${d.getMonth()}`,
        label: MOIS_COURTS[d.getMonth()],
        annee: d.getFullYear(),
        mois: d.getMonth(),
        montant: 0,
        cumul: 0,
      });
    }
    const index = new Map(mois.map((m, i) => [m.cle, i]));
    for (const fa of factures) {
      const cle = `${fa.date.getFullYear()}-${fa.date.getMonth()}`;
      const i = index.get(cle);
      if (i !== undefined) mois[i].montant += vers(fa.montant, fa.devise);
    }
    let cumul = 0;
    for (const m of mois) {
      cumul += m.montant;
      m.cumul = cumul;
    }
    return mois;
  }, [factures, vers]);

  /* Les statistiques de tête — toutes dans la devise affichée. */
  const devisEnCirculation = devis.filter((x) => !devisFactures.has(x.numero));
  const caTotal = factures.reduce((s, x) => s + vers(x.montant, x.devise), 0);
  const montantCirculation = devisEnCirculation.reduce((s, x) => s + vers(x.montant, x.devise), 0);
  const panierMoyen = factures.length > 0 ? caTotal / factures.length : 0;
  const anneeCourante = new Date().getFullYear();
  const caAnnee = factures
    .filter((f) => f.date.getFullYear() === anneeCourante)
    .reduce((s, f) => s + vers(f.montant, f.devise), 0);

  /* La géométrie de la courbe (SVG). */
  const largeur = 920;
  const hauteur = 300;
  const marge = { haut: 24, droite: 24, bas: 44, gauche: 84 };
  const maxValeur = Math.max(...serie.map((m) => Math.max(m.montant, m.cumul)), 1);
  /* arrondi propre de l'axe Y */
  const palierY = (() => {
    const brut = maxValeur / 4;
    const ordre = Math.pow(10, Math.floor(Math.log10(brut || 1)));
    return Math.max(1, Math.ceil(brut / ordre) * ordre);
  })();
  const maxY = palierY * 4;
  const pasX = (largeur - marge.gauche - marge.droite) / Math.max(1, serie.length - 1);
  const x = (i: number) => marge.gauche + i * pasX;
  const y = (v: number) => hauteur - marge.bas - (v / maxY) * (hauteur - marge.haut - marge.bas);

  const pointsMensuel = serie.map((m, i) => `${x(i)},${y(m.montant)}`).join(" ");
  const pointsCumul = serie.map((m, i) => `${x(i)},${y(m.cumul)}`).join(" ");
  const aireCumul = `${marge.gauche},${hauteur - marge.bas} ${pointsCumul} ${x(serie.length - 1)},${hauteur - marge.bas}`;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        {/* L'espace s'appelle « Chiffre d'affaires » (demande de
            l'éditeur : le nom du bloc ne doit plus être
            « Analytique ») — le panneau et la carte du tableau de
            bord suivent le même nom. */}
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">Chiffre d&apos;affaires</h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            L&apos;évolution de vos revenus, lue directement dans vos devis et vos factures — acomptes
            compris.
          </p>
        </div>
        {/* LA BASCULE € / FCFA (demande de l'éditeur) : les montants
            vivent en EUROS (l'éditeur travaille en euros) ; un clic
            les fait passer en FRANCS CFA — taux fixe officiel
            1 € = 655,957 FCFA, la conversion est toujours exacte. */}
        <div
          className="flex items-center gap-1 rounded-full border border-[#e4e4e4]/15 bg-[#1c1c1c] p-1"
          role="group"
          aria-label="Devise d'affichage des montants"
        >
          <button
            type="button"
            onClick={() => setDeviseAffichee("EUR")}
            aria-pressed={deviseAffichee === "EUR"}
            title="Afficher les montants en euros"
            className={`min-h-[36px] cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${
              deviseAffichee === "EUR"
                ? "bg-white text-[#1c1c1c]"
                : "text-[#c8c8c8] hover:text-white"
            }`}
          >
            €
          </button>
          <button
            type="button"
            onClick={() => setDeviseAffichee("XOF")}
            aria-pressed={deviseAffichee === "XOF"}
            title={`Afficher les montants en francs CFA (1 € = ${TAUX_EUR_XOF.toLocaleString("fr-FR", { maximumFractionDigits: 3 })} FCFA)`}
            className={`min-h-[36px] cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${
              deviseAffichee === "XOF"
                ? "bg-white text-[#1c1c1c]"
                : "text-[#c8c8c8] hover:text-white"
            }`}
          >
            FCFA
          </button>
        </div>
      </div>

      {/* Les quatre indicateurs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icone: <TrendingUp className="h-5 w-5" aria-hidden="true" />, label: "CA facturé (total)", valeur: montantFr(caTotal, deviseAffichee), note: `${factures.length} facture${factures.length > 1 ? "s" : ""}` },
          { icone: <Wallet className="h-5 w-5" aria-hidden="true" />, label: `CA ${anneeCourante}`, valeur: montantFr(caAnnee, deviseAffichee), note: "factures de l'année" },
          { icone: <FileText className="h-5 w-5" aria-hidden="true" />, label: "Devis en circulation", valeur: montantFr(montantCirculation, deviseAffichee), note: `${devisEnCirculation.length} devis non facturé${devisEnCirculation.length > 1 ? "s" : ""}` },
          { icone: <Receipt className="h-5 w-5" aria-hidden="true" />, label: "Panier moyen", valeur: factures.length > 0 ? montantFr(panierMoyen, deviseAffichee) : "—", note: "par facture émise" },
        ].map((carte) => (
          <Carte key={carte.label} className="p-5">
            <div className="flex items-center gap-2.5 text-[#c8c8c8]">
              {carte.icone}
              <p className="text-xs font-semibold tracking-[0.14em] uppercase">{carte.label}</p>
            </div>
            <p className="mt-3 font-display text-2xl font-semibold text-white">{carte.valeur}</p>
            <p className="mt-1 text-xs text-[#c8c8c8]">{carte.note}</p>
          </Carte>
        ))}
      </div>

      {/* La courbe du chiffre d'affaires */}
      <Carte className="p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-[#e4e4e4]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">Évolution du chiffre d&apos;affaires</h3>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#c8c8c8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#22c55e]" aria-hidden="true" />
              CA du mois
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#e4e4e4]" aria-hidden="true" />
              Cumul
            </span>
          </div>
        </div>
        {factures.length === 0 ? (
          <div className="py-14 text-center">
            <BarChart3 className="mx-auto h-8 w-8 text-[#c8c8c8]/50" aria-hidden="true" />
            <p className="mt-3 text-sm text-[#c8c8c8]">
              Aucune facture pour l&apos;heure — générez la première facture d&apos;un devis et la
              courbe prendra vie ici.
            </p>
          </div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <svg
              viewBox={`0 0 ${largeur} ${hauteur}`}
              className="h-[300px] w-full min-w-[760px]"
              role="img"
              aria-label="Courbe du chiffre d'affaires, mois par mois"
            >
              {/* grille horizontale + labels de l'axe Y (unités de la
                  devise affichée). */}
              {[0, 1, 2, 3, 4].map((i) => {
                const v = palierY * i;
                return (
                  <g key={i}>
                    <line x1={marge.gauche} x2={largeur - marge.droite} y1={y(v)} y2={y(v)} stroke="rgba(228,228,228,0.10)" strokeWidth={1} />
                    <text x={marge.gauche - 10} y={y(v) + 4} textAnchor="end" fontSize={11} fill="#8a8a8a">
                      {v >= 1000 ? `${Math.round(v / 1000)}k${deviseAffichee === "XOF" ? " F" : " €"}` : deviseAffichee === "XOF" ? Math.round(v) : v}
                    </text>
                  </g>
                );
              })}
              {/* l'aire du cumul */}
              <polygon points={aireCumul} fill="rgba(228,228,228,0.10)" />
              {/* la ligne du CA mensuel */}
              <polyline points={pointsMensuel} fill="none" stroke="#22c55e" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
              {/* la ligne du cumul */}
              <polyline points={pointsCumul} fill="none" stroke="#e4e4e4" strokeWidth={1.5} strokeDasharray="5 4" strokeLinejoin="round" />
              {/* les points + labels de l'axe X */}
              {serie.map((m, i) => (
                <g key={m.cle}>
                  <circle cx={x(i)} cy={y(m.montant)} r={m.montant > 0 ? 4 : 2.5} fill={m.montant > 0 ? "#22c55e" : "rgba(228,228,228,0.35)"} />
                  <title>{`${m.label} ${m.annee} — ${montantFr(m.montant, deviseAffichee)} (cumul ${montantFr(m.cumul, deviseAffichee)})`}</title>
                  <text x={x(i)} y={hauteur - marge.bas + 20} textAnchor="middle" fontSize={11} fill={i === serie.length - 1 ? "#e4e4e4" : "#8a8a8a"}>
                    {m.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}
        <p className="mt-3 text-xs leading-relaxed text-[#c8c8c8]/70">
          Chaque point porte le CA facturé du mois (info-bulle au survol) ; la ligne pleine verte
          suit le CA mensuel, la ligne pointillée le cumul depuis douze mois. Les montants sont en{" "}
          {deviseAffichee === "EUR" ? "euros" : "francs CFA"} — la bascule € / FCFA se fait en haut
          de l&apos;espace (taux fixe 1 € = 655,957 FCFA).
        </p>
      </Carte>

      {/* Les factures d'acomptes */}
      {facturesAcomptes.length > 0 ? (
        <Carte className="mt-6 p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2.5">
            <Receipt className="h-5 w-5 text-[#e4e4e4]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white">Les acomptes facturés</h3>
          </div>
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e4e4e4]/15 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]">
                  <th className="py-2.5 pr-4">Facture</th>
                  <th className="py-2.5 pr-4">Client</th>
                  <th className="py-2.5 pr-4">Échéance</th>
                  <th className="py-2.5 pr-4 text-right">Montant</th>
                </tr>
              </thead>
              <tbody>
                {facturesAcomptes
                  .sort((a, b) => b.date.getTime() - a.date.getTime())
                  .map((fa) => (
                    <tr key={fa.id} className="border-b border-[#e4e4e4]/8 text-sm">
                      <td className="py-2.5 pr-4 font-medium text-white">{fa.numero}</td>
                      <td className="py-2.5 pr-4 text-[#c8c8c8]">{fa.client}</td>
                      <td className="py-2.5 pr-4 text-xs text-[#c8c8c8]">
                        Acompte {fa.acompte?.index}/{fa.acompte?.total} — {fa.acompte?.pct} % ({fa.acompte?.libelle})
                      </td>
                      <td className="py-2.5 pr-4 text-right font-medium text-[#e4e4e4]">{montantFr(vers(fa.montant, fa.devise), deviseAffichee)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Carte>
      ) : null}
    </div>
  );
}
