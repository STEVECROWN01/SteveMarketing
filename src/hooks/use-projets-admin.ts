"use client";

/**
 * PROJETS DU PORTFOLIO ÉVOLUTIF — HOOK PARTAGÉ.
 *
 * Charge UNE fois (cache au niveau du module + abonnés) la liste des
 * projets PUBLIÉS depuis l'espace admin (GET /api/projects) et la met
 * à la disposition de tous les composants du site : section
 * Réalisations de l'accueil, page Réalisations, pages projet.
 *
 * Tolérance de pannes : échec réseau ou stockage non configuré →
 * liste VIDE silencieuse — le site retombe sur ses projets statiques
 * (src/lib/site.ts), jamais de page cassée.
 *
 * PILOTAGE DES RÉALISATIONS STATIQUES :
 * l'API renvoie aussi `statiquesMasques` (identifiants des
 * réalisations du code du site supprimées définitivement ou
 * converties en brouillon depuis l'espace admin). Dans la liste
 * combinée, un projet statique masqué disparaît ; un projet statique
 * administré (même identifiant) est REMPLACÉ par sa version admin à
 * sa position d'origine (le hero, qui référence PROJECTS[2] par
 * index, reste stable).
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLang, useSite, traduit } from "@/i18n";
import { PROJECTS } from "@/lib/site";
import type { ProjetPublic, TraductionProjet } from "@/lib/portfolio/types";

/** Projet au format du site (voir ProjectCard / pages). */
export type ProjetSite = {
  id: string;
  name: string;
  category: string;
  description: string;
  cta: string;
  url: string;
  desktop: string;
  desktop2x?: string;
  desktopSmall?: string;
  mobile?: string;
  mobile2x?: string;
  /** Dimensions réelles (admin) pour la réserve de place — zéro CLS. */
  largeurDesktop?: number;
  hauteurDesktop?: number;
  largeurMobile?: number | null;
  hauteurMobile?: number | null;
};

/* ------------------------------------------------------------------ */
/* Magasin partagé (une requête pour toute l'application) */
/* ------------------------------------------------------------------ */

type Etat = "vide" | "chargement" | "pret" | "erreur";

let projets: ProjetPublic[] = [];
/* identifiants des réalisations STATIQUES masquées
 * (supprimées définitivement ou converties en brouillon). */
let masques: string[] = [];
let etat: Etat = "vide";
const abonnes = new Set<(projets: ProjetPublic[]) => void>();

function notifier() {
  for (const abonne of abonnes) abonne(projets);
}

async function charger() {
  etat = "chargement";
  try {
    const res = await fetch("/api/projects", { cache: "no-store" });
    const data = await res.json().catch(() => null);
    projets = res.ok && data?.ok ? ((data.projets ?? []) as ProjetPublic[]) : [];
    masques =
      res.ok && Array.isArray(data?.statiquesMasques) ? (data.statiquesMasques as string[]) : [];
    etat = "pret";
  } catch {
    projets = [];
    masques = [];
    etat = "erreur";
  }
  notifier();
}

/** Force un rechargement (après une publication, depuis l'admin). */
export function rafraichirProjetsAdmin() {
  if (etat === "chargement") return;
  charger();
}

/** Projets publiés depuis l'admin + état de chargement.
 * (L'état initial capture le magasin AU MONTAGE ; les mises à
 * jour arrivent par l'abonnement — jamais de setState direct dans
 * l'effet.) expose AUSSI les identifiants des projets
 * statiques masqués (l'espace admin pilote les réalisations * code du site : modification, dépublication, suppression). */
export function useProjetsAdmin(): {
  projets: ProjetPublic[];
  masques: string[];
  chargement: boolean;
} {
  const [liste, setListe] = useState<ProjetPublic[]>(projets);
  const [masquesCourants, setMasquesCourants] = useState<string[]>(masques);
  useEffect(() => {
    const abonne = (nouvelles: ProjetPublic[]) => setListe(nouvelles);
    abonnes.add(abonne);
    if (etat === "vide") charger();
    return () => {
      abonnes.delete(abonne);
    };
  }, []);
  return { projets: liste, masques: masquesCourants, chargement: etat !== "pret" };
}

/* ------------------------------------------------------------------ */
/* Liste COMBINÉE : projets statiques (traduits) + projets admin */
/* ------------------------------------------------------------------ */

