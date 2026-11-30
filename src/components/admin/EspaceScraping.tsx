"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  Check,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  Gauge,
  Globe,
  Layers,
  ListFilter,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Search,
  Share2,
  Sparkles,
  Square,
  Star,
  Users,
  X,
} from "lucide-react";
import { BoutonAction, Carte, Champ, ModaleContenu, Pastille, TitreSection, styleInput } from "./elements";
import { MockupsCapture } from "./MockupsCapture";
import type { EntrepriseScraped } from "@/lib/scraping/types";
import { VERDICTS_LIBELLES, VERDICTS_TONS } from "@/lib/scraping/qualite-site";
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
import { compilerAxes, construireAudit, scorePerformanceComposite, type AuditComplet } from "@/lib/audit/complet";
import type { RelevePerformance, ReleveSeo } from "@/lib/audit/types";
import type { CapturesPage } from "@/lib/audit/capture";

/**
 * ESPACE « SCRAPING » DU BACK-OFFICE.
 * les demandes de l'éditeur :
 *
 * - DROP-DOWNS TRIÉS PAR ÉTOILES : les catégories puis les niches
 * s'affichent du mieux noté au moins bien noté (jamais 5 étoiles,
 * puis 2, puis 4) ;
 * - LIEU EN DEUX DROP-DOWNS : le PAYS (tous les pays du monde)
 * d'abord ; la VILLE ne s'active qu'après le pays et présente
 * les villes du pays choisi ;
 * - PLUS DE CHAMP « précisez la niche » qui apparaissait : si le
 * scraping est lancé SANS niche, une MODALE s'ouvre — on y
 * choisit la niche (drop-down) ou on scrape SANS la préciser, et
 * le système en tient compte puis la modale se ferme ;
 * - RÉSULTATS DANS UN ESPACE DÉDIÉ : terminé, le scraping n'affiche
 * plus ses résultats sous le formulaire — il ouvre la vue
 * résultats ; chaque prospect porte un bouton « Voir les détails »
 * qui déplie TOUTES ses données en dessous (un seul déplié à la
 * fois — cliquer un autre prospect referme le premier) et ce qui
 * n'a pas été trouvé est marqué « Non trouvé » ;
 * - IMPORT DES PROSPECTS : on sélectionne les prospects voulus
 * puis on les importe — ils sont enregistrés (avec un message
 * (message email personnalisé par niche) dans l'espace Prospects.
 *
 * RÉORGANISATION ET CIBLAGE STRICT :
 * - DROPDOWNS ENTIÈREMENT VISIBLES : les panneaux déroulants
 * mesurent l'espace disponible SOUS le champ ; s'il est
 * insuffisant (bas de l'écran admin), ils s'ouvrent VERS LE HAUT
 * et leur hauteur s'ajuste à la place réelle — plus jamais un
 * dropdown caché ;
 * - DRAPEAUX ET INDICATIFS dans le drop-down des pays : « 🇫🇷 France
 * (+33) » au lieu du simple code en lettres ;
 * - CIBLAGE STRICT : le PAYS (et la VILLE) est envoyé pour les
 * TROIS outils et VÉRIFIÉ côté serveur — cibler la France ne
 * renvoie plus d'entreprises du Gabon ou de Chine ; la NICHE est
 * aussi vérifiée (catégories hors demande écartées) ;
 * - PAYS + VILLE affichés pour TOUS les outils (plus seulement
 * Google Maps) ;
 * - VUE RÉSULTATS RÉORGANISÉE : titre + sous-titre à gauche,
 * « Nouvelle recherche » à droite sur la même ligne ; bouton
 * ICÔNE de sélection + bouton Importer sous le titre ; bouton
 * ICÔNE de filtre sous « Nouvelle recherche » — les boutons de
 * filtre en ribambelle, le tri et le bouton CSV disparaissent ;
 * - SÉLECTION : les cases n'apparaissent QUE sur demande (menu * bouton sélection : tout sélectionner, ou sélectionner un par
 * un, ou terminer) ;
 * - DÉTAILS EN MODALE (plus de dépliage sous la carte) ;
 * - IMPORT DÉDOUBLONNÉ : ce qui existe déjà n'est pas réimporté —
 * un toast dit combien ont été importés et combien existaient
 * déjà, et une modale liste les doublons (fermable).
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;
type FiltreSite = "tous" | "avec" | "sans";
type Outil = "google-maps" | "instagram" | "linkedin";
/** critères du menu de FILTRE (cases à cocher). */
type CritereFiltre = "sans-site" | "a-refaire" | "avec-email" | "avec-telephone";

type ReponseScraping = {
  ok: boolean;
  entreprises: EntrepriseScraped[];
  totalTrouvees: number;
  sansSiteWeb: number;
  /* combien de sites jugés « à refaire » (score < 55). */
  sitesARefaire?: number;
  avertissement?: string;
  error?: string;
};

