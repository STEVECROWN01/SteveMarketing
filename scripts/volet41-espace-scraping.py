#!/usr/bin/env python3
# VOLET 41 — Refonte de EspaceScraping.tsx (ciblage strict, drapeaux,
# dropdowns entièrement visibles, nouvelle organisation de la vue
# résultats, sélection/filtre en menus déroulants, détails en modale,
# import dédoublonné).
import re, sys

CHEMIN = "/home/z/my-project/SteveMarketing/src/components/admin/EspaceScraping.tsx"
t = open(CHEMIN).read()
origine = t

def remplace(ancien, nouveau, compte=1):
    global t
    n = t.count(ancien)
    assert n >= compte, f"INTROUVABLE ({n}): {ancien[:90]!r}"
    t = t.replace(ancien, nouveau, compte)

# ---------- R1 : imports lucide (retire Download, ajoute les icônes des menus) ----------
remplace('''import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  Download,
  Gauge,
  Globe,
  Layers,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Search,
  Share2,
  Sparkles,
  Square,
  Users,
} from "lucide-react";''',
'''import {
  AlertTriangle,
  Building2,
  CalendarDays,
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
  Users,
  X,
} from "lucide-react";''')

# ---------- R2 : import drapeaux + note volet 41 ----------
remplace('import { PAYS_MONDE } from "@/lib/scraping/pays";',
'''import { PAYS_MONDE } from "@/lib/scraping/pays";
import { drapeau, indicatif } from "@/lib/scraping/drapeaux";''')

remplace(''' *    email personnalisé par niche) dans l'espace Prospects.
 */
''',
''' *    (message email personnalisé par niche) dans l'espace Prospects.
 *
 * VOLET 41 (30/11/2026) — RÉORGANISATION ET CIBLAGE STRICT (demande
 * de l'éditeur) :
 *  - DROPDOWNS ENTIÈREMENT VISIBLES : les panneaux déroulants
 *    mesurent l'espace disponible SOUS le champ ; s'il est
 *    insuffisant (bas de l'écran admin), ils s'ouvrent VERS LE HAUT
 *    et leur hauteur s'ajuste à la place réelle — plus jamais un
 *    dropdown caché ;
 *  - DRAPEAUX ET INDICATIFS dans le drop-down des pays : « 🇫🇷 France
 *    (+33) » au lieu du simple code en lettres ;
 *  - CIBLAGE STRICT : le PAYS (et la VILLE) est envoyé pour les
 *    TROIS outils et VÉRIFIÉ côté serveur — cibler la France ne
 *    renvoie plus d'entreprises du Gabon ou de Chine ; la NICHE est
 *    aussi vérifiée (catégories hors demande écartées) ;
 *  - PAYS + VILLE affichés pour TOUS les outils (plus seulement
 *    Google Maps) ;
 *  - VUE RÉSULTATS RÉORGANISÉE : titre + sous-titre à gauche,
 *    « Nouvelle recherche » à droite sur la même ligne ; bouton
 *    ICÔNE de sélection + bouton Importer sous le titre ; bouton
 *    ICÔNE de filtre sous « Nouvelle recherche » — les boutons de
 *    filtre en ribambelle, le tri et le bouton CSV disparaissent ;
 *  - SÉLECTION : les cases n'apparaissent QUE sur demande (menu du
 *    bouton sélection : tout sélectionner, ou sélectionner un par
 *    un, ou terminer) ;
 *  - DÉTAILS EN MODALE (plus de dépliage sous la carte) ;
 *  - IMPORT DÉDOUBLONNÉ : ce qui existe déjà n'est pas réimporté —
 *    un toast dit combien ont été importés et combien existaient
 *    déjà, et une modale liste les doublons (fermable).
 */
''')

# ---------- R3 : hook de position des menus (flip-up + hauteur adaptée) ----------
remplace('''/* Cache du fichier des villes du monde (chargé une seule fois). */''',
'''/* ------------------------------------------------------------------
 * VOLET 41 — POSITION DES MENUS DÉROULANTS : le panneau mesure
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
  }, [ouvert]); // eslint-disable-line react-hooks/exhaustive-deps
  return { versLeHaut, hauteurMax };
}

/** Menu déroulant générique en BOUTON ICÔNE (VOLET 41) : le contenu
 *  est rendu par une fonction qui reçoit « fermer ». */
function MenuIcone({
  titre,
  icone,
  largeur = "w-60",
  compte,
  children,
}: {
  titre: string;
  icone: React.ReactNode;
  largeur?: string;
  /** Pastille de compteur (sélection active, filtres actifs). */
  compte?: number;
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
          className={`scroll-slim absolute right-0 z-50 ${versLeHaut ? "bottom-full mb-2" : "mt-2"} ${largeur} overflow-y-auto rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]`}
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

/* Cache du fichier des villes du monde (chargé une seule fois). */''')

