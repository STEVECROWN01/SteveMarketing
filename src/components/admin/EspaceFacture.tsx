"use client";

import React, { useMemo, useState } from "react";
import { Loader2, Receipt, X } from "lucide-react";
import { BoutonAction, Champ, styleInput, styleInputDate } from "./elements";
import type { AcompteFacture, DocumentRecord, PlanAcomptes } from "@/lib/documents/types";
import { formatCurrency, totalDocument, numeroDevisVersFacture } from "@/lib/documents/format";

/**
 * ESPACE DE GÉNÉRATION DE FACTURE —
 * un seul composant sert TROIS portes d'entrée :
 *
 * 1. depuis la liste des DEVIS : l'icône « générer la facture » d'un
 * devis ouvre cet espace pour ce devis ;
 * 2. depuis « Créer une nouvelle facture » (rubrique Factures) : la
 * sélection d'un devis puis « Continuer » ouvre cet espace pour le
 * devis choisi ;
 * 3. depuis la liste des FACTURES : l'icône « modifier » d'une
 * facture rouvre cet espace pré-rempli (statut, date de règlement)
 * pour la régénérer.
 *
 * La facture reprend exactement les prestations et le total du devis
 * (règle D→F : le préfixe D est remplacé par F, les chiffres restent)
 * et porte son cachet « PAYÉ » lorsque le statut est « Payé ».
 *
 * ÉCHÉANCIER D'ACOMPTES : un devis qui prévoit deux ou trois
 * acomptes (50 % au démarrage / 50 % à la fin, ou 40/30/30) peut
 * être FACTURÉ PLUSIEURS FOIS — une facture par acompte. Chaque
 * facture PRÉCISE l'acompte qu'elle recouvre (« Acompte 1/2 — 50 %
 * au démarrage du projet ») sur le document, et son numéro porte le
 * suffixe de l'acompte (F2600004, puis F2600004-2, F2600004-3). Les
 * acomptes DÉJÀ FACTURÉS apparaissent grisés ; le prochain à
 * facturer est présélectionné.
 *
 * BILINGUE FR/EN : la facture ENREGISTRÉE hérite de la langue du
 * devis d’origine (base.langue) — PLUS AUCUN CHOIX DE LANGUE à la
 * génération : la facture suit la langue du devis.
 *
 * - STATUT PAR DÉFAUT : une facture NOUVELLE est « En attente » ;
 * une facture EXISTANTE conserve son statut enregistré ;
 * - PLUS AUCUN TÉLÉCHARGEMENT AUTOMATIQUE : la génération ENREGISTRE
 * la facture dans le stockage privé et c’est TOUT — le
 * téléchargement passe par le bouton dédié de la liste (uniquement
 * pour les factures PAYÉES).
 */