/** Version anglaise d'un champ admin (retombe sur le français).
 * « ce n'est pas à moi de mettre la version
 * anglaise lors de l'ajout du projet : c'est le site qui s'occupe de
 * ça, qui traduit ça » : plus de champs anglais dans le back-office —
 * le champ anglais manuel disparaît, et le SITE traduit lui-même les
 * textes du projet (couche de traduction globale : une traduction
 * présente s'applique, sinon le texte français reste affiché). */
function tradAdmin<T extends keyof TraductionProjet>(
  p: ProjetPublic,
  champ: T,
  langue: string,
): string {
  const texte = String(p[champ as keyof ProjetPublic] ?? "");
  if (langue === "en") {
    const manuelle = p.en?.[champ];
    if (typeof manuelle === "string" && manuelle.trim()) return manuelle;
  }
  return traduit(texte, langue === "en" ? "en" : "fr");
}

/** Un projet ADMIN au format du site (ProjetSite). */
function versProjetSite(p: ProjetPublic, lang: string): ProjetSite {
  return {
    id: p.id,
    name: tradAdmin(p, "nom", lang),
    category: tradAdmin(p, "categorie", lang),
    description: tradAdmin(p, "description", lang),
    cta: tradAdmin(p, "cta", lang) || "Voir Le Site",
    url: p.url,
    desktop: p.desktop,
    mobile: p.mobile ?? undefined,
    largeurDesktop: p.largeurDesktop,
    hauteurDesktop: p.hauteurDesktop,
    largeurMobile: p.largeurMobile,
    hauteurMobile: p.hauteurMobile,
  };
}

/** TOUS les projets du site : les QUATRE projets statiques (ordre et
 * indices préservés — le hero référence PROJECTS[2]) suivis des
 * projets publiés depuis l'admin, dans l'ordre chronologique. Les
 * textes suivent la langue courante (traduction pour les statiques,
 * champs anglais optionnels pour les admin).
 *
 * PILOTAGE DES RÉALISATIONS STATIQUES DEPUIS L'ADMIN :
 * - un projet statique SUPPRIMÉ ou DÉPUBLIÉ (converti en brouillon)
 * n'apparaît plus (statiquesMasques) ;
 * - un projet statique MODIFIÉ depuis l'admin est REMPLACÉ, à SA
 * POSITION D'ORIGINE, par sa version administrée (même
 * identifiant) — l'ordre des réalisations ne bouge pas ;
 * - les autres projets admin s'ajoutent à la suite. */
export function useTousLesProjets(): {
  projets: ProjetSite[];
  chargement: boolean;
} {
  const { lang } = useLang();
  const { PROJECTS } = useSite();
  const { projets: admin, masques, chargement } = useProjetsAdmin();

  const tous = useMemo<ProjetSite[]>(() => {
    const statiques: ProjetSite[] = (PROJECTS as unknown as ProjetSite[])
      /* réalisations statiques masquées (supprimées / dépubliées) : hors site */
      .filter((p) => !masques.includes(p.id))
      .map((p) => {
        /* réalisation statique administrée : la version admin la
           remplace (même position, textes mis à jour, nouvelles
           captures éventuelles) */
        const remplacement = admin.find((a) => a.id === p.id);
        if (remplacement) return versProjetSite(remplacement, lang);
        return {
          ...p,
          desktop: String(p.desktop),
          mobile: p.mobile ? String(p.mobile) : undefined,
        } as ProjetSite;
      });
    const dynamiques: ProjetSite[] = admin
      /* les projets admin qui remplacent une réalisation statique sont
         déjà affichés à la position de l'original — pas de doublon */
      .filter((p) => !(PROJECTS as unknown as { id: string }[]).some((st) => st.id === p.id))
      .map((p) => versProjetSite(p, lang));
    return [...statiques, ...dynamiques];
  }, [PROJECTS, admin, masques, lang]);

  return { projets: tous, chargement };
}

/* ------------------------------------------------------------------
 * LES DEUX MOCKUPS ÉPINGLÉS DU HERO (configurables depuis l'espace
 * Portfolio du back-office — demande de l'éditeur : « je peux
 * définir le mockup du site qui sera affiché au niveau des mockups
 * épinglés du hero »).
 *
 * VOLET 56 — LE MODÈLE INDÉPENDANT PAR APPAREIL (demande de
 * l'éditeur : « on peut mettre un projet sur le mockup desktop
 * épinglé et mettre un autre projet sur le mockup mobile épinglé.
 * Et si on désélectionne le projet d'un mockup et on sauvegarde,
 * puisque aucun projet n'est épinglé dessus, le mockup affichera
 * un affichage par défaut ») : le réglage porte l'identifiant de
 * SON projet par appareil — ou NULL (mockup VIDE, ÉCRAN PAR
 * DÉFAUT). SANS réglage enregistré, le repli reste le projet
 * d'ORIGINE — AFRIBAYIT — sur les deux appareils (le design
 * initial du site) : le rendu de PREMIÈRE image reste toujours le
 * réglage d'origine, la configuration arrive pendant l'animation
 * d'apparition des mockups, sans saut.
 * ------------------------------------------------------------------ */