# ---------- R4 : combos — position mesurée (racine + hook, 2 occurrences chacune) ----------
t = t.replace('''  const [recherche, setRecherche] = useState("");
  const racine = useRef<HTMLDivElement>(null);''',
'''  const [recherche, setRecherche] = useState("");
  const racine = useRef<HTMLDivElement>(null);
  const { versLeHaut, hauteurMax } = usePositionMenu(ouvert, racine);''')
assert t.count("usePositionMenu(ouvert, racine)") == 3, "hooks combos non insérés"

t = t.replace('''        <div className="absolute z-40 mt-2 w-full rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_18px_50px_rgba(0,0,0,0.55)]">''',
'''        <div
          className={`absolute z-40 w-full rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_18px_50px_rgba(0,0,0,0.55)] ${versLeHaut ? "bottom-full mb-2" : "mt-2"}`}
        >''')
assert t.count('versLeHaut ? "bottom-full mb-2" : "mt-2"') >= 2, "panels non repositionnés"

t = t.replace('''<ul role="listbox" className="scroll-slim max-h-64 overflow-y-auto py-1">''',
'''<ul role="listbox" className="scroll-slim overflow-y-auto py-1" style={{ maxHeight: hauteurMax }}>''')
assert t.count("style={{ maxHeight: hauteurMax }}") == 3, "ul non ajustées"

# ---------- R5 : ComboPays — drapeau + indicatif ----------
remplace('''        <span className="truncate">{valeur ? valeur : "Choisir un pays…"}</span>''',
'''        {/* VOLET 41 — DRAPEAU + INDICATIF : « 🇫🇷 France (+33) » au
            lieu du code en lettres (demande de l'éditeur). */}
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {valeur ? (
            <>
              <span aria-hidden="true">{drapeau(PAYS_MONDE.find((p) => p.nom === valeur)?.code ?? "")}</span>
              <span className="truncate">{valeur}</span>
              <span className="shrink-0 text-[11px] text-[#c8c8c8]/70">
                ({indicatif(PAYS_MONDE.find((p) => p.nom === valeur)?.code ?? "")})
              </span>
            </>
          ) : (
            "Choisir un pays…"
          )}
        </span>''')

remplace('''                  <span>{p.nom}</span>
                  <span className="shrink-0 text-[10px] tracking-wider text-[#c8c8c8]/60 uppercase">{p.code}</span>''',
'''                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span aria-hidden="true">{drapeau(p.code)}</span>
                    <span className="truncate">{p.nom}</span>
                  </span>
                  <span className="shrink-0 text-[10px] text-[#c8c8c8]/60">({indicatif(p.code)})</span>''')

# ---------- R6 : CarteEntreprise (rangée seule) + ModaleDetails ; suppression du CSV ----------
debut = t.index("/** Un prospect des résultats — bouton « Voir les détails » qui déplie")
fin = t.index("export function EspaceScraping({")
nouveau_bloc = '''/* ------------------------------------------------------------------
 * VOLET 41 — LES DÉTAILS D'UN PROSPECT EN MODALE (demande de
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
          lien={entreprise.telephone ? `tel:${entreprise.telephone.replace(/\\s+/g, "")}` : undefined}
        />
        <Donnee
          icone={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Adresse de localisation"
          valeur={entreprise.adresse ?? entreprise.localisation}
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
          valeur={entreprise.siteWeb?.replace(/^https?:\\/\\//, "")}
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
            {entreprise.urlSource.replace(/^https?:\\/\\//, "").slice(0, 60)}
          </a>
        </p>
      ) : null}
    </ModaleContenu>
  );
}

/** VOLET 41 — une ligne de résultat : RANGÉE SEULE (plus de bloc
 *  déplié) ; les cases de sélection n'apparaissent qu'en MODE
 *  SÉLECTION (menu du bouton sélection) ; « Voir les détails »
 *  ouvre la MODALE. */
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
        {/* Case de sélection : UNIQUEMENT en mode sélection. */}
        {modeSelection ? (
          <button
            type="button"
            onClick={() => onSelection(!selectionnee)}
            aria-pressed={selectionnee}
            aria-label={selectionnee ? `Désélectionner ${entreprise.nom}` : `Sélectionner ${entreprise.nom}`}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors"
            style={{
              borderColor: selectionnee ? "#22c55e" : "rgba(228,228,228,0.25)",
              backgroundColor: selectionnee ? "rgba(34,197,94,0.15)" : "transparent",
            }}
          >
            {selectionnee ? (
              <CheckSquare className="h-5 w-5 text-[#86efac]" aria-hidden="true" />
            ) : (
              <Square className="h-5 w-5 text-[#c8c8c8]/60" aria-hidden="true" />
            )}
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
        {/* VOLET 41 — les détails s'ouvrent en MODALE (plus de
            dépliage sous la carte). */}
        <button
          type="button"
          onClick={onVoirDetails}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-4 py-1.5 text-sm text-white transition-colors hover:border-[#e4e4e4]"
        >
          Voir les détails
          <ChevronDown className="h-4 w-4 -rotate-90" aria-hidden="true" />
        </button>
      </div>
    </Carte>
  );
}

'''
t = t[:debut] + nouveau_bloc + t[fin:]

