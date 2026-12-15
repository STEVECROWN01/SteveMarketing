"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronDown,
  ExternalLink,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Pencil,
  Pin,
  RotateCcw,
  Save,
  Star,
  Plus,
  RefreshCw,
  Trash2,
  Search,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import { AnneauProgression, BoutonAction, BoutonIcone, Carte, Champ, ModaleConfirmation, ModaleContenu, Pastille, styleInput, TitreSection } from "./elements";
import type { ProjetAdmin, ImageProjet } from "@/lib/portfolio/types";
/* l'espace portfolio ne doit JAMAIS être
   vide : les projets STATIQUES du site (ceux en ligne actuellement)
   sont TOUJOURS listés — en plus des projets administrés ici. */
import { PROJECTS as PROJETS_SITE, ASSETS } from "@/lib/site";
import { useRouter } from "@/components/router-context";

/**
 * GESTION DU PORTFOLIO DEPUIS L'ESPACE ADMIN.
 *
 * reprise EXACTE des demandes de l'éditeur,
 * formulées À TROIS REPRISES :
 *
 * - « TOUS les projets affichés dans cet espace — même ceux déjà en
 * ligne, les projets du site — doivent être MODIFIABLES,
 * SUPPRIMABLES et DÉPUBLIABLES. Dépublier = l'enlever du site ;
 * supprimer = l'enlever du site ET de l'espace ; modifier = ouvrir
 * l'espace d'édition. Les boutons de suppression et de
 * dépublication demandent une CONFIRMATION avec alerte sur les
 * risques. »
 * → chaque projet (administré OU réalisation du site) porte ses
 * trois boutons ; les réalisations du site converties deviennent
 * des projets administrés (même identifiant, origine "site") ;
 * suppression d'une réalisation du site = définitive (elle
 * disparaît du site et de l'espace) ;
 *
 * - « quand on clique sur "ajouter un projet", la PREMIÈRE ÉTAPE est
 * un CHAMP qui demande l'URL du projet + un bouton SCRAPER. Le
 * scraping récupère les informations (nom du site, titre selon ce
 * que fait le site, description) et les aperçus mobile/desktop
 * automatiquement ; le formulaire s'ouvre ensuite PRÉ-REMPLI —
 * tout reste modifiable. »
 * → ÉTAPE 1 : URL + Scraper (chargement circulaire 0 → 100 %) ;
 * ÉTAPE 2 : le formulaire habituel, pré-rempli ;
 *
 * - « l'aperçu desktop est trop petit : augmente sa taille pour
 * s'aligner avec l'aperçu mobile, les deux côte à côte, centrés. »
 * → les DEUX aperçus partagent la même HAUTEUR, côte à côte,
 * centrés.
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

/** forme d'une réalisation STATIQUE du site (PROJECTS de
 * src/lib/site.ts, `as const`) — vue locale tolérante. */
type ProjetStatique = {
  id: string;
  name: string;
  category: string;
  description: string;
  cta: string;
  url: string;
  desktop: string;
  desktopSmall?: string;
  mobile?: string;
};

/* ------------------------------------------------------------------ */
/* Aperçu d'une capture */
/* ------------------------------------------------------------------ */

function apercuDataUri(image: ImageProjet | null | undefined): string {
  if (!image?.data) return "";
  return `data:${image.mime};base64,${image.data}`;
}

/* ------------------------------------------------------------------ */
/* VOLET 82 — LA VIGNETTE À LA DEMANDE (la lenteur de l'espace        */
/* Portfolio) : la liste est LÉGÈRE (sans les octets des images) ;    */
/* chaque carte charge SA capture seulement quand elle entre à       */
/* l'écran, une seule fois par projet.                                */
/* ------------------------------------------------------------------ */

/** Cache module des vignettes déjà chargées : id → capture desktop
 * (null : le projet n'en a pas). Recharger la liste ne
 * re-télécharge JAMAIS les vignettes déjà vues. */
const cacheVignettes = new Map<string, ImageProjet | null>();
const vignettesEnCours = new Map<string, Promise<ImageProjet | null>>();

/** Charge la capture desktop d'UN projet — une seule requête à la
 * fois par identifiant, résultat mémorisé pour tous les montages
 * suivants. */
function chargerVignette(id: string): Promise<ImageProjet | null> {
  const enCours = vignettesEnCours.get(id);
  if (enCours) return enCours;
  const dejaLa = cacheVignettes.get(id);
  if (dejaLa !== undefined) return Promise.resolve(dejaLa);
  const promesse = (async () => {
    try {
      const res = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        projet?: ProjetAdmin;
      } | null;
      const image = data?.ok && data.projet ? data.projet.desktop : null;
      cacheVignettes.set(id, image);
      return image;
    } catch {
      return null;
    } finally {
      vignettesEnCours.delete(id);
    }
  })();
  vignettesEnCours.set(id, promesse);
  return promesse;
}

/** La vignette d'une carte de projet : la capture s'affiche
 * IMMÉDIATEMENT si elle vit déjà en mémoire (liste complète après
 * une action), sinon AU DÉFILEMENT — la carte entre dans l'écran,
 * SA capture se charge à la demande, une icône l'occupe pendant ce
 * temps. Mêmes dimensions et styles que la vignette d'origine. */
