"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Copy,
  Gauge,
  Globe,
  ListFilter,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Save,
  Search,
  Share2,
  Smartphone,
  Sparkles,
  Square,
  Star,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { BoutonAction, BoutonCopier, Carte, Champ, LigneMenu, MenuIcone, ModaleContenu, Pastille, TitreSection, usePositionMenu, styleInput } from "./elements";
import { MockupsLive } from "./MockupsLive";
import { ModaleRapportEntreprise } from "./RapportEntreprise";
import { VisionneuseResponsive } from "./VisionneuseResponsive";
import type { EntrepriseScraped } from "@/lib/scraping/types";
import type { EcranResponsivite } from "@/lib/audit/responsivite";
import type { QualiteSite } from "@/lib/scraping/qualite-site";
import {
  VERDICTS_LIBELLES,
  VERDICTS_TONS,
  detailsScoreProspect,
} from "@/lib/scraping/qualite-site";
import {
  CATEGORIES_PROSPECTION,
  NICHES_PROSPECTION,
  categoriesTrieesParEtoiles,
  etoilesAffichees,
  fourchettePanier,
  nichesTrieesParEtoiles,
  panierMoyenAjuste,
  recoAjustee,
  type NicheProspection,
} from "@/lib/scraping/niches";
import { PAYS_MONDE } from "@/lib/scraping/pays";
import { indicatif } from "@/lib/scraping/drapeaux";

/**
 * ESPACE « SCRAPING » DU BACK-OFFICE.
 *
 * ANALYSE AUTOMATIQUE PENDANT LE SCRAPING (demande de l'éditeur :
 * « lors du scraping, le site web doit être analysé
 * automatiquement — on n'aura plus besoin du bouton Analyser le
 * site ») : chaque prospect qui a un site web reçoit le diagnostic
 * complet « vu comme un client » (bouton de contact sans
 * scroller, éléments de confiance, clarté, localisation,
 * responsivité, performance mesurée, SEO de base) — le bouton
 * « Analyser le site » est SUPPRIMÉ, « Voir détails » affiche
 * toutes les données + les résultats d'analyse + ce qui ne va
 * pas + les axes d'amélioration.
 *
 * MOCKUPS LIVE : le site du prospect s'affiche en VRAI (vue bureau
 * + vue mobile, même hauteur, bordures fines) via le proxy
 * d'aperçu — plus de captures serveur lentes ou en erreur.
 *
 * GARDE-FOU DE SORTIE : quitter les résultats sans importer
 * ouvre une modale (Annuler / Continuer sans importer / Importer)
 * — plus de résultats perdus en changeant d'espace.
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;
type FiltreSite = "tous" | "avec" | "sans";
type Outil = "google-maps" | "instagram" | "linkedin";
/** critères du menu de FILTRE (cases à cocher). */
type CritereFiltre = "sans-site" | "a-refaire" | "avec-email" | "avec-telephone";

/** Le garde-fou exposé au panneau d'administration. */
export type GardeScraping = {
  /** Des résultats non importés empêchent-ils de quitter l'espace ? */
  bloque: () => boolean;
  /** Active le mode sélection pour importer avant de partir. */
  importer: () => void;
  /** Désarme le garde-fou (l'éditeur a choisi de continuer sans
   * importer) — pour que la navigation demandée passe. */
  abandonner: () => void;
};

type ReponseScraping = {
  ok: boolean;
  entreprises: EntrepriseScraped[];
  totalTrouvees: number;
  sansSiteWeb: number;
  /* combien de sites jugés « à refaire » (score < 50). */
  sitesARefaire?: number;
  avertissement?: string;
  error?: string;
};

const OUTILS: { cle: Outil; libelle: string }[] = [
  { cle: "google-maps", libelle: "Google Maps" },
  { cle: "instagram", libelle: "Instagram" },
  { cle: "linkedin", libelle: "LinkedIn" },
];

/* ------------------------------------------------------------------
 * SÉLECTEUR DE SOURCE — SEULEMENT LE NOM DES OUTILS (demande de
 * l'éditeur : « je veux juste le nom des outils Google Maps,
 * Instagram, LinkedIn et on sélectionne c'est tout — pas de
 * détails affichés sous les noms »).
 * ------------------------------------------------------------------ */