const OUTILS: { cle: Outil; libelle: string; description: string }[] = [
  {
    cle: "google-maps",
    libelle: "Google Maps",
    description:
      "Fiches d'entreprises par lieu et par niche : nom, catégorie, adresse, ville, pays, téléphone, email et site web des entreprises.",
  },
  {
    cle: "instagram",
    libelle: "Instagram",
    description:
      "Pages d'entreprises Instagram : nom, bio (ce qu'elles font), catégorie, localisation, email, téléphone, site web et abonnés.",
  },
  {
    cle: "linkedin",
    libelle: "LinkedIn",
    description:
      "Pages d'entreprises LinkedIn : nom, description, industrie (niche), siège (localisation), nombre d'employés, site web et type.",
  },
];

/* ------------------------------------------------------------------
 * POSITION DES MENUS DÉROULANTS : le panneau mesure
 * l'espace disponible SOUS son déclencheur ; si cet espace est
 * insuffisant (le bas de l'écran admin est proche), le panneau
 * s'ouvre VERS LE HAUT et sa hauteur s'ajuste à la place réelle —
 * le dropdown est donc ENTIÈREMENT VISIBLE quelle que soit sa
 * position dans l'écran (demande de l'éditeur : « le dropdown doit
 * entièrement s'ouvrir et tous les dropdowns doivent être
 * entièrement [visibles] »).
 * ------------------------------------------------------------------ */
function usePositionMenu(ouvert: boolean, racine: React.RefObject<HTMLDivElement | null>) {
  const [versLeHaut, setVersLeHaut] = useState(false);
  const [hauteurMax, setHauteurMax] = useState(300);
  React.useLayoutEffect(() => {
    if (!ouvert || !racine.current) return;
    const rect = racine.current.getBoundingClientRect();
    const dessous = window.innerHeight - rect.bottom;
    const dessus = rect.top;
    if (dessous < 260 && dessus > dessous) {
      setVersLeHaut(true);
      setHauteurMax(Math.max(180, Math.min(320, dessus - 20)));
    } else {
      setVersLeHaut(false);
      setHauteurMax(Math.max(180, Math.min(320, dessous - 20)));
    }
  }, [ouvert]);
  return { versLeHaut, hauteurMax };
}

/** Menu déroulant générique en BOUTON ICÔNE : le contenu
 * est rendu par une fonction qui reçoit « fermer ». */