function VignetteProjet({ projet }: { projet: ProjetAdmin }) {
  /* Les octets sont-ils DÉJÀ en mémoire ? (liste complète : projet
   * tout juste enregistré, publié, dépublié…) */
  const locale = projet.desktop?.data ? projet.desktop : null;
  const [demandee, setDemandee] = useState(false);
  const [vignette, setVignette] = useState<ImageProjet | null | undefined>(() =>
    locale ? locale : cacheVignettes.get(projet.id),
  );
  const ref = useRef<HTMLDivElement | null>(null);

  /* La carte devient VISIBLE (marge 120 px) : on demande la
   * capture — une seule fois. */
  useEffect(() => {
    const noeud = ref.current;
    if (!noeud || locale || demandee) return;
    if (typeof IntersectionObserver === "undefined") {
      /* Navigateur sans IntersectionObserver : la demande part en
       * MICROTÂCHE — jamais de setState synchrone dans le corps de
       * l'effet (règle react-hooks). */
      queueMicrotask(() => setDemandee(true));
      return;
    }
    const observateur = new IntersectionObserver(
      (entrees) => {
        if (entrees.some((e) => e.isIntersecting)) {
          setDemandee(true);
          observateur.disconnect();
        }
      },
      { rootMargin: "120px" },
    );
    observateur.observe(noeud);
    return () => observateur.disconnect();
  }, [locale, demandee]);

  /* Visible → capture chargée à la demande (résultat mis en cache
   * module : re-filtrer ou réentrer dans l'espace ne re-télécharge
   * rien). */
  useEffect(() => {
    if (!demandee || locale || vignette !== undefined) return;
    let vivant = true;
    void chargerVignette(projet.id).then((image) => {
      if (vivant) setVignette(image);
    });
    return () => {
      vivant = false;
    };
  }, [demandee, locale, vignette, projet.id]);

  const image = locale ?? (vignette?.data ? vignette : null);
  return (
    <div
      ref={ref}
      className="h-[64px] w-[104px] shrink-0 overflow-hidden rounded-lg border border-[#e4e4e4]/12 bg-[#1c1c1c]"
    >
      {image ? (
        <img
          src={apercuDataUri(image)}
          alt=""
          width={image.largeur}
          height={image.hauteur}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-[#c8c8c8]/50">
          <ImageIcon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

function formatDateCourte(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fr-FR", { dateStyle: "medium" });
  } catch {
    return iso?.slice(0, 10) ?? "";
  }
}

/* ------------------------------------------------------------------ */
/* VOLET 59 — LA SYNTHÈSE : LES IMAGES DU HERO (le portrait de       */
/* l'éditeur, version ordinateur + version mobile).                  */
/* ------------------------------------------------------------------ */

/** Un emplacement d'image du hero dans le modal Synthèse : l'URL
 * qui s'affiche (data URL personnalisée OU chemin de l'image
 * d'origine du site) et si une image PERSONNALISÉE est en place
 * (l'enregistrement écrit la data URL, ou null pour rendre
 * l'image d'origine). */
type SlotImageHero = { url: string | null; personnalisee: boolean };

/** Compresse l'image choisie pour le hero (volet 59) : le plus long
 * côté est borné à 1600 px — le portrait d'origine du site fait
 * 1672 px de large, la qualité visuelle du hero est préservée — en
 * JPEG 0,85 (~150-350 Ko), le FORMAT (vertical ou horizontal) de
 * l'image choisie est respecté tel quel. */
async function compresserImageHero(fichier: File): Promise<string | null> {
  if (!fichier.type.startsWith("image/")) return null;
  try {
    const bitmap = await createImageBitmap(fichier);
    const COTE_MAX = 1600;
    const echelle = Math.min(1, COTE_MAX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * echelle));
    canvas.height = Math.max(1, Math.round(bitmap.height * echelle));
    const contexte = canvas.getContext("2d");
    if (!contexte) return null;
    contexte.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return null;
  }
}

/** VOLET 67 — Les dimensions des images d'ORIGINE du hero (les
 * fichiers du site, mesurées sur les fichiers réels) : le repli de
 * la mesure quand aucune référence n'est lisible. Vertical :
 * 1024 × 1536 (2:3) ; horizontal : 1672 × 941. */
const DIMS_HERO_ORIGINE = {
  mobile: { w: 1024, h: 1536 },
  desktop: { w: 1672, h: 941 },
} as const;

/** VOLET 67 — Les dimensions intrinsèques d'un fichier image (avant
 * compression) : le ratio du fichier choisi se compare au ratio de
 * l'emplacement AVANT tout téléversement. */
async function dimsFichier(fichier: File): Promise<{ w: number; h: number } | null> {
  try {
    const bitmap = await createImageBitmap(fichier);
    const dims = { w: bitmap.width, h: bitmap.height };
    bitmap.close();
    return dims;
  } catch {
    return null;
  }
}

/** VOLET 67 — Les dimensions naturelles d'une image déjà en ligne
 * (chemin du site ou data URL) : la mesure des images par défaut
 * actuelles donne aux cadres leur ratio EXACT. */
function mesurerImage(url: string): Promise<{ w: number; h: number } | null> {
  return new Promise((resoudre) => {
    const img = new Image();
    img.onload = () => resoudre({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resoudre(null);
    img.src = url;
  });
}

/** charge une image du SITE (même origine) en ImageProjet
 * (base64 + dimensions) : sert à pré-remplir le formulaire quand on
 * MODIFIE une réalisation statique du site (conversion). */
async function chargerImageDepuisUrl(url: string): Promise<ImageProjet | null> {
  if (!url || !url.startsWith("/")) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const dims = await createImageBitmap(blob).catch(() => null);
    const data = await new Promise<string>((resolve, reject) => {
      const lecteur = new FileReader();
      lecteur.onload = () => {
        const contenu = String(lecteur.result ?? "");
        resolve(contenu.slice(contenu.indexOf(",") + 1));
      };
      lecteur.onerror = () => reject(new Error("Lecture impossible."));
      lecteur.readAsDataURL(blob);
    });
    return {
      data,
      mime: blob.type || "image/webp",
      largeur: dims?.width ?? 0,
      hauteur: dims?.height ?? 0,
    };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Formulaire de projet */
/* ------------------------------------------------------------------ */

type Formulaire = {
  id: string | null;
  nom: string;
  titre: string;
  description: string;
  url: string;
  desktop: ImageProjet | null;
  mobile: ImageProjet | null;
  /** conversion d'une réalisation STATIQUE du site. */
  origine: "site" | null;
};

const FORMULAIRE_VIDE: Formulaire = {
  id: null,
  nom: "",
  titre: "",
  description: "",
  url: "",
  desktop: null,
  mobile: null,
  origine: null,
};

function FormulaireProjet({
  initial,
  onAnnuler,
  onEnregistre,
  toast,
  /* nouvelle création : ÉTAPE 1 = URL + SCRAPER, puis le
   * formulaire pré-rempli (ETAPE 2). */
  departScraper = false,
}: {
  initial: ProjetAdmin | null;
  onAnnuler: () => void;
  onEnregistre: (
    projet: ProjetAdmin,
    statut: "brouillon" | "publie",
  ) => Promise<void>;
  toast: TypeToast;
  departScraper?: boolean;
}) {
  const [f, setF] = useState<Formulaire>(() =>
    initial
      ? {
          id: initial.id,
          nom: initial.nom,
          titre: initial.categorie,
          description: initial.description,
          url: initial.url,
          desktop: initial.desktop,
          mobile: initial.mobile,
          origine: initial.origine ?? null,
        }
      : FORMULAIRE_VIDE,
  );
  const [enregistrement, setEnregistrement] = useState<"brouillon" | "publie" | null>(null);
  /* capture automatique des mockups depuis l'URL. */
  const [captureEnCours, setCaptureEnCours] = useState(false);

  /* ---- ÉTAPE 1 : URL + SCRAPER ---- */
  const [etape, setEtape] = useState<"url" | "formulaire">(
    initial || !departScraper ? "formulaire" : "url",
  );
  const [urlScraper, setUrlScraper] = useState("");
  const [scraping, setScraping] = useState(false);
  const [progressionScrape, setProgressionScrape] = useState(0);
  const [erreurScraper, setErreurScraper] = useState<string | null>(null);

  const maj = <K extends keyof Formulaire>(cle: K, valeur: Formulaire[K]) =>
    setF((ancien) => ({ ...ancien, [cle]: valeur }));

  /* SCRAPER : ouvre le site, lit ses informations (nom * site, titre selon ce qu'il présente, description) et capture les
   * aperçus ordinateur + mobile — le formulaire est ensuite PRÉ-REMPLI
   * (tout reste modifiable). Pendant le scraping : chargement
   * circulaire VERT 0 → 100 % avec le pourcentage au centre. */
  async function scraper() {
    const cible = urlScraper.trim();
    if (!cible) {
      toast({
        title: "URL requise",
        description: "Renseignez d'abord l'URL du site du projet.",
        variant: "destructive",
      });
      return;
    }
    setScraping(true);
    setErreurScraper(null);
    setProgressionScrape(0);
    const minuteur = window.setInterval(() => {
      setProgressionScrape((p) => (p < 95 ? p + Math.max(0.8, (95 - p) / 16) : 95));
    }, 120);
    try {
      const res = await fetch("/api/admin/projects/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: cible }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.error ?? "Scraping impossible.");
      setProgressionScrape(100);
      /* petit temps d'arrêt : l'anneau termine son tour */
      await new Promise((r) => setTimeout(r, 350));
      setF((ancien) => ({
        ...ancien,
        url: cible,
        nom: (data.nom as string) || ancien.nom,
        titre: (data.titre as string) || ancien.titre,
        description: (data.description as string) || ancien.description,
        desktop: (data.desktop as ImageProjet) ?? ancien.desktop,
        mobile: (data.mobile as ImageProjet) ?? ancien.mobile,
      }));
      setEtape("formulaire");
      toast({
        title: "Site scrapé",
        description:
          "Nom, titre, description et aperçus sont pré-remplis — tout reste modifiable avant l'enregistrement.",
      });
    } catch (e) {
      setProgressionScrape(100);
      setErreurScraper(
        e instanceof Error
          ? e.message
          : "Scraping impossible — vérifiez l'URL du site.",
      );
    } finally {
      window.clearInterval(minuteur);
      setScraping(false);
    }
  }

  /* CAPTURE AUTOMATIQUE : le site en ligne est ouvert et
   * capturé (ordinateur 1280 × 800 + mobile 390 × 844) — l'éditeur
   * n'a qu'à donner l'URL du projet. Retourne les captures (posées
   * dans le formulaire), ou null en cas d'échec. */
  async function capturer(
    url: string,
  ): Promise<{ desktop: ImageProjet; mobile: ImageProjet } | null> {
    const cible = url.trim();
    if (!cible) {
      toast({
        title: "URL requise",
        description: "Renseignez d'abord l'URL du site du projet.",
        variant: "destructive",
      });
      return null;
    }
    setCaptureEnCours(true);
    try {
      const res = await fetch("/api/admin/projects/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: cible }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "Capture impossible.");
      }
      const captures = {
        desktop: data.desktop as ImageProjet,
        mobile: data.mobile as ImageProjet,
      };
      setF((ancien) => ({ ...ancien, desktop: captures.desktop, mobile: captures.mobile }));
      toast({
        title: "Aperçus capturés",
        description: "Les captures ordinateur et mobile sont prêtes.",
      });
      return captures;
    } catch (e) {
      toast({
        title: "Capture impossible",
        description: e instanceof Error ? e.message : "Vérifiez l'URL du site.",
        variant: "destructive",
      });
      return null;
    } finally {
      setCaptureEnCours(false);
    }
  }

  async function enregistrer(statut: "brouillon" | "publie") {
    if (enregistrement) return;
    if (statut === "publie") {
      const manques: string[] = [];
      if (!f.nom.trim()) manques.push("le nom");
      if (!f.titre.trim()) manques.push("le titre");
      if (!f.description.trim()) manques.push("la description");
      if (!f.url.trim()) manques.push("l'URL du site");
      if (!f.desktop) manques.push("les aperçus (capturez ou scrapez le site)");
      if (manques.length) {
        toast({
          title: "Publication impossible",
          description: `Il manque : ${manques.join(", ")}.`,
          variant: "destructive",
        });
        return;
      }
    } else if (!f.nom.trim()) {
      toast({
        title: "Nom requis",
        description: "Donnez au moins un nom au brouillon.",
        variant: "destructive",
      });
      return;
    }
    setEnregistrement(statut);
    try {
      let desktop = f.desktop;
      let mobile = f.mobile;
      if (!desktop && f.url.trim()) {
        const captures = await capturer(f.url);
        if (captures) {
          desktop = captures.desktop;
          mobile = captures.mobile;
        } else if (statut === "publie") {
          setEnregistrement(null);
          return;
        }
      }
      await onEnregistre(
        {
          id: f.id ?? "",
          nom: f.nom.trim(),
          categorie: f.titre.trim(),
          description: f.description.trim(),
          cta: "Voir Le Site",
          url: f.url.trim(),
          statut,
          desktop,
          mobile,
          /* une réalisation du site modifiée reste reliée à
           * son original (même identifiant) : la version administrée
           * la REMPLACE sur le site, sa suppression est définitive. */
          origine: f.origine,
          traductions: null,
          createdAt: "",
          updatedAt: "",
        },
        statut,
      );
    } finally {
      setEnregistrement(null);
    }
  }

  /* ------------------ ÉTAPE 1 : URL + SCRAPER ------------------ */
  if (etape === "url") {
    return (
      <Carte className="p-5 sm:p-7">
        <TitreSection note="première étape — récupération automatique">
          Ajouter un projet
        </TitreSection>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#c8c8c8]">
          Collez l&apos;adresse en ligne du site du projet puis cliquez sur{" "}
          <strong className="text-white">Scraper</strong> : le système ouvre le site, lit ses
          informations (nom du site, titre selon ce qu&apos;il présente, description) et en
          extrait les aperçus ordinateur et mobile. Le formulaire s&apos;ouvre ensuite,{" "}
          <strong className="text-white">pré-rempli</strong> — tout reste modifiable.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <input
            className={`${styleInput} min-w-[240px] flex-1`}
            value={urlScraper}
            onChange={(e) => setUrlScraper(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !scraping && void scraper()}
            placeholder="https://exemple.vercel.app"
            inputMode="url"
            aria-label="URL du site du projet"
            disabled={scraping}
          />
          <BoutonAction
            variant="principal"
            onClick={() => void scraper()}
            disabled={scraping}
            className="shrink-0"
          >
            {scraping ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            {scraping ? "Scraping…" : "Scraper"}
          </BoutonAction>
        </div>

        {/* Chargement circulaire VERT 0 → 100 %, pourcentage au centre */}
        {scraping ? (
          <div className="mt-10 flex flex-col items-center gap-4">
            <AnneauProgression pourcentage={progressionScrape} taille={112} />
            <p className="text-sm text-[#c8c8c8]">
              Scraping du site en cours — lecture des informations et capture des aperçus…
            </p>
          </div>
        ) : null}

        {erreurScraper ? (
          <div className="mt-5 rounded-xl border border-[#ea384c]/30 bg-[#ea384c]/10 px-4 py-3">
            <p className="text-sm text-[#ffdede]">{erreurScraper}</p>
            <button
              type="button"
              onClick={() => {
                setF((ancien) => ({ ...ancien, url: ancien.url || urlScraper.trim() }));
                setEtape("formulaire");
              }}
              className="mt-2 text-xs text-[#c8c8c8] underline underline-offset-4 transition-colors hover:text-white"
            >
              Continuer sans scraping (formulaire manuel) →
            </button>
          </div>
        ) : null}

        {!scraping && !erreurScraper ? (
          <button
            type="button"
            onClick={() => {
              setF((ancien) => ({ ...ancien, url: ancien.url || urlScraper.trim() }));
              setEtape("formulaire");
            }}
            className="mt-6 text-xs text-[#c8c8c8] underline underline-offset-4 transition-colors hover:text-white"
          >
            Remplir le formulaire manuellement (sans scraping) →
          </button>
        ) : null}

        <div className="mt-8 flex justify-end border-t border-[#e4e4e4]/10 pt-5">
          <BoutonAction onClick={onAnnuler} disabled={scraping}>
            Annuler
          </BoutonAction>
        </div>
      </Carte>
    );
  }

  /* ------------------ ÉTAPE 2 : formulaire pré-rempli ------------------ */
  return (
    <Carte className="p-5 sm:p-7">
      <TitreSection note={f.id ? `identifiant : ${f.id}` : "nouveau projet"}>
        {f.id ? "Modifier le projet" : "Nouveau projet"}
      </TitreSection>

      <div className="grid gap-4 lg:grid-cols-2">
        <Champ label="Nom du projet" indicatif="obligatoire pour publier">
          <input
            className={styleInput}
            value={f.nom}
            onChange={(e) => maj("nom", e.target.value)}
            placeholder="Ex. MAISON KÔDA"
          />
        </Champ>
        {/* l'ancien champ « Catégorie » s'appelle
            « TITRE » : ce n'est pas une catégorie, c'est un titre
            (demande de l'éditeur). */}
        <Champ label="Titre" indicatif="sous le nom du projet (ex. Site web immobilier)">
          <input
            className={styleInput}
            value={f.titre}
            onChange={(e) => maj("titre", e.target.value)}
            placeholder="Ex. Site web professionnel pour coach"
          />
        </Champ>
      </div>

      <div className="mt-4">
        <Champ label="Description" indicatif="telle qu'elle apparaîtra sur le site">
          <textarea
            className={`${styleInput} min-h-[110px] resize-y`}
            value={f.description}
            onChange={(e) => maj("description", e.target.value)}
            placeholder="Une phrase claire qui présente le projet et sa valeur."
          />
        </Champ>
      </div>

      <div className="mt-4">
        {/* URL SEULE : les mockups ordinateur et mobile
            sont EXTRAILS AUTOMATIQUEMENT du site en ligne (capture)
            — plus aucun téléversement d'image. */}
        <Champ label="URL du site en ligne" indicatif="obligatoire pour publier — les aperçus en sont extraits automatiquement">
          <div className="flex flex-wrap items-center gap-3">
            <input
              className={`${styleInput} flex-1`}
              value={f.url}
              onChange={(e) => maj("url", e.target.value)}
              placeholder="https://exemple.vercel.app"
              inputMode="url"
            />
            <BoutonAction
              onClick={() => void capturer(f.url)}
              disabled={captureEnCours}
              className="shrink-0"
            >
              {captureEnCours ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Camera className="h-4 w-4" aria-hidden="true" />
              )}
              {captureEnCours ? "Capture…" : "Capturer les aperçus"}
            </BoutonAction>
          </div>
        </Champ>
      </div>

      {/* APERÇUS : même HAUTEUR pour l'ordinateur et le
          mobile, CÔTE À CÔTE, CENTRÉS (demande de l'éditeur : «
          l'aperçu desktop est trop petit — augmente sa taille pour
          s'aligner avec l'aperçu mobile, et que ces deux aperçus
          soient côte à côte, centrés, et non éparpillés »). */}
      <div className="mt-6 flex flex-wrap items-start justify-center gap-8">
        {(
          [
            ["Aperçu ordinateur", f.desktop, 416, 260],
            ["Aperçu mobile", f.mobile, 120, 260],
          ] as const
        ).map(([libelle, image, w, h]) => (
          <div key={libelle} className="flex flex-col items-center">
            <p className="mb-1.5 text-xs font-medium text-white">{libelle}</p>
            <div
              className="flex items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#e4e4e4]/30 bg-[#1c1c1c]"
              style={{ height: `${h}px`, width: `${w}px`, maxWidth: "100%" }}
            >
              {image ? (
                <img
                  src={apercuDataUri(image)}
                  alt=""
                  width={image.largeur}
                  height={image.hauteur}
                  /* VOLET 81 — PERFORMANCE : chargement AU DÉFILEMENT,
                     décodage asynchrone. */
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex flex-col items-center gap-2 px-4 text-center text-[#c8c8c8]/70">
                  <ImageIcon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-[11px] leading-snug">
                    {f.url.trim()
                      ? "Extrait automatiquement depuis l'URL"
                      : "Renseignez l'URL du site"}
                  </span>
                </span>
              )}
            </div>
            {image ? (
              <p className="mt-1.5 text-xs text-[#86efac]">
                {image.largeur || "?"} × {image.hauteur || "?"} px ·{" "}
                {(image.data.length / 1024).toFixed(0)} Ko
              </p>
            ) : null}
          </div>
        ))}
      </div>

      {/* ---- Actions ---- */}
      <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-[#e4e4e4]/10 pt-5">
        <BoutonAction onClick={() => enregistrer("brouillon")} disabled={enregistrement !== null || captureEnCours}>
          {enregistrement === "brouillon" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          Enregistrer comme brouillon
        </BoutonAction>
        <BoutonAction variant="principal" onClick={() => enregistrer("publie")} disabled={enregistrement !== null || captureEnCours}>
          {enregistrement === "publie" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
          Enregistrer et publier
        </BoutonAction>
        <BoutonAction onClick={onAnnuler} disabled={enregistrement !== null || captureEnCours}>
          Annuler
        </BoutonAction>
        <p className="text-xs text-[#c8c8c8]/80">
          Le brouillon reste privé ; la publication l&apos;ajoute aussitôt au site public.
        </p>
      </div>
    </Carte>
  );
}

/* ------------------------------------------------------------------
 * FILTRE DES PROJETS EN DROPDOWN : les deux boutons « X projets
 * publiés » / « Y brouillons » deviennent UN SEUL bouton dropdown
 * (demande de l'éditeur : « je veux que tu transformes les deux
 * boutons comme un filtre réel, un bouton sous forme de dropdown ;
 * quand on clique on sélectionne : tous les projets, projet
 * publié, brouillon — c'est sur ce qu'on sélectionne que le filtre
 * sera fait »). Le panneau s'ouvre VERS LE BAS, aligné à GAUCHE du
 * bouton : il reste dans l'espace du back-office, sans déborder.
 * ------------------------------------------------------------------ */
function MenuFiltreProjets({
  filtre,
  changer,
  nbTous,
  nbPublies,
  nbBrouillons,
}: {
  filtre: "tous" | "publie" | "brouillon";
  changer: (f: "tous" | "publie" | "brouillon") => void;
  nbTous: number;
  nbPublies: number;
  nbBrouillons: number;
}) {
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  const options: { cle: "tous" | "publie" | "brouillon"; libelle: string; compte: number }[] = [
    { cle: "tous", libelle: "Tous les projets", compte: nbTous },
    { cle: "publie", libelle: "Projets publiés", compte: nbPublies },
    { cle: "brouillon", libelle: "Brouillons", compte: nbBrouillons },
  ];
  const actif = options.find((o) => o.cle === filtre) ?? options[0];
  return (
    <div className="relative shrink-0" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-label="Filtrer les projets par statut"
        className="inline-flex min-h-[32px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-3.5 py-1 text-xs text-[#c8c8c8] transition-colors hover:border-[#e4e4e4]/60 hover:text-white"
      >
        {actif.libelle}
        <span className="text-[#c8c8c8]/60">({actif.compte})</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${ouvert ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {ouvert ? (
        <div
          role="menu"
          className="scroll-slim absolute left-0 z-50 mt-2 w-64 rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
        >
          {options.map((o) => (
            <button
              key={o.cle}
              type="button"
              role="menuitemradio"
              aria-checked={filtre === o.cle}
              onClick={() => {
                changer(o.cle);
                setOuvert(false);
              }}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[#e4e4e4]/8 ${
                filtre === o.cle ? "bg-[#e4e4e4]/8" : ""
              }`}
            >
              <span className={`min-w-0 flex-1 ${filtre === o.cle ? "font-medium text-white" : "text-[#c8c8c8]"}`}>
                {o.libelle}
              </span>
              <span className="shrink-0 text-[11px] text-[#c8c8c8]/60">{o.compte}</span>
              {filtre === o.cle ? (
                <Check className="h-4 w-4 shrink-0 text-[#e4e4e4]" aria-hidden="true" />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section complète (liste + formulaire) */
/* ------------------------------------------------------------------ */

export function GestionPortfolio({
  stockageConfigure,
  toast,
  sessionExpiree,
  /* remontée de CHANGEMENT au tableau de
   * bord : après CHAQUE action (publication, dépublication,
   * suppression, enregistrement), le COMPTEUR de l'option « Portfolio
   * du site » de la navigation se met à jour IMMÉDIATEMENT (retour de
   * l'éditeur : « quand on publie ou qu'on supprime, le chiffre doit
   * se mettre à jour — il doit correspondre au nombre réel de
   * projets de l'espace »).
   * MESURE du 28/11 : une RELECTURE immédiate du stockage GitHub
   * après une écriture peut être PÉRIMÉE (lecture-après-écriture non
   * garantie — jusqu'à ~4 s mesurées) : le compteur restait figé
   * puis sautait tard. Les actions mettent donc à jour la liste ET le
   * compteur D'APRÈS LA RÉPONSE du serveur (le projet complet
   * enregistré — la source la plus fraîche possible), et le
   * rechargement naturel (montage, « Actualiser », nouvelle entrée
   * dans la rubrique) réconcilie ensuite avec le stockage. */
  onProjetsChangent,
  onMajProjet,
  onSupprimeProjet,
}: {
  stockageConfigure: boolean;
  toast: TypeToast;
  /* remontée du 401 (session expirée) vers
   * l'écran de connexion de l'espace admin, avec un message clair —
   * plus JAMAIS de toast rouge « Non autorisé » (retour de
   * l'éditeur). */
  sessionExpiree: () => void;
  onProjetsChangent?: () => void;
  onMajProjet?: (projet: ProjetAdmin) => void;
  onSupprimeProjet?: (id: string, site?: boolean) => void;
}) {
  const [projets, setProjets] = useState<ProjetAdmin[]>([]);
  /* identifiants des réalisations STATIQUES du site
   * supprimées DÉFINITIVEMENT (elles ne s'affichent plus ici). */
  const [siteSupprimes, setSiteSupprimes] = useState<string[]>([]);
  const [chargement, setChargement] = useState(true);
  /* l'action en cours porte le N° du projet
   * ET le NOM de l'action : SEUL le bouton cliqué affiche son
   * chargement ; les autres boutons du projet restent immobiles
   * (simplement inactifs le temps de l'action). */
  const [actionRapide, setActionRapide] = useState<{
    id: string;
    action: "publier" | "depublier" | "supprimer";
  } | null>(null);
  const [enCreation, setEnCreation] = useState(false);
  const [enEdition, setEnEdition] = useState<ProjetAdmin | null>(null);
  /* Conversion (édition) d'une réalisation du site : chargement des
   * captures de l'original avant d'ouvrir le formulaire. */
  const [conversionEnCours, setConversionEnCours] = useState<string | null>(null);
  /* modale de confirmation PERSONNALISÉE pour la
   * suppression d'un projet (plus de window.confirm).
   * la DÉPUBLICATION (admin ET réalisations du site)
   * demande AUSSI une confirmation, avec alerte sur les risques. */
  const [suppression, setSuppression] = useState<ProjetAdmin | null>(null);
  const [suppressionSite, setSuppressionSite] = useState<ProjetStatique | null>(null);
  const [depublication, setDepublication] = useState<ProjetAdmin | null>(null);

  /* ------------------ VOLET 59 — LE VISUEL DU HERO : LES IMAGES
   * DU HERO (demande de l'éditeur : « entre le bouton ajouter un
   * projet et le bouton actualiser, je veux qu'il y ait un bouton
   * synthèse […] c'est dans ce modal qu'on pourra configurer mon
   * image qui est dans le hero du site, l'image version mobile et
   * l'image version desktop »). Les images ACTUELLES
   * (personnalisées ou d'origine) s'affichent à leur place à
   * l'ouverture ; chacune s'ouvre en APERÇU plein écran (comme les
   * documents commerciaux), le survol propose « Changer l'image »
   * (ou « Ajouter une image » si vide) ; l'enregistrement met à
   * jour le hero du site AUTOMATIQUEMENT (sondage temps réel, comme
   * les mockups épinglés).
   * VOLET 64 — LE SENS DES DEUX VERSIONS EST CORRIGÉ (demande de
   * l'éditeur : « la version mobile, c'est l'image en format
   * vertical ; la version desktop, c'est l'image en format
   * horizontal — les colonnes étaient inversées ») : l'emplacement
   * « Version mobile » affiche le PORTRAIT VERTICAL dans un cadre
   * vertical, l'emplacement « Version ordinateur » la PHOTO
   * HORIZONTALE dans un cadre horizontal. VOLET 64 AUSSI : l'image
   * de chaque emplacement est ENTIÈREMENT VISIBLE (object-contain —
   * plus de rognage, aucune barre de défilement) et un bouton
   * « Restaurer l'image par défaut » vit entre « Annuler » et
   * « Enregistrer » (les images actuelles sont PERSISTÉES comme
   * référence à la première ouverture ; le bouton les restaure
   * d'un clic, après n'importe combien d'enregistrements).
   * VOLET 66 — LE NOMMAGE DE L'ÉDITEUR EST UN NOMMAGE de FORMATS,
   * pas d'écrans (demande : « pourquoi sur mobile tu as mis la
   * version verticale desktop de l'image dans le héro au lieu de
   * la version horizontale desktop ? pour que chaque format de
   * l'image du héro soit comme c'était ») : la « version mobile »
   * (l'image VERTICALE) vit dans la COLONNE portrait du hero —
   * les grands écrans — et la « version ordinateur » (l'image
   * HORIZONTALE) dans la BANDE du hero — téléphones et tablettes —
   * comme depuis l'origine. Les libellés des emplacements suivent
   * les DÉFINITIONS de l'éditeur (« l'image en format vertical » /
   * « l'image en format horizontal »), sans prétendre aux écrans. */
  const [syntheseOuverte, setSyntheseOuverte] = useState(false);
  const [syntheseChargement, setSyntheseChargement] = useState(true);
  /* VOLET 66 — le NOMMAGE de l'éditeur : « Version mobile » = le
   * portrait VERTICAL, « Version ordinateur » = la photo HORIZONTALE
   * (défauts d'origine) ; le hero place chaque format à sa place
   * historique — colonne bureau pour la verticale, bande mobile
   * pour l'horizontale (voir Hero.tsx).
   * VOLET 69 — LE SENS EST REMIS DROIT (demande de l'éditeur) :
   * c'est sur ORDINATEUR que le site affiche le portrait VERTICAL,
   * et sur MOBILE la photo HORIZONTALE — la modale suit enfin le
   * VRAI écran de chaque image : « Version mobile » (1re colonne)
   * porte la photo HORIZONTALE (variable syntheseDesktop, clé de
   * stockage historique « desktop »), « Version ordinateur » (2e
   * colonne) le portrait VERTICAL (variable syntheseMobile, clé
   * historique « mobile »). Les VARIABLES, la clé de stockage, la
   * dimension recommandée et le cadre gardent leur logique — seul
   * l'affichage change de colonne. */
  const [syntheseDesktop, setSyntheseDesktop] = useState<SlotImageHero>({
    url: ASSETS.portraitLong,
    personnalisee: false,
  });
  const [syntheseMobile, setSyntheseMobile] = useState<SlotImageHero>({
    url: ASSETS.portrait,
    personnalisee: false,
  });
  const [syntheseEnregistrement, setSyntheseEnregistrement] = useState(false);
  /* VOLET 64 — LA RESTAURATION DES IMAGES PAR DÉFAUT : état du
   * bouton (restauration en cours) et présence d'une référence
   * persistée. */
  const [syntheseRestauration, setSyntheseRestauration] = useState(false);
  const [defautExistant, setDefautExistant] = useState(false);
  /* VOLET 67 — LES DIMENSIONS DES IMAGES PAR DÉFAUT, mesurées à
   * l'ouverture de la modale sur les images de RÉFÉRENCE (les images
   * par défaut actuelles : la référence persistée, sinon les images
   * actuelles, sinon les images d'origine) : les cadres des
   * emplacements prennent EXACTEMENT leur ratio (plus AUCUN espace à
   * gauche ni à droite), la dimension recommandée s'affiche sous
   * chaque emplacement, et le téléversement vérifie que l'image
   * choisie respecte le format — environ, à ±10 % près (demande de
   * l'éditeur : « Les placeholders doivent être exactement au
   * format des dimensions des photos, des images par défaut
   * actuelles. Et toute image qui sera ajoutée doit respecter ces
   * dimensions, ce format, ces dimensions obligatoirement. Au
   * moins, ça doit respecter ça environ, même si c'est pas exact »). */
  const [dimsDefautHero, setDimsDefautHero] = useState<{
    mobile: { w: number; h: number } | null;
    desktop: { w: number; h: number } | null;
  }>({ mobile: null, desktop: null });
  /* l'APERÇU PLEIN ÉCRAN d'une image du hero (data URL ou chemin
   * d'origine) — comme l'aperçu des documents commerciaux. */
  const [apercuImageHero, setApercuImageHero] = useState<{ titre: string; url: string } | null>(null);

  /** OUVRE LA MODALE DU VISUEL DU HERO — les images ACTUELLES se
   * chargent à leur place (la version personnalisée enregistrée,
   * sinon l'image d'origine du site) ; VOLET 64 : la PREMIÈRE
   * ouverture PERSISTE ces images actuelles comme référence « par
   * défaut » (demande de l'éditeur : « l'image actuelle sera
   * définie par défaut ») — le bouton « Restaurer l'image par
   * défaut » les ramènera d'un clic, quels que soient les
   * enregistrements suivants. */
  async function ouvrirSynthese() {
    setSyntheseOuverte(true);
    setSyntheseChargement(true);
    try {
      const res = await fetch("/api/admin/hero-images", { cache: "no-store" });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        images?: { desktop?: string | null; mobile?: string | null } | null;
        defaut?: { desktop?: string | null; mobile?: string | null } | null;
      } | null;
      const images = data?.images ?? null;
      setSyntheseDesktop({
        url: images?.desktop || ASSETS.portraitLong,
        personnalisee: Boolean(images?.desktop),
      });
      setSyntheseMobile({
        url: images?.mobile || ASSETS.portrait,
        personnalisee: Boolean(images?.mobile),
      });
      /* VOLET 64 — aucune référence par défaut persistée : les
       * images ACTUELLES deviennent la référence (une seule fois —
       * les ouvertures suivantes la conservent telle quelle). */
      if (data && !data.defaut) {
        setDefautExistant(false);
        void fetch("/api/admin/hero-images", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "definir-defaut",
            desktop: images?.desktop ?? null,
            mobile: images?.mobile ?? null,
          }),
        })
          .then(() => setDefautExistant(true))
          .catch(() => {
            /* silencieux : la restauration retombera sur les
             * images actuelles côté serveur. */
          });
      } else {
        setDefautExistant(Boolean(data?.defaut));
      }
      /* VOLET 67 — MESURE DES IMAGES DE RÉFÉRENCE (les images par
       * défaut actuelles) : les cadres des emplacements prennent
       * EXACTEMENT leur ratio et la dimension recommandée s'affiche
       * dessous. La mesure se fait PENDANT le chargement (le voile
       * ne se lève qu'après) : les emplacements apparaissent déjà
       * calés, sans espace à gauche ni à droite.
       * SENS DE LA RÉFÉRENCE : quand une référence par défaut est
       * PERSISTÉE (hero-images-defaut.json), un emplacement à null
       * dans la référence signifie DÉFAUT D'USINE (c'est ce que
       * « Restaurer » ramène — pas l'image personnalisée actuelle) ;
       * quand aucune référence n'existe encore, les images ACTUELLES
       * deviennent la référence (la première ouverture les persiste
       * — volet 64). */
      const reference = {
        mobile: (data?.defaut ? data.defaut.mobile : images?.mobile) || ASSETS.portrait,
        desktop: (data?.defaut ? data.defaut.desktop : images?.desktop) || ASSETS.portraitLong,
      };
      const [mesureMobile, mesureDesktop] = await Promise.all([
        mesurerImage(reference.mobile),
        mesurerImage(reference.desktop),
      ]);
      setDimsDefautHero({ mobile: mesureMobile, desktop: mesureDesktop });
    } catch {
      /* silencieux : les images d'origine prennent la place. */
    } finally {
      setSyntheseChargement(false);
    }
  }

  /** VOLET 64 — RESTAURE LES IMAGES PAR DÉFAUT : un clic écrit la
   * référence persistée dans le réglage du hero (le site suit en
   * temps réel) et met à jour les emplacements de la modale. */
  async function restaurerDefautSynthese() {
    if (syntheseRestauration || syntheseEnregistrement) return;
    setSyntheseRestauration(true);
    try {
      const res = await fetch("/api/admin/hero-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restaurer-defaut" }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        images?: { desktop?: string | null; mobile?: string | null } | null;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Restauration impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      const images = data.images ?? null;
      setSyntheseDesktop({
        url: images?.desktop || ASSETS.portraitLong,
        personnalisee: Boolean(images?.desktop),
      });
      setSyntheseMobile({
        url: images?.mobile || ASSETS.portrait,
        personnalisee: Boolean(images?.mobile),
      });
      setDefautExistant(true);
      toast({
        title: "Images par défaut restaurées",
        description: "Le hero du site suit automatiquement — sans rechargement.",
      });
    } catch {
      toast({
        title: "Restauration indisponible",
        description: "Le serveur n'a pas répondu.",
        variant: "destructive",
      });
    } finally {
      setSyntheseRestauration(false);
    }
  }

  /** L'IMAGE CHOISIE pour un emplacement — compressée par le
   * navigateur, affichée aussitôt dans l'emplacement (l'aperçu du
   * hero suivra après l'enregistrement). */
  async function changerImageHero(
    cle: "desktop" | "mobile",
    fichier: File | undefined,
  ) {
    if (!fichier) return;
    /* VOLET 67 — LE FORMAT AVANT TOUT (demande de l'éditeur : « toute
     * image qui sera ajoutée doit respecter ces dimensions, ce
     * format, ces dimensions obligatoirement. Au moins, ça doit
     * respecter ça environ, même si c'est pas exact ») : le ratio du
     * fichier choisi doit rester À PROXIMITÉ (±10 %) du ratio de
     * l'emplacement — celui des images par défaut actuelles. Une
     * image trop éloignée est REFUSÉE, la dimension recommandée est
     * rappelée dans le message. */
    const dimsChoisies = await dimsFichier(fichier);
    const reference = cle === "mobile" ? dimsDefautHero.mobile : dimsDefautHero.desktop;
    const dimsRecommandees =
      reference ?? (cle === "mobile" ? DIMS_HERO_ORIGINE.mobile : DIMS_HERO_ORIGINE.desktop);
    const ratioCible = dimsRecommandees.w / dimsRecommandees.h;
    if (dimsChoisies) {
      const ratioChoisi = dimsChoisies.w / dimsChoisies.h;
      if (Math.abs(ratioChoisi - ratioCible) / ratioCible > 0.1) {
        toast({
          title: "Format non respecté",
          description: `Cette image fait ${dimsChoisies.w} × ${dimsChoisies.h} px : son format est trop éloigné de celui de l'emplacement. Dimension recommandée : ${dimsRecommandees.w} × ${dimsRecommandees.h} px (${cle === "mobile" ? "format vertical" : "format horizontal"}) — choisissez une image au format proche.`,
          variant: "destructive",
        });
        return;
      }
    }
    const url = await compresserImageHero(fichier);
    if (!url) {
      toast({
        title: "Image illisible",
        description: "Choisissez un fichier image (JPEG, PNG ou WebP).",
        variant: "destructive",
      });
      return;
    }
    const maj = { url, personnalisee: true };
    if (cle === "desktop") setSyntheseDesktop(maj);
    else setSyntheseMobile(maj);
  }

  /** L'ENREGISTREMENT DE LA SYNTHÈSE : les images personnalisées
   * s'écrivent dans le stockage (un emplacement sans image
   * personnalisée rend l'image d'ORIGINE au hero) — le hero du site
   * suit AUTOMATIQUEMENT, sans rechargement. */
  async function enregistrerSynthese() {
    if (syntheseEnregistrement) return;
    setSyntheseEnregistrement(true);
    try {
      const res = await fetch("/api/admin/hero-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "enregistrer",
          desktop: syntheseDesktop.personnalisee ? syntheseDesktop.url : null,
          mobile: syntheseMobile.personnalisee ? syntheseMobile.url : null,
        }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Enregistrement impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Visuel du hero enregistré",
        description: "Le hero du site suit automatiquement — sans rechargement.",
      });
      setSyntheseOuverte(false);
    } catch {
      toast({
        title: "Enregistrement indisponible",
        description: "Le serveur n'a pas répondu.",
        variant: "destructive",
      });
    } finally {
      setSyntheseEnregistrement(false);
    }
  }
  const [depublicationSite, setDepublicationSite] = useState<ProjetStatique | null>(null);
  /* L'ÉPINGLAGE DANS LE HERO (volet 56 — LE MODÈLE INDÉPENDANT PAR
   * APPAREIL) : le réglage des DEUX mockups de l'accueil, chaque
   * appareil portant l'identifiant de SON projet — ou null (mockup
   * VIDE : le hero y affiche l'écran par défaut). null (l'objet)
   * signifie qu'AUCUN réglage n'existe : l'origine AFRIBAYIT
   * présente le même projet sur les deux appareils. */
  const [heroReglage, setHeroReglage] = useState<{ desktop: string | null; mobile: string | null } | null>(null);
  const [epinglage, setEpinglage] = useState<ProjetAdmin | ProjetStatique | null>(null);
  const [epinglageBureau, setEpinglageBureau] = useState(true);
  const [epinglageMobile, setEpinglageMobile] = useState(true);
  const [epinglageEnCours, setEpinglageEnCours] = useState(false);
  const router = useRouter();
  /* FILTRE DES PROJETS (dropdown « Tous les projets » / « Projets
   * publiés » / « Brouillons ») : ce qu'on sélectionne dans le
   * menu est ce que la liste affiche. */
  const [filtreStatut, setFiltreStatut] = useState<"tous" | "publie" | "brouillon">("tous");

  const charger = useCallback(async () => {
    setChargement(true);
    try {
      /* VOLET 82 — LA LISTE LÉGÈRE : sans les octets des images
       * (?leger=1) — quelques Ko au lieu des mégaoctets, l'espace
       * s'affiche VITE ; chaque vignette et chaque édition se
       * chargent ensuite à la demande. */
      const res = await fetch("/api/admin/projects?leger=1", { cache: "no-store" });
      /* session expirée : écran de connexion + message clair — plus de
       * toast rouge « Portfolio — Non autorisé ». */
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        setProjets((data.projets ?? []) as ProjetAdmin[]);
        setSiteSupprimes(Array.isArray(data.siteSupprimes) ? (data.siteSupprimes as string[]) : []);
        /* le réglage des mockups épinglés du hero (null = origine
         * AFRIBAYIT ; un champ null = mockup vide — écran par
         * défaut). */
        setHeroReglage(
          data.hero && "desktop" in data.hero && "mobile" in data.hero
            ? (data.hero as { desktop: string | null; mobile: string | null })
            : null,
        );
        /* le compteur du tableau de bord suit TOUJOURS
         * la liste réelle : chaque chargement (entrée dans l'espace,
         * actualisation, action) resynchronise l'option « Portfolio * site ». */
        onProjetsChangent?.();
      } else if (data?.error) {
        toast({ title: "Portfolio", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Portfolio", description: "Liste indisponible — réessayez.", variant: "destructive" });
    } finally {
      setChargement(false);
    }
  }, [toast, sessionExpiree, onProjetsChangent]);

  useEffect(() => {
    charger();
  }, [charger]);

  /** Le projet est-il ÉPINGLÉ dans le hero (ordinateur OU
   * smartphone) ? Sans réglage, c'est le projet d'origine
   * (AFRIBAYIT) qui porte l'étoile. */
  const epingleDansHero = useCallback(
    (id: string) => (heroReglage ? heroReglage.desktop === id || heroReglage.mobile === id : id === "afribayit"),
    [heroReglage],
  );

  /* Le projet en cours d'épinglage est-il DÉJÀ épinglé (ordinateur
   * OU smartphone) ? — le bouton de la modale devient « Sauvegarder »
   * au lieu de « Épingler dans le hero » (demande de l'éditeur : le
   * premier épinglage épingle, les changements suivants
   * s'enregistrent). */
  const epinglageDejaEpingle = epinglage
    ? heroReglage
      ? heroReglage.desktop === epinglage.id || heroReglage.mobile === epinglage.id
      : epinglage.id === "afribayit"
    : false;

  /** Ouvre la modale d'épinglage : les coches reflètent L'ÉTAT
   * RÉEL du réglage pour CE projet (volet 56 : la désélection est
   * PERSISTANTE — rouvrir la modale d'un projet décoché montre
   * l'appareil DÉCOCHÉ, plus jamais le retour à l'état initial).
   * Sans réglage enregistré, l'origine (AFRIBAYIT) est l'état
   * affiché : seul le modal D'AFRIBAYIT part coché sur les deux. */
  function ouvrirEpinglage(projet: ProjetAdmin | ProjetStatique) {
    const id = projet.id;
    const etatActuel = heroReglage ?? { desktop: "afribayit", mobile: "afribayit" };
    setEpinglageBureau(etatActuel.desktop === id);
    setEpinglageMobile(etatActuel.mobile === id);
    setEpinglage(projet);
  }

  /** CONFIRME L'ÉPINGLAGE — L'ÉTAT COMPLET des deux appareils part au
   * stockage (portfolio-site/hero.json, volet 56) : l'appareil COCHÉ
   * épingle CE projet (quitte ou remplace ce qui s'y trouvait) ;
   * l'appareil DÉCOCHÉ qui portait CE projet devient VIDE (null) — le
   * hero y affiche l'ÉCRAN PAR DÉFAUT ; un appareil décoché qui
   * portait un AUTRE projet reste INTACT. La désélection est donc
   * RÉELLE, PERSISTANTE — et le hero du site public suit en temps
   * réel (sondage léger automatique). */
  async function confirmerEpinglage() {
    if (!epinglage || epinglageEnCours) return;
    const id = epinglage.id;
    /* le projet est-il DÉJÀ épinglé (ordinateur ou smartphone) ?
     * Sans réglage, l'origine (AFRIBAYIT) est l'état affiché. */
    const etatActuel = heroReglage ?? { desktop: "afribayit", mobile: "afribayit" };
    const dejaEpingle = etatActuel.desktop === id || etatActuel.mobile === id;
    /* un projet JAMAIS épinglé doit choisir au moins un appareil ;
     * un projet déjà épinglé peut tout décocher (il quitte le hero,
     * les mockups deviennent vides — écran par défaut). */
    if (!epinglageBureau && !epinglageMobile && !dejaEpingle) {
      toast({ title: "Choisissez au moins un appareil", description: "Ordinateur, smartphone — ou les deux.", variant: "destructive" });
      return;
    }
    setEpinglageEnCours(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "hero",
          id,
          bureau: epinglageBureau,
          mobile: epinglageMobile,
        }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast({ title: "Épinglage impossible", description: data?.error ?? "Réessayez.", variant: "destructive" });
        return;
      }
      setHeroReglage(data.hero as { desktop: string | null; mobile: string | null });
      const nomProjet = "nom" in epinglage ? epinglage.nom : epinglage.name;
      if (!epinglageBureau && !epinglageMobile) {
        toast({
          title: "Projet retiré du hero",
          description: `« ${nomProjet} » quitte les mockups de l'accueil — les appareils sans projet affichent l'écran par défaut, le site suit automatiquement.`,
        });
      } else if (epinglageBureau && epinglageMobile) {
        toast({
          title: "Mockups du hero mis à jour",
          description: `« ${nomProjet} » apparaît désormais dans le hero de l'accueil — le site suit automatiquement.`,
        });
      } else {
        /* UN SEUL appareil (volet 56) : le message dit ce que devient
         * VRAIMENT l'autre appareil — L'ÉTAT SERVI (data.hero), jamais
         * une supposition : un AUTRE projet peut y rester épinglé
         * (« un projet sur le desktop, un autre sur le mobile »),
         * ou il est VIDE (null : écran par défaut). */
        const appareil = epinglageBureau ? "l'ordinateur" : "le smartphone";
        const autreId =
          (data.hero as { desktop?: string | null; mobile?: string | null } | undefined)?.[
            epinglageBureau ? "mobile" : "desktop"
          ] ?? null;
        const autreNom =
          projets.find((p) => p.id === autreId)?.nom ??
          (PROJETS_SITE as readonly unknown[] as readonly ProjetStatique[]).find((p) => p.id === autreId)
            ?.name ??
          null;
        toast({
          title: "Mockup mis à jour",
          description: `« ${nomProjet} » est épinglé sur ${appareil} — ${
            autreId
              ? `l'autre appareil continue de présenter « ${autreNom ?? "son projet"} »`
              : "l'autre appareil affiche l'écran par défaut"
          }, le site suit automatiquement.`,
        });
      }
      setEpinglage(null);
    } catch {
      toast({ title: "Épinglage indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setEpinglageEnCours(false);
    }
  }

  /* application locale d'une MUTATION RÉUSSIE, à
   * partir de la RÉPONSE du serveur (le projet complet enregistré) :
   * la liste de l'espace ET le compteur du tableau de bord se
   * mettent à jour AU MÊME INSTANT, sans attendre une relecture * stockage (qui peut être périmée juste après l'écriture). */
  const appliquerProjet = useCallback(
    (projet: ProjetAdmin | null | undefined) => {
      if (!projet?.id) return;
      setProjets((anciens) =>
        [projet, ...anciens.filter((p) => p.id !== projet.id)].sort((a, b) =>
          (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""),
        ),
      );
      onMajProjet?.(projet);
    },
    [onMajProjet],
  );

  const appliquerSuppression = useCallback(
    (id: string, site?: boolean) => {
      setProjets((anciens) => anciens.filter((p) => p.id !== id));
      if (site) {
        setSiteSupprimes((anciens) => (anciens.includes(id) ? anciens : [...anciens, id]));
      }
      onSupprimeProjet?.(id, site);
    },
    [onSupprimeProjet],
  );

  async function enregistrer(projet: ProjetAdmin, statut: "brouillon" | "publie") {
    const corps = {
      projet: {
        id: projet.id || undefined,
        nom: projet.nom,
        categorie: projet.categorie,
        description: projet.description,
        cta: projet.cta,
        url: projet.url,
        desktop: projet.desktop,
        mobile: projet.mobile,
        traductions: projet.traductions,
        /* origine conservée (réalisation du site convertie). */
        origine: projet.origine ?? undefined,
      },
      statut,
    };
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corps),
    });
    if (res.status === 401) {
      sessionExpiree();
      return;
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      toast({
        title: statut === "publie" ? "Publication impossible" : "Enregistrement impossible",
        description: data?.error ?? "Réessayez dans un instant.",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: statut === "publie" ? "Projet publié" : "Brouillon enregistré",
      description:
        statut === "publie"
          ? `« ${projet.nom} » apparaît dès maintenant sur le site, présenté comme les autres réalisations.`
          : `« ${projet.nom} » est enregistré en brouillon — il reste privé jusqu'à sa publication.`,
    });
    setEnCreation(false);
    setEnEdition(null);
    /* mise à jour IMMÉDIATE depuis la RÉPONSE (le
     * rechargement serait périmé juste après l'écriture GitHub). */
    appliquerProjet(data.projet as ProjetAdmin | undefined);
  }

  /* DÉPUBLICATION d'un projet ADMIN (confirmation d'abord) :
   * le projet quitte le site public et redevient un brouillon privé. */
  async function confirmerDepublication() {
    const projet = depublication;
    if (!projet) return;
    setActionRapide({ id: projet.id, action: "depublier" });
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projet: { id: projet.id }, statut: "brouillon" }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast({
          title: "Action impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Projet dépublié",
          description: `« ${projet.nom} » a été retiré du site — il reste dans cet espace comme brouillon.`,
        });
      }
      /* mise à jour immédiate depuis la réponse. */
      appliquerProjet(data.projet as ProjetAdmin | undefined);
    } finally {
      setActionRapide(null);
      setDepublication(null);
    }
  }

  /* DÉPUBLICATION d'une réalisation STATIQUE du site
   * (confirmation d'abord) : l'original est CONVERTI en projet admin
   * « brouillon » (même identifiant, origine "site") — il quitte le
   * site public mais reste dans cet espace (modifiable,
   * re-publiable, supprimable). */
  async function confirmerDepublicationSite() {
    const projet = depublicationSite;
    if (!projet) return;
    setActionRapide({ id: projet.id, action: "depublier" });
    try {
      const res = await fetch("/api/admin/projects/site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: projet.id, statut: "brouillon" }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast({
          title: "Dépublication impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Réalisation dépubliée",
          description: `« ${projet.name} » a été retirée du site — elle reste dans cet espace comme brouillon.`,
        });
      }
      /* mise à jour immédiate depuis la réponse (la
       * réalisation convertie rejoint la liste administrée). */
      appliquerProjet(data.projet as ProjetAdmin | undefined);
    } finally {
      setActionRapide(null);
      setDepublicationSite(null);
    }
  }

  /* suppression derrière une MODALE DE CONFIRMATION
   * PERSONNALISÉE (plus de window.confirm). */
  async function confirmerSuppression() {
    const projet = suppression;
    if (!projet) return;
    setActionRapide({ id: projet.id, action: "supprimer" });
    try {
      const res = await fetch("/api/admin/projects", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: projet.id }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast({ title: "Suppression impossible", description: data?.error ?? "Réessayez.", variant: "destructive" });
      } else {
        toast({ title: "Projet supprimé", description: `« ${projet.nom} » a été retiré.` });
      }
      /* mise à jour immédiate depuis la réponse. */
      appliquerSuppression(projet.id);
    } finally {
      setActionRapide(null);
      setSuppression(null);
    }
  }

  /* SUPPRESSION DÉFINITIVE d'une réalisation STATIQUE * site : elle disparaît du site public ET de cet espace,
   * définitivement (identifiant enregistré dans le stockage). */
  async function confirmerSuppressionSite() {
    const projet = suppressionSite;
    if (!projet) return;
    setActionRapide({ id: projet.id, action: "supprimer" });
    try {
      const res = await fetch("/api/admin/projects", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: projet.id, site: true }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast({ title: "Suppression impossible", description: data?.error ?? "Réessayez.", variant: "destructive" });
      } else {
        toast({
          title: "Réalisation supprimée",
          description: `« ${projet.name} » a été retirée du site et de cet espace — définitivement.`,
        });
      }
      /* mise à jour immédiate depuis la réponse (la
       * réalisation statique est masquée du site et de l'espace). */
      appliquerSuppression(projet.id, true);
    } finally {
      setActionRapide(null);
      setSuppressionSite(null);
    }
  }

  /* VOLET 82 — OUVRIR L'ÉDITION D'UN PROJET : le projet de la
   * liste est LÉGER (images vidées de leurs octets) ; l'éditeur a
   * besoin des octets (aperçus, recapture, enregistrement) — LE
   * projet complet est téléchargé d'abord (une seule requête). En
   * cas d'échec, le formulaire ne s'ouvre PAS sur la version
   * légère : l'enregistrer viderait les captures du projet. */
  const [editionEnChargement, setEditionEnChargement] = useState<string | null>(null);

  async function ouvrirEditionProjet(projet: ProjetAdmin) {
    if (editionEnChargement) return;
    /* Octets déjà en mémoire (projet complet reçu d'une action :
     * enregistrement, publication, dépublication) → ouverture
     * directe. */
    if (projet.desktop?.data) {
      setEnCreation(false);
      setEnEdition(projet);
      return;
    }
    setEditionEnChargement(projet.id);
    try {
      const res = await fetch(`/api/admin/projects/${encodeURIComponent(projet.id)}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        projet?: ProjetAdmin;
      } | null;
      if (!res.ok || !data?.ok || !data.projet) {
        toast({
          title: "Ouverture impossible",
          description: "Le projet n'a pas pu être chargé — réessayez.",
          variant: "destructive",
        });
        return;
      }
      setEnCreation(false);
      setEnEdition(data.projet);
    } catch {
      toast({
        title: "Ouverture impossible",
        description: "Le serveur n'a pas répondu — réessayez.",
        variant: "destructive",
      });
    } finally {
      setEditionEnChargement(null);
    }
  }

  /* MODIFIER une réalisation STATIQUE du site : l'original
   * est converti en projet ADMIN (même identifiant, origine "site",
   * captures chargées depuis les images du site) et le formulaire
   * s'ouvre pré-rempli — enregistrer (brouillon ou publication)
   * enregistrera la version administrée, qui REMPLACE l'original sur
   * le site. */
  async function modifierRealisationSite(projet: ProjetStatique) {
    if (conversionEnCours) return;
    setConversionEnCours(projet.id);
    try {
      const [desktop, mobile] = await Promise.all([
        chargerImageDepuisUrl(projet.desktop),
        projet.mobile ? chargerImageDepuisUrl(projet.mobile) : Promise.resolve(null),
      ]);
      const maintenant = new Date().toISOString();
      setEnCreation(false);
      setEnEdition({
        id: projet.id,
        nom: projet.name,
        categorie: projet.category,
        description: projet.description,
        cta: projet.cta,
        url: projet.url,
        statut: "publie",
        desktop,
        mobile,
        origine: "site",
        traductions: null,
        createdAt: maintenant,
        updatedAt: maintenant,
      });
    } finally {
      setConversionEnCours(null);
    }
  }

  /* ---------- Formulaire ouvert ---------- */
  if (enCreation || enEdition) {
    return (
      <div>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
              {enCreation ? "Ajouter un projet" : `Modifier « ${enEdition?.nom} »`}
            </h2>
            <p className="mt-1 text-sm text-[#c8c8c8]">
              {enCreation
                ? "Collez l'URL du site du projet : le scraping récupère le nom, le titre, la description et les aperçus, puis le formulaire pré-rempli s'ouvre."
                : enEdition?.origine === "site"
                  ? "Réalisation du site convertie en projet administré : vos modifications la remplaceront sur le site (même position)."
                  : "Ajustez le projet, puis enregistrez-le comme brouillon ou publiez-le sur le site."}
            </p>
          </div>
          <BoutonAction
            onClick={() => {
              setEnCreation(false);
              setEnEdition(null);
            }}
          >
            Retour au portfolio
          </BoutonAction>
        </div>
        <FormulaireProjet
          initial={enEdition}
          onAnnuler={() => {
            setEnCreation(false);
            setEnEdition(null);
          }}
          onEnregistre={enregistrer}
          toast={toast}
          departScraper={enCreation}
        />
      </div>
    );
  }

  /* ---------- Liste ----------
   * les réalisations STATIQUES du site gérées ici :
   * celles CONVERTIES (même identifiant qu'un projet admin) sont
   * affichées par leur version administrée (boutons habituels) ;
   * celles SUPPRIMÉES DÉFINITIVEMENT disparaissent ; les autres
   * reçoivent Modifier / Dépublier / Supprimer comme tout projet. */
  const idsAdmin = new Set(projets.map((p) => p.id));
  const statiquesRestants = (PROJETS_SITE as readonly unknown[] as readonly ProjetStatique[]).filter(
    (p) => !idsAdmin.has(p.id) && !siteSupprimes.includes(p.id),
  );
  /* COMPTEUR DU TITRE : SEULEMENT DEUX nombres (demande de
   * l'éditeur : « affiche seulement et uniquement le nombre total de
   * projets disponibles en ligne sur le site et le nombre total de
   * projets brouillons — c'est tout ; plus d'histoire de
   * “réalisations du site”, “publiés”, “brouillon” en trois
   * catégories ») :
   * - PROJETS PUBLIÉS = projets administrés PUBLIÉS + réalisations
   * du site encore en place (tout ce que le site présente) ;
   * - BROUILLONS = projets administrés non publiés.
   * VOCABULAIRE : « projets publiés » au
   * lieu de « projets en ligne » (« publié » au singulier, « publiés »
   * au pluriel — retour de l'éditeur : « le "(4 projets en ligne ·
   * 0 brouillon)" devrait utiliser le terme "projets publiés" »).
   * ces deux nombres alimentent le FILTRE en dropdown : « Tous les
   * projets » / « Projets publiés » / « Brouillons » — la liste
   * affiche exactement ce qu'on sélectionne dans le menu (demande
   * de l'éditeur : « transforme ces filtres en un filtre réel, un
   * bouton dropdown avec trois éléments : tous les projets,
   * projet publié, brouillon »). */
  const publiesAdmin = projets.filter((p) => p.statut === "publie");
  const publiesCount = publiesAdmin.length + statiquesRestants.length;
  const brouillonsCount = projets.length - publiesAdmin.length;
  const projetsFiltres = projets.filter(
    (p) => filtreStatut === "tous" || p.statut === filtreStatut,
  );
  /* le filtre « publiés » montre AUSSI les réalisations du site (tout
   * ce qui est publié) ; « brouillons » les masque (elles sont
   * publiées d'origine). */
  const statiquesVisibles = filtreStatut !== "brouillon";
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* l'espace s'appelle « Portfolio » (demande
           * de l'éditeur : « renomme l'espace “Portfolio du site” en
           * “Portfolio” »). */}
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">Portfolio</h2>
          {/* FILTRE EN DROPDOWN : un seul bouton — Tous les projets
           * (défaut), Projets publiés, Brouillons ; le filtre
           * s'applique sur la sélection (demande de l'éditeur :
           * « transforme ces filtres en un filtre réel, un bouton
           * dropdown avec trois éléments : tous les projets,
           * projet publié, brouillon »). */}
          <MenuFiltreProjets
            filtre={filtreStatut}
            changer={setFiltreStatut}
            nbTous={publiesCount + brouillonsCount}
            nbPublies={publiesCount}
            nbBrouillons={brouillonsCount}
          />
        </div>
        {/* VOLET 59 — L'ORGANISATION DES BOUTONS (demande de
            l'éditeur) : « Ajouter un projet » À GAUCHE, le bouton
            SYNTHÈSE au milieu (bouton ICÔNE, comme un bouton d'ajout
            de photo de profil — sans texte, même hauteur que les
            deux autres), « Actualiser » EN DERNIÈRE POSITION, SANS
            TEXTE (juste l'icône). */}
        <div className="flex flex-wrap items-center gap-2">
          <BoutonAction
            variant="principal"
            onClick={() => setEnCreation(true)}
            disabled={!stockageConfigure}
            titre={stockageConfigure ? undefined : "Stockage non configuré (GITHUB_DOCS_TOKEN)"}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ajouter un projet
          </BoutonAction>
          {/* LE BOUTON DU VISUEL DU HERO (volet 59) — configure les
              images du hero du site (version ordinateur + version
              mobile). VOLET 64 : l'info-bulle ne dit plus « Synthèse »
              (demande de l'éditeur) — simplement « Visuel du hero ». */}
          <BoutonIcone
            grand
            titre="Visuel du hero"
            onClick={() => void ouvrirSynthese()}
            disabled={!stockageConfigure}
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
          </BoutonIcone>
          <BoutonIcone grand titre="Actualiser la liste" onClick={charger} disabled={chargement}>
            <RefreshCw className={`h-4 w-4 ${chargement ? "animate-spin" : ""}`} aria-hidden="true" />
          </BoutonIcone>
        </div>
      </div>

      {!stockageConfigure ? (
        <Carte className="mb-4 border-[#ea384c]/30 p-5">
          <p className="text-sm leading-relaxed text-[#ffdede]">
            Le stockage du portfolio n&apos;est pas configuré : définissez GITHUB_DOCS_TOKEN
            (jeton GitHub avec accès au dépôt privé SteveMarketing-Documents) dans les
            variables d&apos;environnement du serveur — voir DEPLOIEMENT.md.
          </p>
        </Carte>
      ) : null}

      {chargement ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#e4e4e4]" aria-hidden="true" />
        </div>
      ) : (
        <div className="space-y-3">
          {/* PROJETS ADMINISTRÉS (brouillons et publiés),
              filtrés par statut (). */}
          {projetsFiltres.map((projet) => (
            <Carte key={projet.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
              {/* VOLET 82 — LA VIGNETTE À LA DEMANDE : la liste est
                  légère (sans les octets), la capture se charge au
                  défilement de chaque carte. */}
              <VignetteProjet projet={projet} />
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {/* L'ÉTOILE DU PROJET ÉPINGLÉ DANS LE HERO (demande de
                      l'éditeur) : une SEULE étoile jaune — la forme de
                      l'étoile des avis — totalement à gauche, DEVANT le
                      nom du projet dont le mockup est épinglé dans le
                      hero du site ; elle CHANGE DE PROJET dès qu'un
                      autre projet est épinglé. */}
                  {epingleDansHero(projet.id) ? (
                    <span
                      aria-label="Projet dont le mockup est épinglé dans le hero du site"
                      title="Projet dont le mockup est épinglé dans le hero du site"
                      className="inline-flex shrink-0 text-[#f5b700]"
                    >
                      <Star className="h-4 w-4" fill="currentColor" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  ) : null}
                  <p className="font-medium text-white">{projet.nom || "— sans nom —"}</p>
                  {/* UN SEUL badge de
                      statut pour TOUS les projets : « En ligne » quand
                      c'est publié (demande de l'éditeur : « corrige le
                      texte du badge — en ligne, simplement »),
                      « Brouillon » sinon. */}
                  <Pastille ton={projet.statut === "publie" ? "valide" : "neutre"}>
                    {projet.statut === "publie" ? "En ligne" : "Brouillon"}
                  </Pastille>
                </div>
                <p className="mt-1 text-xs text-[#c8c8c8]">
                  {projet.categorie || "sans titre"} · maj {formatDateCourte(projet.updatedAt)}
                </p>
                {projet.url ? (
                  <a
                    href={projet.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                  >
                    {projet.url.replace(/^https?:\/\//, "")}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
              {/* TOUS les boutons des projets sont des ICÔNES
                  SEULES (demande de l'éditeur : « je veux que les
                  boutons soient sans texte, juste les icônes.
                  Simplement. ») ; chaque icône garde son INFO-BULLE.
                  « Voir le projet » apparaît sur TOUS les projets
                  présentés dans le portfolio du site — y compris les
                  projets ADMIN publiés (demande de l'éditeur : « tous
                  les projets qui sont présentés dans le portfolio
                  doivent avoir tous ces boutons-là »). */}
              <div className="flex flex-wrap items-center gap-2">
                {/* L'ÉPINGLAGE DANS LE HERO — sur les projets PUBLIÉS
                    (demande de l'éditeur : « je peux définir le mockup
                    du site qui sera affiché au niveau des mockups
                    épinglés du hero »). */}
                {projet.statut === "publie" ? (
                  <BoutonIcone
                    titre="Épingler dans le hero du site (mockups de l'accueil)"
                    ton={epingleDansHero(projet.id) ? "valide" : "neutre"}
                    onClick={() => ouvrirEpinglage(projet)}
                  >
                    {epingleDansHero(projet.id) ? (
                      <Star className="h-4 w-4" fill="currentColor" strokeWidth={1.8} aria-hidden="true" />
                    ) : (
                      <Pin className="h-4 w-4" aria-hidden="true" />
                    )}
                  </BoutonIcone>
                ) : null}
                {projet.statut === "publie" ? (
                  <BoutonIcone
                    titre="Voir la page du projet sur le site"
                    onClick={() => router.navigate("projet", projet.id)}
                  >
                    <Eye className="h-4 w-4" />
                  </BoutonIcone>
                ) : null}
                <BoutonIcone
                  titre="Modifier ce projet"
                  /* VOLET 82 — le projet de la liste est LÉGER (sans
                     ses octets d'images) : l'édition télécharge LE
                     projet complet d'abord (une seule requête) ; le
                     crayon devient un tourne le temps du chargement. */
                  onClick={() => void ouvrirEditionProjet(projet)}
                  disabled={editionEnChargement === projet.id}
                >
                  {editionEnChargement === projet.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Pencil className="h-4 w-4" />
                  )}
                </BoutonIcone>
                {projet.statut === "publie" ? (
                  /* DÉPUBLICATION avec confirmation (le
                     projet quitte le site, il reste dans l'espace).
                     le chargement n'apparaît QUE sur
                     le bouton de l'ACTION en cours (ici « dépublier »). */
                  <BoutonIcone
                    titre="Dépublier (retirer du site)"
                    onClick={() => setDepublication(projet)}
                    disabled={actionRapide?.id === projet.id}
                  >
                    {actionRapide?.id === projet.id && actionRapide.action === "depublier" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </BoutonIcone>
                ) : (
                  <BoutonIcone
                    titre="Publier sur le site"
                    onClick={async () => {
                      /* le clic n'agit que si AUCUNE
                       * action n'est déjà en cours SUR CE projet ; les
                       * autres projets restent utilisables. */
                      if (actionRapide?.id === projet.id) return;
                      setActionRapide({ id: projet.id, action: "publier" });
                      try {
                        const res = await fetch("/api/admin/projects", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ projet: { id: projet.id }, statut: "publie" }),
                        });
                        if (res.status === 401) {
                          sessionExpiree();
                          return;
                        }
                        const data = await res.json().catch(() => null);
                        if (!res.ok || !data?.ok) {
                          toast({ title: "Action impossible", description: data?.error ?? "Réessayez.", variant: "destructive" });
                        } else {
                          toast({ title: "Projet publié", description: `« ${projet.nom} » est publié.` });
                        }
                        appliquerProjet(data.projet as ProjetAdmin | undefined);
                      } finally {
                        setActionRapide(null);
                      }
                    }}
                    disabled={actionRapide?.id === projet.id}
                  >
                    {actionRapide?.id === projet.id && actionRapide.action === "publier" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </BoutonIcone>
                )}
                <BoutonIcone
                  titre="Supprimer définitivement"
                  ton="danger"
                  onClick={() => setSuppression(projet)}
                  disabled={actionRapide?.id === projet.id}
                >
                  {actionRapide?.id === projet.id && actionRapide.action === "supprimer" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </BoutonIcone>
              </div>
            </Carte>
          ))}

          {/* RÉALISATIONS DU SITE (projets statiques en
              ligne) : MODIFIABLES, DÉPUBLIABLES, SUPPRIMABLES comme
              tous les autres. « Modifier » convertit l'original en projet
              administré (même identifiant) ; « Dépublier » le retire
              du site (brouillon dans cet espace) ; « Supprimer »
              l'efface définitivement du site ET de l'espace.
              même badge unique « Publié » que les
              autres projets (plus de « En ligne sur le site »).
              masquées par le filtre « brouillons ». */}
          {statiquesVisibles
            ? statiquesRestants.map((projet) => (
                <Carte key={projet.id} className="flex flex-wrap items-center gap-4 border-[#e4e4e4]/12 bg-[#1c1c1c] p-4 sm:p-5">
                  <div className="h-[64px] w-[104px] shrink-0 overflow-hidden rounded-lg border border-[#e4e4e4]/12 bg-[#070707]">
                    <img
                      src={projet.desktopSmall ?? projet.desktop}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {/* L'ÉTOILE du projet épinglé dans le hero (même
                      étoile jaune que les projets administrés). */}
                  {epingleDansHero(projet.id) ? (
                    <span
                      aria-label="Projet dont le mockup est épinglé dans le hero du site"
                      title="Projet dont le mockup est épinglé dans le hero du site"
                      className="inline-flex shrink-0 text-[#f5b700]"
                    >
                      <Star className="h-4 w-4" fill="currentColor" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  ) : null}
                  <p className="font-medium text-white">{projet.name}</p>
                  {/* le badge dit « En ligne » (demande de l'éditeur :
                      « en ligne, simplement »). */}
                  <Pastille ton="valide">En ligne</Pastille>
                </div>
                <p className="mt-1 text-xs text-[#c8c8c8]">{projet.category}</p>
                {projet.url ? (
                  <a
                    href={projet.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                  >
                    {projet.url.replace(/^https?:\/\//, "")}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
              {/* mêmes ICÔNES SEULES que les projets
                  administrés : épingler, voir, modifier, dépublier,
                  supprimer. */}
              <div className="flex flex-wrap items-center gap-2">
                <BoutonIcone
                  titre="Épingler dans le hero du site (mockups de l'accueil)"
                  ton={epingleDansHero(projet.id) ? "valide" : "neutre"}
                  onClick={() => ouvrirEpinglage(projet)}
                >
                  {epingleDansHero(projet.id) ? (
                    <Star className="h-4 w-4" fill="currentColor" strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    <Pin className="h-4 w-4" aria-hidden="true" />
                  )}
                </BoutonIcone>
                <BoutonIcone
                  titre="Voir la page projet du site"
                  onClick={() => router.navigate("projet", projet.id)}
                >
                  <Eye className="h-4 w-4" />
                </BoutonIcone>
                <BoutonIcone
                  titre="Modifier cette réalisation (elle devient administrée)"
                  onClick={() => void modifierRealisationSite(projet)}
                  disabled={conversionEnCours === projet.id}
                >
                  {conversionEnCours === projet.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Pencil className="h-4 w-4" />
                  )}
                </BoutonIcone>
                <BoutonIcone
                  titre="Dépublier (retirer du site)"
                  onClick={() => setDepublicationSite(projet)}
                  disabled={actionRapide?.id === projet.id}
                >
                  {actionRapide?.id === projet.id && actionRapide.action === "depublier" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </BoutonIcone>
                <BoutonIcone
                  titre="Supprimer définitivement (site et espace)"
                  ton="danger"
                  onClick={() => setSuppressionSite(projet)}
                  disabled={actionRapide?.id === projet.id}
                >
                  {actionRapide?.id === projet.id && actionRapide.action === "supprimer" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </BoutonIcone>
              </div>
            </Carte>
          ))
            : null}
        </div>
      )}

      {/* L'ÉPINGLAGE DANS LE HERO — choix des APPAREILS : mockup
          ORDINATEUR et/ou mockup SMARTPHONE de l'accueil. LE BOUTON
          S'ADAPTE (demande de l'éditeur) : « Épingler dans le hero »
          quand le projet n'est épinglé sur AUCUN mockup, «
          Sauvegarder » quand il est DÉJÀ épinglé (l'épinglage existe,
          on le MODIFIE) — et la désélection d'un appareil est
          ENREGISTRÉE : le projet le quitte, l'origine reprend sa
          place, sur le site aussitôt. */}
      <ModaleContenu
        ouvert={epinglage !== null}
        titre={`Épingler « ${epinglage ? ("nom" in epinglage ? epinglage.nom : epinglage.name) : ""} » dans le hero`}
        sousTitre="Les mockups épinglés de l'accueil présenteront ce projet — le réglage d'origine reste AFRIBAYIT."
        onClose={() => setEpinglage(null)}
        large="max-w-lg"
        pied={
          <>
            <BoutonAction onClick={() => setEpinglage(null)} disabled={epinglageEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void confirmerEpinglage()} disabled={epinglageEnCours}>
              {epinglageEnCours ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : epinglageDejaEpingle ? (
                <Save className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pin className="h-4 w-4" aria-hidden="true" />
              )}
              {epinglageDejaEpingle ? "Sauvegarder" : "Épingler dans le hero"}
            </BoutonAction>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#c8c8c8]">
          Choisissez le(s) appareil(s) du hero qui présenteront ce projet — décochez un appareil
          pour l&apos;en retirer (l&apos;étoile suit ce projet dans la liste, et le hero du site
          public se met à jour aussitôt).
        </p>
        <div className="mt-4 space-y-2">
          {[
            {
              cle: "bureau" as const,
              libelle: "Mockup ORDINATEUR du hero",
              note: "l'aperçu bureau, épinglé en bas à gauche du portrait",
              actif: epinglageBureau,
              bascule: () => setEpinglageBureau((v) => !v),
            },
            {
              cle: "mobile" as const,
              libelle: "Mockup SMARTPHONE du hero",
              note: "l'aperçu mobile, épinglé en haut à droite du portrait",
              actif: epinglageMobile,
              bascule: () => setEpinglageMobile((v) => !v),
            },
          ].map((appareil) => (
            <button
              key={appareil.cle}
              type="button"
              onClick={appareil.bascule}
              aria-pressed={appareil.actif}
              className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                appareil.actif
                  ? "border-[#22c55e]/60 bg-[#22c55e]/10"
                  : "border-[#e4e4e4]/12 bg-[#1c1c1c] hover:border-[#e4e4e4]/35"
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  appareil.actif ? "border-[#22c55e] bg-[#22c55e]" : "border-[#e4e4e4]/35"
                }`}
                aria-hidden="true"
              >
                {appareil.actif ? (
                  <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-[#0b2b17]" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : null}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">{appareil.libelle}</span>
                <span className="block text-xs text-[#c8c8c8]">{appareil.note}</span>
              </span>
            </button>
          ))}
        </div>
      </ModaleContenu>

      {/* MODALE DE CONFIRMATION PERSONNALISÉE pour la
          suppression d'un projet du portfolio. */}
      <ModaleConfirmation
        ouvert={Boolean(suppression)}
        titre={`Supprimer « ${suppression?.nom ?? ""} » ?`}
        message={
          suppression ? (
            <>
              <p>
                Le projet <strong className="text-white">{suppression.nom}</strong> sera
                définitivement retiré du stockage.
                {suppression.statut === "publie"
                  ? " Il disparaîtra aussi du site public."
                  : ""}
              </p>
              <p className="mt-3 text-xs text-[#c8c8c8]/70">Cette action est irréversible.</p>
            </>
          ) : null
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={Boolean(suppression && actionRapide?.id === suppression.id && actionRapide.action === "supprimer")}
        onAnnuler={() => setSuppression(null)}
        onConfirmer={() => void confirmerSuppression()}
      />

      {/* SUPPRESSION DÉFINITIVE d'une réalisation du site :
          elle disparaît du site ET de cet espace. */}
      <ModaleConfirmation
        ouvert={Boolean(suppressionSite)}
        titre={`Supprimer « ${suppressionSite?.name ?? ""} » ?`}
        message={
          suppressionSite ? (
            <>
              <p>
                La réalisation <strong className="text-white">{suppressionSite.name}</strong>{" "}
                sera <strong className="text-white">définitivement supprimée</strong> : elle
                disparaîtra du site public (portfolio et page projet) ET de cet espace.
              </p>
              <p className="mt-3 rounded-lg border border-[#ea384c]/30 bg-[#ea384c]/10 px-3.5 py-2.5 text-[13px] text-[#ffdede]">
                Attention : cette suppression est irréversible — les visiteurs ne verront plus
                cette réalisation, et sa page ne sera plus accessible.
              </p>
            </>
          ) : null
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={Boolean(suppressionSite && actionRapide?.id === suppressionSite.id && actionRapide.action === "supprimer")}
        onAnnuler={() => setSuppressionSite(null)}
        onConfirmer={() => void confirmerSuppressionSite()}
      />

      {/* DÉPUBLICATION d'un projet administré : il quitte
          le site public mais reste dans cet espace (brouillon).
          alerte JAUNE (demande de l'éditeur) : la
          dépublication ne supprime RIEN ; le rouge reste réservé aux
          suppressions. */}
      <ModaleConfirmation
        ouvert={Boolean(depublication)}
        ton="jaune"
        titre={`Dépublier « ${depublication?.nom ?? ""} » ?`}
        message={
          depublication ? (
            <>
              <p>
                Le projet <strong className="text-white">{depublication.nom}</strong> sera{" "}
                <strong className="text-white">retiré du site public</strong> : les visiteurs
                ne le verront plus au portfolio ni sur sa page projet.
              </p>
              <p className="mt-3 rounded-lg border border-[#f5b700]/30 bg-[#f5b700]/10 px-3.5 py-2.5 text-[13px] text-[#ffe9a3]">
                Attention : tant qu&apos;il restera dépublié, cette réalisation sera invisible
                pour vos futurs clients.
              </p>
              <p className="mt-3 text-xs text-[#c8c8c8]/70">
                Il restera dans cet espace comme brouillon —modifiable et re-publiable à tout moment.
              </p>
            </>
          ) : null
        }
        libelleConfirmer="Dépublier du site"
        enCours={Boolean(depublication && actionRapide?.id === depublication.id && actionRapide.action === "depublier")}
        onAnnuler={() => setDepublication(null)}
        onConfirmer={() => void confirmerDepublication()}
      />

      {/* DÉPUBLICATION d'une réalisation du site
          (conversion en brouillon administré) — alerte JAUNE comme
          toute dépublication. */}
      <ModaleConfirmation
        ouvert={Boolean(depublicationSite)}
        ton="jaune"
        titre={`Dépublier « ${depublicationSite?.name ?? ""} » ?`}
        message={
          depublicationSite ? (
            <>
              <p>
                La réalisation <strong className="text-white">{depublicationSite.name}</strong>{" "}
                sera <strong className="text-white">retirée du site public</strong> : les
                visiteurs ne la verront plus au portfolio ni sur sa page projet.
              </p>
              <p className="mt-3 rounded-lg border border-[#f5b700]/30 bg-[#f5b700]/10 px-3.5 py-2.5 text-[13px] text-[#ffe9a3]">
                Attention : tant qu&apos;elle restera dépubliée, cette réalisation sera
                invisible pour vos futurs clients.
              </p>
              <p className="mt-3 text-xs text-[#c8c8c8]/70">
                Elle restera dans cet espace comme brouillon — modifiable et re-publiable à
                tout moment.
              </p>
            </>
          ) : null
        }
        libelleConfirmer="Dépublier du site"
        enCours={Boolean(depublicationSite && actionRapide?.id === depublicationSite.id && actionRapide.action === "depublier")}
        onAnnuler={() => setDepublicationSite(null)}
        onConfirmer={() => void confirmerDepublicationSite()}
      />

      {/* ---------- VOLET 59 : LA MODALE DU VISUEL DU HERO — LES
          IMAGES DU HERO (demande de l'éditeur : « ce bouton lorsqu'on
          clique ça ouvre un modal. C'est dans ce modal qu'on pourra
          configurer les images et qu'on pourra configurer mon image
          qui est dans le hero du site — l'image version mobile et
          l'image version desktop, c'est-à-dire format vertical et
          format horizontal. Les images actuelles… je dois voir ces
          images à leur place dans ce modal. Et quand on clique sur
          l'image, on pourra voir l'image en aperçu à l'écran comme
          l'aperçu des documents commerciaux. Et après on peut
          changer : quand on survole l'image, ça va afficher changer
          l'image — quand il n'y a pas d'image, ça va afficher
          ajouter une image »).
          VOLET 64 — LE SENS DES VERSIONS EST CORRIGÉ (demande de
          l'éditeur) : « Version mobile » = le portrait VERTICAL
          dans un cadre vertical ; « Version ordinateur » = la photo
          HORIZONTALE dans un cadre horizontal. Les images sont
          ENTIÈREMENT visibles (object-contain). ENTÊTE et PIED de
          modale RÉDUITS en hauteur ; le bouton « Restaurer l'image
          par défaut » vit entre « Annuler » et « Enregistrer » ; le
          texte explicatif sous les visuels est SUPPRIMÉ. */}
      <ModaleContenu
        ouvert={syntheseOuverte}
        titre="Le visuel du hero"
        sousTitre="Votre image dans le hero du site : la version mobile et la version ordinateur"
        onClose={() => setSyntheseOuverte(false)}
        large="max-w-3xl"
        pied={
          <>
            <BoutonAction variant="secondaire" onClick={() => setSyntheseOuverte(false)} disabled={syntheseEnregistrement || syntheseRestauration}>
              Annuler
            </BoutonAction>
            {/* VOLET 64 — LE BOUTON « RESTAURER L'IMAGE PAR DÉFAUT »
                (entre Annuler et Enregistrer, demande de l'éditeur)
                : un clic réécrit la référence par défaut persistée
                dans le réglage du hero — le site suit en temps réel,
                et la restauration reste possible après N'IMPORTE
                COMBIEN d'enregistrements. */}
            <BoutonAction
              variant="secondaire"
              onClick={() => void restaurerDefautSynthese()}
              disabled={syntheseEnregistrement || syntheseRestauration || syntheseChargement}
              titre={defautExistant ? "Revient aux images enregistrées comme référence par défaut" : "Les images actuelles deviennent la référence par défaut"}
            >
              {syntheseRestauration ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
              Restaurer l&apos;image par défaut
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void enregistrerSynthese()} disabled={syntheseEnregistrement || syntheseChargement || syntheseRestauration}>
              {syntheseEnregistrement ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Enregistrer
            </BoutonAction>
          </>
        }
      >
        {syntheseChargement ? (
          <div className="flex items-center justify-center gap-3 px-6 py-16">
            <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
            <p className="text-sm text-[#c8c8c8]">Lecture des images actuelles du hero…</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {/* LA VERSION MOBILE — 1re COLONNE, À SA PLACE (volet 69 :
                ne pas permuter les colonnes). VOLET 69 — LE
                PLACEHOLDER HORIZONTAL vit ici (demande de l'éditeur :
                « c'est le placeholder horizontal qui doit être au
                niveau de la version mobile, et le placeholder format
                vertical sera au niveau de la version ordinateur,
                parce que c'est sur ordinateur que nous affichons le
                format vertical de l'image et le format horizontal sur
                mobile ») : la PHOTO HORIZONTALE (« l'image en format
                horizontal ») est celle que le hero affiche SUR MOBILE
                (la bande — téléphones et tablettes) ; elle vit sous
                la clé de stockage historique « desktop », sa
                dimension recommandée et son cadre la suivent. */}
            <SlotImageHero
              cle="desktop"
              libelle="Version mobile"
              precision="L'image en format horizontal"
              slot={syntheseDesktop}
              ratio={dimsDefautHero.desktop ? dimsDefautHero.desktop.w / dimsDefautHero.desktop.h : null}
              dims={dimsDefautHero.desktop}
              onChanger={(f) => void changerImageHero("desktop", f)}
              onApercu={() =>
                setApercuImageHero({ titre: "Version mobile", url: syntheseDesktop.url ?? "" })
              }
            />
            {/* LA VERSION ORDINATEUR — 2e COLONNE, À SA PLACE (volet
                69 : ne pas permuter les colonnes). VOLET 69 — LE
                PLACEHOLDER VERTICAL vit ici : le portrait VERTICAL
                (« l'image en format vertical ») est celui que le hero
                affiche SUR ORDINATEUR (la colonne portrait — grands
                écrans) ; il vit sous la clé de stockage historique
                « mobile », sa dimension recommandée et son cadre le
                suivent. */}
            <SlotImageHero
              cle="mobile"
              libelle="Version ordinateur"
              precision="L'image en format vertical"
              slot={syntheseMobile}
              ratio={dimsDefautHero.mobile ? dimsDefautHero.mobile.w / dimsDefautHero.mobile.h : null}
              dims={dimsDefautHero.mobile}
              onChanger={(f) => void changerImageHero("mobile", f)}
              onApercu={() =>
                setApercuImageHero({ titre: "Version ordinateur", url: syntheseMobile.url ?? "" })
              }
            />
            {/* VOLET 64 — le texte explicatif qui vivait ici est
                SUPPRIMÉ (demande de l'éditeur) : la modale ne garde
                que les deux emplacements et ses boutons. */}
          </div>
        )}
      </ModaleContenu>

      {/* ---------- VOLET 59 : L'APERÇU PLEIN ÉCRAN D'UNE IMAGE DU
          HERO (comme l'aperçu des documents commerciaux : tout
          l'écran, croix de fermeture, Échap). ---------- */}
      {apercuImageHero ? (
        <ApercuImageHeroPleinEcran
          titre={apercuImageHero.titre}
          url={apercuImageHero.url}
          onFermer={() => setApercuImageHero(null)}
        />
      ) : null}
    </div>
  );
}

/** UN EMPLACEMENT D'IMAGE DU HERO DANS LA MODALE DU VISUEL DU HERO
 * (volet 59) : l'image ACTUELLE à sa place — cliquer l'image l'ouvre
 * en APERÇU PLEIN ÉCRAN (comme les documents commerciaux) ; le
 * survol révèle « Changer l'image » (ou « Ajouter une image » si
 * l'emplacement est vide) qui ouvre le téléversement.
 * VOLET 64 — LE CADRE SUIT LE SENS CORRIGÉ : « mobile » = cadre
 * VERTICAL, « desktop » = cadre HORIZONTAL ; l'image est ENTIÈREMENT
 * VISIBLE (object-contain : jamais rognée).
 * VOLET 67 — LE CADRE AU FORMAT EXACT DES IMAGES PAR DÉFAUT
 * (demande de l'éditeur : « dans les placeholders, il y a des
 * espaces à gauche et à droite des images. Pourquoi ? C'est pas
 * logique. Les placeholders doivent être exactement au format des
 * dimensions des photos, des images par défaut actuelles ») : le
 * ratio du cadre est celui des images par défaut actuelles, MESURÉ
 * à l'ouverture (repli : le ratio des images d'origine — 2:3 pour
 * la verticale, 1672:941 pour l'horizontale) ; l'image remplit son
 * cadre D'UN BORD À L'AUTRE, plus AUCUN espace latéral. La
 * DIMENSION RECOMMANDÉE s'affiche sous le cadre, et le
 * téléversement vérifie que le fichier respecte ce format
 * (environ, ±10 % — sinon refus net). */
function SlotImageHero({
  cle,
  libelle,
  precision,
  slot,
  ratio,
  dims,
  onChanger,
  onApercu,
}: {
  cle: "desktop" | "mobile";
  libelle: string;
  precision: string;
  slot: SlotImageHero;
  /** VOLET 67 — le ratio de l'emplacement (celui des images par
   * défaut actuelles, mesuré à l'ouverture) ; null retombe sur le
   * ratio des images d'origine (la classe de repli du cadre). */
  ratio: number | null;
  /** VOLET 67 — la dimension recommandée (celle des images par
   * défaut actuelles), affichée sous le cadre. */
  dims: { w: number; h: number } | null;
  onChanger: (fichier: File | undefined) => void;
  onApercu: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div data-hero-slot={cle}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]/70">{libelle}</p>
      <p className="mt-0.5 text-xs text-[#c8c8c8]/60">{precision}</p>
      {/* L'IMAGE — cliquer ouvre l'APERÇU plein écran ; le survol
          révèle le bouton « Changer l'image » (ou « Ajouter une
          image » si vide). */}
      <div
        role="button"
        tabIndex={0}
        aria-label={slot.url ? `Apercevoir la ${libelle.toLowerCase()}` : `Ajouter une image — ${libelle.toLowerCase()}`}
        onClick={() => {
          if (slot.url) onApercu();
          else inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (slot.url) onApercu();
            else inputRef.current?.click();
          }
        }}
        className={`group relative mt-2.5 cursor-zoom-in overflow-hidden rounded-xl border border-[#e4e4e4]/15 bg-[#141414] transition-colors hover:border-[#e4e4e4]/35 ${
          cle === "mobile" ? "aspect-[2/3]" : "aspect-[1672/941]"
        }`}
        /* VOLET 67 — LE RATIO MESURÉ des images par défaut actuelles
         * prend le pas sur la classe de repli : le cadre épouse
         * EXACTEMENT le format de l'image, sans espace latéral. */
        style={ratio ? { aspectRatio: ratio } : undefined}
      >
        {slot.url ? (
          <>
            {/* VOLET 64 — L'IMAGE ENTIÈREMENT VISIBLE (object-contain,
                demande de l'éditeur : plus AUCUN rognage — l'image
                téléversée se voit EN ENTIER dans son cadre, sans
                barre de défilement ; le fond du cadre reste sombre
                autour des ratios différents). */}
            <img
              src={slot.url}
              alt={`${libelle} du hero`}
              /* VOLET 81 — PERFORMANCE : chargement AU DÉFILEMENT. */
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-contain"
            />
            {/* LE SURVOL : la barre « Changer l'image » EN BAS de
                l'emplacement (volet 59) — elle ne couvre pas
                l'image : cliquer l'image elle-même ouvre toujours
                l'APERÇU plein écran, cliquer la barre téléverse. */}
            <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center bg-gradient-to-t from-[#0f0f0f]/95 via-[#0f0f0f]/75 to-transparent px-3 pb-2.5 pt-10 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.stopPropagation();
                    e.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                className="pointer-events-auto inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4] bg-white px-5 py-2 text-sm font-medium text-[#1c1c1c] transition-colors hover:bg-[#e4e4e4]"
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                Changer l'image
              </span>
            </span>
          </>
        ) : (
          /* EMPLACEMENT VIDE : « Ajouter une image » (volet 59). */
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#c8c8c8]">
            <ImagePlus className="h-8 w-8 text-[#c8c8c8]/60" aria-hidden="true" />
            <span className="text-sm">Ajouter une image</span>
          </span>
        )}
      </div>
      {/* VOLET 67 — LA DIMENSION RECOMMANDÉE sous l'emplacement
          (demande de l'éditeur : « au niveau du desktop, il faut
          mentionner la dimension recommandée. Et au niveau du mobile
          aussi ») : la dimension des images par défaut actuelles,
          mesurée à l'ouverture — l'image ajoutée doit la respecter
          (environ, ±10 %, sinon refus au téléversement). */}
      <p className="mt-2 text-[11px] leading-relaxed text-[#c8c8c8]/70">
        {dims
          ? `Dimension recommandée : ${dims.w} × ${dims.h} px (${cle === "mobile" ? "format vertical" : "format horizontal"})`
          : cle === "mobile"
            ? "Dimension recommandée : 1024 × 1536 px (format vertical)"
            : "Dimension recommandée : 1672 × 941 px (format horizontal)"}
      </p>
      {/* Le téléversement (caché) — le même emplacement, la nouvelle
          image s'y affiche aussitôt. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={`Choisir une image — ${libelle}`}
        onChange={(e) => {
          onChanger(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/** L'APERÇU PLEIN ÉCRAN D'UNE IMAGE DU HERO (volet 59) — le même
 * panneau que l'aperçu des documents commerciaux : tout l'écran, la
 * croix de fermeture en tête, Échap referme, l'image entière
 * centrée. */
function ApercuImageHeroPleinEcran({
  titre,
  url,
  onFermer,
}: {
  titre: string;
  url: string;
  onFermer: () => void;
}) {
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onFermer();
      }
    };
    window.addEventListener("keydown", surTouche);
    const precedent = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", surTouche);
      document.body.style.overflow = precedent;
    };
  }, [onFermer]);
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-[#0f0f0f]"
      role="dialog"
      aria-modal="true"
      aria-label={`Aperçu plein écran — ${titre}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#e4e4e4]/10 bg-[#1c1c1c] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#c8c8c8] uppercase">Aperçu</p>
          <p className="truncate font-display text-sm font-semibold text-white">{titre} — image du hero</p>
        </div>
        <button
          type="button"
          onClick={onFermer}
          aria-label="Fermer l'aperçu"
          title="Fermer l'aperçu (Échap)"
          autoFocus
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e4e4e4]/25 bg-[#232323] text-white transition-colors hover:border-[#e4e4e4] hover:bg-[#e4e4e4] hover:text-[#1c1c1c]"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
        <img
          src={url}
          alt={`${titre} — image du hero, aperçu plein écran`}
          /* VOLET 81 — PERFORMANCE : décodage asynchrone. */
          decoding="async"
          className="max-h-full max-w-full rounded-lg object-contain shadow-[0_24px_90px_rgba(0,0,0,0.55)]"
        />
      </div>
    </div>
  );
}