/** Un mockup épinglé du hero : l'image et ses candidats, le nom du
 * projet (texte alternatif) et l'URL réelle du site — `vide`
 * marque l'ÉCRAN PAR DÉFAUT (aucun projet épinglé sur cet appareil :
 * le cadre s'affiche, sans capture de site). */
export type MockupHero = {
  src: string;
  src2x?: string;
  srcSmall?: string;
  srcSmallWidth?: number;
  nom: string;
  url: string;
  width: number;
  height: number;
  /** Aucun projet épinglé : le mockup affiche l'écran par défaut. */
  vide?: boolean;
};

/** Le réglage hero servi par l'API (partagé par les abonnés) — chaque
 * appareil porte SON projet ou null (vide). */
let heroPartage: { desktop: string | null; mobile: string | null } | null = null;

/** LE MOCKUP VIDE (volet 56) — l'appareil sans projet épinglé : le
 * cadre reste aux MÊMES dimensions (zéro saut de mise en page) et
 * l'écran affiche l'ÉCRAN PAR DÉFAUT du hero (quadrillage discret,
 * voir .mockup-ecran-defaut de globals.css — rendu par
 * BrowserMockup / PhoneMockup quand `src` est vide). */
function mockupVide(cle: "desktop" | "mobile"): MockupHero {
  return cle === "desktop"
    ? { src: "", nom: "", url: "", width: 640, height: 400, vide: true }
    : { src: "", nom: "", url: "", width: 290, height: 628, vide: true };
}

/** Le mockup d'origine du hero : AFRIBAYIT (la plateforme
 * immobilière) — desktop et mobile présentent le MÊME projet. */
function mockupOrigine(cle: "desktop" | "mobile"): MockupHero {
  const afribayit = (PROJECTS as unknown as Record<string, unknown>[]).find((p) => p.id === "afribayit") ??
    (PROJECTS as unknown as Record<string, unknown>[])[(PROJECTS as unknown as unknown[]).length - 1];
  const lire = (cle: string): string | undefined => {
    const v = afribayit[cle];
    return typeof v === "string" ? v : undefined;
  };
  if (cle === "desktop") {
    return {
      src: lire("desktop") ?? "",
      src2x: lire("desktop2x"),
      srcSmall: lire("desktopSmall"),
      srcSmallWidth: 640,
      nom: String(afribayit.name ?? ""),
      url: String(afribayit.url ?? ""),
      width: 640,
      height: 400,
    };
  }
  return {
    src: lire("mobile") ?? "",
    src2x: lire("mobile2x"),
    srcSmall: lire("mobileSmall"),
    srcSmallWidth: 290,
    nom: String(afribayit.name ?? ""),
    url: String(afribayit.url ?? ""),
    width: 290,
    height: 628,
  };
}

/** Les DEUX mockups épinglés du hero : bureau (coin bas-gauche) et
 * mobile (coin haut-droit). Le réglage du back-office est appliqué
 * dès qu'il arrive : chaque appareil porte SON projet — ou AUCUN
 * (null : écran par défaut). Sans réglage enregistré, l'ORIGINE
 * (AFRIBAYIT) présente le même projet sur les deux appareils. */