function MenuIcone({
  titre,
  icone,
  largeur = "w-60",
  compte,
  aligne = "droite",
  children,
}: {
  titre: string;
  icone: React.ReactNode;
  largeur?: string;
  /** Pastille de compteur (sélection active, filtres actifs). */
  compte?: number;
  /** Côté d'ancrage du panneau (« gauche » quand le bouton est
   * à gauche de l'écran, pour ne pas déborder sur la barre latérale). */
  aligne?: "gauche" | "droite";
  children: (fermer: () => void) => React.ReactNode;
}) {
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

  return (
    <div className="relative" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-label={titre}
        title={titre}
        className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
          compte && compte > 0
            ? "border-[#e4e4e4] bg-white text-[#1c1c1c]"
            : "border-[#e4e4e4]/25 text-white hover:border-[#e4e4e4]"
        }`}
      >
        {icone}
        {compte && compte > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e4e4e4] px-1 text-[10px] font-bold text-[#1c1c1c]">
            {compte}
          </span>
        ) : null}
      </button>
      {ouvert ? (
        <div
          role="menu"
          className={`scroll-slim absolute z-50 ${aligne === "gauche" ? "left-0" : "right-0"} ${versLeHaut ? "bottom-full mb-2" : "mt-2"} ${largeur} overflow-y-auto rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]`}
          style={{ maxHeight: hauteurMax }}
        >
          {children(() => setOuvert(false))}
        </div>
      ) : null}
    </div>
  );
}

/** Une ligne d'option d'un MenuIcone. */
function LigneMenu({
  icone,
  libelle,
  note,
  onClick,
}: {
  icone?: React.ReactNode;
  libelle: string;
  note?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#c8c8c8] transition-colors hover:bg-[#e4e4e4]/8 hover:text-white"
    >
      {icone ? <span className="shrink-0">{icone}</span> : null}
      <span className="min-w-0 flex-1">
        {libelle}
        {note ? <span className="block text-[11px] text-[#c8c8c8]/60">{note}</span> : null}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------
 * SÉLECTEUR DE SOURCE : le badge de l'angle supérieur droit
 * devient un BOUTON DROPDOWN (demande de l'éditeur : « je veux que
 * tu remplaces ce badge par un bouton sous forme de dropdown ;
 * quand on clique ça s'ouvre et on sélectionne entre Google Maps,
 * LinkedIn et Instagram ; ce qu'on sélectionne sera le nom du
 * bouton ; par défaut ce sera Google Maps ; et ça affiche l'espace
 * de l'outil correspondant — c'est ces trois boutons qu'on
 * transforme en ça, et on supprime ça du dessous du sous-titre »).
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
          className={`scroll-slim absolute right-0 z-50 ${versLeHaut ? "bottom-full mb-2" : "mt-2"} w-72 overflow-y-auto rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]`}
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
              className={`flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[#e4e4e4]/8 ${
                outil === o.cle ? "bg-[#e4e4e4]/8" : ""
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className={`block text-sm ${outil === o.cle ? "font-medium text-white" : "text-[#c8c8c8]"}`}>
                  {o.libelle}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-[#c8c8c8]/60">{o.description}</span>
              </span>
              {outil === o.cle ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#e4e4e4]" aria-hidden="true" />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* DRAPEAU DU PAYS EN IMAGE (flagcdn) : les emojis drapeaux ne
 * s'affichent pas sous Windows — des codes en lettres à la place
 * (demande de l'éditeur : « les drapeaux ne s'affichent toujours
 * pas, ça affiche des codes en lettres ; corrige ça »). */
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
    /* « avec site web » ne cible plus que les sites
     * CASSÉS ou DÉSUETS. */
    {
      cle: "avec",
      libelle: "Avec site web",
      titre:
        "Seules les entreprises dont le site est cassé ou désuet (non optimisé, non référencé, qui ne répond pas) sont scrapées",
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
      {/* précision du ciblage sous le filtre. */}
      {filtre === "avec" ? (
        <p className="w-full text-[11px] leading-relaxed text-[#c8c8c8]/80">
          Seuls les sites cassés ou désuets — non optimisés, non référencés, qui ne répondent pas
          ou non mis à jour — sont scrapés. Les sites sains sont écartés.
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------
 * COMBO DES PAYS — le champ PAYS devient un
 * dropdown RECHERCHABLE, exactement comme le dropdown des villes
 * (demande de l'éditeur : « au lieu d'être obligé de défiler pour
 * voir le pays qu'on cherche, on peut aussi saisir le pays
 * rapidement pour que ça se retrouve dans le dropdown »).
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
        {/* DRAPEAU + INDICATIF : « 🇫🇷 France (+33) » au
            lieu du code en lettres (demande de l'éditeur). */}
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

/** Une ligne de données du bloc de détails (« Non trouvé » si absente). */
function Donnee({
  icone,
  libelle,
  valeur,
  lien,
}: {
  icone: React.ReactNode;
  libelle: string;
  valeur?: string | null;
  lien?: string;
}) {
  const absent = !valeur || !valeur.trim();
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-3.5 py-2.5">
      <span className="mt-0.5 shrink-0 text-[#c8c8c8]">{icone}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c8c8c8]/70">{libelle}</p>
        {absent ? (
          <p className="text-xs italic text-[#c8c8c8]/50">Non trouvé</p>
        ) : lien ? (
          <a
            href={lien}
            target="_blank"
            rel="noopener noreferrer"
            className="break-words text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
          >
            {valeur}
          </a>
        ) : (
          <p className="break-words text-xs leading-relaxed text-white">{valeur}</p>
        )}
      </div>
    </div>
  );
}

/** Cache des captures par URL (partagé entre les prospectus
 * dépliés — une URL n'est capturée qu'une fois par session). */
const cacheCaptures = new Map<string, CapturesSite>();
type CapturesSite = { bureau: string; mobile: string };

/** APERÇU DU SITE D'UN PROSPECT : quand les
 * DÉTAILS d'une entreprise qui possède un site web sont dépliés,
 * son site est capturé en vue BUREAU et en vue MOBILE, présenté en
 * mockups côte à côte, même hauteur, taille moyenne (« pas trop
 * large pour exploser l'écran » — demande de l'éditeur). */
function ApercuSite({ url, sessionExpiree }: { url: string; sessionExpiree: () => void }) {
  const [captures, setCaptures] = useState<CapturesSite | null>(cacheCaptures.get(url) ?? null);
  const [chargement, setChargement] = useState(!cacheCaptures.has(url));
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    if (cacheCaptures.has(url)) {
      setCaptures(cacheCaptures.get(url) ?? null);
      setChargement(false);
      return;
    }
    let annule = false;
    setChargement(true);
    setErreur(null);
    (async () => {
      try {
        const res = await fetch("/api/admin/audit/capture", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        if (res.status === 401) {
          sessionExpiree();
          return;
        }
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          captures?: CapturesSite;
          error?: string;
        } | null;
        if (annule) return;
        if (!res.ok || !data?.ok || !data.captures) {
          setErreur(data?.error ?? "Le site n'a pas pu être capturé.");
          return;
        }
        cacheCaptures.set(url, data.captures);
        setCaptures(data.captures);
      } catch {
        if (!annule) setErreur("Le site n'a pas pu être capturé.");
      } finally {
        if (!annule) setChargement(false);
      }
    })();
    return () => {
      annule = true;
    };
  }, [url, sessionExpiree]);

  return (
    <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
      <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
        Le site du prospect — vue bureau et vue mobile
      </p>
      <div className="mt-3">
        {chargement ? (
          <div className="flex items-center justify-center gap-3 py-8">
            <Loader2 className="h-4 w-4 animate-spin text-[#e4e4e4]" aria-hidden="true" />
            <p className="text-xs text-[#c8c8c8]">
              Capture du site en cours (vue bureau et vue mobile)…
            </p>
          </div>
        ) : erreur ? (
          <p className="py-4 text-center text-xs text-[#ff8080]">{erreur}</p>
        ) : captures ? (
          <MockupsCapture
            bureau={captures.bureau}
            mobile={captures.mobile}
            alt={`Site de ${url.replace(/^https?:\/\//, "")}`}
            hauteur={210}
          />
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
 * LES DÉTAILS D'UN PROSPECT EN MODALE (demande de
 * l'éditeur : « lorsqu'on clique dessus que ce soit un modal qui
 * s'affiche, que ce soit dans un modal que les détails vont
 * s'afficher au lieu d'un dépliement ») : TOUTES les données de la
 * fiche, celles qui manquent marquées « Non trouvé », le diagnostic
 * du site, ses captures en mockups et la fiche source.
 * ------------------------------------------------------------------ */
function ModaleDetailsEntreprise({
  entreprise,
  onClose,
  sessionExpiree,
}: {
  entreprise: EntrepriseScraped | null;
  onClose: () => void;
  sessionExpiree: () => void;
}) {
  if (!entreprise) return null;
  return (
    <ModaleContenu
      ouvert={Boolean(entreprise)}
      titre={entreprise.nom}
      sousTitre={[entreprise.niche, entreprise.localisation, entreprise.pays].filter(Boolean).join(" · ")}
      onClose={onClose}
      large="max-w-3xl"
    >
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        <Donnee
          icone={<Building2 className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Dirigeant / propriétaire"
          valeur={entreprise.dirigeant}
        />
        <Donnee
          icone={<Mail className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Email"
          valeur={entreprise.email}
          lien={entreprise.email ? `mailto:${entreprise.email}` : undefined}
        />
        <Donnee
          icone={<Phone className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Téléphone"
          valeur={entreprise.telephone}
          lien={entreprise.telephone ? `tel:${entreprise.telephone.replace(/\s+/g, "")}` : undefined}
        />
        <Donnee
          icone={<Star className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Note Google"
          valeur={
            typeof entreprise.noteGoogle === "number"
              ? `${entreprise.noteGoogle.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5${
                  typeof entreprise.avisGoogle === "number" ? ` (${entreprise.avisGoogle.toLocaleString("fr-FR")} avis)` : ""
                }`
              : null
          }
        />
        <Donnee
          icone={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Adresse de localisation"
          valeur={entreprise.adresse ?? entreprise.localisation}
          lien={entreprise.lienLocalisation}
        />
        <Donnee
          icone={<CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Depuis quand l'entreprise existe"
          valeur={entreprise.anciennete ? `Depuis ${entreprise.anciennete}` : null}
        />
        <Donnee
          icone={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Nombre d'employés"
          valeur={entreprise.employes}
        />
        <Donnee
          icone={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Site web"
          valeur={entreprise.siteWeb?.replace(/^https?:\/\//, "")}
          lien={entreprise.siteWeb}
        />
        <Donnee
          icone={<Share2 className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Réseaux sociaux"
          valeur={
            entreprise.reseauxSociaux
              ? Object.entries(entreprise.reseauxSociaux)
                  .map(([reseau]) => reseau.charAt(0).toUpperCase() + reseau.slice(1))
                  .join(" · ")
              : null
          }
          lien={entreprise.reseauxSociaux?.facebook ?? entreprise.reseauxSociaux?.instagram ?? entreprise.reseauxSociaux?.linkedin ?? entreprise.reseauxSociaux?.x ?? entreprise.reseauxSociaux?.tiktok ?? entreprise.reseauxSociaux?.youtube}
        />
        <Donnee
          icone={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Priorité de prospection"
          valeur={
            typeof entreprise.scoreProspect === "number"
              ? `${entreprise.scoreProspect}/100${entreprise.scoreProspect >= 60 ? " — prioritaire" : ""}`
              : null
          }
        />
        <Donnee
          icone={<CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Heures de travail"
          valeur={entreprise.horaires}
        />
        <Donnee
          icone={<Gauge className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Qualité du site web"
          valeur={
            entreprise.qualiteSite
              ? `${entreprise.qualiteSite.score}/100 — ${VERDICTS_LIBELLES[entreprise.qualiteSite.verdict].replace(/^Site /, "")}`
              : entreprise.siteMuet
                ? "Site muet — il ne répond pas (site cassé)"
                : entreprise.siteWebPresent
                  ? "Diagnostic indisponible"
                  : null
          }
        />
        <Donnee
          icone={<Layers className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Plateforme du site"
          valeur={entreprise.qualiteSite?.plateforme}
        />
        <Donnee
          icone={<CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Dernière mise à jour du site"
          valeur={entreprise.qualiteSite?.anneeMiseAJour ? String(entreprise.qualiteSite.anneeMiseAJour) : null}
        />
        <Donnee
          icone={<Building2 className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Ce qu'ils font"
          valeur={entreprise.bio ?? entreprise.niche}
        />
      </div>

      {/* Diagnostic du site — les problèmes trouvés, ce que VOUS
          pouvez résoudre pour ce prospect. */}
      {entreprise.qualiteSite ? (
        <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Diagnostic du site web — ce que vous pouvez résoudre
          </p>
          {entreprise.qualiteSite.problemes.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {entreprise.qualiteSite.problemes.map((p) => (
                <li key={p} className="flex items-start gap-2 text-xs leading-relaxed text-[#d9d9d9]">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff8080]" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs leading-relaxed text-[#86efac]">
              Aucun problème détecté sur la page d'accueil — un site déjà bien tenu.
            </p>
          )}
          <p className="mt-2.5 text-[10px] leading-relaxed text-[#c8c8c8]/50">
            Page d'accueil uniquement : {entreprise.qualiteSite.poidsKo} Ko de HTML
            {entreprise.qualiteSite.plateforme ? ` · construit avec ${entreprise.qualiteSite.plateforme}` : ""}
            {entreprise.qualiteSite.anneeMiseAJour ? ` · dernière mise à jour visible : ${entreprise.qualiteSite.anneeMiseAJour}` : ""}.
          </p>
        </div>
      ) : null}

      {/* Le site du prospect en mockups : vue bureau et vue mobile. */}
      {entreprise.siteWeb ? (
        <ApercuSite url={entreprise.siteWeb} sessionExpiree={sessionExpiree} />
      ) : null}

      {entreprise.urlSource ? (
        <p className="mt-3 text-[11px] text-[#c8c8c8]/60">
          Source :{" "}
          <a
            href={entreprise.urlSource}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#c8c8c8]/40 underline-offset-2 hover:decoration-[#c8c8c8]"
          >
            {entreprise.urlSource.replace(/^https?:\/\//, "").slice(0, 60)}
          </a>
        </p>
      ) : null}
    </ModaleContenu>
  );
}

/* ------------------------------------------------------------------
 * MODALE « ANALYSER LE SITE » : l'audit complet du site d'un
 * prospect (performance + SEO + captures) lancé DEPUIS les
 * résultats du scraping — tout se passe DANS LA MODALE (demande
 * de l'éditeur : « ça ne doit pas rediriger dans l'espace des
 * outils, ça doit ouvrir un modal et c'est dans le modal que
 * l'outil va tout analyser et présenter ; si on veut garder le
 * résultat on sauvegarde dans l'outil à partir du modal »).
 * ------------------------------------------------------------------ */
function ModaleAnalyseSite({
  entreprise,
  onClose,
  toast,
  sessionExpiree,
}: {
  entreprise: EntrepriseScraped | null;
  onClose: () => void;
  toast: TypeToast;
  sessionExpiree: () => void;
}) {
  const [audit, setAudit] = useState<AuditComplet | null>(null);
  const [etape, setEtape] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [sauvegardeEnCours, setSauvegardeEnCours] = useState(false);
  const [dejaSauvegarde, setDejaSauvegarde] = useState(false);

  /* L'analyse démarre dès l'ouverture de la modale : performance et
   * SEO en parallèle, puis les captures de la page. */
  useEffect(() => {
    const url = entreprise?.siteWeb;
    if (!url) return;
    let annule = false;
    setAudit(null);
    setErreur(null);
    setDejaSauvegarde(false);
    (async () => {
      try {
        const appeler = async (outil: "performance" | "seo") => {
          const res = await fetch(`/api/admin/audit/${outil}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url }),
          });
          if (res.status === 401) throw new Error("session");
          const data = await res.json();
          if (!res.ok || !data?.ok) throw new Error(data?.error ?? `Analyse ${outil} impossible.`);
          return data;
        };
        setEtape("Analyse de la performance et du référencement du site…");
        const [performance, seo] = await Promise.all([appeler("performance"), appeler("seo")]);
        if (annule) return;
        setEtape("Capture de la page (vue bureau et vue mobile)…");
        let captures: CapturesPage | undefined;
        try {
          const res = await fetch("/api/admin/audit/capture", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url }),
          });
          if (res.status === 401) throw new Error("session");
          const data = await res.json();
          if (res.ok && data?.ok) captures = data.captures as CapturesPage;
        } catch (e) {
          if (e instanceof Error && e.message === "session") throw e;
          /* capture impossible : l'audit est livré sans captures */
        }
        if (annule) return;
        setAudit(
          construireAudit(
            url,
            performance as RelevePerformance,
            seo as ReleveSeo,
            {
              nom: entreprise.nom,
              email: entreprise.email,
              dirigeant: entreprise.dirigeant,
              nicheProspection: entreprise.nicheProspection,
              niche: entreprise.niche,
            },
            captures,
          ),
        );
      } catch (e) {
        if (annule) return;
        if (e instanceof Error && e.message === "session") {
          sessionExpiree();
          return;
        }
        setErreur(e instanceof Error ? e.message : "Analyse impossible.");
      } finally {
        if (!annule) setEtape(null);
      }
    })();
    return () => {
      annule = true;
    };
  }, [entreprise, sessionExpiree]);

  /** Sauvegarde l'analyse dans l'outil Audit (historique). */
  async function sauvegarder() {
    if (!audit || sauvegardeEnCours || dejaSauvegarde) return;
    setSauvegardeEnCours(true);
    try {
      const res = await fetch("/api/admin/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audit }),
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
      setDejaSauvegarde(true);
      toast({
        title: "Analyse sauvegardée",
        description: "Retrouvez-la dans l'espace Audit (historique des audits).",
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

  if (!entreprise) return null;
  return (
    <ModaleContenu
      ouvert={Boolean(entreprise)}
      titre={`Analyse du site — ${entreprise.nom}`}
      sousTitre={entreprise.siteWeb?.replace(/^https?:\/\//, "")}
      onClose={onClose}
      large="max-w-3xl"
      pied={
        <>
          <BoutonAction onClick={onClose}>Fermer</BoutonAction>
          {audit ? (
            <BoutonAction
              variant="principal"
              onClick={() => void sauvegarder()}
              disabled={sauvegardeEnCours || dejaSauvegarde}
            >
              {sauvegardeEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {dejaSauvegarde ? "Sauvegardé dans l'outil Audit" : "Sauvegarder dans l'outil Audit"}
            </BoutonAction>
          ) : null}
        </>
      }
    >
      {erreur ? (
        <p className="py-6 text-center text-sm text-[#ff8080]">{erreur}</p>
      ) : audit ? (
        <>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-3.5 py-3 text-center">
              <p className="text-[10px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">Note globale</p>
              <p className="mt-1 font-display text-2xl font-semibold text-white">
                {audit.scoreGlobal}
                <span className="text-sm text-[#c8c8c8]">/100</span>
              </p>
              <p className="text-xs text-[#c8c8c8]">note {audit.note}</p>
            </div>
            <div className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-3.5 py-3 text-center">
              <p className="text-[10px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">Performance</p>
              <p className="mt-1 font-display text-2xl font-semibold text-white">
                {scorePerformanceComposite(audit.performance)}
                <span className="text-sm text-[#c8c8c8]">/100</span>
              </p>
              <p className="text-xs text-[#c8c8c8]">vitesse et structure</p>
            </div>
            <div className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-3.5 py-3 text-center">
              <p className="text-[10px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">Référencement</p>
              <p className="mt-1 font-display text-2xl font-semibold text-white">
                {audit.seo.score}
                <span className="text-sm text-[#c8c8c8]">/100</span>
              </p>
              <p className="text-xs text-[#c8c8c8]">optimisation SEO on-page</p>
            </div>
          </div>
          {(() => {
            const axes = compilerAxes(audit).slice(0, 6);
            if (axes.length === 0) {
              return (
                <p className="mt-3 text-xs leading-relaxed text-[#86efac]">
                  Aucun problème détecté — un site déjà bien tenu.
                </p>
              );
            }
            return (
              <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
                <p className="text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
                  Ce qui pèse sur le site — par priorité
                </p>
                <ul className="mt-2 space-y-2">
                  {axes.map((axe) => (
                    <li key={`${axe.bloc}-${axe.titre}`} className="flex items-start gap-2.5">
                      <span className="mt-0.5 inline-flex shrink-0 items-center rounded-full border border-[#e4e4e4]/20 px-2 py-0.5 text-[10px] font-medium text-[#c8c8c8]">
                        {axe.bloc === "Performance" ? "Perf." : "SEO"} · {axe.priorite}
                      </span>
                      <span className="min-w-0 text-xs leading-relaxed text-[#d9d9d9]">
                        <span className="font-medium text-white">{axe.titre}</span>
                        {axe.detail ? ` — ${axe.detail}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2.5 text-[10px] leading-relaxed text-[#c8c8c8]/50">
                  Sauvegardez l'analyse pour retrouver dans l'espace Audit le rapport complet et ses axes détaillés.
                </p>
              </div>
            );
          })()}
          {audit.captures ? (
            <div className="mt-3">
              <MockupsCapture
                bureau={audit.captures.bureau}
                mobile={audit.captures.mobile}
                alt={`Site de ${entreprise.nom}`}
                hauteur={210}
              />
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex items-center justify-center gap-3 py-10">
          <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">{etape ?? "Analyse du site…"}</p>
        </div>
      )}
    </ModaleContenu>
  );
}

/** une ligne de résultat : RANGÉE SEULE (plus de bloc
 * déplié) ; les cases de sélection n'apparaissent qu'en MODE
 * SÉLECTION (menu du bouton sélection) ; « Voir les détails »
 * ouvre la MODALE. */
function CarteEntreprise({
  entreprise,
  selectionnee,
  onSelection,
  modeSelection,
  onVoirDetails,
  onAnalyser,
}: {
  entreprise: EntrepriseScraped;
  selectionnee: boolean;
  onSelection: (v: boolean) => void;
  modeSelection: boolean;
  onVoirDetails: () => void;
  onAnalyser: () => void;
}) {
  return (
    <Carte className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
        {/* Case de sélection : UNIQUEMENT en mode sélection — simple
            case à COCHER (pas de double bordure, pas de gros trait). */}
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
            ) : null}
            {typeof entreprise.scoreProspect === "number" ? (
              <Pastille ton={entreprise.scoreProspect >= 60 ? "alerte" : "neutre"}>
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
        {/* « Analyser le site » : l'AUDIT du site du prospect
            (performance, SEO, captures) s'ouvre DANS UNE MODALE —
            sans quitter l'espace scraping ; « Voir les détails »
            (sans icône de flèche : c'est une modale désormais). */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {entreprise.siteWeb ? (
            <button
              type="button"
              onClick={onAnalyser}
              title="Analyser la performance et l'optimisation du site avec l'outil d'audit"
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-4 py-1.5 text-sm text-white transition-colors hover:border-[#e4e4e4]"
            >
              <Gauge className="h-4 w-4" aria-hidden="true" />
              Analyser le site
            </button>
          ) : null}
          <button
            type="button"
            onClick={onVoirDetails}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-4 py-1.5 text-sm text-white transition-colors hover:border-[#e4e4e4]"
          >
            Voir les détails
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
}: {
  stockageConfigure: boolean;
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Ramène dans l'espace Prospects après l'import d'un lot. */
  ouvrirProspects: () => void;
}) {
  const [outil, setOutil] = useState<Outil>("google-maps");
  const [chargement, setChargement] = useState(false);
  const [resultats, setResultats] = useState<ReponseScraping | null>(null);
  const [vueResultats, setVueResultats] = useState(false);

  /* Ciblage par le fichier de prospection : catégorie puis niche —
   * drop-downs triés par ÉTOILES (du mieux noté au moins bien
   * noté). Plus de champ « précisez la niche » qui apparaissait :
   * sans niche, une MODALE s'ouvre au lancement du scraping. */
  const [categorie, setCategorie] = useState("");
  const [nicheCle, setNicheCle] = useState("");
  const [modaleNicheOuverte, setModaleNicheOuverte] = useState(false);
  const [nicheModale, setNicheModale] = useState("");

  /* Le lieu : PAYS puis VILLE — la ville ne s'active qu'après le
   * pays (tous les pays du monde dans le drop-down). */
  const [pays, setPays] = useState("");
  const [ville, setVille] = useState("");
  const [villes, setVilles] = useState<[string, number][]>([]);
  const [villesChargees, setVillesChargees] = useState(false);

  const [complementIg, setComplementIg] = useState("");
  const [complementLi, setComplementLi] = useState("");
  const [filtreSite, setFiltreSite] = useState<FiltreSite>("tous");
  const [minEmployes, setMinEmployes] = useState(0);

  /* SÉLECTION À LA DEMANDE : les cases n'apparaissent QUE
   * quand le menu du bouton sélection l'active (tout sélectionner /
   * sélectionner un par un) ; les FILTRES vivent dans le menu * bouton filtre (cases à cocher : rien de coché = tout) ; le
   * « tri » et le bouton CSV disparaissent. */
  const [modeSelection, setModeSelection] = useState(false);
  const [selection, setSelection] = useState<Set<number>>(new Set());
  const [filtresActifs, setFiltresActifs] = useState<Set<CritereFiltre>>(new Set());
  /* Prospect dont les DÉTAILS sont ouverts en MODALE. */
  const [detailEntreprise, setDetailEntreprise] = useState<EntrepriseScraped | null>(null);
  /* Prospect dont le SITE est analysé en MODALE (outil d'audit). */
  const [analyseEntreprise, setAnalyseEntreprise] = useState<EntrepriseScraped | null>(null);
  /* Doublons détectés au dernier import (liste affichable). */
  const [doublonsImport, setDoublonsImport] = useState<{ nom: string; localisation?: string; siteWeb?: string }[] | null>(null);
  const [importEnCours, setImportEnCours] = useState(false);

  const outilActif = OUTILS.find((o) => o.cle === outil) ?? OUTILS[0];
  const nicheObjet: NicheProspection | null = NICHES_PROSPECTION.find((n) => n.cle === nicheCle) ?? null;
  const categorieObjet = CATEGORIES_PROSPECTION.find((c) => c.nom === categorie) ?? null;
  /* Le mot-clé réel envoyé aux outils : celui de la niche choisie ;
   * sans niche, le terme par défaut de la catégorie (ou une
   * recherche générique) — le système scrape « par défaut ». */
  const motCleNiche = nicheObjet
    ? nicheObjet.motsCles
    : categorieObjet
      ? categorieObjet.motCleDefaut
      : "entreprise";

  /* Charge les villes du monde dès que l'outil Google Maps (le seul
   * qui cible un lieu) est actif. */
  useEffect(() => {
    if (outil === "google-maps" && !villesChargees) {
      void chargerVilles().then(() => setVillesChargees(true));
    }
  }, [outil, villesChargees]);

  /* Les villes du pays choisi (les plus peuplées d'abord) — le
   * fichier est indéxé par CODE pays (FR, BJ…), le formulaire
   * présente les NOMS français. */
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

  function choisirCategorie(nom: string) {
    setCategorie(nom);
    setNicheCle("");
  }

  function choisirOutil(o: Outil) {
    setOutil(o);
    setResultats(null);
    setVueResultats(false);
    setSelection(new Set());
    setDetailEntreprise(null);
    setAnalyseEntreprise(null);
  }

  /** Lancement du scraping — la niche est optionnelle : sans niche,
   * la modale propose de la préciser ou de scraper sans. */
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
    /* PAYS et VILLE envoyés pour les TROIS outils : le
     * serveur VÉRIFIE le pays (et la ville) sur chaque entreprise —
     * cibler un pays ne renvoie QUE ses entreprises. */
    const ciblage = { pays: pays.trim(), ville: ville.trim() };
    let corps: Record<string, unknown>;
    if (cible === "google-maps") {
      if (!lieuComplet.trim()) {
        toast({
          title: "Lieu manquant",
          description: "Choisissez le pays (et éventuellement la ville) des entreprises à scraper.",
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
      corps = { recherche: recherche || "entreprise", filtreSite, nicheProspection: nicheChoisie?.cle, ...ciblage };
    } else {
      const recherche = [motCle, complementLi.trim()].filter(Boolean).join(" ");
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
      setVueResultats(true);
      setSelection(new Set());
      setDetailEntreprise(null);
      setAnalyseEntreprise(null);
      setDoublonsImport(null);
      /* les cases de sélection et les filtres repartent
       * de zéro à chaque nouvelle recherche. */
      setModeSelection(false);
      setFiltresActifs(new Set());
      const nb = data.entreprises.length;
      toast({
        title: nb > 0 ? `${nb} entreprise${nb > 1 ? "s" : ""} trouvée${nb > 1 ? "s" : ""}` : "Aucune entreprise",
        description:
          nb > 0
            ? `${data.sansSiteWeb} sans site web — sélectionnez les prospects à importer.`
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

  /** FILTRE DU MENU (cases à cocher) : RIEN de coché →
   * TOUS les résultats ; des critères cochés → les entreprises qui
   * correspondent à AU MOINS un critère coché (union). */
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
    /* « Tout sélectionner » porte sur la liste AFFICHÉE
     * (après filtres) : ce qu'on voit, c'est ce qu'on sélectionne. */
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

  /** IMPORT DÉDOUBLONNÉ : ce qui existe déjà dans
   * l'espace Prospects n'est PAS réimporté ; le toast dit combien
   * ont été importés et combien existaient déjà, et une modale
   * LISTE les doublons (fermable) — demande de l'éditeur. */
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
      if (importes > 0) {
        setSelection(new Set());
        setModeSelection(false);
      }
      /* Sans doublon : retour à l'espace Prospects comme avant ;
       * avec doublons : on RESTE ici, la modale liste les existants
       * (fermable) — l'éditeur voit exactement ce qui a été écarté. */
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

  /* ============ LA VUE RÉSULTATS —, RÉORGANISÉE ============
   * Ligne 1 : TITRE + SOUS-TITRE à gauche, « Nouvelle recherche »
   * TOTALEMENT à droite sur la même ligne. Ligne 2 : bouton ICÔNE
   * de sélection + bouton IMPORTER sous le titre ; bouton ICÔNE de
   * FILTRE sous « Nouvelle recherche » (aligné à droite). Plus de
   * ribambelle de boutons de filtre, plus de tri, plus de CSV. */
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
            recherche » totalement à droite, même ligne. */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">Résultats du scraping</h2>
            <p className="mt-1 text-xs text-[#c8c8c8]">
              {outilActif.libelle}
              {nicheObjet ? ` · ${nicheObjet.nom}` : " · sans niche précisée"}
              {outil === "google-maps" ? ` · ${ville || pays}` : pays ? ` · ${pays}` : ""}
            </p>
          </div>
          <BoutonAction onClick={() => setVueResultats(false)}>
            <ChevronDown className="h-4 w-4 rotate-90" aria-hidden="true" />
            Nouvelle recherche
          </BoutonAction>
        </div>

        {/* LIGNE 2 — sélection (icône + menu) et import à gauche ;
            filtre (icône + menu) à droite sous « Nouvelle
            recherche ». */}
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
                  Rien de coché : tous les résultats s'affichent.
                </p>
              </>
            )}
          </MenuIcone>
        </div>

        {/* Compteurs de la recherche. */}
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
          <span>
            <strong className="text-white">{selection.size}</strong> sélectionnée{selection.size > 1 ? "s" : ""}
          </span>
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
                onAnalyser={() => setAnalyseEntreprise(e)}
              />
            ))
          )}
        </div>

        {/* Détails d'un prospect — EN MODALE. */}
        <ModaleDetailsEntreprise
          entreprise={detailEntreprise}
          onClose={() => setDetailEntreprise(null)}
          sessionExpiree={sessionExpiree}
        />

        {/* Analyse du site d'un prospect — dans une modale,
            sans quitter l'espace scraping. */}
        <ModaleAnalyseSite
          entreprise={analyseEntreprise}
          onClose={() => setAnalyseEntreprise(null)}
          toast={toast}
          sessionExpiree={sessionExpiree}
        />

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
            « avec / sans site web » — les entreprises sans site web sont vos prospects.
          </p>
        </div>
        <MenuChoixOutil outil={outil} choisir={choisirOutil} />
      </div>

      <Carte className="mb-2 p-5 sm:p-6">
        <TitreSection>{outilActif.libelle}</TitreSection>
        <p className="mb-4 text-sm leading-relaxed text-[#c8c8c8]">{outilActif.description}</p>

        {/* Catégorie puis niche — les deux drop-downs du ciblage,
            triés par ÉTOILES (du mieux noté au moins bien noté). */}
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

        {/* La niche choisie : cible idéale, prix recommandé et
            upsells — les recommandations du fichier de prospection. */}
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

        {/* PAYS et VILLE pour LES TROIS OUTILS : le pays
            (drapeau + indicatif) et la ville sont VÉRIFIÉS côté
            serveur sur chaque entreprise scrapée — Google Maps exige
            le lieu de toute façon ; Instagram et LinkedIn ciblent
            désormais eux aussi le pays choisi. */}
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
            Le scraping collecte les fiches d&apos;entreprises (y compris le dirigeant, quand il est trouvable)…
          </p>
        </Carte>
      ) : null}

      {/* MODALE DE NICHE — le scraping est lancé sans niche précisée :
          on choisit la niche ici, ou on scrape sans la préciser ; le
          système en tient compte et la modale se referme. */}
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