export function EspaceFacture({
  document: base,
  facturesExistantes = [],
  onFerme,
  onRafraichir,
  toast,
  /* session expirée : retour propre à l'écran de
   * connexion (plus jamais un toast rouge « Non autorisé »). */
  sessionExpiree,
}: {
  /** Devis à facturer OU facture existante à modifier. */
  document: DocumentRecord;
  /** Les factures déjà liées à CE devis (numéro + acompte éventuel)
   * — pour griser les acomptes déjà facturés. */
  facturesExistantes?: { numero: string; acompte?: AcompteFacture }[];
  /** Fermeture — `succes` à vrai après une génération réussie. */
  onFerme: (succes?: boolean) => void;
  onRafraichir: () => void;
  toast: (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;
  sessionExpiree?: () => void;
}) {
  const estDevis = base.docType === "devis";
  const plan: PlanAcomptes | undefined = estDevis ? base.planAcomptes : undefined;
  const plusiersAcomptes = Boolean(plan && plan.echeances.length > 1);

  /* Les acomptes déjà facturés (parmi les factures existantes du
   * devis) — numéros d'échéance déjà convertis en facture. */
  const acomptesFactures = useMemo(
    () =>
      new Set(
        facturesExistantes
          .map((f) => f.acompte?.index)
          .filter((i): i is number => typeof i === "number"),
      ),
    [facturesExistantes],
  );

  /* L'acompte sélectionné : par défaut le PREMIER non encore facturé
   * (démarrage d'abord) ; une facture EXISTANTE conserve le sien. */
  const [indexAcompte, setIndexAcompte] = useState<number>(() => {
    if (base.docType === "facture" && base.acompte) return base.acompte.index;
    if (!plan) return 0;
    const premierLibre = plan.echeances.findIndex((_, i) => !acomptesFactures.has(i + 1));
    return premierLibre === -1 ? 1 : premierLibre + 1;
  });

  /* Le numéro de la facture : F2600004 pour l'acompte 1 (ou un devis
   * sans acomptes), F2600004-2 / F2600004-3 pour les suivants. */
  const numeroFacture = useMemo(() => {
    const racine = estDevis ? numeroDevisVersFacture(base.numero) : base.numero;
    if (base.docType === "facture") return racine;
    if (plusiersAcomptes && indexAcompte > 1) return `${racine}-${indexAcompte}`;
    return racine;
  }, [base.docType, base.numero, estDevis, indexAcompte, plusiersAcomptes]);

  /* une facture NOUVELLE naît « En attente » ; une facture
   * EXISTANTE conserve son statut enregistré. */
  const [statutPaiement, setStatutPaiement] = useState<"Payé" | "En attente">(
    base.docType === "facture" ? (base.statutPaiement ?? "En attente") : "En attente",
  );
  const [datePaiement, setDatePaiement] = useState(
    base.docType === "facture" && base.datePaiement ? base.datePaiement : new Date().toISOString().slice(0, 10),
  );
  const [enCours, setEnCours] = useState(false);

  /* L'acompte retenu pour CETTE facture (devis multi-acomptes). */
  const acompteChoisi: AcompteFacture | undefined = useMemo(() => {
    if (!estDevis || !plusiersAcomptes || !plan) return undefined;
    const e = plan.echeances[indexAcompte - 1];
    if (!e) return undefined;
    return { index: indexAcompte, total: plan.echeances.length, pct: e.pct, libelle: e.libelle };
  }, [estDevis, plusiersAcomptes, plan, indexAcompte]);

  async function genererFacture() {
    if (enCours) return;
    setEnCours(true);
    try {
      const facture: DocumentRecord = estDevis
        ? {
            ...base,
            docType: "facture",
            numero: numeroFacture,
            id: `facture-${numeroFacture}`.toLowerCase(),
            devisSource: base.numero,
            /* la facture hérite de la langue du devis. */
            langue: base.langue ?? "fr",
            acompte: acompteChoisi,
            statutPaiement,
            datePaiement: statutPaiement === "Payé" ? datePaiement : undefined,
            phases: undefined,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : {
            ...base,
            statutPaiement,
            datePaiement: statutPaiement === "Payé" ? datePaiement : undefined,
            updatedAt: new Date().toISOString(),
          };

      const res = await fetch("/api/documents/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document: facture, enregistrer: true }),
      });
      if (res.status === 401) {
        sessionExpiree?.();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Génération impossible.");
      }
      await res.blob();
      toast({
        title: `Facture ${numeroFacture} ${base.docType === "facture" ? "mise à jour" : "générée"}`,
        description: estDevis
          ? acompteChoisi
            ? `Facture de l'acompte ${acompteChoisi.index}/${acompteChoisi.total} (${acompteChoisi.pct} %) — liée au devis ${base.numero}.`
            : `La facture est enregistrée et liée au devis ${base.numero}.`
          : "La facture est enregistrée.",
      });
      onRafraichir();
      onFerme(true);
    } catch (e) {
      toast({
        title: "Génération de facture impossible",
        description: e instanceof Error ? e.message : undefined,
        variant: "destructive",
      });
    } finally {
      setEnCours(false);
    }
  }

  const totalDevis = totalDocument(base.items);

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={`${estDevis ? `Générer la facture du devis ${base.numero}` : `Modifier la facture ${base.numero}`}`}
        onClick={(e) => e.target === e.currentTarget && onFerme()}
      >
        <div className="scroll-slim max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6 sm:p-8">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-eyebrow">Facture</p>
              <h3 className="mt-1 font-display text-xl font-semibold text-white">
                {estDevis ? `Facturer le devis ${base.numero}` : `Modifier la facture ${base.numero}`}
              </h3>
              <p className="mt-1 text-sm text-[#c8c8c8]">
                {base.client.nom} — {formatCurrency(totalDevis, base.devise)} · la facture porte le
                numéro {numeroFacture}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onFerme()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e4e4e4]/20 text-[#c8c8c8] transition-colors hover:border-[#e4e4e4] hover:text-white"
              aria-label="Annuler"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* CHOIX DE L'ACOMPTE À FACTURER (devis à échéancier) :
              chaque acompte donne lieu à SA facture ; les acomptes
              déjà facturés sont grisés, le prochain est
              présélectionné. */}
          {estDevis && plusiersAcomptes && plan ? (
            <div className="mb-4 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
              <p className="text-xs font-semibold tracking-wider text-[#c8c8c8] uppercase">
                Acompte à facturer
              </p>
              <div className="mt-3 space-y-2">
                {plan.echeances.map((e, i) => {
                  const index = i + 1;
                  const dejaFacture = acomptesFactures.has(index);
                  const choisit = indexAcompte === index;
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={dejaFacture}
                      onClick={() => setIndexAcompte(index)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                        dejaFacture
                          ? "cursor-not-allowed border-[#e4e4e4]/8 opacity-45"
                          : choisit
                            ? "border-[#e4e4e4] bg-white"
                            : "border-[#e4e4e4]/20 hover:border-[#e4e4e4]/60"
                      }`}
                      aria-pressed={choisit}
                    >
                      <span className="min-w-0">
                        <span className={`block text-sm font-semibold ${choisit ? "text-[#1c1c1c]" : "text-white"}`}>
                          Acompte {index}/{plan.echeances.length} — {e.pct} %
                        </span>
                        <span className={`block truncate text-[11px] ${choisit ? "text-[#1c1c1c]/70" : "text-[#c8c8c8]/70"}`}>
                          {e.libelle} · {formatCurrency(Math.round((totalDevis * e.pct) / 100), base.devise)}
                        </span>
                      </span>
                      {dejaFacture ? (
                        <span className="shrink-0 text-[10px] font-semibold tracking-wide text-[#c8c8c8] uppercase">
                          Facturé
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-[#c8c8c8]/70">
                La facture précisera, dans le bloc Paiement, « Facture d&apos;acompte {indexAcompte}/{plan.echeances.length} »
              à gauche et « {plan.echeances[indexAcompte - 1]?.pct} % {plan.echeances[indexAcompte - 1]?.libelle} » à
              droite ; sous le tableau, le montant de l&apos;acompte portera le libellé « Acompte {indexAcompte}/{plan.echeances.length} ({plan.echeances[indexAcompte - 1]?.pct} %) »
              (le total du devis reste en référence).
              </p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Champ label="Statut du paiement">
              <select
                className={styleInput}
                value={statutPaiement}
                onChange={(e) => setStatutPaiement(e.target.value === "Payé" ? "Payé" : "En attente")}
              >
                <option value="Payé" className="bg-[#232323]">Payé (cachet « PAYÉ »)</option>
                <option value="En attente" className="bg-[#232323]">En attente</option>
              </select>
            </Champ>
            <Champ label="Date de règlement">
              <input className={styleInputDate} type="date" value={datePaiement} onChange={(e) => setDatePaiement(e.target.value)} />
            </Champ>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#c8c8c8]/80">
            Le PDF de la facture reprend exactement les prestations et le total du devis
            {acompteChoisi ? " ; le montant à régler est celui de l'acompte choisi" : ""} ; le cachet
            « PAYÉ » est apposé lorsque le statut est « Payé ». La facture est enregistrée et liée au
            devis — son téléchargement reste possible depuis la liste dès qu&apos;elle est payée.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <BoutonAction onClick={() => onFerme()}>Annuler</BoutonAction>
            <BoutonAction variant="principal" onClick={() => void genererFacture()} disabled={enCours}>
              {enCours ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Génération…
                </>
              ) : (
                <>
                  <Receipt className="h-4 w-4" aria-hidden="true" />
                  {estDevis ? "Générer la facture" : "Régénérer la facture"}
                </>
              )}
            </BoutonAction>
          </div>
        </div>
      </div>
    </>
  );
}
