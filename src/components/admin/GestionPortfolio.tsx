"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronDown,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Monitor,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  Star,
  Eye,
  EyeOff,
} from "lucide-react";
import { AnneauProgression, BoutonAction, BoutonActualiser, BoutonIcone, Carte, Champ, ModaleConfirmation, ModaleContenu, Pastille, styleInput, TitreSection } from "./elements";
import type { ProjetAdmin, ImageProjet } from "@/lib/portfolio/types";
/* l'espace portfolio ne doit JAMAIS être
   vide : les projets STATIQUES du site (ceux en ligne actuellement)
   sont TOUJOURS listés — en plus des projets administrés ici. */
import { PROJECTS as PROJETS_SITE } from "@/lib/site";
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

function formatDateCourte(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fr-FR", { dateStyle: "medium" });
  } catch {
    return iso?.slice(0, 10) ?? "";
  }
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

/* AFFICHAGE INSTANTANÉ (demande de l'éditeur : l'ouverture de
 * l'espace Portfolio prenait trop de temps) : les derniers projets
 * lus restent en MÉMOIRE du module tant que la page est chargée —
 * l'espace se ROUVRE instantanément, le tableau s'affiche dès la
 * première image, et les données fraîches arrivent en arrière-plan
 * (pattern « stale-while-revalidate », comme l'espace Prospects). */
let cacheProjets: { projets: ProjetAdmin[]; siteSupprimes: string[] } | null = null;

/* ------------------------------------------------------------------
 * L'ÉTOILE DU PROJET ÉPINGLÉ DANS LE HERO (demande de l'éditeur) :
 * « le projet dont le mockup est épinglé dans le hero doit porter
 * une seule étoile — la FORME DE L'ÉTOILE DES AVIS — totalement à
 * gauche, devant ; au survol, l'info-bulle informe que ceci est le
 * projet dont le mockup est épinglé dans le hero du site. Quand on
 * épingle un AUTRE projet, l'étoile quitte l'ancien pour venir sur
 * le nouveau ».
 * ------------------------------------------------------------------ */
