"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Gauge,
  Handshake,
  Inbox,
  Languages,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Radar,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Star,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LEAD_STATUSES } from "@/lib/validation";
import { ASSETS, PROJECTS as PROJETS_SITE } from "@/lib/site";
import { GenerateurDocument, type PreRemplissage } from "@/components/admin/GenerateurDocument";
import { GenerateurProposition } from "@/components/admin/GenerateurProposition";
import { ListeDocuments } from "@/components/admin/ListeDocuments";
import { ApercuDocument } from "@/components/admin/ApercuDocument";
import { EspaceFacture } from "@/components/admin/EspaceFacture";
import { GestionPortfolio } from "@/components/admin/GestionPortfolio";
import { EspaceScraping, type GardeScraping } from "@/components/admin/EspaceScraping";
import { EspaceProspects, type ProspectAmorce } from "@/components/admin/EspaceProspects";
import { EspaceAudit } from "@/components/admin/EspaceAudit";
import { EspaceClients } from "@/components/admin/EspaceClients";
import { EspaceAnalytique } from "@/components/admin/EspaceAnalytique";
import { BoutonActualiser } from "@/components/admin/elements";
import { EspaceAvis } from "@/components/admin/EspaceAvis";
import type { DevisPourSignature } from "@/components/admin/EspaceProspects";
import type { ProspectAudit } from "@/lib/audit/complet";
import { BoutonAction, Carte, Pastille } from "@/components/admin/elements";
import type { DocumentRecord } from "@/lib/documents/types";
import { estPropositionV2, type PropositionRecord } from "@/lib/documents/proposition";
import type { ToutDocument } from "@/lib/documents/github";
import { formatCurrency, totalDocument, formatDate, convertirDevise } from "@/lib/documents/format";
/* pré-remplissage expert d'un devis depuis une
   proposition commerciale (bouton « générer le devis »). */
import { preRemplissageDevisDepuisProposition } from "@/lib/documents/devis-depuis-proposition";

/**
 * ESPACE ADMINISTRATEUR — BACK-OFFICE.
 *
 * Le back-office conserve le design du site (fonds #070707/#232323,
 * bordures #e4e4e4, Sora) avec la structure demandée par l'éditeur :
 *
 * - BARRE SUPÉRIEURE : logo du site (version blanche) + mention
 * « BACK-OFFICE » à droite du logo (remplace le titre
 * « Stevens Akpovi — Espace administrateur » et l'ancien
 * sur-titre) ;
 * - TABLEAU DE BORD : compteurs (demandes, propositions, devis,
 * factures), état du stockage et de l'email, raccourcis ;
 * - DEMANDES : l'existant (demandes devis/audit/messages reçues,
 * statuts, export CSV) ;
 * - PROPOSITIONS COMMERCIALES / DEVIS / FACTURES : chaque
 * rubrique liste TOUS ses documents dans l'ordre de création (comme
 * la rubrique Demandes), avec un bouton « Créer… » en haut à
 * droite qui ouvre l'espace de création. Chaque document porte ses
 * icônes d'action : modifier, générer la facture (devis),
 * supprimer, plus aperçu et téléchargement. « Créer une nouvelle
 * facture » ouvre d'abord la SÉLECTION DU DEVIS à facturer, puis
 * l'espace de génération de facture pour le devis choisi ;
 * - l'ancienne rubrique « Factures & documents » disparaît (plus
 * d'utilité : chaque type vit dans sa rubrique).
 *
 * CONNEXION : icône ŒIL noire sur pastille claire pour
 * révéler le mot de passe (l'icône est NOIRE et reste
 * visible au survol) ; bouton « Ouvrir L'Espace ».
 */

type Section = "tableau" | "demandes" | "propositions" | "devis" | "factures" | "portfolio" | "scraping" | "prospects" | "audit" | "clients" | "analytique" | "avis";
/** Vue courante des rubriques documents : liste / création / édition. */
type VueDocs = "liste" | "creation" | "edition";
/** Vue courante de la rubrique factures : liste / sélection du devis. */
type VueFactures = "liste" | "selection";

interface Lead {
  id: string;
  type: "quote" | "audit" | "contact";
  status: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  website: string | null;
  activity: string | null;
  serviceType: string | null;
  budget: string | null;
  timeline: string | null;
  message: string;
  emailSent: boolean;
  source: string | null;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  new: "Nouvelle",
  contacted: "Contacté",
  qualified: "Qualifiée",
  /* « Gagnée / Perdue » laissaient croire à un jeu —
     termes commerciaux appropriés (demande de l'éditeur). */
  won: "Signée",
  lost: "Non retenue",
};

const STATUS_STYLES: Record<string, string> = {
  new: "bg-[#e4e4e4] text-[#1c1c1c]",
  contacted: "bg-[#2f2f2f] text-white border border-[#e4e4e4]/20",
  qualified: "bg-[#e4e4e4]/20 text-[#e4e4e4] border border-[#e4e4e4]/40",
  won: "bg-[#e4e4e4] text-[#1c1c1c]",
  lost: "bg-[#2f2f2f] text-[#c8c8c8] border border-[#e4e4e4]/12",
};