# ---------- R7 : état du composant principal ----------
remplace('''  /* VOLET 32 — FILTRES ET TRI DES RÉSULTATS : trouver vite les
   * prospects les plus intéressants (sans site, avec email, ou le
   * site le plus « à refaire » d'abord). VOLET 34 — nouveau filtre
   * « Prioritaires » (score prospect ≥ 60) et nouveau tri
   * « Priorité de prospection » (score prospect décroissant). */
  const [filtreResultat, setFiltreResultat] = useState<"tous" | "sans-site" | "avec-email" | "a-refaire" | "prioritaires">("tous");
  const [triResultat, setTriResultat] = useState<"defaut" | "priorite" | "score-croissant" | "nom">("defaut");
  const [minEmployes, setMinEmployes] = useState(0);

  /* Sélection des prospects à importer dans l'espace Prospects. */
  const [selection, setSelection] = useState<Set<number>>(new Set());
  const [detailOuvert, setDetailOuvert] = useState<number | null>(null);
  const [importEnCours, setImportEnCours] = useState(false);''',
'''  const [minEmployes, setMinEmployes] = useState(0);

  /* VOLET 41 — SÉLECTION À LA DEMANDE : les cases n'apparaissent QUE
   *  quand le menu du bouton sélection l'active (tout sélectionner /
   *  sélectionner un par un) ; les FILTRES vivent dans le menu du
   *  bouton filtre (cases à cocher : rien de coché = tout) ; le
   *  « tri » et le bouton CSV disparaissent. */
  const [modeSelection, setModeSelection] = useState(false);
  const [selection, setSelection] = useState<Set<number>>(new Set());
  const [filtresActifs, setFiltresActifs] = useState<Set<CritereFiltre>>(new Set());
  /* Prospect dont les DÉTAILS sont ouverts en MODALE. */
  const [detailEntreprise, setDetailEntreprise] = useState<EntrepriseScraped | null>(null);
  /* Doublons détectés au dernier import (liste affichable). */
  const [doublonsImport, setDoublonsImport] = useState<{ nom: string; localisation?: string; siteWeb?: string }[] | null>(null);
  const [importEnCours, setImportEnCours] = useState(false);''')

# type CritereFiltre juste après les types existants
remplace('''type Outil = "google-maps" | "instagram" | "linkedin";''',
'''type Outil = "google-maps" | "instagram" | "linkedin";
/** VOLET 41 — critères du menu de FILTRE (cases à cocher). */
type CritereFiltre = "sans-site" | "a-refaire" | "avec-email";''')

# ---------- R8 : corps des requêtes — pays + ville pour TOUS les outils ----------
remplace('''    const cible = outil;
    const lieuComplet = ville ? `${ville}, ${pays}` : pays;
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
      };
    } else if (cible === "instagram") {
      const recherche = [motCle, complementIg.trim()].filter(Boolean).join(" ");
      corps = { recherche: recherche || "entreprise", filtreSite, nicheProspection: nicheChoisie?.cle };
    } else {
      const recherche = [motCle, complementLi.trim()].filter(Boolean).join(" ");
      corps = { recherche: recherche || "entreprise", filtreSite, minEmployes, nicheProspection: nicheChoisie?.cle };
    }''',
'''    const cible = outil;
    const lieuComplet = ville ? `${ville}, ${pays}` : pays;
    /* VOLET 41 — PAYS et VILLE envoyés pour les TROIS outils : le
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
    }''')