export function useMockupsHero(): { bureau: MockupHero; mobile: MockupHero } {
  const { lang } = useLang();
  const { projets } = useProjetsAdmin();
  const [reglage, setReglage] = useState<{ desktop: string | null; mobile: string | null } | null>(heroPartage);

  /* LE RÉGLAGE HERO, EN TEMPS RÉEL (demande de l'éditeur : «
   * lorsqu'on effectue ce changement, ça doit immédiatement et
   * automatiquement être vu sur le site » — volet 56 : « quand on
   * sauvegarde, que ça mette à jour automatiquement dans le hero,
   * c'est-à-dire en temps réel ») : le petit endpoint
   * /api/projects/hero (le réglage SEUL — aucune liste, aucune
   * image) est sondé au montage, toutes les 20 s, et à chaque
   * RETOUR SUR L'ONGLET (visibilité OU focus de la fenêtre) — un
   * épinglage changé dans le back-office apparaît sur le hero du
   * site OUVERT, sans rechargement. */
  useEffect(() => {
    let annule = false;
    const sonder = async () => {
      try {
        const res = await fetch("/api/projects/hero", { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as {
          hero?: { desktop: string | null; mobile: string | null } | null;
        } | null;
        if (annule || !data) return;
        if (data.hero) {
          heroPartage = data.hero;
          setReglage(data.hero);
        } else {
          /* aucun réglage : le hero revient à l'origine. */
          heroPartage = null;
          setReglage(null);
        }
      } catch {
        /* silencieux : le repli courant reste affiché */
      }
    };
    void sonder();
    const minuteur = setInterval(() => void sonder(), 20_000);
    const auRetour = () => {
      if (document.visibilityState === "visible") void sonder();
    };
    document.addEventListener("visibilitychange", auRetour);
    window.addEventListener("focus", auRetour);
    return () => {
      annule = true;
      clearInterval(minuteur);
      document.removeEventListener("visibilitychange", auRetour);
      window.removeEventListener("focus", auRetour);
    };
  }, []);

  const versMockup = useCallback(
    (cle: "desktop" | "mobile"): MockupHero => {
      const id = reglage?.[cle];
      /* PAS de réglage enregistré : l'ORIGINE (AFRIBAYIT) reste sur
       * les deux appareils (le design initial du site). */
      if (!reglage) return mockupOrigine(cle);
      /* Le réglage existe : un appareil SANS projet (null) affiche
       * l'ÉCRAN PAR DÉFAUT — la désélection du back-office est
       * RÉELLE (volet 56). */
      if (id === null) return mockupVide(cle);
      /* le projet réglé : parmi les projets STATIQUES ou les projets
       * admin publiés (traduits) — sinon repli d'origine. */
      const statique = (PROJECTS as unknown as Record<string, unknown>[]).find((p) => p.id === id);
      const dynamique = projets.find((p) => p.id === id) as unknown as Record<string, unknown> | undefined;
      const source: Record<string, unknown> = (statique ?? dynamique) as Record<string, unknown>;
      if (!source) return mockupOrigine(cle);
      const lire = (cle2: string): string | undefined => {
        const v = source[cle2];
        return typeof v === "string" ? v : undefined;
      };
      const nom = String(source.name ?? source.nom ?? "");
      if (cle === "desktop") {
        return {
          src: lire("desktop") ?? "",
          src2x: lire("desktop2x"),
          srcSmall: lire("desktopSmall"),
          srcSmallWidth: 640,
          nom,
          url: String(source.url ?? ""),
          width: 640,
          height: 400,
        };
      }
      return {
        src: lire("mobile") ?? lire("desktop") ?? "",
        src2x: lire("mobile2x"),
        srcSmall: lire("mobileSmall"),
        srcSmallWidth: 290,
        nom,
        url: String(source.url ?? ""),
        width: 290,
        height: 628,
      };
    },
    [reglage, projets],
  );

  /* le nom suit la langue courante (projets admin traduits). */
  useEffect(() => {
    /* la langue change le nom des projets admin : rien à faire, le
     * recalcul passe par versMockup — dépendance lang. */
  }, [lang]);

  return useMemo(
    () => ({ bureau: versMockup("desktop"), mobile: versMockup("mobile") }),
    [versMockup],
  );
}

/* ------------------------------------------------------------------ */
/* LES IMAGES DU HERO (volet 59) — le portrait de l'éditeur, en deux */
/* versions : ORDINATEUR (format vertical) et MOBILE/TABLETTE (format */
/* horizontal), configurables depuis le bouton « Synthèse » de       */
/* l'espace Portfolio du back-office.                                 */
/* ------------------------------------------------------------------ */

/** Les images du hero telles que servies par l'API — chaque champ
 * est une DATA URL ou null (champ absent ou non configuré : le hero
 * garde son image d'ORIGINE, celle des fichiers du site). */
export type ImagesHeroSite = { desktop: string | null; mobile: string | null };

/* état partagé (une seule sonde pour tous les hero ouverts). */
let imagesHeroPartagees: ImagesHeroSite | null = null;

/** LES IMAGES DU HERO, EN TEMPS RÉEL (volet 59, demande de
 * l'éditeur : « lorsqu'on fait la modification d'une image, de
 * l'image desktop ou de l'image mobile et qu'on sauvegarde dans le
 * modal, mon image qui est dans le hero du site doit se mettre à
 * jour automatiquement… automatiquement comme les mockups épinglés
 * du hero ») : le petit endpoint /api/hero-images est sondé au
 * montage, toutes les 20 s, et à chaque RETOUR SUR L'ONGLET
 * (visibilité OU focus) — une image changée depuis le back-office
 * apparaît sur le hero du site OUVERT, sans rechargement.
 * null (ou un champ null) : le hero affiche son image d'origine. */
export function useImagesHero(): ImagesHeroSite | null {
  const [images, setImages] = useState<ImagesHeroSite | null>(imagesHeroPartagees);

  useEffect(() => {
    let annule = false;
    const sonder = async () => {
      try {
        const res = await fetch("/api/hero-images", { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as {
          images?: ImagesHeroSite | null;
        } | null;
        if (annule || !data) return;
        imagesHeroPartagees = data.images ?? null;
        setImages(data.images ?? null);
      } catch {
        /* silencieux : l'image courante reste affichée */
      }
    };
    void sonder();
    const minuteur = setInterval(() => void sonder(), 20_000);
    const auRetour = () => {
      if (document.visibilityState === "visible") void sonder();
    };
    document.addEventListener("visibilitychange", auRetour);
    window.addEventListener("focus", auRetour);
    return () => {
      annule = true;
      clearInterval(minuteur);
      document.removeEventListener("visibilitychange", auRetour);
      window.removeEventListener("focus", auRetour);
    };
  }, []);

  return images;
}

/* ------------------------------------------------------------------
 * LA CAPTURE AUTOMATIQUE « EN DIRECT » D'UN PROJET (volet 60,
 * demande de l'éditeur : « sur un de mes projets réalisés, j'ai
 * récemment effectué des modifications sur le site. Mais quand je
 * viens sur mon portfolio… ça garde la version ancienne. Ça doit
 * être automatisé en temps réel ») : le serveur RECAPTURE
 * périodiquement le site réel (portfolio-site/captures-live.json)
 * et la page de présentation du projet suit SANS RECHARGEMENT.
 *
 * Le petit endpoint /api/projects/<id>/live (l'ÉTAT seul — aucun
 * octet d'image : l'instant de prise et les dimensions) est sondé
 * au montage, toutes les 20 s, et à chaque RETOUR SUR L'ONGLET
 * (visibilité OU focus) — exactement comme les mockups épinglés et
 * les images du hero. Quand `instant` change (une recapture a
 * atterri), la page sert l'image par /api/projects/<id>/<slot>?v=
 * <instant> : l'image change en direct.
 * ------------------------------------------------------------------ */

/** L'état de la capture automatique d'un projet — null : aucune
 * capture automatique (la page garde les images d'origine). */
export type CaptureLiveSite = {
  /** Instant de la prise (epoch ms) — jeton de fraîcheur des URLs. */
  instant: number;
  largeurDesktop: number | null;
  hauteurDesktop: number | null;
  largeurMobile: number | null;
  hauteurMobile: number | null;
};

/* état partagé par identifiant de projet (une sonde par page ouverte). */
const capturesLivePartagees: Record<string, CaptureLiveSite | null> = {};

/* Le DÉCLENCHEMENT de la recapture synchrone (?capturer=1) : une
 * seule requête par session et par projet — la capture demande 20 à
 * 40 s au serveur (Chromium à froid) ; le sondage continue pendant
 * qu'elle vole, et le résultat y est vu dès qu'il atterrit. Le
 * travail APRÈS la réponse (after()) a été mesuré en production :
 * l'hébergeur le coupe ~30 s après la réponse — c'est donc la PAGE
 * qui maintient la requête ouverte, la fonction garde sa marge. */
const capturesDeclenchees = new Set<string>();
function declencherCapture(id: string) {
  if (capturesDeclenchees.has(id)) return;
  capturesDeclenchees.add(id);
  fetch(`/api/projects/${encodeURIComponent(id)}/live?capturer=1`, { cache: "no-store" })
    .then((r) => r.json().catch(() => null))
    .then((data) => {
      /* La capture a répondu : si elle a réussi, l'état est
       * immédiatement propagé (pas besoin d'attendre le sondage) ;
       * si elle a échoué, la session ne la relancera pas (le
       * marqueur reste — la prochaine visite réessaiera). */
      if (data?.ok && typeof data.instant === "number") {
        capturesLivePartagees[id] = {
          instant: data.instant,
          largeurDesktop: data.desktop?.largeur ?? null,
          hauteurDesktop: data.desktop?.hauteur ?? null,
          largeurMobile: data.mobile?.largeur ?? null,
          hauteurMobile: data.mobile?.hauteur ?? null,
        };
        abonnesCaptureLive();
      }
    })
    .catch(() => {
      /* réseau coupé (onglet fermé…) : la prochaine visite
       * réessaiera. */
      capturesDeclenchees.delete(id);
    });
}

/* Les abonnés du hook — notifiés quand la capture synchrone
 * atterrit avant le prochain sondage. */
const abonnesCapturesLive = new Set<() => void>();
function abonnesCaptureLive() {
  for (const abonne of abonnesCapturesLive) abonne();
}

/** LA CAPTURE AUTOMATIQUE D'UN PROJET, EN TEMPS RÉEL : sonde
 * /api/projects/<id>/live (20 s + retour sur l'onglet), DÉCLENCHE la
 * recapture quand elle manque ou périmée, et expose l'instant de
 * prise — la page s'en sert pour ses URLs d'images (?v=<instant>) et
 * leurs dimensions réelles.
 *
 * VOLET 82 — RÈGLES DES HOOKS : l'identifiant peut être NULL (projet
 * inconnu ou liste en cours de chargement) — le hook reste INACTIF
 * (aucun sondage) et la page peut l'appeler AVANT ses retours
 * conditionnels, comme l'exigent les règles des hooks (avant :
 * useCaptureLive(project.id) APRÈS des « return » conditionnels —
 * erreur react-hooks/rules-of-hooks, déséquilibre des hooks). */
export function useCaptureLive(id: string | null): CaptureLiveSite | null {
  /* L'état porte l'IDENTIFIANT qu'il décrit : quand l'identifiant
   * change (null → projet, projet → autre), la valeur affichée se
   * recalculera depuis le cache partagé au prochain rendu — sans
   * setState dans le corps d'un effet (règle react-hooks). */
  const [etat, setEtat] = useState<{ id: string | null; valeur: CaptureLiveSite | null }>({
    id,
    valeur: id ? (capturesLivePartagees[id] ?? null) : null,
  });

  useEffect(() => {
    /* Identifiant NULL : aucun sondage, aucune capture — le hook
     * reste inactif (projet inconnu / chargement). */
    if (!id) return;
    const abonne = () => setEtat({ id, valeur: capturesLivePartagees[id] ?? null });
    abonnesCapturesLive.add(abonne);
    let annule = false;
    const sonder = async () => {
      try {
        const res = await fetch(`/api/projects/${encodeURIComponent(id)}/live`, {
          cache: "no-store",
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          capturable?: boolean;
          instant?: number | null;
          desktop?: { largeur?: number; hauteur?: number } | null;
          mobile?: { largeur?: number; hauteur?: number } | null;
        } | null;
        if (annule || !data?.ok) return;
        const nouvelle: CaptureLiveSite | null = data.instant
          ? {
              instant: data.instant,
              largeurDesktop: data.desktop?.largeur ?? null,
              hauteurDesktop: data.desktop?.hauteur ?? null,
              largeurMobile: data.mobile?.largeur ?? null,
              hauteurMobile: data.mobile?.hauteur ?? null,
            }
          : null;
        capturesLivePartagees[id] = nouvelle;
        setEtat({ id, valeur: nouvelle });
        /* Aucune capture (ou périmée) sur un projet recapturable :
         * LA PAGE DÉCLENCHE la recapture synchrone — une fois par
         * session. */
        if (!nouvelle && data.capturable) declencherCapture(id);
      } catch {
        /* silencieux : l'état courant reste affiché */
      }
    };
    void sonder();
    const minuteur = setInterval(() => void sonder(), 20_000);
    const auRetour = () => {
      if (document.visibilityState === "visible") void sonder();
    };
    document.addEventListener("visibilitychange", auRetour);
    window.addEventListener("focus", auRetour);
    return () => {
      annule = true;
      clearInterval(minuteur);
      abonnesCapturesLive.delete(abonne);
      document.removeEventListener("visibilitychange", auRetour);
      window.removeEventListener("focus", auRetour);
    };
  }, [id]);

  /* L'identifiant a changé depuis le dernier rendu : la valeur du
   * cache partagé fait foi le temps que l'état se resynchronise. */
  if (etat.id !== id) return id ? (capturesLivePartagees[id] ?? null) : null;
  return etat.valeur;
}