function formatDateHeure(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/* ------------------------------------------------------------------
 * CONNEXION — message de bienvenue personnalisé (Stevens), icône
 * œil À L'INTÉRIEUR du champ, bouton « Ouvrir L'Espace ».
 * l'icône œil est NOIRE sur une pastille claire — elle
 * reste parfaitement visible au survol (l'éditeur soulignait que la
 * couleur de survol gommait l'icône).
 * ------------------------------------------------------------------ */
function LoginPanel({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [voirMotDePasse, setVoirMotDePasse] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.error ?? "Mot de passe incorrect.");
      /* icône verte sur le toast de connexion. */
      toast({
        title: "Espace ouvert",
        description: "Back-office accessible.",
        icon: <CheckCircle2 className="h-5 w-5 text-[#22c55e]" aria-hidden="true" />,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setLoading(false);
    }
  }

  /* BLOC DE CONNEXION ENTIÈREMENT VISIBLE
   * SANS DÉFILEMENT, sur TOUTES les tailles d'écran (mobile,
   * tablette, bureau — demande de l'éditeur : « il faut que ce bloc
   * de connexion soit entièrement visible […] sans scroll au top »).
   * Passé : py-32 (256 px de marge verticale) + logo h-32 + grands
   * espacements → le bloc dépassait l'écran courant sur mobile.
   * Désormais : conteneur en unités svh (barre d'adresse mobile
   * comprise), marges et respiration REDUITES PROGRESSIVEMENT vers
   * les petits écrans (clamp), carte plafonnée à la hauteur * viewport — au pire cas irréductible (téléphone en paysage), un
   * défilement INTERNE à la carte prend le relais sans jamais
   * cacher le haut du bloc. */
  return (
    <div className="zone-admin container-site flex min-h-svh items-center justify-center p-4 sm:p-6">
      <div className="flex max-h-[calc(100svh-2rem)] w-full max-w-md flex-col overflow-y-auto rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6 text-center sm:max-h-[calc(100svh-3rem)] sm:p-8 lg:p-10">
        {/* logo DOUBLÉ en taille, espace logo→titre
            réduit. hauteur fluide — grande sur bureau,
            réduite sur les écrans courts (le bloc doit tenir SANS
            défilement, voir ci-dessus). */}
        <span className="flex shrink-0 justify-center">
          <img
            src={ASSETS.logoLight}
            alt="Stevens Akpovi"
            width={600}
            height={480}
            className="h-[clamp(4.5rem,13svh,8rem)] w-auto"
          />
        </span>
        <h1 className="mt-[clamp(0.5rem,1.5svh,0.75rem)] font-display text-[clamp(1.25rem,3.5svh,1.5rem)] font-semibold text-white">
          Bienvenue, Stevens !
        </h1>
        <p className="mx-auto mt-[clamp(0.375rem,1.2svh,0.5rem)] max-w-sm text-[13px] leading-relaxed text-[#c8c8c8] sm:text-sm">
          Votre back-office vous attend : retrouvez les demandes de vos
          clients, générez vos propositions, devis et factures en quelques
          clics, et pilotez chaque projet de la première prise de contact
          au règlement. Tout est réuni ici, en privé, à l&apos;écart de la
          navigation publique — bonne session.
        </p>
        <form onSubmit={submit} className="mt-[clamp(1rem,3svh,2rem)] space-y-[clamp(0.75rem,2svh,1rem)] text-left">
          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-white">
              Mot de passe
            </label>
          {/* Icône œil à l'intérieur du champ. pastille CLAIRE + icône NOIRE — le contraste reste
              entier au repos comme au survol (hover : la pastille
              s'éclaircit, l'icône demeure noire). */}
            <div className="relative">
              <input
                id="admin-password"
                type={voirMotDePasse ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[48px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] py-3 pl-4 pr-14 text-[15px] text-white placeholder:text-[#c8c8c8]/50 focus:border-[#e4e4e4] focus:outline-none"
                placeholder="••••••••••••"
              />
              <button
                type="button"
                onClick={() => setVoirMotDePasse((v) => !v)}
                aria-label={voirMotDePasse ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                aria-pressed={voirMotDePasse}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#e4e4e4] text-black transition-colors hover:bg-white"
              >
                {voirMotDePasse ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-[#ea384c]/40 bg-[#ea384c]/10 px-4 py-2.5 text-sm text-[#ffdede]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="btn-fill flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full border border-[#e4e4e4] bg-white px-6 py-4 font-medium text-[#1c1c1c] hover:border-[#c9baac] disabled:opacity-60 [&::before]:bg-[#e4e4e4]"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Vérification…
              </>
            ) : (
              "Ouvrir L'Espace"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
 * PANNEAU DEMANDES — intégré au back-office sans changement
 * fonctionnel.
 * ------------------------------------------------------------------ */
function PanneauDemandes({
  leads,
  loading,
  onActualiser,
  onMajStatut,
  onCreerDevis,
}: {
  leads: Lead[];
  loading: boolean;
  onActualiser: () => void;
  onMajStatut: (id: string, status: string) => void;
  /** création d'un devis directement depuis une demande. */
  onCreerDevis: (lead: Lead, messageTraduit?: string) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>("all");

  /* TRADUCTION DES DEMANDES (back-office) : les demandes
     sont affichées TELLES QUELLES (langue d'origine) ; quand un
     message semble ANGLAIS, un bouton « Traduire en français »
     apparaît dans le détail — la traduction s'affiche SOUS
     l'original (jamais à la place) et pré-remplit le devis le cas
     échéant. Le service passe par /api/translate (session admin
     requise, MyMemory). */
  const [traductions, setTraductions] = useState<Record<string, string>>({});
  const [traductionEnCours, setTraductionEnCours] = useState<string | null>(null);
  const [erreurTraduction, setErreurTraduction] = useState<string | null>(null);

  /** Heuristique de langue : mots-outils discriminants FR vs EN
   * (le message est comparé en minuscules, mots entiers). Suffisant
   * pour proposer le bouton — la traduction reste toujours
   * accessible manuellement si l'heuristique se trompe (bouton
   * affiché aussi en français, cible alors l'anglais). */
  function messageSembleAnglais(message: string): boolean {
    const m = " " + message.toLowerCase().replace(/[\n\r]+/g, " ") + " ";
    const motsEn = [" the ", " and ", " i ", " my ", " me ", " you ", " your ", " is ", " are ", " for ", " with ", " hello ", " hi ", " please ", " website ", " need ", " would ", " could ", " business "];
    const motsFr = [" le ", " la ", " les ", " des ", " je ", " vous ", " votre ", " vos ", " et ", " pour ", " avec ", " bonjour ", " merci ", " site ", " besoin ", " entreprise ", " suis ", " avoir "];
    const en = motsEn.reduce((n, w) => n + (m.includes(w) ? 1 : 0), 0);
    const fr = motsFr.reduce((n, w) => n + (m.includes(w) ? 1 : 0), 0);
    return en > fr;
  }

  async function traduireDemande(lead: Lead) {
    setTraductionEnCours(lead.id);
    setErreurTraduction(null);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          texte: lead.message,
          de: messageSembleAnglais(lead.message) ? "en" : "fr",
          vers: "fr",
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "Traduction impossible.");
      }
      setTraductions((prec) => ({ ...prec, [lead.id]: data.traduction as string }));
    } catch (e) {
      setErreurTraduction(e instanceof Error ? e.message : "Traduction impossible.");
    } finally {
      setTraductionEnCours(null);
    }
  }

  const filtered = useMemo(
    () => leads.filter((l) => typeFilter === "all" || l.type === typeFilter),
    [leads, typeFilter],
  );

  function exportCsv() {
    const rows = filtered.map((l) => [
      l.createdAt,
      l.type === "audit" ? "Audit gratuit" : l.type === "contact" ? "Message de contact" : "Devis",
      STATUS_LABELS[l.status] ?? l.status,
      l.name,
      l.email,
      l.phone ?? "",
      l.company ?? "",
      l.website ?? "",
      l.activity ?? "",
      l.serviceType ?? "",
      l.budget ?? "",
      l.timeline ?? "",
      l.message.replace(/\r?\n/g, " "),
    ]);
    const header = ["Date", "Type", "Statut", "Nom", "Email", "Téléphone", "Entreprise", "Site", "Activité", "Service", "Budget", "Échéance", "Message"];
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `demandes-stevens-akpovi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* DÉTAILS D'UNE DEMANDE : bloc partagé entre la ligne
   * dépliée du tableau (≥ lg) et la carte mobile/tablette (< lg). */
  const detailsDemande = (lead: (typeof leads)[number]) => (
    <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
      {[
        ["Email", lead.email],
        ["Téléphone", lead.phone ?? "—"],
        ["Entreprise", lead.company ?? "—"],
        ["Site concerné", lead.website ?? "—"],
        ["Activité", lead.activity ?? "—"],
        ["Service souhaité", lead.serviceType ?? "—"],
        ["Budget", lead.budget ?? "—"],
        ["Échéance", lead.timeline ?? "—"],
        ["Source", lead.source ?? "—"],
        ["Notification email", lead.emailSent ? "Envoyée" : "Non envoyée"],
      ].map(([label, value]) => (
        <div key={label}>
          <dt className="text-[11px] tracking-widest text-[#c8c8c8] uppercase">{label}</dt>
          <dd className="mt-1 break-words text-white">{value}</dd>
        </div>
      ))}
      <div className="sm:col-span-2">
        <dt className="text-[11px] tracking-widest text-[#c8c8c8] uppercase">Message</dt>
        <dd className="mt-1 whitespace-pre-line leading-relaxed text-[#d9d9d9]">{lead.message}</dd>
        {/* bloc de traduction : affiché SOUS l'original,
            jamais à sa place ; le bouton apparaît quand le message
            semble anglais (mais reste accessible pour tout message). */}
        <div className="mt-3">
          {!traductions[lead.id] ? (
            <button
              type="button"
              onClick={() => traduireDemande(lead)}
              disabled={traductionEnCours === lead.id}
              className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#e4e4e4]/25 px-3.5 text-xs font-medium text-white transition-colors hover:border-[#e4e4e4] disabled:opacity-50"
            >
              {traductionEnCours === lead.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {messageSembleAnglais(lead.message)
                ? "Traduire en français"
                : "Traduire en français (message français détecté — traduction de contrôle)"}
            </button>
          ) : (
            <div className="rounded-xl border border-[#e4e4e4]/12 bg-[#232323] p-4">
              <p className="flex items-center gap-2 text-[11px] font-medium tracking-widest text-[#c8c8c8] uppercase">
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                Traduction française (automatique)
              </p>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-white">{traductions[lead.id]}</p>
              <button
                type="button"
                onClick={() =>
                  setTraductions((prec) => {
                    const copie = { ...prec };
                    delete copie[lead.id];
                    return copie;
                  })
                }
                className="mt-3 text-xs text-[#c8c8c8] underline underline-offset-4 transition-colors hover:text-white"
              >
                Masquer la traduction
              </button>
            </div>
          )}
          {erreurTraduction && traductionEnCours === null && (
            <p className="mt-2 text-xs text-[#ff8080]" role="alert">{erreurTraduction}</p>
          )}
        </div>
      </div>
    </dl>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
          Demandes reçues
          <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({leads.length})</span>
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <BoutonActualiser onClick={onActualiser} enCours={loading} />
          <BoutonAction variant="principal" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Exporter CSV ({filtered.length})
          </BoutonAction>
        </div>
      </div>

      {/* Filtres — les boutons de filtre
          par STATUT (Toutes, Nouvelle, Contacté, Qualifiée, Signée,
          Non retenue) sont SUPPRIMÉS DÉFINITIVEMENT (demande de
          l'éditeur) ; restent les filtres par TYPE de demande. */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        {[
          { key: "all", label: "Toutes" },
          { key: "quote", label: "Devis" },
          { key: "audit", label: "Audits" },
          { key: "contact", label: "Messages" },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setTypeFilter(f.key)}
            className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-medium transition-colors ${
              typeFilter === f.key ? "border border-[#e4e4e4] bg-white text-[#1c1c1c]" : "border border-[#e4e4e4]/20 text-[#c8c8c8] hover:border-[#e4e4e4]/40"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] py-16 text-center">
          <Inbox className="h-8 w-8 text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">Aucune demande ne correspond à ces filtres.</p>
        </div>
      ) : (
        <>
        <div className="scroll-slim mt-8 hidden overflow-x-auto rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] lg:block">
          {/* le tableau des demandes ne vit que sur grand
              écran (≥ lg) ; en dessous, chaque demande devient une
              carte complète (voir sous le tableau). */}
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4e4e4]/10 text-[11px] tracking-widest text-[#c8c8c8] uppercase">
                <th className="px-5 py-4">Demande</th>
                <th className="px-5 py-4">Type</th>
                <th className="px-5 py-4">Contact</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4">Reçue le</th>
                <th className="px-5 py-4" aria-label="Détails" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => (
                <React.Fragment key={lead.id}>
                  <tr className="border-b border-[#e4e4e4]/8 transition-colors hover:bg-[#2f2f2f]/40">
                    <td className="max-w-[240px] px-5 py-4">
                      <p className="font-medium text-white">{lead.name}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#c8c8c8]">
                        {lead.serviceType ?? lead.website ?? lead.message.slice(0, 60) + "…"}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-[#e4e4e4]/12 px-3 py-1 text-xs font-medium text-[#e4e4e4]">
                        {lead.type === "audit" ? "Audit" : lead.type === "contact" ? "Message" : "Devis"}
                      </span>
                    </td>
                    <td className="max-w-[220px] px-5 py-4 text-[#c8c8c8]">
                      <p className="break-all">{lead.email}</p>
                      {lead.phone && <p className="mt-0.5 text-xs">{lead.phone}</p>}
                    </td>
                    <td className="px-5 py-4">
                      <label className="sr-only" htmlFor={`status-${lead.id}`}>
                        Statut de la demande de {lead.name}
                      </label>
                      <select
                        id={`status-${lead.id}`}
                        value={lead.status}
                        onChange={(e) => onMajStatut(lead.id, e.target.value)}
                        className={`min-h-[36px] rounded-full px-3 py-1.5 text-xs font-medium focus:outline-none ${STATUS_STYLES[lead.status] ?? ""}`}
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-[#232323] text-white">
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-[#c8c8c8]">
                      {formatDateHeure(lead.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {/* créer un devis directement depuis
                            une demande de devis reçue (formulaire
                            pré-rempli avec les coordonnées du
                            demandeur). */}
                        {lead.type === "quote" ? (
                          <button
                            type="button"
                            onClick={() => onCreerDevis(lead, traductions[lead.id])}
                            className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#e4e4e4]/25 px-3.5 text-xs font-medium text-white transition-colors hover:border-[#e4e4e4]"
                            aria-label={`Créer un devis pour la demande de ${lead.name}`}
                            title={traductions[lead.id] ? "Créer un devis (formulaire pré-rempli, message traduit)" : "Créer un devis (formulaire pré-rempli)"}
                          >
                            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Créer un devis
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setExpanded(expanded === lead.id ? null : lead.id)}
                          aria-expanded={expanded === lead.id}
                          aria-label={`Détails de la demande de ${lead.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e4e4e4]/20 text-[#c8c8c8] transition-colors hover:border-[#e4e4e4] hover:text-[#e4e4e4]"
                        >
                          <ChevronRight
                            className={`h-4 w-4 transition-transform ${expanded === lead.id ? "rotate-90" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expanded === lead.id && (
                    <tr className="border-b border-[#e4e4e4]/8 bg-[#1c1c1c]">
                      <td colSpan={6} className="px-5 py-6">{detailsDemande(lead)}</td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* ---------- CARTES MOBILE / TABLETTE (< lg) — ----------
            Chaque demande devient une carte : type, date, contact,
            statut, actions et détails dépliables — AUCUN défilement
            horizontal, mêmes fonctionnalités que la table. */}
        <div className="mt-8 space-y-3 lg:hidden">
          {filtered.map((lead) => (
            <div key={lead.id} className="rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#e4e4e4]/12 px-3 py-1 text-xs font-medium text-[#e4e4e4]">
                  {lead.type === "audit" ? "Audit" : lead.type === "contact" ? "Message" : "Devis"}
                </span>
                <span className="text-xs text-[#c8c8c8]">{formatDateHeure(lead.createdAt)}</span>
              </div>
              <p className="mt-2 font-medium text-white">{lead.name}</p>
              <p className="mt-0.5 line-clamp-1 text-xs text-[#c8c8c8]">
                {lead.serviceType ?? lead.website ?? lead.message.slice(0, 60) + "…"}
              </p>
              <p className="mt-1 break-all text-sm text-[#c8c8c8]">{lead.email}</p>
              {lead.phone ? <p className="mt-0.5 text-xs text-[#c8c8c8]">{lead.phone}</p> : null}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor={`status-carte-${lead.id}`}>
                  Statut de la demande de {lead.name}
                </label>
                <select
                  id={`status-carte-${lead.id}`}
                  value={lead.status}
                  onChange={(e) => onMajStatut(lead.id, e.target.value)}
                  className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-medium focus:outline-none ${STATUS_STYLES[lead.status] ?? ""}`}
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s} className="bg-[#232323] text-white">
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
                {lead.type === "quote" ? (
                  <button
                    type="button"
                    onClick={() => onCreerDevis(lead, traductions[lead.id])}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e4e4e4]/25 px-3.5 text-xs font-medium text-white transition-colors hover:border-[#e4e4e4]"
                    aria-label={`Créer un devis pour la demande de ${lead.name}`}
                  >
                    <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Créer un devis
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === lead.id ? null : lead.id)}
                  aria-expanded={expanded === lead.id}
                  aria-label={`Détails de la demande de ${lead.name}`}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e4e4e4]/20 text-[#c8c8c8] transition-colors hover:border-[#e4e4e4] hover:text-[#e4e4e4]"
                >
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${expanded === lead.id ? "rotate-90" : ""}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              {expanded === lead.id && (
                <div className="mt-4 border-t border-[#e4e4e4]/10 pt-4">{detailsDemande(lead)}</div>
              )}
            </div>
          ))}
        </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------
 * SÉLECTION DU DEVIS À FACTURER — « Créer une nouvelle
 * facture » présente TOUS les devis existants (ordre de création) ;
 * l'éditeur en sélectionne un, soumet, et l'espace de génération de
 * facture s'ouvre pour ce devis.
 * ------------------------------------------------------------------ */
function SelectionDevis({
  documents,
  onChoisir,
  onCreerDevis,
  /* clic sur le statut « Facturée (n°) » d'un devis déjà
     facturé : la facture s'ouvre en APERÇU PLEIN ÉCRAN SUR PLACE —
     fermé, on RETROUVE la page de sélection des devis (plus de
     bascule vers la liste des factures — demande de l'éditeur : «
     quand on ferme l'aperçu, on devrait se retrouver sur la page où
     on était, c'est-à-dire la page de sélection des devis »). */
  onVoirFacture,
}: {
  documents: ToutDocument[];
  onChoisir: (devis: DocumentRecord) => void;
  /** depuis l'état « aucun devis », un bouton « Créer un
      devis » ouvre directement l'espace de création de devis. */
  onCreerDevis: () => void;
  onVoirFacture: (facture: DocumentRecord) => void;
}) {
  const devis = useMemo(
    () =>
      documents
        .filter((d): d is DocumentRecord => d.docType === "devis")
        .sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || "")),
    [documents],
  );
  const [choisi, setChoisi] = useState<string | null>(null);

  if (devis.length === 0) {
    return (
      <Carte className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <FileText className="h-8 w-8 text-[#e4e4e4]" aria-hidden="true" />
        <p className="max-w-md text-sm leading-relaxed text-[#c8c8c8]">
          Aucun devis n&apos;est créé pour le moment. Pour pouvoir facturer et
          créer une facture, commencez par créer un devis — la facture
          reprend toujours les prestations et le total d&apos;un devis.
        </p>
        <BoutonAction variant="principal" onClick={onCreerDevis}>
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          Créer un devis
        </BoutonAction>
      </Carte>
    );
  }

  return (
    <Carte>
      {/* PLUS DE DÉFILEMENT HORIZONTAL ni de largeur
          minimale : le tableau s'arrête sur sa dernière colonne,
          comme les listes de documents. */}
      <div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#e4e4e4]/10 text-[11px] tracking-widest text-[#c8c8c8] uppercase">
              <th className="w-12 px-5 py-4" aria-label="Sélection" />
              <th className="px-5 py-4">Numéro</th>
              <th className="px-5 py-4">Client</th>
              <th className="px-5 py-4">Date</th>
              <th className="px-5 py-4">Total</th>
              <th className="px-5 py-4">Statut</th>
            </tr>
          </thead>
          <tbody>
            {devis.map((d) => {
              const facture = documents.find((f) => f.docType === "facture" && f.devisSource === d.numero);
              const selectionne = choisi === d.id;
              /* un devis DÉJÀ FACTURÉ ne peut pas être
                 sélectionné (grisé) : sa facture existe déjà
                 (demande de l'éditeur) — mais son statut « Facturée
                 (n°) » reste CLIQUABLE et amène à la facture.
                 SEUL le statut reste AU CLAIR : la rangée
                 grise chaque cellule SAUF le statut (demande de
                 l'éditeur : « le statut ne doit pas être grisé — le
                 statut seul doit être dégrisé pour faire savoir que
                 c'est cliquable »).
                 Cliquer un devis DÉJÀ SÉLECTIONNÉ le désélectionne
                 (rangée comme radio) — le bouton « Continuer » se
                 regrise en conséquence. */
              const dejaFacture = Boolean(facture);
              return (
                <tr
                  key={d.id}
                  onClick={() => {
                    if (dejaFacture) return;
                    setChoisi(selectionne ? null : d.id);
                  }}
                  aria-disabled={dejaFacture || undefined}
                  className={`border-b border-[#e4e4e4]/8 transition-colors ${
                    dejaFacture
                      ? "cursor-not-allowed"
                      : "cursor-pointer hover:bg-[#2f2f2f]/40"
                  } ${selectionne ? "bg-[#2f2f2f]" : ""}`}
                >
                  <td className={`px-5 py-4 ${dejaFacture ? "opacity-45" : ""}`}>
                    <input
                      type="radio"
                      name="devis-a-facturer"
                      checked={selectionne}
                      onChange={() => setChoisi(selectionne ? null : d.id)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (dejaFacture) e.preventDefault();
                      }}
                      disabled={dejaFacture}
                      aria-label={
                        dejaFacture
                          ? `Devis ${d.numero} déjà facturé (${facture!.numero}) — non sélectionnable`
                          : selectionne
                            ? `Désélectionner le devis ${d.numero} de ${d.client.nom}`
                            : `Sélectionner le devis ${d.numero} de ${d.client.nom}`
                      }
                      className="h-4 w-4 accent-[#e4e4e4]"
                    />
                  </td>
                  <td className={`whitespace-nowrap px-5 py-4 font-medium text-white ${dejaFacture ? "opacity-45" : ""}`}>{d.numero}</td>
                  <td className={`max-w-[220px] px-5 py-4 ${dejaFacture ? "opacity-45" : ""}`}>
                    <p className="truncate font-medium text-white">{d.client.nom}</p>
                    {d.client.entreprise ? <p className="truncate text-xs text-[#c8c8c8]">{d.client.entreprise}</p> : null}
                  </td>
                  <td className={`whitespace-nowrap px-5 py-4 text-[#c8c8c8] ${dejaFacture ? "opacity-45" : ""}`}>{formatDate(d.date)}</td>
                  <td className={`whitespace-nowrap px-5 py-4 font-medium text-white ${dejaFacture ? "opacity-45" : ""}`}>
                    {formatCurrency(totalDocument(d.items), d.devise)}
                  </td>
                  <td className="px-5 py-4">
                    {facture ? (
                      /* statut CLIQUABLE : la facture
                         s'ouvre en APERÇU plein écran (sur
                         place, sans quitter la sélection). */
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onVoirFacture(facture as DocumentRecord);
                        }}
                        title={`Voir la facture ${facture.numero}`}
                        className="cursor-pointer rounded-full transition-transform hover:scale-[1.03] focus:outline-none"
                      >
                        <Pastille ton="valide">Facturée ({facture.numero})</Pastille>
                      </button>
                    ) : (
                      <Pastille>À facturer</Pastille>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e4e4]/10 px-5 py-4">
        <p className="text-xs text-[#c8c8c8]">
          {choisi
            ? "Cliquez de nouveau sur le devis sélectionné pour le désélectionner."
            : "Cliquez sur un devis pour le sélectionner — la facture reprendra exactement ses prestations et son total."}
        </p>
        <BoutonAction
          variant="principal"
          disabled={!choisi}
          onClick={() => {
            const d = devis.find((x) => x.id === choisi);
            if (d) onChoisir(d);
          }}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          Continuer
        </BoutonAction>
      </div>
    </Carte>
  );
}

/* ------------------------------------------------------------------
 * PAGE ADMIN — coquille back-office
 * ------------------------------------------------------------------ */
export function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [section, setSection] = useState<Section>("tableau");

  /* GARDE-FOU DE SORTIE DU SCRAPING : quand des résultats de
   * scraping NON IMPORTÉS existent, quitter l'espace (option du
   * panneau vertical, autre espace…) demande confirmation par une
   * modale — Annuler / Continuer sans importer / Importer
   * (demande de l'éditeur : « lorsqu'on clique sur une option qui
   * va nous faire sortir de cet espace de résultats, un modal
   * doit s'ouvrir nous disant qu'on n'a pas importé les
   * prospects »). */
  const gardeScrapingRef = useRef<GardeScraping | null>(null);
  const [sortieScraping, setSortieScraping] = useState<Section | null>(null);
  /* Drapeau de contournement : « Continuer sans importer » a déjà
   * confirmé — la navigation demandée ne doit pas re-déclencher le
   * garde-fou (l'état React de l'espace Scanning se met à jour de
   * façon ASYNCHRONE après abandonner()). */
  const sortieConfirmee = useRef(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState<ToutDocument[]>([]);
  const [docsChargement, setDocsChargement] = useState(false);
  const [stockageConfigure, setStockageConfigure] = useState(false);
  const [emailConfigure, setEmailConfigure] = useState(false);
  /* PROJETS DU PORTFOLIO (pour le COMPTEUR de l'option
   * « Portfolio du site » du tableau de bord — demande de
   * l'éditeur : « à droite du nom de l'option, le nombre total de
   * projets réalisés présentés sur le site, comme les rubriques
   * de documents affichent leur nombre »). */
  const [projetsPortfolio, setProjetsPortfolio] = useState<{ id: string; statut: string }[]>([]);
  const [portfolioSiteSupprimes, setPortfolioSiteSupprimes] = useState<string[]>([]);
  /* COMPTEURS DU PANNEAU VERTICAL — demandés comme les autres
   * rubriques : le nombre de PROSPECTS et de CLIENTS s'affiche en
   * badge et se met à jour EN TEMPS RÉEL (chaque espace annonce ses
   * changements au fur et à mesure) ; le badge AVIS CLIENTS compte
   * le NOMBRE TOTAL d'avis actifs de l'espace (demande de l'éditeur
   * : « ça devait se mettre à jour automatiquement en temps réel en
   * fonction du nombre d'avis clients actuellement présents dans
   * son espace ») — `attente` sert à la note du bloc du tableau de
   * bord. */
  const [compteProspects, setCompteProspects] = useState(0);
  const [compteClients, setCompteClients] = useState(0);
  const [compteAvis, setCompteAvis] = useState({ total: 0, attente: 0 });
  const { toast } = useToast();

  /* vues des rubriques documents. */
  const [vueDocs, setVueDocs] = useState<VueDocs>("liste");
  const [docEnEdition, setDocEnEdition] = useState<ToutDocument | null>(null);
  const [vueFactures, setVueFactures] = useState<VueFactures>("liste");
  const [factureCible, setFactureCible] = useState<DocumentRecord | null>(null);
  /* facture ouverte en APERÇU PLEIN ÉCRAN depuis le statut
   * « Facturée (n°) » de la SÉLECTION de devis : l'aperçu vit SUR
   * PLACE dans la vue de sélection — fermé (croix ou Échap), on
   * RETROUVE la sélection des devis (plus de bascule vers la liste
   * des factures — demande de l'éditeur). */
  const [apercuFacture, setApercuFacture] = useState<DocumentRecord | null>(null);
  /* pré-remplissage d'un nouveau devis depuis une demande. */
  const [preRemplissage, setPreRemplissage] = useState<PreRemplissage | null>(null);
  /* AMORCE DE L'AUDIT depuis l'espace Prospects (bouton
   * « Analyser » d'un prospect) : l'URL est PRÉREMPLIE dans
   * l'outil d'audit complet, l'analyse démarre directement, et le
   * PROSPECT est retenu pour personnaliser l'email proposé à
   * partir du rapport. */
  const [auditAmorce, setAuditAmorce] = useState<{
    url: string;
    cle: number;
    prospect?: ProspectAudit;
  } | null>(null);
  /* chaque arrivée dans l'espace Prospects recharge le
   * tableau (notamment après un import depuis le scraping). */
  const [prospectsRafraichir, setProspectsRafraichir] = useState(0);
  /* panneau vertical gauche : sur mobile et
   * tablette il devient un TIROIR superposé (bouton menu dans la
   * barre du haut) ; ouvert / fermé par cet état. */
  const [menuOuvert, setMenuOuvert] = useState(false);

  /* SESSION EXPIRÉE.
   *
   * Quand un appel API de l'espace admin répond 401 (session fermée
   * depuis trop longtemps — l'onglet est resté ouvert), l'espace ne
   * montre PLUS un toast rouge « Non autorisé » incompréhensible ni
   * des compteurs figés : il revient à l'ÉCRAN DE CONNEXION avec un
   * message clair. La session vit désormais 30 jours (admin-auth),
   * et ce filet de sécurité garantit qu'aucune réponse 401 ne
   * s'affiche plus jamais telle quelle. */
  const sessionExpiree = useCallback(() => {
    setAuthed(false);
    setSection("tableau");
    setVueDocs("liste");
    toast({
      title: "Session expirée",
      description:
        "Par sécurité, la session de l'espace admin s'est fermée après une longue période — reconnectez-vous, tout est en ordre.",
      variant: "destructive",
    });
  }, [toast]);

  const chargerDocuments = useCallback(async () => {
    setDocsChargement(true);
    try {
      const res = await fetch("/api/documents", { cache: "no-store" });
      /* 401 = session expirée : retour PROPRE à l'écran de connexion
       * (jamais de données silencieusement figées : sans cela, le
       * compteur portfolio gardait son ancienne valeur sans
       * explication). */
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json();
      if (data?.ok) {
        setDocuments((data.documents ?? []) as ToutDocument[]);
        setStockageConfigure(Boolean(data.stockageConfigure));
        setEmailConfigure(Boolean(data.emailConfigure));
      }
    } catch {
      /* silencieux : le bandeau du tableau de bord informe */
    } finally {
      setDocsChargement(false);
    }
  }, [sessionExpiree]);

  /* PROJETS DU PORTFOLIO : projets administrés (avec leur
   * statut) + identifiants des réalisations du site supprimées —
   * sert au COMPTEUR de l'option « Portfolio du site ». */
  const chargerProjets = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/projects", { cache: "no-store" });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json();
      if (data?.ok) {
        setProjetsPortfolio(
          (data.projets ?? []).map((p: { id?: string; statut?: string }) => ({
            id: String(p.id ?? ""),
            statut: String(p.statut ?? "brouillon"),
          })),
        );
        setPortfolioSiteSupprimes(Array.isArray(data.siteSupprimes) ? (data.siteSupprimes as string[]) : []);
      }
    } catch {
      /* silencieux : le compteur reste à sa dernière valeur */
    }
  }, [sessionExpiree]);

  /* COMPTEUR TOUJOURS JUSTE, À L'INSTANT :
   * la relecture du stockage GitHub juste après une écriture peut
   * être PÉRIMÉE (lecture-après-écriture non garantie — mesuré :
   * jusqu'à ~4 s) : le compteur restait figé après une publication
   * puis sautait tard. Chaque action du portfolio met donc à jour
   * l'état D'APRÈS LA RÉPONSE du serveur (le projet complet
   * enregistré) — le compteur bouge AU MÊME INSTANT que l'action. */
  const majProjetPortfolio = useCallback((projet: { id: string; statut: string }) => {
    setProjetsPortfolio((anciens) => [
      ...anciens.filter((p) => p.id !== projet.id),
      { id: projet.id, statut: projet.statut },
    ]);
  }, []);

  const supprimerProjetPortfolio = useCallback((id: string, site?: boolean) => {
    setProjetsPortfolio((anciens) => anciens.filter((p) => p.id !== id));
    if (site) {
      setPortfolioSiteSupprimes((anciens) => (anciens.includes(id) ? anciens : [...anciens, id]));
    }
  }, []);

  /* Les compteurs PROSPECTS / CLIENTS / AVIS : chargés à la
   * connexion (réponses ultra-légères servies depuis la mémoire
   * serveur), puis maintenus à jour PAR LES ESPACES EUX-MÊMES à
   * chaque changement — le badge bouge à l'instant de l'action.
   * L'API avis porte le TOTAL ACTIF et les EN ATTENTE. */
  const chargerComptes = useCallback(async () => {
    const lire = async (url: string, cle: "total" | "attente"): Promise<number | null> => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) return null;
        const data = (await res.json().catch(() => null)) as Record<string, number> | null;
        if (typeof data?.[cle] === "number") return data[cle];
      } catch {
        /* silencieux : le compteur garde sa dernière valeur */
      }
      return null;
    };
    const prospects = await lire("/api/admin/prospects?compte=1", "total");
    if (prospects !== null) setCompteProspects(prospects);
    const clients = await lire("/api/admin/clients?compte=1", "total");
    if (clients !== null) setCompteClients(clients);
    /* avis : le badge du panneau vertical compte le NOMBRE TOTAL
     * d'avis actifs (demande de l'éditeur) — la réponse courte porte
     * les deux compteurs d'un seul appel. */
    try {
      const res = await fetch("/api/admin/avis?compte=1", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as { total?: number; attente?: number } | null;
        if (typeof data?.total === "number") {
          setCompteAvis({ total: data.total, attente: typeof data.attente === "number" ? data.attente : 0 });
        }
      }
    } catch {
      /* silencieux : le compteur garde sa dernière valeur */
    }
  }, []);

  const chargerDemandes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/leads", { cache: "no-store" });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json();
      if (data?.ok) setLeads(data.leads as Lead[]);
    } catch {
      toast({ title: "Chargement impossible", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast, sessionExpiree]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/leads", { cache: "no-store" });
        if (res.status === 401) {
          setAuthed(false);
          return;
        }
        const data = await res.json();
        setAuthed(true);
        if (data?.ok) setLeads(data.leads as Lead[]);
        chargerDocuments();
        chargerProjets();
        chargerComptes();
      } catch {
        setAuthed(false);
      }
    })();
  }, [chargerDocuments, chargerProjets, chargerComptes]);

  /* COMPTEURS EN TEMPS RÉEL (demande de l'éditeur : « le nombre
   * affiché sur l'option avis clients ne se met pas à jour
   * automatiquement. Ça devait se mettre à jour automatiquement en
   * temps réel en fonction du nombre d'avis clients actuellement
   * présents dans son espace ») : au-delà des mises à jour faites
   * par les espaces eux-mêmes, les compteurs se rafraîchissent
   * toutes les 30 secondes et dès que l'onglet redevient visible —
   * un avis déposé depuis le site public (autre onglet) fait bouger
   * le badge « Avis clients » du panneau SANS recharger la page. */
  useEffect(() => {
    if (!authed) return;
    const rafraichir = () => {
      if (document.visibilityState === "visible") void chargerComptes();
    };
    const minuteur = window.setInterval(rafraichir, 30_000);
    document.addEventListener("visibilitychange", rafraichir);
    return () => {
      window.clearInterval(minuteur);
      document.removeEventListener("visibilitychange", rafraichir);
    };
  }, [authed, chargerComptes]);

  async function majStatut(id: string, status: string) {
    const prev = leads;
    setLeads((list) => list.map((l) => (l.id === id ? { ...l, status } : l)));
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      if (!res.ok) throw new Error();
    } catch {
      setLeads(prev);
      toast({ title: "Mise à jour impossible", variant: "destructive" });
    }
  }

  async function deconnexion() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setLeads([]);
    setDocuments([]);
    setVueDocs("liste");
    setDocEnEdition(null);
    setVueFactures("liste");
    setFactureCible(null);
    setApercuFacture(null);
    setPreRemplissage(null);
    /* icône verte sur le toast de déconnexion. */
    toast({
      title: "Espace fermé",
      description: "À bientôt dans votre back-office.",
      icon: <LogOut className="h-5 w-5 text-[#22c55e]" aria-hidden="true" />,
    });
  }

  /** Changement de rubrique : les listes reprennent la main. */
  function allerA(s: Section) {
    /* Garde-fou : quitter le scraping avec des résultats non
     * importés demande confirmation — sauf si la sortie vient
     * d'être CONFIRMÉE par la modale. */
    if (
      !sortieConfirmee.current &&
      section === "scraping" &&
      s !== "scraping" &&
      gardeScrapingRef.current?.bloque()
    ) {
      setSortieScraping(s);
      return;
    }
    sortieConfirmee.current = false;
    setSection(s);
    setVueDocs("liste");
    setDocEnEdition(null);
    setVueFactures("liste");
    /* arrivée dans Prospects : le tableau se RECHARGE
     * (il reflète immédiatement le dernier import du scraping) ;
     * ce rechargement est devenu SILENCIEUX — le tableau
     * s'affiche instantanément depuis la mémoire et les données
     * fraîches arrivent en arrière-plan sans le faire disparaître ;
     * arrivée dans Audit par la NAVIGATION (pas par le bouton
     * « Analyser », qui passe par amenerVersAudit) : l'amorce est
     * oubliée — le champ URL repart vide. */
    if (s === "prospects") setProspectsRafraichir((n) => n + 1);
    if (s === "audit") setAuditAmorce(null);
  }

  /** depuis le bouton « Analyser » d'un prospect de
   * l'espace Prospects : ouvre l'outil d'AUDIT COMPLET avec l'URL * site du prospect PRÉREMPLIE — l'analyse démarre directement, et
   * le prospect est retenu pour personnaliser l'email proposé. */
  function amenerVersAudit(prospect: ProspectAmorce) {
    setAuditAmorce({
      url: prospect.url,
      cle: Date.now(),
      prospect: {
        nom: prospect.nom,
        email: prospect.email,
        dirigeant: prospect.dirigeant,
        nicheProspection: prospect.nicheProspection,
        niche: prospect.niche,
      },
    });
    setSection("audit");
    setVueDocs("liste");
    setVueFactures("liste");
  }

  /** Raccourci « Créer… » : ouvre directement l'espace de création. */
  function ouvrirCreation(s: "propositions" | "devis") {
    setSection(s);
    setVueDocs("creation");
    setDocEnEdition(null);
    setVueFactures("liste");
    if (s === "devis") setPreRemplissage(null);
  }

  /** créer un devis DEPUIS UNE DEMANDE reçue : l'espace
      de création s'ouvre avec les coordonnées du demandeur
      pré-remplies et un récapitulatif de sa demande. si la
      demande a été TRADUITE (client anglophone), le récapitulatif
      affiche le message TRADUIT en français — la version d'origine
      reste lisible dans le tableau des demandes. */
  function creerDevisDepuisDemande(lead: Lead, messageTraduit?: string) {
    setSection("devis");
    setVueDocs("creation");
    setDocEnEdition(null);
    setVueFactures("liste");
    setPreRemplissage({
      client: {
        nom: lead.name || "",
        email: lead.email || "",
        telephone: lead.phone || "",
        entreprise: lead.company || "",
      },
      origine: {
        nom: lead.name,
        email: lead.email,
        telephone: lead.phone,
        entreprise: lead.company,
        date: formatDateHeure(lead.createdAt),
        message: messageTraduit ?? lead.message,
      },
    });
  }

  /** Raccourci « Nouvelle facture » : ouvre la sélection du devis. */
  function ouvrirSelectionFacture() {
    setSection("factures");
    setVueDocs("liste");
    setDocEnEdition(null);
    setVueFactures("selection");
  }

  /** générer un DEVIS depuis une proposition commerciale
   * (bouton « générer le devis » de la liste des propositions) :
   * l'espace de création s'ouvre PRÉ-REMPLI — nom du destinataire,
   * numéro client, montant, périmètre rédigé en texte riche mis en
   * forme, délai, calendrier, modalités en notes (rédaction experte
   * de devis). */
  function creerDevisDepuisProposition(prop: PropositionRecord) {
    setSection("devis");
    setVueDocs("creation");
    setDocEnEdition(null);
    setVueFactures("liste");
    setPreRemplissage(preRemplissageDevisDepuisProposition(prop));
  }

  /** devis MARQUÉ SIGNÉ (PDF téléversé) : redirection
   * automatique vers la GÉNÉRATION DE FACTURE de ce devis (demande
   * de l'éditeur : « lorsqu'on marque un devis signé,
   * automatiquement on est redirigé vers la génération de facture
   * de ce devis »). */
  function devisSigne(devis: DocumentRecord) {
    setFactureCible(devis);
  }

  /** Icône « modifier » d'un document de la liste. */
  function modifierDocument(d: ToutDocument) {
    setDocEnEdition(d);
    setVueDocs("edition");
  }

  const nb = {
    demandes: leads.length,
    nouvelles: leads.filter((l) => l.status === "new").length,
    devis: documents.filter((d) => d.docType === "devis").length,
    factures: documents.filter((d) => d.docType === "facture").length,
    propositions: documents.filter((d) => d.docType === "proposition").length,
    /* le compteur de l'option « Portfolio » est le
     * TOTAL des projets CONTENUS DANS L'ESPACE (publiés ET
     * brouillons — demande de l'éditeur) : projets administrés
     * (tous statuts) + réalisations du site encore en place. */
    portfolio:
      projetsPortfolio.length +
      (PROJETS_SITE as readonly { id: string }[]).filter(
        (p) =>
          !projetsPortfolio.some((x) => x.id === p.id) &&
          !portfolioSiteSupprimes.includes(p.id),
      ).length,
  };

  const prochainNumero = useMemo(
    () => documents.reduce((max, d) => Math.max(max, Number(d.numeroClient) || 0), 0) + 1,
    [documents],
  );

  /* Les devis proposés dans la MODALE DE SIGNATURE d'un prospect
   * (coche « Signé ») : numéro, client, total, devis déjà signé. */
  const devisPourSignature = useMemo<DevisPourSignature[]>(
    () =>
      documents
        .filter((d): d is DocumentRecord => d.docType === "devis")
        .map((d) => ({
          numero: d.numero,
          client: d.client?.nom ?? "—",
          total: totalDocument(d.items),
          devise: d.devise ?? "XOF",
          signe: Boolean(d.devisSigne),
        }))
        .sort((a, b) => b.numero.localeCompare(a.numero)),
    [documents],
  );

  /* Les totaux du TABLEAU DE BORD — vue d'ensemble de TOUT le
   * back-office, sans dévoiler les données internes. */
  const nbDevisEnCirculation = useMemo(() => {
    const factures = documents.filter((d): d is DocumentRecord => d.docType === "facture");
    const sources = new Set<string>();
    for (const f of factures) {
      if (f.devisSource) sources.add(f.devisSource);
      const m = /^(F\d+)-\d+$/.exec(f.numero);
      if (m) sources.add(`D${m[1].slice(1)}`);
    }
    return documents.filter((d) => d.docType === "devis" && !sources.has(d.numero)).length;
  }, [documents]);

  /* ANTI-DOUBLON (demande de l'éditeur : « une fois que
   * c'est enregistré, si on clique encore sur générer, ça doit
   * REFUSER par un toast et dire que le document existe déjà —
   * pareil pour la génération de devis, etc. ») : numéros déjà
   * générés par type, transmis aux générateurs. */
  const numerosPropositions = useMemo(
    () => documents.filter((d) => d.docType === "proposition").map((d) => d.numero),
    [documents],
  );
  const numerosDevis = useMemo(
    () => documents.filter((d) => d.docType === "devis").map((d) => d.numero),
    [documents],
  );

  const totalFacture = useMemo(
    () =>
      documents
        .filter((d): d is DocumentRecord => d.docType === "facture")
        .reduce((somme, d) => somme + totalDocument(d.items), 0),
    [documents],
  );

  if (authed === null) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#e4e4e4]" aria-hidden="true" />
      </div>
    );
  }

  /** Les factures DÉJÀ liées à un devis (échéancier d'acomptes) :
   * celles qui citent le devis (devisSource) et les factures
   * d'acomptes dérivées de son numéro (F2600004-2…). */
  function facturesDuDevis(devis: DocumentRecord) {
    return documents
      .filter((d): d is DocumentRecord => d.docType === "facture")
      .filter((f) => {
        if (f.devisSource && f.devisSource === devis.numero) return true;
        /* factures d'acomptes : F<numero sans D>-<n> → racine du devis. */
        const m = /^(F\d+)-\d+$/.exec(f.numero);
        if (m && devis.numero.endsWith(m[1].slice(1))) return true;
        return false;
      })
      .map((f) => ({ numero: f.numero, acompte: f.acompte }));
  }

  if (!authed) {
    return (
      <LoginPanel
        onSuccess={() => {
          setAuthed(true);
          chargerDemandes();
          chargerDocuments();
          /* le compteur de l'option « Portfolio du site » se
           * remplit dès la connexion (comme les documents) — ainsi
           * que les compteurs prospects / clients / avis. */
          chargerProjets();
          chargerComptes();
        }}
      />
    );
  }

  /* RÉORGANISATION COMPLÈTE DU BACK-OFFICE
   * : navigation verticale dans un PANEL
   * GAUCHE persistant — MENUS GROUPÉS (Pilotage / Documents
   * commerciaux / Prospection / Site) et SOUS-MENUS contextuels
   * (les vues de création et de facturation s'ouvrent directement
   * depuis le panneau). Le bouton « Tableau de bord » REVIENT dans
   * le panneau (premier item du groupe Pilotage) — le logo en tête
   * de panneau joue toujours ce rôle aussi. */
  const NAV_GROUPES: {
    titre: string;
    items: { key: Section; label: string; icone: React.ReactNode; compteur?: number }[];
  }[] = [
    {
      titre: "Pilotage",
      items: [
        { key: "tableau", label: "Tableau de bord", icone: <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> },
        { key: "demandes", label: "Demandes", icone: <Inbox className="h-4 w-4" aria-hidden="true" />, compteur: nb.demandes },
        { key: "analytique", label: "Chiffre d'affaires", icone: <TrendingUp className="h-4 w-4" aria-hidden="true" /> },
      ],
    },
    {
      titre: "Documents commerciaux",
      items: [
        { key: "propositions", label: "Propositions", icone: <Handshake className="h-4 w-4" aria-hidden="true" />, compteur: nb.propositions },
        { key: "devis", label: "Devis", icone: <FileText className="h-4 w-4" aria-hidden="true" />, compteur: nb.devis },
        { key: "factures", label: "Factures", icone: <Receipt className="h-4 w-4" aria-hidden="true" />, compteur: nb.factures },
      ],
    },
    {
      titre: "Prospection",
      items: [
        { key: "scraping", label: "Scraping", icone: <Radar className="h-4 w-4" aria-hidden="true" /> },
        { key: "prospects", label: "Prospects", icone: <Users className="h-4 w-4" aria-hidden="true" />, compteur: compteProspects },
        { key: "audit", label: "Audit", icone: <Gauge className="h-4 w-4" aria-hidden="true" /> },
      ],
    },
    {
      titre: "Clients",
      items: [
        { key: "clients", label: "Clients", icone: <Users className="h-4 w-4" aria-hidden="true" />, compteur: compteClients },
        { key: "avis", label: "Avis clients", icone: <Star className="h-4 w-4" aria-hidden="true" />, compteur: compteAvis.total },
      ],
    },
    {
      titre: "Site",
      items: [
        { key: "portfolio", label: "Portfolio", icone: <Briefcase className="h-4 w-4" aria-hidden="true" />, compteur: nb.portfolio },
      ],
    },
  ];

  /* En-tête commun des rubriques de liste (titre + bouton créer). */
  function EnteteListe({
    titre,
    compteur,
    libelleBouton,
    onCreer,
  }: {
    titre: string;
    compteur: number;
    libelleBouton: string;
    onCreer: () => void;
  }) {
    return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
          {titre}
          <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({compteur})</span>
        </h2>
        <BoutonAction variant="principal" onClick={onCreer}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {libelleBouton}
        </BoutonAction>
      </div>
    );
  }

  /* En-tête des espaces création / édition / sélection (retour). */
  function EnteteDocument({
    titre,
    description,
    onRetour,
    libelleRetour,
  }: {
    titre: string;
    description: string;
    onRetour: () => void;
    libelleRetour: string;
  }) {
    return (
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">{titre}</h2>
          <p className="mt-1 text-sm text-[#c8c8c8]">{description}</p>
        </div>
        <BoutonAction onClick={onRetour}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {libelleRetour}
        </BoutonAction>
      </div>
    );
  }

  return (
    <div className="section-deep min-h-screen lg:flex">
      {/* ---------- PANEL VERTICAL GAUCHE ----------
          Réorganisation complète du back-office (demande de
          l'éditeur) : navigation verticale dans un panneau gauche
          persistant — logo + « BACK-OFFICE » en tête, menus groupés
          (Pilotage / Documents commerciaux / Prospection / Site)
          avec SOUS-MENUS contextuels ; en pied de panneau ne reste
          QUE la fermeture de l'espace (plus de footer ni
          de bouton Actualiser). Le contenu gagne toute la largeur
          restante. Mobile / tablette : le panneau devient un TIROIR
          superposé (bouton menu dans la barre). AUCUN footer public
          n'est rendu dans l'espace admin (voir src/app/page.tsx). */}
      <aside
        aria-label="Navigation du back-office"
        className={`fixed inset-y-0 left-0 z-50 flex w-[282px] shrink-0 flex-col border-r border-[#e4e4e4]/10 bg-[#070707] transition-transform duration-300 lg:sticky lg:top-0 lg:h-svh lg:translate-x-0 ${
          menuOuvert ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Tête du panneau : logo + BACK-OFFICE — le logo du panneau REDIRIGE VERS LE SITE
            WEB PUBLIC (le « Tableau de bord » reste dans le menu) ;
            la mention « Espace privé — Stevens Akpovi » est
            supprimée, « BACK-OFFICE » est centré verticalement.
            le bouton « Fermer l'espace »
            monte dans l'entête, TOTALEMENT à droite du texte
            « BACK-OFFICE », en bouton ICÔNE SEULE (demande de
            l'éditeur) — le pied de panneau disparaît donc
            entièrement : plus rien sous la navigation.
            l'espace interne HAUT et BAS de
            cette entête est RÉDUIT DE MOITIÉ (py-4 → py-2, demande
            de l'éditeur) — l'entête passe de 76 à 60 px de haut. */}
        <div className="flex items-center gap-3 border-b border-[#e4e4e4]/10 px-5 py-2">
          <a
            href="https://stevensakpovi.vercel.app"
            aria-label="Ouvrir le site web Stevens Akpovi"
            title="Ouvrir le site web"
            className="group/logo flex shrink-0 items-center rounded-xl outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-[#e4e4e4]/60"
          >
            <img
              src={ASSETS.logoLight}
              alt="Stevens Akpovi — retour au site web"
              width={55}
              height={44}
              className="h-11 w-auto transition-opacity group-hover/logo:opacity-85"
            />
          </a>
          <p className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-[0.22em] text-white uppercase">
            Back-office
          </p>
          {/* Fermeture de l'espace (déconnexion) — icône seule, même traitement visuel que le bouton de
              fermeture du tiroir ; le libellé complet reste
              accessible (aria-label + info-bulle au survol). */}
          <button
            type="button"
            onClick={deconnexion}
            aria-label="Fermer l'espace"
            title="Fermer l'espace"
            className="shrink-0 rounded-lg p-2 text-[#c8c8c8] transition-colors hover:bg-[#e4e4e4]/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
          {/* Fermeture du tiroir (mobile uniquement) */}
          <button
            type="button"
            onClick={() => setMenuOuvert(false)}
            aria-label="Fermer le menu"
            className="shrink-0 rounded-lg p-2 text-[#c8c8c8] transition-colors hover:bg-[#e4e4e4]/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* MENUS GROUPÉS + SOUS-MENUS contextuels
            PLUS AUCUNE BARRE DE DÉFILEMENT
            HORIZONTALE : le débordement horizontal est ROGNÉ (les
            libellés trop longs sont élégamment tronqués en points de
            suspension) — le panneau reste NET, quelle que soit la
            taille de l'écran. */}
        <nav className="scroll-slim flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          {NAV_GROUPES.map((groupe) => (
            <div key={groupe.titre} className="mb-5 last:mb-0">
              <p className="truncate px-3 pb-2 text-[10px] font-semibold tracking-[0.18em] text-[#8a8a8a] uppercase">
                {groupe.titre}
              </p>
              <ul className="space-y-1">
                {groupe.items.map((item) => {
                  const actif = section === item.key;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => {
                          allerA(item.key);
                          setMenuOuvert(false);
                        }}
                        aria-current={actif ? "page" : undefined}
                        className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-[13.5px] transition-colors ${
                          actif
                            ? "bg-white font-medium text-[#1c1c1c]"
                            : "text-[#c8c8c8] hover:bg-[#e4e4e4]/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
                        }`}
                      >
                        {item.icone}
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {typeof item.compteur === "number" ? (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                              actif ? "bg-[#1c1c1c] text-white" : "bg-[#e4e4e4]/12 text-[#e4e4e4]"
                            }`}
                          >
                            {item.compteur}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

      </aside>

      {/* Voile de fermeture du tiroir (mobile / tablette). */}
      {menuOuvert ? (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          aria-hidden="true"
          onClick={() => setMenuOuvert(false)}
        />
      ) : null}

      {/* ---------- CONTENU : toute la largeur restante ---------- */}
      <div className="min-w-0 flex-1">
        {/* Barre mobile : menu + logo + actualiser (bureau : le
            panneau gauche porte déjà tout). */}
        <div className="sticky top-0 z-30 border-b border-[#e4e4e4]/10 bg-[#070707]/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
            <button
              type="button"
              onClick={() => setMenuOuvert(true)}
              aria-label="Ouvrir le menu"
              className="rounded-lg p-2 text-[#c8c8c8] transition-colors hover:bg-[#e4e4e4]/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <img src={ASSETS.logoLight} alt="Stevens Akpovi" width={40} height={32} className="h-9 w-auto" />
            <button
              type="button"
              onClick={() => {
                chargerDemandes();
                chargerDocuments();
                chargerProjets();
              }}
              disabled={loading || docsChargement}
              aria-label="Tout actualiser"
              title="Tout actualiser"
              className="rounded-lg p-2 text-[#c8c8c8] transition-colors hover:bg-[#e4e4e4]/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
            >
              <RefreshCw className={`h-5 w-5 ${loading || docsChargement ? "animate-spin" : ""}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">

        {/* ---------------- TABLEAU DE BORD ----------------
            VUE D'ENSEMBLE DU BACK-OFFICE ENTIER (demande de
            l'éditeur) : chaque espace y résumé par son état —
            compteurs et une ligne de situation, SANS dévoiler les
            données internes. */}
        {section === "tableau" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
                Vue d&apos;ensemble
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
                Toute l&apos;activité du back-office en un regard — cliquez sur un espace pour
                l&apos;ouvrir.
              </p>
            </div>
            {/* LES BLOCS, LÉGÈREMENT PLUS PETITS (demande de
                l'éditeur : « les blocs sont trop gros, réduis
                légèrement leur taille ») : padding et chiffre
                resserrés. Les CHIFFRES de 1 à 9 portent TOUJOURS un
                ZÉRO DEVANT (demande de l'éditeur : « quand il
                s'agit de chiffre de 1 à 9, il faut toujours ajouter
                un 0 devant le chiffre, ex. 05 ») — et le ZÉRO reste
                UN SEUL chiffre, « 0 » (demande de l'éditeur : «
                lorsque c'est 0, ça doit être en un seul chiffre (0)
                et non deux chiffres (00) »). Le bloc
                « Analytique » est renommé « Chiffre d'affaires » —
                avec le MONTANT FACTURÉ EN EUROS en valeur
                (l'éditeur travaille en euros ; la bascule vers les
                francs CFA vit dans l'espace) et l'icône TrendingUp,
                COHÉRENT avec les autres blocs (plus de
                « Courbes des revenus »). */}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[
                { label: "Demandes reçues", valeur: nb.demandes, note: `${nb.nouvelles} nouvelle${nb.nouvelles > 1 ? "s" : ""} à traiter`, section: "demandes" as Section, icone: <Inbox className="h-5 w-5" aria-hidden="true" /> },
                { label: "Propositions commerciales", valeur: nb.propositions, note: "offres rédigées", section: "propositions" as Section, icone: <Handshake className="h-5 w-5" aria-hidden="true" /> },
                { label: "Devis", valeur: nb.devis, note: `${nbDevisEnCirculation} en circulation · prochain n° client : ${prochainNumero}`, section: "devis" as Section, icone: <FileText className="h-5 w-5" aria-hidden="true" /> },
                { label: "Factures", valeur: nb.factures, note: totalFacture ? `total facturé : ${formatCurrency(convertirDevise(totalFacture, documents.find((d) => d.docType === "facture")?.devise ?? "XOF", "EUR"), "EUR")}` : "aucune pour l'heure", section: "factures" as Section, icone: <Receipt className="h-5 w-5" aria-hidden="true" /> },
                { label: "Prospects", valeur: compteProspects, note: "enregistrés depuis le scraping", section: "prospects" as Section, icone: <Users className="h-5 w-5" aria-hidden="true" /> },
                { label: "Clients", valeur: compteClients, note: "prospects signés et clients ajoutés", section: "clients" as Section, icone: <Users className="h-5 w-5" aria-hidden="true" /> },
                { label: "Portfolio du site", valeur: nb.portfolio, note: "projets présentés sur le site", section: "portfolio" as Section, icone: <Briefcase className="h-5 w-5" aria-hidden="true" /> },
                { label: "Avis clients", valeur: compteAvis.total, note: compteAvis.attente > 0 ? `${compteAvis.attente} en attente` : "aucun en attente", section: "avis" as Section, icone: <Star className="h-5 w-5" aria-hidden="true" /> },
                { label: "Chiffre d'affaires", texte: totalFacture ? formatCurrency(convertirDevise(totalFacture, documents.find((d) => d.docType === "facture")?.devise ?? "XOF", "EUR"), "EUR") : "—", note: "facturé — courbe sur 12 mois", section: "analytique" as Section, icone: <TrendingUp className="h-5 w-5" aria-hidden="true" /> },
              ].map((carte) => (
                <button
                  key={carte.label}
                  type="button"
                  onClick={() => allerA(carte.section)}
                  className="rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-4 text-left transition-colors hover:border-[#e4e4e4]/40"
                >
                  <div className="flex items-center gap-2.5 text-[#c8c8c8]">
                    {carte.icone}
                    <p className="text-xs font-semibold tracking-[0.18em] uppercase">{carte.label}</p>
                  </div>
                  {typeof carte.valeur === "number" ? (
                    <p className="mt-2.5 font-display text-3xl font-semibold text-white">
                      {/* 0 → « 0 » seul ; 1 à 9 → « 01 »…« 09 »
                          (demande de l'éditeur). */}
                      {carte.valeur === 0 ? "0" : carte.valeur < 10 ? `0${carte.valeur}` : carte.valeur}
                    </p>
                  ) : (
                    <p className="mt-2.5 flex h-[38px] items-center font-display text-2xl font-semibold text-white">
                      {carte.texte}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[#c8c8c8]">{carte.note}</p>
                </button>
              ))}
            </div>

            {/* État du système */}
            <Carte className="p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#e4e4e4]" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-white">État du système</h3>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-white">Stockage des documents</p>
                    <Pastille ton={stockageConfigure ? "valide" : "alerte"}>
                      {stockageConfigure ? "Actif" : "Non configuré"}
                    </Pastille>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#c8c8c8]">
                    {stockageConfigure
                      ? "Documents, prospects, clients et avis archivés dans le dépôt GitHub privé et servis ici (liste, aperçu, téléchargement)."
                      : "Définissez GITHUB_DOCS_TOKEN (jeton GitHub avec accès au dépôt privé SteveMarketing-Documents) dans les variables d'environnement du serveur — voir DEPLOIEMENT.md. La génération fonctionne déjà ; seul l'archivage attend cette variable."}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-white">Emails du site (visiteurs)</p>
                    <Pastille ton={emailConfigure ? "valide" : "alerte"}>
                      {emailConfigure ? "Actifs" : "Non configurés"}
                    </Pastille>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#c8c8c8]">
                    {emailConfigure
                      ? "Seules les demandes des visiteurs du site (devis, audit, contact) partent par email. Les documents, prospects et audits du back-office ne sont plus envoyés par email : tout est archivé dans le dépôt GitHub privé."
                      : "Définissez RESEND_API_KEY pour recevoir par email les demandes des visiteurs du site (devis, audit, contact) — voir DEPLOIEMENT.md. Les documents du back-office ne sont jamais envoyés par email : ils sont archivés dans GitHub."}
                  </p>
                </div>
              </div>
            </Carte>

            {/* Raccourcis */}
            <div className="flex flex-wrap gap-3">
              <BoutonAction variant="principal" onClick={() => ouvrirCreation("propositions")}>
                <Handshake className="h-4 w-4" aria-hidden="true" />
                Nouvelle proposition
              </BoutonAction>
              <BoutonAction onClick={() => ouvrirCreation("devis")}>
                <FileText className="h-4 w-4" aria-hidden="true" />
                Nouveau devis
              </BoutonAction>
              <BoutonAction onClick={ouvrirSelectionFacture}>
                <Receipt className="h-4 w-4" aria-hidden="true" />
                Nouvelle facture
              </BoutonAction>
              {/* raccourci vers la gestion du portfolio. */}
              <BoutonAction onClick={() => allerA("portfolio")}>
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                Ajouter un projet au portfolio
              </BoutonAction>
            </div>
          </div>
        )}

        {/* ---------------- DEMANDES ---------------- */}
        {section === "demandes" && (
          <PanneauDemandes
            leads={leads}
            loading={loading}
            onActualiser={chargerDemandes}
            onMajStatut={majStatut}
            onCreerDevis={creerDevisDepuisDemande}
          />
        )}

        {/* ---------------- PROPOSITIONS COMMERCIALES ----------------
            gabarit personnel de l'éditeur (PDF fourni en
            exemple) — formulaire structuré par sections. */}
        {section === "propositions" && vueDocs === "creation" && (
          <>
            <EnteteDocument
              titre="Nouvelle proposition commerciale"
              description="Rédigez chaque section de votre proposition : le document suit exactement votre gabarit, paginé automatiquement."
              onRetour={() => allerA("propositions")}
              libelleRetour="Retour aux propositions"
            />
            <GenerateurProposition
              key={`proposition-${prochainNumero}`}
              prochainNumero={prochainNumero}
              stockageConfigure={stockageConfigure}
              onEnregistre={chargerDocuments}
              toast={toast}
              sessionExpiree={sessionExpiree}
              /* anti-doublon : numéros de propositions déjà
                  générées. */
              numerosExistants={numerosPropositions}
            />
          </>
        )}
        {section === "propositions" && vueDocs === "edition" && docEnEdition && estPropositionV2(docEnEdition) && (
          <>
            <EnteteDocument
              titre={`Modifier la proposition ${docEnEdition.numero}`}
              description="Ajustez la proposition, puis régénérez le PDF mis à jour."
              onRetour={() => allerA("propositions")}
              libelleRetour="Retour aux propositions"
            />
            <GenerateurProposition
              key={`edition-${docEnEdition.id}`}
              prochainNumero={prochainNumero}
              stockageConfigure={stockageConfigure}
              onEnregistre={chargerDocuments}
              toast={toast}
              sessionExpiree={sessionExpiree}
              initial={docEnEdition}
              numerosExistants={numerosPropositions}
            />
          </>
        )}
        {section === "propositions" && vueDocs === "edition" && docEnEdition && !estPropositionV2(docEnEdition) && (
          <>
            <EnteteDocument
              titre={`Modifier la proposition ${docEnEdition.numero}`}
              description="Proposition créée avec l'ancien gabarit — elle reste modifiable ici."
              onRetour={() => allerA("propositions")}
              libelleRetour="Retour aux propositions"
            />
            <GenerateurDocument
              key={`edition-${docEnEdition.id}`}
              docType="proposition"
              initial={docEnEdition}
              prochainNumero={prochainNumero}
              stockageConfigure={stockageConfigure}
              onEnregistre={chargerDocuments}
              toast={toast}
              sessionExpiree={sessionExpiree}
            />
          </>
        )}
        {/* la vue liste n'apparaît PLUS sous la page de
            création — uniquement sur la page de présentation. */}
        {section === "propositions" && (vueDocs === "liste" || (vueDocs === "edition" && !docEnEdition)) && (
          <>
            <EnteteListe
              titre="Propositions commerciales"
              compteur={nb.propositions}
              libelleBouton="Créer une nouvelle proposition"
              onCreer={() => ouvrirCreation("propositions")}
            />
            <ListeDocuments
              docType="proposition"
              documents={documents}
              chargement={docsChargement}
              stockageConfigure={stockageConfigure}
              onRafraichir={chargerDocuments}
              toast={toast}
              sessionExpiree={sessionExpiree}
              onModifier={modifierDocument}
              /* générer un devis pré-rempli depuis la
                  proposition (rédaction experte). */
              onGenererDevis={creerDevisDepuisProposition}
            />
          </>
        )}

        {/* ---------------- DEVIS ---------------- */}
        {section === "devis" && vueDocs === "creation" && (
          <>
            <EnteteDocument
              titre="Nouveau devis"
              description="Renseignez le client et sa prestation, puis générez un devis professionnel prêt à envoyer."
              onRetour={() => allerA("devis")}
              libelleRetour="Retour aux devis"
            />
            <GenerateurDocument
              key={`devis-${prochainNumero}${preRemplissage?.origine?.nom ?? ""}`}
              docType="devis"
              prochainNumero={prochainNumero}
              stockageConfigure={stockageConfigure}
              onEnregistre={chargerDocuments}
              toast={toast}
              sessionExpiree={sessionExpiree}
              preRemplissage={preRemplissage}
              /* anti-doublon : numéros de devis déjà
                  générés. */
              numerosExistants={numerosDevis}
            />
          </>
        )}
        {section === "devis" && vueDocs === "edition" && docEnEdition && (
          <>
            <EnteteDocument
              titre={`Modifier le devis ${docEnEdition.numero}`}
              description="Ajustez le devis, puis régénérez le PDF mis à jour."
              onRetour={() => allerA("devis")}
              libelleRetour="Retour aux devis"
            />
            <GenerateurDocument
              key={`edition-${docEnEdition.id}`}
              docType="devis"
              initial={docEnEdition as DocumentRecord}
              prochainNumero={prochainNumero}
              stockageConfigure={stockageConfigure}
              onEnregistre={chargerDocuments}
              toast={toast}
              sessionExpiree={sessionExpiree}
            />
          </>
        )}
        {section === "devis" && (vueDocs === "liste" || (vueDocs === "edition" && !docEnEdition)) && (
          <>
            <EnteteListe
              titre="Devis"
              compteur={nb.devis}
              libelleBouton="Créer un nouveau devis"
              onCreer={() => ouvrirCreation("devis")}
            />
            <ListeDocuments
              docType="devis"
              documents={documents}
              chargement={docsChargement}
              stockageConfigure={stockageConfigure}
              onRafraichir={chargerDocuments}
              toast={toast}
              sessionExpiree={sessionExpiree}
              onModifier={modifierDocument}
              onFacturer={(d) => setFactureCible(d as DocumentRecord)}
              /* devis marqué signé : redirection automatique
                   vers la génération de facture. */
              onSigne={devisSigne}
            />
          </>
        )}

        {/* ---------------- FACTURES ---------------- */}
        {section === "factures" && vueFactures === "selection" && (
          <>
            <EnteteDocument
              titre="Créer une nouvelle facture"
              description="Sélectionnez le devis à facturer : la facture reprendra exactement ses prestations et son total."
              onRetour={() => setVueFactures("liste")}
              libelleRetour="Retour aux factures"
            />
            <SelectionDevis
              documents={documents}
              onChoisir={(d) => setFactureCible(d)}
              onCreerDevis={() => ouvrirCreation("devis")}
              /* clic sur le statut « Facturée (n°) » : la
                  facture s'ouvre en APERÇU SUR PLACE — la vue de
                  sélection ne bouge PAS ; fermé, on la retrouve. */
              onVoirFacture={(f) => setApercuFacture(f)}
            />
            {/* APERÇU PLEIN ÉCRAN de la facture, OUVERT SUR
                PLACE dans la vue de sélection des devis : fermé (croix
                ou Échap), on RETROUVE la sélection des devis. */}
            {apercuFacture ? (
              <ApercuDocument
                document={apercuFacture}
                initialPleinEcran
                onFermer={() => setApercuFacture(null)}
              />
            ) : null}
          </>
        )}
        {section === "factures" && vueFactures === "liste" && (
          <>
            <EnteteListe
              titre="Factures"
              compteur={nb.factures}
              libelleBouton="Créer une nouvelle facture"
              onCreer={() => setVueFactures("selection")}
            />
            <ListeDocuments
              docType="facture"
              documents={documents}
              chargement={docsChargement}
              stockageConfigure={stockageConfigure}
              onRafraichir={chargerDocuments}
              toast={toast}
              sessionExpiree={sessionExpiree}
              onModifier={(f) => setFactureCible(f as DocumentRecord)}
            />
          </>
        )}

        {/* ---------------- PORTFOLIO DU SITE ----------------
            Projets ajoutés au site public depuis l'espace admin :
            brouillon ou publication directe, images compressées,
            traduction anglaise optionnelle. */}
        {section === "portfolio" && (
          <GestionPortfolio
            stockageConfigure={stockageConfigure}
            toast={toast}
            sessionExpiree={sessionExpiree}
            /* le COMPTEUR de l'option
               « Portfolio du site » se met à jour IMMÉDIATEMENT après
               chaque action de l'espace (publication, dépublication,
               suppression, enregistrement), d'après la RÉPONSE du
               serveur — et à chaque chargement de la liste. */
            onProjetsChangent={chargerProjets}
            onMajProjet={majProjetPortfolio}
            onSupprimeProjet={supprimerProjetPortfolio}
          />
        )}

        {/* ---------------- SCRAPING ----------------
            Prospection d'entreprises pour le service de web design :
            trois outils de scraping (fiches d'entreprises par lieu et
            niche « Google Maps », pages d'entreprises Instagram,
            pages d'entreprises LinkedIn) avec les coordonnées
            (email, téléphone, site web, localisation, employés…) et
            les filtres avec / sans site web. */}
        {section === "scraping" && (
          <EspaceScraping
            toast={toast}
            sessionExpiree={sessionExpiree}
            ouvrirProspects={() => allerA("prospects")}
            enregistrerGarde={(garde) => {
              gardeScrapingRef.current = garde;
            }}
          />
        )}

        {/* ---------------- PROSPECTS ----------------
            Le tableau de tous les prospects importés du scraping,
            par lots d'import (séparés par une ligne en gras plus
            claire, date et heure d'importation en vertical) :
            entreprise, dirigeant, email, téléphone, adresse, site
            web, message email personnalisé, suivi (contacté, RDV
            accepté, RDV tenu, converti) et bouton Analyser qui
            ouvre l'audit du site du prospect, URL préremplie. */}
        {section === "prospects" && (
          <EspaceProspects
            stockageConfigure={stockageConfigure}
            toast={toast}
            sessionExpiree={sessionExpiree}
            onAnalyser={(url) => amenerVersAudit(url)}
            rafraichir={prospectsRafraichir}
            devis={devisPourSignature}
            onProspectsChangent={setCompteProspects}
          />
        )}

        {/* ---------------- CLIENTS ----------------
            Les prospects SIGNÉS devenus clients — et les clients
            ajoutés à la main : suivi du chantier, documents liés,
            travail livré (URL + captures, publication portfolio). */}
        {section === "clients" && (
          <EspaceClients
            toast={toast}
            sessionExpiree={sessionExpiree}
            documents={documents}
            onClientsChangent={setCompteClients}
          />
        )}

        {/* ---------------- ANALYTIQUE ----------------
            L'évolution des revenus lue dans les devis et les
            factures — courbe du chiffre d'affaires, acomptes. */}
        {section === "analytique" && <EspaceAnalytique documents={documents} />}

        {/* ---------------- AVIS CLIENTS ----------------
            Les témoignages déposés depuis le site : publication,
            retrait, suppression définitive (avec confirmation) et
            FILTRE par statut — le site se met à jour. */}
        {section === "avis" && (
          <EspaceAvis toast={toast} sessionExpiree={sessionExpiree} onAvisChangent={setCompteAvis} />
        )}

        {/* ---------------- AUDIT ----------------
            Analyse de sites web pour qualifier les prospects et les
            chantiers : UN SEUL OUTIL d'audit complet
            (performance, SEO on-page, structure / design /
            copywriting / conversion), rapport par blocs, PDF « audit
            complet », axes d'amélioration en modale et historique
            des audits précédents. */}
        {section === "audit" && (
          <EspaceAudit
            key={auditAmorce?.cle ?? "audit"}
            toast={toast}
            sessionExpiree={sessionExpiree}
            amorce={
              auditAmorce
                ? { url: auditAmorce.url, prospect: auditAmorce.prospect }
                : undefined
            }
          />
        )}

        {/* la bande « Espace privé de
            pilotage… » est SUPPRIMÉE DÉFINITIVEMENT (demande de
            l'éditeur : « supprime la bande […] définitivement du
            back-office »). La rubrique se termine sur son contenu. */}
        </main>
      </div>

      {/* ---------- Espace de génération de facture (commun) ----------
          Après une génération réussie depuis la vue « sélection du
          devis », la rubrique Factures revient à sa liste (la nouvelle
          facture y apparaît). */}
      {factureCible ? (
        <EspaceFacture
          document={factureCible}
          /* les factures DÉJÀ liées à ce devis : les acomptes déjà
           * facturés apparaissent grisés, le prochain est présélectionné
           * (une facture PAR acompte du devis). */
          facturesExistantes={facturesDuDevis(factureCible)}
          onFerme={(succes) => {
            setFactureCible(null);
            if (succes && section === "factures") setVueFactures("liste");
          }}
          onRafraichir={chargerDocuments}
          toast={toast}
          sessionExpiree={sessionExpiree}
        />
      ) : null}

      {/* ---------- GARDE-FOU DE SORTIE DU SCRAPING ----------
          Des résultats de scraping non importés existent et
          l'éditeur a cliqué une autre rubrique du panneau : la
          modale propose d'annuler, de continuer sans importer, ou
          d'importer (les cases de sélection s'affichent dans
          l'espace Scraping). */}
      {sortieScraping !== null ? (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Prospects non importés"
        >
          <div className="flex max-h-[86vh] w-full max-w-lg flex-col rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
            <div className="border-b border-[#e4e4e4]/10 px-6 py-5">
              <h3 className="font-display text-lg font-semibold text-white">Prospects non importés</h3>
              <p className="mt-0.5 text-sm text-[#c8c8c8]">
                Les résultats de ce scraping ne sont pas encore importés — ils seront perdus si
                vous changez d&apos;espace.
              </p>
            </div>
            <div className="px-6 py-5">
              <p className="text-sm leading-relaxed text-[#c8c8c8]">
                Pour garder ces prospects, cliquez sur <strong className="text-white">Importer</strong> :
                les cases de sélection s&apos;affichent dans l&apos;espace Scraping — sélectionnez les
                prospects à enregistrer puis cliquez sur le bouton{" "}
                <strong className="text-white">Importer</strong> avant de continuer.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#c8c8c8]/70">
                Vous pouvez aussi continuer sans importer : les résultats de cette recherche seront
                définitivement perdus.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#e4e4e4]/10 px-6 py-4">
              <BoutonAction onClick={() => setSortieScraping(null)}>Annuler</BoutonAction>
              <BoutonAction
                onClick={() => {
                  const destination = sortieScraping;
                  setSortieScraping(null);
                  /* désarme le garde-fou AVANT de naviguer : le drapeau
                   * évite que la modale ne se rouvre (l'état de
                   * l'espace Scanning se met à jour de façon
                   * asynchrone après abandonner()). */
                  sortieConfirmee.current = true;
                  gardeScrapingRef.current?.abandonner();
                  if (destination) allerA(destination);
                }}
              >
                Continuer sans importer
              </BoutonAction>
              <BoutonAction
                variant="principal"
                onClick={() => {
                  setSortieScraping(null);
                  gardeScrapingRef.current?.importer();
                }}
              >
                Importer
              </BoutonAction>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}