# reset après succès du scraping
remplace('''      setResultats(data);
      setVueResultats(true);
      setSelection(new Set());
      setDetailOuvert(null);
      setFiltreResultat("tous");
      setTriResultat("defaut");''',
'''      setResultats(data);
      setVueResultats(true);
      setSelection(new Set());
      setDetailEntreprise(null);
      setDoublonsImport(null);
      /* VOLET 41 : les cases de sélection et les filtres repartent
       * de zéro à chaque nouvelle recherche. */
      setModeSelection(false);
      setFiltresActifs(new Set());''')

# ---------- R9 : filtre multi-critères ----------
remplace('''  /** VOLET 32 — un prospect passe-t-il le FILTRE de la vue
   *  résultats ? (sans site web, avec email, ou site « à refaire »).
   *  VOLET 34 — « prioritaires » : score prospect ≥ 60. */
  function passeFiltreResultat(e: EntrepriseScraped): boolean {
    if (filtreResultat === "sans-site") return !e.siteWebPresent;
    if (filtreResultat === "avec-email") return Boolean(e.email);
    if (filtreResultat === "a-refaire") return e.qualiteSite?.verdict === "a-refaire" || !e.siteWebPresent;
    if (filtreResultat === "prioritaires") return (e.scoreProspect ?? 0) >= 60;
    return true;
  }''',
'''  /** VOLET 41 — FILTRE DU MENU (cases à cocher) : RIEN de coché →
   *  TOUS les résultats ; des critères cochés → les entreprises qui
   *  correspondent à AU MOINS un critère coché (union). */
  function passeFiltreResultat(e: EntrepriseScraped): boolean {
    if (filtresActifs.size === 0) return true;
    for (const critere of filtresActifs) {
      if (critere === "sans-site" && !e.siteWebPresent) return true;
      if (critere === "a-refaire" && (e.qualiteSite?.verdict === "a-refaire" || !e.siteWebPresent)) return true;
      if (critere === "avec-email" && Boolean(e.email)) return true;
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
  }''')

# ---------- R10/R11 : import dédoublonné ----------
debut = t.index("  /** Importe les prospects sélectionnés dans l'espace Prospects")
fin = t.index("  /* ================= LA VUE RÉSULTATS (espace dédié) ================= */")
nouvel_import = '''  /** VOLET 41 — IMPORT DÉDOUBLONNÉ : ce qui existe déjà dans
   *  l'espace Prospects n'est PAS réimporté ; le toast dit combien
   *  ont été importés et combien existaient déjà, et une modale
   *  LISTE les doublons (fermable) — demande de l'éditeur. */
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

'''
t = t[:debut] + nouvel_import + t[fin:]

# ---------- R12 : la vue résultats réorganisée ----------
debut = t.index("  /* ================= LA VUE RÉSULTATS (espace dédié) ================= */")
fin = t.index("  /* ==================== LE FORMULAIRE DE RECHERCHE ==================== */")
nouvelle_vue = '''  /* ============ LA VUE RÉSULTATS — VOLET 41, RÉORGANISÉE ============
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
              />
            ))
          )}
        </div>

        {/* Détails d'un prospect — EN MODALE (VOLET 41). */}
        <ModaleDetailsEntreprise
          entreprise={detailEntreprise}
          onClose={() => setDetailEntreprise(null)}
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
                      {[d.localisation, d.siteWeb?.replace(/^https?:\\/\\//, "")].filter(Boolean).join(" · ") || "—"}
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

'''
t = t[:debut] + nouvelle_vue + t[fin:]

# ---------- R13 : formulaire — pays + ville pour TOUS les outils ----------
debut = t.index("        {/* Le lieu : PAYS (tous les pays du monde) puis VILLE (les")
fin = t.index("        <div className=\"mt-4 flex flex-wrap items-center justify-between gap-3\">")
nouveau_form = '''        {/* VOLET 41 — PAYS et VILLE pour LES TROIS OUTILS : le pays
            (drapeau + indicatif) et la ville sont VÉRIFIÉS côté
            serveur sur chaque entreprise scrapée — Google Maps exige
            le lieu de toute façon ; Instagram et LinkedIn ciblent
            désormais eux aussi le pays choisi. */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Champ label="Pays" indicatif="drapeau et indicatif affichés — ciblage strict">
            <ComboPays valeur={pays} onChange={setPays} />
          </Champ>
          <Champ
            label="Ville"
            indicatif={pays ? `villes de ${pays} — ou tout le pays` : "s'active après le pays"}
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

'''
t = t[:debut] + nouveau_form + t[fin:]

open(CHEMIN, "w").write(t)
print(f"OK — EspaceScraping.tsx réécrit ({len(origine)} → {len(t)} octets)")