function EtoileHeroEpinglage() {
  return (
    <span
      className="group/eh relative inline-flex shrink-0"
      aria-label="Projet dont le mockup est épinglé dans le hero du site"
    >
      <Star
        className="h-4 w-4 fill-[#f5b700] text-[#f5b700]"
        aria-hidden="true"
      />
      {/* info-bulle immédiate au survol (même gabarit que les
          boutons d'icône du back-office). */}
      <span
        role="tooltip"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-0 z-50 mb-2 hidden whitespace-nowrap rounded-md border border-[#e4e4e4]/15 bg-[#0f0f0f] px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-[0_6px_20px_rgba(0,0,0,0.5)] transition-opacity duration-150 group-hover/eh:opacity-100 group-focus-within/eh:opacity-100 sm:block"
      >
        Projet dont le mockup est épinglé dans le hero du site
        <span className="absolute left-[10px] top-full -mt-1 h-2 w-2 rotate-45 border-b border-r border-[#e4e4e4]/15 bg-[#0f0f0f]" />
      </span>
    </span>
  );
}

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
  /* amorcée depuis la mémoire au remontage : la liste s'affiche
   * DÈS LA PREMIÈRE IMAGE ; « chargement » ne vaut vrai qu'au tout
   * premier chargement (aucune donnée connue). */
  const [projets, setProjets] = useState<ProjetAdmin[]>(() => cacheProjets?.projets ?? []);
  /* identifiants des réalisations STATIQUES du site
   * supprimées DÉFINITIVEMENT (elles ne s'affichent plus ici). */
  const [siteSupprimes, setSiteSupprimes] = useState<string[]>(() => cacheProjets?.siteSupprimes ?? []);
  const [chargement, setChargement] = useState(() => cacheProjets === null);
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
  const [depublicationSite, setDepublicationSite] = useState<ProjetStatique | null>(null);
  const router = useRouter();
  /* FILTRE DES PROJETS (dropdown « Tous les projets » / « Projets
   * publiés » / « Brouillons ») : ce qu'on sélectionne dans le
   * menu est ce que la liste affiche. */
  const [filtreStatut, setFiltreStatut] = useState<"tous" | "publie" | "brouillon">("tous");

  /* LES MOCKUPS ÉPINGLÉS DU HERO DE L'ACCUEIL : réglage lu avec la
   * liste (portfolio-site/hero.json) et modifié par la modale
   * « Épingler au hero » de chaque projet PUBLIÉ (demande de
   * l'éditeur : choisir le projet du mockup ORDINATEUR et/ou
   * SMARTPHONE du hero). `null` = réglage d'origine (AFRIBAYIT). */
  const [hero, setHero] = useState<{ desktop: string | null; mobile: string | null } | null>(null);
  const [epingleHero, setEpingleHero] = useState<
    { id: string; nom: string; bureau: boolean; mobile: boolean; avecMobile: boolean } | null
  >(null);
  const [epingleHeroEnCours, setEpingleHeroEnCours] = useState(false);

  const charger = useCallback(
    async (silencieux = false) => {
      /* silencieux : la liste reste AFFICHÉE pendant le
       * rafraîchissement arrière-plan (plus de grand spinner à
       * chaque retour dans l'espace). */
      if (!silencieux) setChargement(true);
      try {
        const res = await fetch("/api/admin/projects", { cache: "no-store" });
        /* session expirée : écran de connexion + message clair — plus de
         toast rouge « Portfolio — Non autorisé ». */
        if (res.status === 401) {
          sessionExpiree();
          return;
        }
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          const liste = (data.projets ?? []) as ProjetAdmin[];
          const supprimes = Array.isArray(data.siteSupprimes) ? (data.siteSupprimes as string[]) : [];
          const heroLu =
            data.hero && typeof data.hero === "object"
              ? (data.hero as { desktop: string | null; mobile: string | null })
              : null;
          setProjets(liste);
          setSiteSupprimes(supprimes);
          setHero(heroLu);
          /* la mémoire du module suit : l'espace se rouvrira
           * instantanément. */
          cacheProjets = { projets: liste, siteSupprimes: supprimes };
          /* le compteur du tableau de bord suit TOUJOURS la liste
           * réelle : chaque chargement (entrée dans l'espace,
           * actualisation, action) resynchronise l'option « Portfolio
           * du site ». */
          onProjetsChangent?.();
        } else if (data?.error) {
          toast({ title: "Portfolio", description: data.error, variant: "destructive" });
        }
      } catch {
        toast({ title: "Portfolio", description: "Liste indisponible — réessayez.", variant: "destructive" });
      } finally {
        if (!silencieux) setChargement(false);
      }
    },
    [toast, sessionExpiree, onProjetsChangent],
  );

  useEffect(() => {
    /* données déjà affichées (mémoire) : le rafraîchissement reste
     * EN ARRIÈRE-PLAN — la liste ne disparaît jamais. */
    void charger(cacheProjets !== null);
  }, [charger]);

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
      /* la mémoire suit la mutation : le compteur et la réouverture
       * de l'espace restent JUSTES. */
      if (cacheProjets) {
        cacheProjets = {
          projets: [projet, ...cacheProjets.projets.filter((p) => p.id !== projet.id)],
          siteSupprimes: cacheProjets.siteSupprimes,
        };
      }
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
      if (cacheProjets) {
        cacheProjets = {
          projets: cacheProjets.projets.filter((p) => p.id !== id),
          siteSupprimes:
            site && !cacheProjets.siteSupprimes.includes(id)
              ? [...cacheProjets.siteSupprimes, id]
              : cacheProjets.siteSupprimes,
        };
      }
      onSupprimeProjet?.(id, site);
    },
    [onSupprimeProjet],
  );

  /** CONFIRME L'ÉPINGLAGE AU HERO : ce projet devient le mockup
   * ORDINATEUR et/ou SMARTPHONE de l'accueil — le site public se met
   * à jour dès la confirmation (annuler ne change rien). */
  async function confirmerEpingleHero() {
    if (!epingleHero || epingleHeroEnCours) return;
    setEpingleHeroEnCours(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "hero",
          id: epingleHero.id,
          bureau: epingleHero.bureau,
          mobile: epingleHero.mobile,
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
      setHero(data.hero as { desktop: string | null; mobile: string | null });
      toast({
        title: "Mockups du hero mis à jour",
        description: `« ${epingleHero.nom} » est épinglé${epingleHero.bureau && epingleHero.mobile ? " aux deux appareils" : epingleHero.bureau ? " au mockup ordinateur" : " au mockup smartphone"} du hero du site.`,
      });
      setEpingleHero(null);
    } catch {
      toast({ title: "Épinglage indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setEpingleHeroEnCours(false);
    }
  }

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

  /* LES PROJETS DONT LE MOCKUP EST ÉPINGLÉ DANS LE HERO : le
   * réglage explicite (hero.json — mockup ordinateur et/ou
   * smartphone) ou, à défaut, le RÉGLAGE D'ORIGINE (AFRIBAYIT,
   * celui que le hero affiche quand rien n'est configuré). Chacun
   * de ces projets porte L'ÉTOILE (elle change de projet quand
   * l'épinglage change — demande de l'éditeur). */
  const idsEpinglesHero = new Set<string>(
    hero && (hero.desktop || hero.mobile)
      ? [hero.desktop, hero.mobile].filter((x): x is string => Boolean(x))
      : ["afribayit"],
  );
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
        <div className="flex flex-wrap items-center gap-3">
          <BoutonActualiser onClick={() => void charger(false)} enCours={chargement} titre="Actualiser la liste" />
          <BoutonAction
            variant="principal"
            onClick={() => setEnCreation(true)}
            disabled={!stockageConfigure}
            titre={stockageConfigure ? undefined : "Stockage non configuré (GITHUB_DOCS_TOKEN)"}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ajouter un projet
          </BoutonAction>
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
              <div className="h-[64px] w-[104px] shrink-0 overflow-hidden rounded-lg border border-[#e4e4e4]/12 bg-[#1c1c1c]">
                {projet.desktop ? (
                  <img
                    src={apercuDataUri(projet.desktop)}
                    alt=""
                    width={projet.desktop.largeur}
                    height={projet.desktop.hauteur}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-[#c8c8c8]/50">
                    <ImageIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {/* L'ÉTOILE du projet dont le mockup est ÉPINGLÉ
                      dans le hero — totalement à gauche, devant le
                      nom (demande de l'éditeur). */}
                  {idsEpinglesHero.has(projet.id) ? <EtoileHeroEpinglage /> : null}
                  <p className="font-medium text-white">{projet.nom || "— sans nom —"}</p>
                  {/* UN SEUL badge de
                      statut pour TOUS les projets, administrés comme
                      réalisations du site : « En ligne » quand le
                      projet est publié sur le site (demande de
                      l'éditeur : « il y a le badge publié. Non, ça
                      doit être le badge “en ligne” »), « Brouillon »
                      sinon. */}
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
                {projet.statut === "publie" ? (
                  <BoutonIcone
                    titre="Voir la page du projet sur le site"
                    onClick={() => router.navigate("projet", projet.id)}
                  >
                    <Eye className="h-4 w-4" />
                  </BoutonIcone>
                ) : null}
                {projet.statut === "publie" ? (
                  /* ÉPINGLER AU HERO : ce projet devient le mockup
                     ordinateur et/ou smartphone de l'accueil (demande
                     de l'éditeur) — le bouton est mis en avant quand
                     le projet est déjà épinglé. */
                  <BoutonIcone
                    titre="Épingler dans le hero du site (mockups de l'accueil)"
                    ton={hero && (hero.desktop === projet.id || hero.mobile === projet.id) ? "valide" : "neutre"}
                    onClick={() =>
                      setEpingleHero({
                        id: projet.id,
                        nom: projet.nom,
                        bureau: hero?.desktop === projet.id,
                        mobile: hero?.mobile === projet.id,
                        avecMobile: Boolean(projet.mobile),
                      })
                    }
                  >
                    <Pin className="h-4 w-4" />
                  </BoutonIcone>
                ) : null}
                <BoutonIcone
                  titre="Modifier ce projet"
                  onClick={() => {
                    setEnCreation(false);
                    setEnEdition(projet);
                  }}
                >
                  <Pencil className="h-4 w-4" />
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
                  {/* L'ÉTOILE du projet dont le mockup est ÉPINGLÉ
                      dans le hero (réglage d'origine AFRIBAYIT
                      compris) — totalement à gauche, devant le nom. */}
                  {idsEpinglesHero.has(projet.id) ? <EtoileHeroEpinglage /> : null}
                  <p className="font-medium text-white">{projet.name}</p>
                  {/* le badge devient « En ligne » (demande de
                      l'éditeur : « corrige le texte du badge en
                      ligne, en ligne simplement ») : UN SEUL badge
                      pour tous les projets, peu importe leur
                      origine. */}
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
                  administrés : voir, modifier, dépublier, supprimer. */}
              <div className="flex flex-wrap items-center gap-2">
                <BoutonIcone
                  titre="Voir la page projet du site"
                  onClick={() => router.navigate("projet", projet.id)}
                >
                  <Eye className="h-4 w-4" />
                </BoutonIcone>
                <BoutonIcone
                  titre="Épingler dans le hero du site (mockups de l'accueil)"
                  ton={hero && (hero.desktop === projet.id || hero.mobile === projet.id) ? "valide" : "neutre"}
                  onClick={() =>
                    setEpingleHero({
                      id: projet.id,
                      nom: projet.name,
                      bureau: (hero ?? { desktop: "afribayit", mobile: null }).desktop === projet.id,
                      mobile: (hero ?? { desktop: null, mobile: "afribayit" }).mobile === projet.id,
                      avecMobile: true,
                    })
                  }
                >
                  <Pin className="h-4 w-4" />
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

      {/* ---------- MODALE : ÉPINGLER AU HERO DU SITE ----------
          (demande de l'éditeur : « un bouton sous forme d'icône sur
          les projets publiés ; lorsqu'on clique, un modal va
          s'ouvrir et c'est dans ce modal qu'on pourra configurer si
          on veut choisir ce projet comme le mockup du hero —
          ordinateur, smartphone, ou les deux. On peut cocher et puis
          confirmer, et ce sera changé sur le site ; ou annuler »). */}
      <ModaleContenu
        ouvert={epingleHero !== null}
        titre="Épingler au hero du site"
        sousTitre={
          epingleHero
            ? `« ${epingleHero.nom} » — les mockups épinglés sur le portrait de la page d'accueil.`
            : undefined
        }
        onClose={() => setEpingleHero(null)}
        large="max-w-lg"
        pied={
          <>
            <BoutonAction onClick={() => setEpingleHero(null)} disabled={epingleHeroEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction
              variant="principal"
              onClick={() => void confirmerEpingleHero()}
              disabled={epingleHeroEnCours || (!epingleHero?.bureau && !epingleHero?.mobile)}
            >
              {epingleHeroEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Pin className="h-4 w-4" aria-hidden="true" />}
              Confirmer
            </BoutonAction>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#c8c8c8]">
          Cochez le(s) appareil(s) dont ce projet deviendra le mockup épinglé du hero : il remplacera
          le projet actuel sur chacun. La confirmation modifie le site immédiatement — annuler ne
          change rien.
        </p>
        <div className="mt-4 grid gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={epingleHero?.bureau ?? false}
            onClick={() => setEpingleHero((e) => (e ? { ...e, bureau: !e.bureau } : e))}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
              epingleHero?.bureau
                ? "border-[#22c55e]/60 bg-[#22c55e]/10"
                : "border-[#e4e4e4]/12 bg-[#1c1c1c] hover:border-[#e4e4e4]/35"
            }`}
          >
            <Monitor className="h-5 w-5 shrink-0 text-[#e4e4e4]" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-white">Mockup ORDINATEUR du hero</span>
              <span className="block text-xs text-[#c8c8c8]">le navigateur épinglé en bas à gauche du portrait</span>
            </span>
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border"
              style={{
                borderColor: epingleHero?.bureau ? "#22c55e" : "rgba(228,228,228,0.35)",
                backgroundColor: epingleHero?.bureau ? "#22c55e" : "transparent",
              }}
            >
              {epingleHero?.bureau ? <Check className="h-3.5 w-3.5 text-[#0b2b17]" strokeWidth={3} aria-hidden="true" /> : null}
            </span>
          </button>
          <button
            type="button"
            role="checkbox"
            aria-checked={epingleHero?.mobile ?? false}
            disabled={!epingleHero?.avecMobile}
            onClick={() => setEpingleHero((e) => (e ? { ...e, mobile: !e.mobile } : e))}
            className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
              !epingleHero?.avecMobile
                ? "cursor-not-allowed border-[#e4e4e4]/8 bg-[#1c1c1c] opacity-50"
                : epingleHero?.mobile
                  ? "cursor-pointer border-[#22c55e]/60 bg-[#22c55e]/10"
                  : "cursor-pointer border-[#e4e4e4]/12 bg-[#1c1c1c] hover:border-[#e4e4e4]/35"
            }`}
            title={epingleHero?.avecMobile ? undefined : "Ce projet n'a pas de capture mobile"}
          >
            <Smartphone className="h-5 w-5 shrink-0 text-[#e4e4e4]" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-white">Mockup SMARTPHONE du hero</span>
              <span className="block text-xs text-[#c8c8c8]">
                {epingleHero?.avecMobile
                  ? "le téléphone épinglé en haut à droite du portrait"
                  : "aucune capture mobile pour ce projet"}
              </span>
            </span>
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border"
              style={{
                borderColor: epingleHero?.mobile ? "#22c55e" : "rgba(228,228,228,0.35)",
                backgroundColor: epingleHero?.mobile ? "#22c55e" : "transparent",
              }}
            >
              {epingleHero?.mobile ? <Check className="h-3.5 w-3.5 text-[#0b2b17]" strokeWidth={3} aria-hidden="true" /> : null}
            </span>
          </button>
        </div>
        {hero && (hero.desktop || hero.mobile) ? (
          <p className="mt-3 text-[11px] leading-relaxed text-[#c8c8c8]/60">
            Réglage actuel du hero : ordinateur — {hero.desktop ?? "origine"} · smartphone — {hero.mobile ?? "origine"}.
          </p>
        ) : (
          <p className="mt-3 text-[11px] leading-relaxed text-[#c8c8c8]/60">
            Réglage actuel du hero : AFRIBAYIT aux deux appareils (réglage d'origine).
          </p>
        )}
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
    </div>
  );
}