function MenuChoixOutil({ outil, choisir }: { outil: Outil; choisir: (o: Outil) => void }) {
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const { versLeHaut, hauteurMax } = usePositionMenu(ouvert, racine);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  const actif = OUTILS.find((o) => o.cle === outil) ?? OUTILS[0];
  return (
    <div className="relative shrink-0" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-label="Source du scraping"
        className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-4 py-1.5 text-sm text-white transition-colors hover:border-[#e4e4e4]"
      >
        {actif.libelle}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#c8c8c8] transition-transform ${ouvert ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {ouvert ? (
        <div
          role="menu"
          className={`scroll-slim absolute right-0 z-50 ${versLeHaut ? "bottom-full mb-2" : "mt-2"} w-52 overflow-y-auto rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]`}
          style={{ maxHeight: hauteurMax }}
        >
          {OUTILS.map((o) => (
            <button
              key={o.cle}
              type="button"
              role="menuitemradio"
              aria-checked={outil === o.cle}
              onClick={() => {
                choisir(o.cle);
                setOuvert(false);
              }}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors hover:bg-[#e4e4e4]/8 ${
                outil === o.cle ? "bg-[#e4e4e4]/8" : ""
              }`}
            >
              <span
                className={`min-w-0 flex-1 text-sm ${outil === o.cle ? "font-medium text-white" : "text-[#c8c8c8]"}`}
              >
                {o.libelle}
              </span>
              {outil === o.cle ? (
                <Check className="h-4 w-4 shrink-0 text-[#e4e4e4]" aria-hidden="true" />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* DRAPEAU DU PAYS EN IMAGE (flagcdn) : les emojis drapeaux ne
 * s'affichent pas sous Windows. */
function DrapeauPays({ code }: { code: string }) {
  if (!/^[A-Za-z]{2}$/.test(code)) return null;
  return (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt=""
      width={20}
      height={15}
      loading="lazy"
      className="h-[15px] w-[20px] shrink-0 rounded-[2px] object-cover"
      aria-hidden="true"
    />
  );
}

/* Cache du fichier des villes du monde (chargé une seule fois). */
let cacheVilles: Record<string, [string, number][]> | null = null;
let promesseVilles: Promise<Record<string, [string, number][]> | null> | null = null;

async function chargerVilles(): Promise<Record<string, [string, number][]> | null> {
  if (cacheVilles) return cacheVilles;
  if (!promesseVilles) {
    promesseVilles = fetch("/villes-monde.json")
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, [string, number][]>>) : null))
      .catch(() => null);
  }
  cacheVilles = await promesseVilles;
  return cacheVilles;
}

/* ------------------------------------------------------------------
 * COMBO DES VILLES — la ville du pays choisi (recherche instantanée).
 * ------------------------------------------------------------------ */
function ComboVilles({
  villes,
  valeur,
  onChange,
  desactive,
}: {
  villes: [string, number][];
  valeur: string;
  onChange: (ville: string) => void;
  desactive: boolean;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const racine = useRef<HTMLDivElement>(null);
  const { versLeHaut, hauteurMax } = usePositionMenu(ouvert, racine);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  const correspondances = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return villes.slice(0, 80);
    return villes.filter((v) => v[0].toLowerCase().includes(q)).slice(0, 80);
  }, [recherche, villes]);

  if (desactive) {
    return (
      <select className={`${styleInput} opacity-50`} disabled value="">
        <option value="">Choisissez d&apos;abord le pays</option>
      </select>
    );
  }
  return (
    <div className="relative" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        className={`${styleInput} flex cursor-pointer items-center justify-between gap-2 text-left`}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label="Ville du pays choisi"
      >
        <span className="truncate">{valeur ? valeur : "Toutes les villes (pays entier)"}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#c8c8c8] transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {ouvert ? (
        <div
          className={`absolute z-40 w-full rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_18px_50px_rgba(0,0,0,0.55)] ${versLeHaut ? "bottom-full mb-2" : "mt-2"}`}
        >
          <div className="border-b border-[#e4e4e4]/10 p-2">
            <input
              className="w-full rounded-lg border border-[#e4e4e4]/18 bg-[#232323] px-3 py-2 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher une ville…"
              autoFocus
            />
          </div>
          <ul role="listbox" className="scroll-slim overflow-y-auto py-1" style={{ maxHeight: hauteurMax }}>
            <li>
              <button
                type="button"
                className="w-full cursor-pointer px-3.5 py-2 text-left text-sm text-[#c8c8c8] hover:bg-[#e4e4e4]/8 hover:text-white"
                onClick={() => {
                  onChange("");
                  setOuvert(false);
                }}
              >
                Toutes les villes (pays entier)
              </button>
            </li>
            {correspondances.map(([nom, population]) => (
              <li key={nom}>
                <button
                  type="button"
                  role="option"
                  aria-selected={valeur === nom}
                  className="flex w-full cursor-pointer items-baseline justify-between gap-2 px-3.5 py-2 text-left text-sm text-white hover:bg-[#e4e4e4]/8"
                  onClick={() => {
                    onChange(nom);
                    setOuvert(false);
                    setRecherche("");
                  }}
                >
                  <span>{nom}</span>
                  <span className="shrink-0 text-[10px] text-[#c8c8c8]/60">
                    {population.toLocaleString("fr-FR")} hab.
                  </span>
                </button>
              </li>
            ))}
            {correspondances.length === 0 ? (
              <li className="px-3.5 py-3 text-sm text-[#c8c8c8]/70">Aucune ville de ce nom.</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** Bouton du filtre « site web ». */
function BoutonFiltreSite({
  filtre,
  setFiltre,
}: {
  filtre: FiltreSite;
  setFiltre: (f: FiltreSite) => void;
}) {
  const options: { cle: FiltreSite; libelle: string; titre?: string }[] = [
    { cle: "tous", libelle: "Tous" },
    { cle: "sans", libelle: "Sans site web" },
    {
      cle: "avec",
      libelle: "Avec site web",
      titre:
        "Seules les entreprises dont le site a de vrais problèmes détectés sont scrapées",
    },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer par site web">
      {options.map((o) => (
        <button
          key={o.cle}
          type="button"
          aria-pressed={filtre === o.cle}
          title={o.titre}
          onClick={() => setFiltre(o.cle)}
          className={`min-h-[32px] cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors ${
            filtre === o.cle
              ? "border-[#e4e4e4] bg-white font-medium text-[#1c1c1c]"
              : "border-[#e4e4e4]/25 text-[#c8c8c8] hover:border-[#e4e4e4]/60 hover:text-white"
          }`}
        >
          {o.libelle}
        </button>
      ))}
      {filtre === "avec" ? (
        <p className="w-full text-[11px] leading-relaxed text-[#c8c8c8]/80">
          Seuls les sites avec de vrais problèmes détectés (lents, non responsives, sans contact
          visible, SEO absent…) sont retenus. Les sites sains sont écartés.
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------
 * COMBO DES PAYS — dropdown RECHERCHABLE.
 * ------------------------------------------------------------------ */
function ComboPays({
  valeur,
  onChange,
}: {
  valeur: string;
  onChange: (pays: string) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const racine = useRef<HTMLDivElement>(null);
  const { versLeHaut, hauteurMax } = usePositionMenu(ouvert, racine);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  const correspondances = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return PAYS_MONDE.slice(0, 80);
    return PAYS_MONDE.filter((p) => p.nom.toLowerCase().includes(q)).slice(0, 80);
  }, [recherche]);

  return (
    <div className="relative" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        className={`${styleInput} flex cursor-pointer items-center justify-between gap-2 text-left`}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label="Pays des entreprises"
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {valeur ? (
            <>
              <DrapeauPays code={PAYS_MONDE.find((p) => p.nom === valeur)?.code ?? ""} />
              <span className="truncate">{valeur}</span>
              <span className="shrink-0 text-[11px] text-[#c8c8c8]/70">
                ({indicatif(PAYS_MONDE.find((p) => p.nom === valeur)?.code ?? "")})
              </span>
            </>
          ) : (
            "Choisir un pays…"
          )}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#c8c8c8] transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {ouvert ? (
        <div
          className={`absolute z-40 w-full rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_18px_50px_rgba(0,0,0,0.55)] ${versLeHaut ? "bottom-full mb-2" : "mt-2"}`}
        >
          <div className="border-b border-[#e4e4e4]/10 p-2">
            <input
              className="w-full rounded-lg border border-[#e4e4e4]/18 bg-[#232323] px-3 py-2 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher un pays…"
              autoFocus
            />
          </div>
          <ul role="listbox" className="scroll-slim overflow-y-auto py-1" style={{ maxHeight: hauteurMax }}>
            <li>
              <button
                type="button"
                className="w-full cursor-pointer px-3.5 py-2 text-left text-sm text-[#c8c8c8] hover:bg-[#e4e4e4]/8 hover:text-white"
                onClick={() => {
                  onChange("");
                  setOuvert(false);
                  setRecherche("");
                }}
              >
                Choisir un pays… (effacer)
              </button>
            </li>
            {correspondances.map((p) => (
              <li key={p.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={valeur === p.nom}
                  className="flex w-full cursor-pointer items-baseline justify-between gap-2 px-3.5 py-2 text-left text-sm text-white hover:bg-[#e4e4e4]/8"
                  onClick={() => {
                    onChange(p.nom);
                    setOuvert(false);
                    setRecherche("");
                  }}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <DrapeauPays code={p.code} />
                    <span className="truncate">{p.nom}</span>
                  </span>
                  <span className="shrink-0 text-[10px] text-[#c8c8c8]/60">({indicatif(p.code)})</span>
                </button>
              </li>
            ))}
            {correspondances.length === 0 ? (
              <li className="px-3.5 py-3 text-sm text-[#c8c8c8]/70">Aucun pays de ce nom.</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** une ligne de résultat : les cases de sélection n'apparaissent
 * qu'en MODE SÉLECTION ; « Voir détails » ouvre la MODALE. */
function CarteEntreprise({
  entreprise,
  selectionnee,
  onSelection,
  modeSelection,
  onVoirDetails,
}: {
  entreprise: EntrepriseScraped;
  selectionnee: boolean;
  onSelection: (v: boolean) => void;
  modeSelection: boolean;
  onVoirDetails: () => void;
}) {
  return (
    <Carte className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
        {/* Case de sélection : UNIQUEMENT en mode sélection — simple
            case à COCHER (pas de double bordure). */}
        {modeSelection ? (
          <button
            type="button"
            onClick={() => onSelection(!selectionnee)}
            aria-pressed={selectionnee}
            aria-label={selectionnee ? `Désélectionner ${entreprise.nom}` : `Sélectionner ${entreprise.nom}`}
            className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center self-center rounded-[4px] border transition-colors"
            style={{
              borderColor: selectionnee ? "#22c55e" : "rgba(228,228,228,0.35)",
              backgroundColor: selectionnee ? "#22c55e" : "transparent",
            }}
          >
            {selectionnee ? (
              <Check className="h-3.5 w-3.5 text-[#0b2b17]" strokeWidth={3} aria-hidden="true" />
            ) : null}
          </button>
        ) : null}
        <div className="min-w-[200px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium text-white">{entreprise.nom}</p>
            {entreprise.siteWebPresent ? (
              <Pastille ton="valide">Site web</Pastille>
            ) : (
              <Pastille ton="alerte">Sans site web</Pastille>
            )}
            {typeof entreprise.noteGoogle === "number" ? (
              <Pastille ton="neutre">
                {entreprise.noteGoogle.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5
                {typeof entreprise.avisGoogle === "number" ? ` · ${entreprise.avisGoogle.toLocaleString("fr-FR")} avis` : ""}
              </Pastille>
            ) : null}
            {entreprise.qualiteSite ? (
              <Pastille ton={VERDICTS_TONS[entreprise.qualiteSite.verdict]}>
                {VERDICTS_LIBELLES[entreprise.qualiteSite.verdict]} · {entreprise.qualiteSite.score}/100
              </Pastille>
            ) : entreprise.siteProtege ? (
              <Pastille ton="neutre">Site protégé</Pastille>
            ) : null}
            {typeof entreprise.scoreProspect === "number" ? (
              <Pastille
                ton={entreprise.scoreProspect >= 60 ? "alerte" : "neutre"}
                title="Priorité calculée : site absent ou à refaire, joignabilité (email, téléphone), réseaux sociaux, dirigeant"
              >
                <Sparkles className="mr-1 inline h-3 w-3" aria-hidden="true" />
                Priorité {entreprise.scoreProspect}/100
              </Pastille>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-[#c8c8c8]">{entreprise.niche}</p>
          {entreprise.localisation || entreprise.pays ? (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#c8c8c8]">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {entreprise.localisation}
              {entreprise.pays && entreprise.localisation && !entreprise.localisation.includes(entreprise.pays)
                ? ` · ${entreprise.pays}`
                : entreprise.pays && !entreprise.localisation
                  ? entreprise.pays
                  : ""}
            </p>
          ) : null}
        </div>
        {/* « Voir détails » (sans icône de flèche : c'est une
            modale) — l'analyse du site est déjà faite pendant le
            scraping : tout est dedans. */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onVoirDetails}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-4 py-1.5 text-sm text-white transition-colors hover:border-[#e4e4e4]"
          >
            Voir détails
          </button>
        </div>
      </div>
    </Carte>
  );
}

export function EspaceScraping({
  toast,
  sessionExpiree,
  ouvrirProspects,
  enregistrerGarde,
}: {
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Ramène dans l'espace Prospects après l'import d'un lot. */
  ouvrirProspects: () => void;
  /** Le panneau d'administration s'enregistre pour être prévenu
   * avant qu'on ne quitte des résultats non importés. */
  enregistrerGarde?: (garde: GardeScraping) => void;
}) {
  const [outil, setOutil] = useState<Outil>("google-maps");
  const [chargement, setChargement] = useState(false);
  const [resultats, setResultats] = useState<ReponseScraping | null>(null);
  const [vueResultats, setVueResultats] = useState(false);
  /* Les résultats ont-ils été IMPORTÉS (ou la page quittée) :
   * le garde-fou ne s'applique qu'aux résultats non importés. */
  const [resultatsImportes, setResultatsImportes] = useState(false);
  /* SAUVEGARDE DE LA SESSION : les résultats sauvegardés restent
   * visibles quand on quitte puis ROUVRE l'espace — le garde-fou
   * ne bloque plus une fois la recherche enregistrée. */
  const [resultatsSauvegardes, setResultatsSauvegardes] = useState(false);
  const [sauvegardeEnCours, setSauvegardeEnCours] = useState(false);
  const [sessionRestauree, setSessionRestauree] = useState(false);
  /* L'action mise en attente par le garde-fou de sortie. */
  const [sortiePendante, setSortiePendante] = useState<(() => void) | null>(null);

  /* Ciblage par le fichier de prospection : catégorie puis niche. */
  const [categorie, setCategorie] = useState("");
  const [nicheCle, setNicheCle] = useState("");
  const [modaleNicheOuverte, setModaleNicheOuverte] = useState(false);
  const [nicheModale, setNicheModale] = useState("");

  /* Le lieu : PAYS puis VILLE. */
  const [pays, setPays] = useState("");
  const [ville, setVille] = useState("");
  const [villes, setVilles] = useState<[string, number][]>([]);
  const [villesChargees, setVillesChargees] = useState(false);

  const [complementIg, setComplementIg] = useState("");
  const [complementLi, setComplementLi] = useState("");
  const [filtreSite, setFiltreSite] = useState<FiltreSite>("tous");
  const [minEmployes, setMinEmployes] = useState(0);

  /* SÉLECTION À LA DEMANDE : les cases n'apparaissent QUE
   * quand le menu du bouton sélection l'active. */
  const [modeSelection, setModeSelection] = useState(false);
  const [selection, setSelection] = useState<Set<number>>(new Set());
  const [filtresActifs, setFiltresActifs] = useState<Set<CritereFiltre>>(new Set());
  /* Prospect dont les DÉTAILS sont ouverts en MODALE. */
  const [detailEntreprise, setDetailEntreprise] = useState<EntrepriseScraped | null>(null);
  /* Doublons détectés au dernier import (liste affichable). */
  const [doublonsImport, setDoublonsImport] = useState<{ nom: string; localisation?: string; siteWeb?: string }[] | null>(null);
  const [importEnCours, setImportEnCours] = useState(false);

  const outilActif = OUTILS.find((o) => o.cle === outil) ?? OUTILS[0];
  const nicheObjet: NicheProspection | null = NICHES_PROSPECTION.find((n) => n.cle === nicheCle) ?? null;
  const categorieObjet = CATEGORIES_PROSPECTION.find((c) => c.nom === categorie) ?? null;
  const motCleNiche = nicheObjet
    ? nicheObjet.motsCles
    : categorieObjet
      ? categorieObjet.motCleDefaut
      : "entreprise";

  /* Charge les villes du monde dès que l'outil Google Maps est actif. */
  useEffect(() => {
    if (outil === "google-maps" && !villesChargees) {
      void chargerVilles().then(() => setVillesChargees(true));
    }
  }, [outil, villesChargees]);

  /* SESSION SAUVEGARDÉE : à l'ouverture de l'espace, les résultats
   * de la dernière recherche SAUVEGARDÉE reviennent — on reprend
   * exactement là où on s'était arrêté (filtres, détails, import). */
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/scraping/session", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          session?: { date: string; outil: string; contexte: string; entreprises: EntrepriseScraped[]; totalTrouvees: number } | null;
        } | null;
        if (annule || !data?.ok || !data.session) return;
        const s = data.session;
        setResultats({
          ok: true,
          entreprises: s.entreprises,
          totalTrouvees: s.totalTrouvees || s.entreprises.length,
          sansSiteWeb: s.entreprises.filter((e) => !e.siteWebPresent).length,
        });
        setResultatsImportes(false);
        setResultatsSauvegardes(true);
        setSessionRestauree(true);
        setVueResultats(true);
      } catch {
        /* la restauration est un confort, jamais bloquante */
      }
    })();
    return () => {
      annule = true;
    };
  }, []);

  /* Les villes du pays choisi (les plus peuplées d'abord). */
  useEffect(() => {
    if (!pays) {
      setVilles([]);
      return;
    }
    const codePays = PAYS_MONDE.find((p) => p.nom === pays)?.code ?? "";
    void chargerVilles().then((data) => {
      setVilles(data?.[codePays] ?? []);
    });
    setVille("");
  }, [pays]);

  /* Le garde-fou est (ré)enregistré à chaque changement : le
   * panneau d'administration l'interroge AVANT de changer
   * d'espace, et active le mode sélection si l'éditeur choisit
   * d'importer avant de partir. Il ne se déclenche QUE s'il y a
   * des résultats à perdre (demande de l'éditeur : « même lorsque
   * le scraping ne trouve rien et on veut sortir, pourquoi
   * est-ce que ça va encore demander de sauvegarder ?
   * Sauvegarder quoi ? »). */
  useEffect(() => {
    enregistrerGarde?.({
      /* les résultats SAUVEGARDÉS ne se perdent plus en quittant
       * l'espace : le garde-fou ne bloque qu'un travail non
       * importé ET non sauvegardé. */
      bloque: () => (resultats?.entreprises?.length ?? 0) > 0 && !resultatsImportes && !resultatsSauvegardes,
      importer: () => setModeSelection(true),
      abandonner: () => setResultatsImportes(true),
    });
  }, [enregistrerGarde, resultats, resultatsImportes, resultatsSauvegardes]);

  function choisirCategorie(nom: string) {
    setCategorie(nom);
    setNicheCle("");
  }

  /** GARDE-FOU DE SORTIE : quitter les résultats sans importer
   * demande confirmation (demande de l'éditeur : « toute option
   * qui va nous faire sortir de cet espace de résultats — un
   * modal doit s'ouvrir ») — SAUF quand la recherche n'a RIEN
   * trouvé : il n'y a alors rien à importer, aucune modale
   * (demande de l'éditeur : « le scraping n'a rien trouvé et on
   * veut sortir, pourquoi ça va encore demander de sauvegarder ?
   * Sauvegarder quoi ? »). */
  function tenterSortie(action: () => void) {
    if (!resultats || resultatsImportes || resultatsSauvegardes || resultats.entreprises.length === 0) {
      action();
      return;
    }
    setSortiePendante(() => action);
  }

  /** Changer d'outil = quitter les résultats : garde-fou. */
  function choisirOutil(o: Outil) {
    if (o === outil) return;
    tenterSortie(() => {
      setOutil(o);
      setResultats(null);
      setVueResultats(false);
      setResultatsImportes(false);
      setSelection(new Set());
      setDetailEntreprise(null);
    });
  }

  /** Lancement du scraping — la niche est optionnelle. */
  function lancer() {
    if (chargement) return;
    if (!nicheCle) {
      setNicheModale("");
      setModaleNicheOuverte(true);
      return;
    }
    void scraper(nicheCle);
  }

  async function scraper(cleNiche?: string) {
    const nicheChoisie = cleNiche ? (NICHES_PROSPECTION.find((n) => n.cle === cleNiche) ?? null) : null;
    const motCle = nicheChoisie
      ? nicheChoisie.motsCles
      : categorieObjet
        ? categorieObjet.motCleDefaut
        : "entreprise";
    const cible = outil;
    const lieuComplet = ville ? `${ville}, ${pays}` : pays;
    const ciblage = pays ? { pays, ville: ville || undefined } : {};

    let corps: Record<string, unknown>;
    if (cible === "google-maps") {
      if (!pays) {
        toast({
          title: "Pays manquant",
          description: "Choisissez le pays des entreprises à scraper.",
          variant: "destructive",
        });
        return;
      }
      corps = {
        niche: motCle,
        lieu: lieuComplet.trim(),
        filtreSite,
        nicheProspection: nicheChoisie?.cle,
        ...ciblage,
      };
    } else if (cible === "instagram") {
      const recherche = [motCle, complementIg.trim()].filter(Boolean).join(" ");
      /* Le PAYS active le pivot Google Maps (le chemin de découverte
       * fiable) : sans pays, seuls des comptes collés peuvent être lus. */
      if (!pays && !/instagram\.com|@/.test(recherche)) {
        toast({
          title: "Pays manquant",
          description: "Choisissez le pays des entreprises à scraper — ou collez des comptes Instagram (@entreprise).",
          variant: "destructive",
        });
        return;
      }
      corps = { recherche: recherche || "entreprise", filtreSite, nicheProspection: nicheChoisie?.cle, ...ciblage };
    } else {
      const recherche = [motCle, complementLi.trim()].filter(Boolean).join(" ");
      /* Le PAYS active le pivot Google Maps (le chemin de découverte
       * fiable) : sans pays, seules des URL collées peuvent être lues. */
      if (!pays && !/linkedin\.com\/company/.test(recherche)) {
        toast({
          title: "Pays manquant",
          description: "Choisissez le pays des entreprises à scraper — ou collez des URL LinkedIn (linkedin.com/company/…).",
          variant: "destructive",
        });
        return;
      }
      corps = { recherche: recherche || "entreprise", filtreSite, minEmployes, nicheProspection: nicheChoisie?.cle, ...ciblage };
    }
    setChargement(true);
    try {
      const res = await fetch(`/api/admin/scraping/${cible}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corps),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as ReponseScraping | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Scraping impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      setResultats(data);
      setResultatsSauvegardes(false);
      setSessionRestauree(false);
      setVueResultats(true);
      setResultatsImportes(false);
      setSelection(new Set());
      setDetailEntreprise(null);
      setDoublonsImport(null);
      setModeSelection(false);
      setFiltresActifs(new Set());
      const nb = data.entreprises.length;
      toast({
        title: nb > 0 ? `${nb} entreprise${nb > 1 ? "s" : ""} trouvée${nb > 1 ? "s" : ""}` : "Aucune entreprise",
        description:
          nb > 0
            ? "Les sites web sont analysés automatiquement — ouvrez « Voir détails »."
            : data.avertissement ?? "Essayez d'autres mots-clés ou un autre lieu.",
      });
    } catch {
      toast({
        title: "Scraping indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setChargement(false);
    }
  }

  /** Sélection d'un prospect. */
  function basculerSelection(index: number) {
    setSelection((s) => {
      const copie = new Set(s);
      if (copie.has(index)) copie.delete(index);
      else copie.add(index);
      return copie;
    });
  }

  /** FILTRE DU MENU : RIEN de coché → TOUS les résultats. */
  function passeFiltreResultat(e: EntrepriseScraped): boolean {
    if (filtresActifs.size === 0) return true;
    for (const critere of filtresActifs) {
      if (critere === "sans-site" && !e.siteWebPresent) return true;
      if (critere === "a-refaire" && (e.qualiteSite?.verdict === "a-refaire" || !e.siteWebPresent)) return true;
      if (critere === "avec-email" && Boolean(e.email)) return true;
      if (critere === "avec-telephone" && Boolean(e.telephone)) return true;
    }
    return false;
  }

  /** Bascule un critère du menu de filtre. */
  function basculerCritere(c: CritereFiltre) {
    setFiltresActifs((s) => {
      const copie = new Set(s);
      if (copie.has(c)) copie.delete(c);
      else copie.add(c);
      return copie;
    });
  }

  function toutSelectionner() {
    const toutes = resultats?.entreprises ?? [];
    const affichees = toutes
      .map((e, i) => ({ e, i }))
      .filter(({ e }) => passeFiltreResultat(e))
      .map(({ i }) => i);
    const toutesAfficheesSelectionnees = affichees.length > 0 && affichees.every((i) => selection.has(i));
    if (toutesAfficheesSelectionnees) {
      setSelection((s) => {
        const copie = new Set(s);
        for (const i of affichees) copie.delete(i);
        return copie;
      });
    } else {
      setSelection((s) => new Set([...s, ...affichees]));
    }
  }

  /** IMPORT DÉDOUBLONNÉ. */
    /** SAUVEGARDE LA SESSION : les résultats de la recherche
   * restent enregistrés — on peut quitter l'espace, les résultats
   * seront LÀ au retour, prêts à être importés dans l'espace
   * Prospects (avec le classeur Excel GitHub). */
  async function sauvegarderSession() {
    if (!resultats || sauvegardeEnCours) return;
    setSauvegardeEnCours(true);
    try {
      const res = await fetch("/api/admin/scraping/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sauvegarder",
          session: {
            outil: outilActif.libelle,
            contexte: [
              nicheObjet ? nicheObjet.nom : undefined,
              outil === "google-maps" ? ville || pays : pays,
            ]
              .filter(Boolean)
              .join(" · "),
            entreprises: resultats.entreprises,
            totalTrouvees: resultats.totalTrouvees,
          },
        }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Sauvegarde impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      setResultatsSauvegardes(true);
      setSessionRestauree(false);
      toast({
        title: "Résultats sauvegardés",
        description:
          "Ils resteront ici même si vous quittez l'espace — importez-les dans Prospects quand vous voulez.",
      });
    } catch {
      toast({
        title: "Sauvegarde indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setSauvegardeEnCours(false);
    }
  }

async function importer() {
    if (chargement || importEnCours || selection.size === 0) return;
    const liste = resultats?.entreprises ?? [];
    const choisis = liste.filter((_, i) => selection.has(i));
    const intituleParts = [
      nicheObjet?.nom ?? categorieObjet?.nom ?? "",
      outil === "google-maps" ? (ville || pays) : "",
    ].filter(Boolean);
    setImportEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "importer",
          prospects: choisis,
          intitule: intituleParts.join(" — "),
        }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        total?: number;
        importes?: number;
        ignorers?: number;
        doublons?: { nom: string; localisation?: string; siteWeb?: string }[];
      } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Import impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      const importes = data.importes ?? 0;
      const ignorers = data.ignorers ?? 0;
      setDoublonsImport(data.doublons && data.doublons.length > 0 ? data.doublons : null);
      toast({
        title:
          importes > 0
            ? `${importes} prospect${importes > 1 ? "s" : ""} importé${importes > 1 ? "s" : ""}${ignorers > 0 ? ` — ${ignorers} existaient déjà` : ""}`
            : `Rien de nouveau : ${ignorers} prospect${ignorers > 1 ? "s" : ""} existaient déjà`,
        description:
          importes > 0
            ? `Espace Prospects : ${data.total ?? "?"} prospects enregistrés au total.`
            : "Ces prospects sont déjà enregistrés — la liste complète s'affiche à l'écran.",
      });
      /* Les résultats sont maintenant importés : le garde-fou de
       * sortie se désactive. */
      setResultatsImportes(true);
      if (importes > 0) {
        setSelection(new Set());
        setModeSelection(false);
      }
      /* Sans doublon : retour à l'espace Prospects comme avant ;
       * avec doublons : on RESTE ici, la modale liste les existants. */
      if (!data.doublons || data.doublons.length === 0) {
        setResultats(null);
        setVueResultats(false);
        ouvrirProspects();
      }
    } catch {
      toast({
        title: "Import indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setImportEnCours(false);
    }
  }

  /* ============ LA VUE RÉSULTATS ============ */
  if (vueResultats && resultats) {
    const nb = resultats.entreprises.length;
    const listeAffichee = resultats.entreprises
      .map((e, i) => ({ e, i }))
      .filter(({ e }) => passeFiltreResultat(e));
    const toutesAfficheesSelectionnees =
      listeAffichee.length > 0 && listeAffichee.every(({ i }) => selection.has(i));
    const nbSansSite = resultats.entreprises.filter((e) => !e.siteWebPresent).length;
    const nbAvecEmail = resultats.entreprises.filter((e) => e.email).length;
    const nbAvecTel = resultats.entreprises.filter((e) => e.telephone).length;
    const nbARefaire =
      resultats.sitesARefaire ?? resultats.entreprises.filter((e) => e.qualiteSite?.verdict === "a-refaire").length;
    return (
      <div>
        {/* LIGNE 1 — titre + sous-titre à gauche ; « Nouvelle
            recherche » à droite, même ligne. */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">Résultats du scraping</h2>
            <p className="mt-1 text-xs text-[#c8c8c8]">
              {outilActif.libelle}
              {nicheObjet ? ` · ${nicheObjet.nom}` : " · sans niche précisée"}
              {outil === "google-maps" ? ` · ${ville || pays}` : pays ? ` · ${pays}` : ""}
            </p>
          </div>
          <BoutonAction onClick={() => tenterSortie(() => setVueResultats(false))}>
            <ChevronDown className="h-4 w-4 rotate-90" aria-hidden="true" />
            Nouvelle recherche
          </BoutonAction>
        </div>

        {/* SESSION RESTAURÉE : ces résultats viennent de la dernière
            recherche sauvegardée — rien n'a été perdu. */}
        {sessionRestauree ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#22c55e]/30 bg-[#22c55e]/8 px-4 py-2.5">
            <p className="text-sm text-[#86efac]">
              Résultats de votre dernière recherche, restaurés — rien n&apos;a été perdu.
            </p>
            <button
              type="button"
              onClick={() => setSessionRestauree(false)}
              className="cursor-pointer text-xs text-[#c8c8c8] underline decoration-[#c8c8c8]/40 underline-offset-2 hover:text-white"
            >
              masquer
            </button>
          </div>
        ) : null}

        {/* LIGNE 2 — sélection (icône + menu) et import à gauche ;
            filtre (icône + menu) à droite. */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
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
                    libelle={toutesAfficheesSelectionnees ? "Tout désélectionner" : "Tout sélectionner"}
                    note="tous les résultats affichés"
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
            {/* SAUVEGARDER : garde la session en mémoire — les
                résultats restent là au retour dans l'espace. */}
            <BoutonAction onClick={() => void sauvegarderSession()} disabled={sauvegardeEnCours}>
              {sauvegardeEnCours ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {resultatsSauvegardes && !sessionRestauree ? "Sauvegardé" : "Sauvegarder"}
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void importer()} disabled={selection.size === 0 || importEnCours}>
              {importEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Building2 className="h-4 w-4" aria-hidden="true" />}
              Importer {selection.size > 0 ? `${selection.size} prospect${selection.size > 1 ? "s" : ""}` : "les prospects"}
            </BoutonAction>
          </div>
          <MenuIcone
            titre="Filtrer les résultats"
            icone={<ListFilter className="h-5 w-5" aria-hidden="true" />}
            compte={filtresActifs.size}
          >
            {() => (
              <>
                <p className="px-3 pb-1 pt-1.5 text-[10px] font-semibold tracking-[0.14em] text-[#8a8a8a] uppercase">
                  Filtres
                </p>
                {([
                  { cle: "sans-site", libelle: "Sans site web", compte: nbSansSite },
                  { cle: "a-refaire", libelle: "Site à refaire", compte: nbARefaire + nbSansSite },
                  { cle: "avec-email", libelle: "Avec email", compte: nbAvecEmail },
                  { cle: "avec-telephone", libelle: "Avec téléphone", compte: nbAvecTel },
                ] as { cle: CritereFiltre; libelle: string; compte: number }[]).map((f) => {
                  const actif = filtresActifs.has(f.cle);
                  return (
                    <button
                      key={f.cle}
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={actif}
                      onClick={() => basculerCritere(f.cle)}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[#e4e4e4]/8"
                    >
                      {actif ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-[#e4e4e4]" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-[#c8c8c8]/60" aria-hidden="true" />
                      )}
                      <span className={actif ? "text-white" : "text-[#c8c8c8]"}>{f.libelle}</span>
                      <span className="ml-auto shrink-0 text-[11px] text-[#c8c8c8]/60">{f.compte}</span>
                    </button>
                  );
                })}
                <p className="border-t border-[#e4e4e4]/10 px-3 py-2 text-[11px] leading-relaxed text-[#c8c8c8]/60">
                  Rien de coché : tous les résultats s&apos;affichent.
                </p>
              </>
            )}
          </MenuIcone>
        </div>

        {/* Compteurs de la recherche — « sélectionnées » ne s'affiche
            QUE pendant une sélection (demande de l'éditeur). */}
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#c8c8c8]">
          <span>
            <strong className="text-white">{listeAffichee.length}</strong> affichée{listeAffichee.length > 1 ? "s" : ""}
            {resultats.totalTrouvees > nb ? ` (sur ${resultats.totalTrouvees} trouvées)` : ""}
          </span>
          <span>
            <strong className="text-white">{nbSansSite}</strong> sans site web
          </span>
          <span>
            <strong className="text-white">{nbARefaire}</strong> site{nbARefaire > 1 ? "s" : ""} à refaire
          </span>
          {selection.size > 0 ? (
            <span>
              <strong className="text-white">{selection.size}</strong> sélectionnée{selection.size > 1 ? "s" : ""}
            </span>
          ) : null}
        </div>

        {resultats.avertissement ? (
          <div className="mb-4 rounded-xl border border-[#f5b700]/30 bg-[#f5b700]/10 px-4 py-3">
            <p className="text-sm leading-relaxed text-[#ffe9a3]">{resultats.avertissement}</p>
          </div>
        ) : null}

        <div className="space-y-3">
          {listeAffichee.length === 0 ? (
            <Carte className="p-6 text-center text-sm text-[#c8c8c8]">
              Aucune entreprise ne passe ce filtre — changez de filtre ou relancez la recherche.
            </Carte>
          ) : (
            listeAffichee.map(({ e, i }) => (
              <CarteEntreprise
                key={`${e.nom}-${e.urlSource ?? i}`}
                entreprise={e}
                selectionnee={selection.has(i)}
                onSelection={(v) =>
                  setSelection((s) => {
                    const copie = new Set(s);
                    if (v) copie.add(i);
                    else copie.delete(i);
                    return copie;
                  })
                }
                modeSelection={modeSelection}
                onVoirDetails={() => setDetailEntreprise(e)}
              />
            ))
          )}
        </div>

        {/* Détails d'un prospect — EN MODALE (remontée à chaque
            prospect : les analyses différées et vues repartent
            propres). */}
        <ModaleRapportEntreprise
          key={detailEntreprise?.nom ?? "fermee"}
          entreprise={detailEntreprise}
          onClose={() => setDetailEntreprise(null)}
          sessionExpiree={sessionExpiree}
        />

        {/* GARDE-FOU — quitter les résultats sans importer. */}
        <ModaleContenu
          ouvert={sortiePendante !== null}
          titre="Prospects non importés"
          sousTitre="Les résultats de ce scraping ne sont pas encore importés — ils seront perdus si vous quittez maintenant."
          onClose={() => setSortiePendante(null)}
          pied={
            <>
              <BoutonAction onClick={() => setSortiePendante(null)}>Annuler</BoutonAction>
              <BoutonAction
                onClick={() => {
                  const action = sortiePendante;
                  setSortiePendante(null);
                  setResultatsImportes(true);
                  action?.();
                }}
              >
                Continuer sans importer
              </BoutonAction>
              <BoutonAction
                variant="principal"
                onClick={() => {
                  setSortiePendante(null);
                  setModeSelection(true);
                }}
              >
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
                Importer
              </BoutonAction>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-[#c8c8c8]">
            Pour garder ces prospects, cliquez sur <strong className="text-white">Importer</strong> : les
            cases de sélection s&apos;affichent alors — sélectionnez les prospects à enregistrer puis
            cliquez sur le bouton <strong className="text-white">Importer</strong> avant de continuer.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#c8c8c8]/70">
            Vous pouvez aussi continuer sans importer : les résultats de cette recherche seront
            définitivement perdus.
          </p>
        </ModaleContenu>

        {/* Doublons détectés au dernier import — liste fermable. */}
        <ModaleContenu
          ouvert={doublonsImport !== null}
          titre="Prospects déjà enregistrés"
          sousTitre="Ces entreprises existent déjà dans l'espace Prospects — elles n'ont pas été réimportées."
          onClose={() => setDoublonsImport(null)}
        >
          {doublonsImport ? (
            <ul className="space-y-2">
              {doublonsImport.map((d, i) => (
                <li
                  key={`${d.nom}-${i}`}
                  className="flex items-start gap-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-4 py-3"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f5b700]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white">{d.nom}</p>
                    <p className="mt-0.5 truncate text-xs text-[#c8c8c8]">
                      {[d.localisation, d.siteWeb?.replace(/^https?:\/\//, "")].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </ModaleContenu>
      </div>
    );
  }

  /* ==================== LE FORMULAIRE DE RECHERCHE ==================== */
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">Scraping</h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Prospection d&apos;entreprises pour vos services de web design : coordonnées
            (nom, niche, localisation, email, téléphone, site web, employés) et filtre
            « avec / sans site web » — les sites web sont analysés automatiquement pendant
            le scraping.
          </p>
        </div>
        <MenuChoixOutil outil={outil} choisir={choisirOutil} />
      </div>

      <Carte className="mb-2 p-5 sm:p-6">
        <TitreSection>{outilActif.libelle}</TitreSection>

        {/* Catégorie puis niche — les deux drop-downs du ciblage. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Catégorie" indicatif="le secteur des entreprises">
            <select
              className={`${styleInput} cursor-pointer`}
              value={categorie}
              onChange={(e) => choisirCategorie(e.target.value)}
            >
              <option value="" className="bg-[#232323]">
                Choisir une catégorie…
              </option>
              {categoriesTrieesParEtoiles().map((c) => (
                <option key={c.nom} value={c.nom} className="bg-[#232323]">
                  {etoilesAffichees(c.etoiles)} {c.nom} (panier ≈ {panierMoyenAjuste(c).toLocaleString("fr-FR")} €)
                </option>
              ))}
            </select>
          </Champ>
          <Champ label="Niche" indicatif={categorie ? "niches de la catégorie choisie" : "s'active après la catégorie"}>
            <select
              className={`${styleInput} cursor-pointer`}
              value={nicheCle}
              onChange={(e) => setNicheCle(e.target.value)}
              disabled={!categorie}
            >
              <option value="" className="bg-[#232323]">
                {categorie ? "Choisir une niche…" : "Choisissez d'abord une catégorie"}
              </option>
              {(categorie ? nichesTrieesParEtoiles(categorie) : []).map((n) => (
                <option key={n.cle} value={n.cle} className="bg-[#232323]">
                  {etoilesAffichees(n.etoiles)} {n.nom} ({fourchetteReco(n)})
                </option>
              ))}
            </select>
          </Champ>
        </div>

        {/* La niche choisie : cible idéale, prix recommandé et upsells. */}
        {nicheObjet ? (
          <div className="mt-4 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-4 py-3">
            <p className="text-xs leading-relaxed text-[#c8c8c8]">
              <span className="font-medium text-white">Cible idéale :</span> {recoAjustee(nicheObjet).cible}
              <span className="mx-2 text-[#c8c8c8]/40">·</span>
              <span className="font-medium text-white">Panier vitrine :</span> {fourchetteReco(nicheObjet)}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#c8c8c8]">
              <span className="font-medium text-white">Upsells recommandés :</span>{" "}
              {nicheObjet.upsells.join(" · ")}
            </p>
          </div>
        ) : null}

        {/* PAYS et VILLE pour LES TROIS OUTILS. */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Champ
            label="Pays"
            indicatif="drapeau et indicatif affichés — ciblage strict"
            blocLibre
          >
            <ComboPays valeur={pays} onChange={setPays} />
          </Champ>
          <Champ
            label="Ville"
            indicatif={pays ? `villes de ${pays} — ou tout le pays` : "s'active après le pays"}
            blocLibre
          >
            <ComboVilles
              villes={villes}
              valeur={ville}
              onChange={setVille}
              desactive={!pays}
            />
          </Champ>
        </div>
        {outil === "instagram" ? (
          <div className="mt-4">
            <Champ label="Comptes ou mots-clés libres" indicatif="optionnel — complète la niche">
              <input
                className={styleInput}
                value={complementIg}
                onChange={(e) => setComplementIg(e.target.value)}
                placeholder="Ex. @entreprise, instagram.com/entreprise — ou « restaurant »"
              />
            </Champ>
          </div>
        ) : outil === "linkedin" ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Champ label="Entreprise ou mots-clés libres" indicatif="optionnel — complète la niche">
              <input
                className={styleInput}
                value={complementLi}
                onChange={(e) => setComplementLi(e.target.value)}
                placeholder="Ex. linkedin.com/company/entreprise — ou un nom"
              />
            </Champ>
            <Champ label="Employés minimum" indicatif="optionnel — pour mieux cibler">
              <select
                className={`${styleInput} cursor-pointer`}
                value={minEmployes}
                onChange={(e) => setMinEmployes(Number(e.target.value) || 0)}
              >
                {[0, 2, 3, 5, 10, 50, 200].map((n) => (
                  <option key={n} value={n} className="bg-[#232323]">
                    {n === 0 ? "Toutes les tailles" : `${n} employés et plus`}
                  </option>
                ))}
              </select>
            </Champ>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <BoutonFiltreSite filtre={filtreSite} setFiltre={setFiltreSite} />
          <BoutonAction variant="principal" onClick={() => lancer()} disabled={chargement}>
            {chargement ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Scraping…
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                Scraper
              </>
            )}
          </BoutonAction>
        </div>
      </Carte>

      {chargement ? (
        <Carte className="flex items-center justify-center gap-3 px-6 py-14">
          <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">
            Le scraping collecte les fiches d&apos;entreprises et analyse leurs sites web…
          </p>
        </Carte>
      ) : null}

      {/* MODALE DE NICHE — le scraping est lancé sans niche précisée. */}
      <ModaleContenu
        ouvert={modaleNicheOuverte}
        titre="Préciser la niche ?"
        sousTitre="Le scraping est plus efficace ciblé sur une niche du fichier de prospection — mais vous pouvez aussi le lancer sans la préciser."
        onClose={() => setModaleNicheOuverte(false)}
        pied={
          <>
            <BoutonAction onClick={() => setModaleNicheOuverte(false)}>
              Annuler
            </BoutonAction>
            <BoutonAction
              onClick={() => {
                setModaleNicheOuverte(false);
                void scraper();
              }}
            >
              Scraper sans préciser la niche
            </BoutonAction>
            <BoutonAction
              variant="principal"
              disabled={!nicheModale}
              onClick={() => {
                setNicheCle(nicheModale);
                const n = NICHES_PROSPECTION.find((x) => x.cle === nicheModale);
                if (n && n.categorie !== categorie) setCategorie(n.categorie);
                setModaleNicheOuverte(false);
                void scraper(nicheModale);
              }}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Lancer le scraping
            </BoutonAction>
          </>
        }
      >
        <Champ label="Niche" indicatif={categorie ? `niches de « ${categorie} »` : "toutes les niches, par étoiles"}>
          <select
            className={`${styleInput} cursor-pointer`}
            value={nicheModale}
            onChange={(e) => setNicheModale(e.target.value)}
          >
            <option value="" className="bg-[#232323]">
              Choisir une niche…
            </option>
            {categorie ? (
              nichesTrieesParEtoiles(categorie).map((n) => (
                <option key={n.cle} value={n.cle} className="bg-[#232323]">
                  {etoilesAffichees(n.etoiles)} {n.nom} ({fourchetteReco(n)})
                </option>
              ))
            ) : (
              categoriesTrieesParEtoiles().map((c) => (
                <optgroup key={c.nom} label={`${etoilesAffichees(c.etoiles)} ${c.nom}`} className="bg-[#232323]">
                  {nichesTrieesParEtoiles(c.nom).map((n) => (
                    <option key={n.cle} value={n.cle} className="bg-[#232323]">
                      {etoilesAffichees(n.etoiles)} {n.nom} ({fourchetteReco(n)})
                    </option>
                  ))}
                </optgroup>
              ))
            )}
          </select>
        </Champ>
        <p className="mt-3 text-xs leading-relaxed text-[#c8c8c8]">
          Sans niche, le scraping recherche « {categorieObjet?.motCleDefaut ?? "entreprise"} » sur
          {outil === "google-maps" ? ` ${ville || pays || "le lieu choisi"}` : " la source choisie"}.
        </p>
      </ModaleContenu>
    </div>
  );
}

/** La fourchette de panier recommandée (ajustée). */
function fourchetteReco(n: NicheProspection): string {
  const reco = recoAjustee(n);
  return fourchettePanier(reco.panierMin, reco.panierMax);
}
