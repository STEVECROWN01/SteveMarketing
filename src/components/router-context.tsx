"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { PAGES, PROJECTS } from "@/lib/site";
import { traduit, traduitModele, useLang } from "@/i18n";
import {
  PAGE_KEYS,
  parseChemin,
  cheminDe,
  type AppPage,
  type EtatRoute,
} from "@/lib/routes";

/**
 * Routeur applicatif du site — VOLET 40 (30/11/2026) : URLs RÉELLES.
 *
 * AVANT : pages virtuelles derrière un fragment (#/methode…) — le
 * serveur ne voyait JAMAIS la page demandée (un seul HTML pour tout
 * le site, celui de l'accueil) : Google n'indexait que la racine,
 * chaque chargement direct attendait l'hydratation (écran d'amorçage),
 * et les métadonnées n'étaient posées que côté client.
 *
 * MAINTENANT : chaque page vit sous sa PROPRE URL (/methode,
 * /referencement-seo, /contact, /projet/<id>…) servie par la route
 * attrape-tout src/app/[...slug]/page.tsx : HTML et métadonnées
 * (title, description, Open Graph, canonical) RENDUS CÔTÉ SERVEUR
 * pour chaque URL — indexables sans exécuter JavaScript. La
 * navigation interne reste un SPA : history.pushState + popstate,
 * transitions et préchargements inchangés. Les ancres de section
 * deviennent des fragments NATURELS (/methode#etapes) au lieu
 * d'un second segment de chemin.
 *
 * L'API publique est inchangée (page/section/navigate/href) : les
 * 60+ points d'appel du site n'ont pas bougé. Anciens alias
 * conservés en REDIRECTION serveur : /processus et /services →
 * /methode, /accueil → /.
 */

type RouterState = EtatRoute;

interface RouterContextValue extends RouterState {
  navigate: (page: AppPage, section?: string | null) => void;
  href: (page: AppPage, section?: string | null) => string;
}

const RouterContext = createContext<RouterContextValue | null>(null);

/* ---------- Garde-fou anti-écrasement des métadonnées ----------
   (volet 18/11) : avec les URLs réelles du volet 40, le SERVEUR pose
   déjà les bonnes métadonnées pour chaque URL — la garde ne sert plus
   qu'aux changements de LANGUE (PAGES est traduit côté client) et
   reste un filet si une écriture externe survenait. Boucle
   impossible : on n'écrit QUE si la valeur diffère de l'attendue. */
let metaAttendue: { titre: string; description: string } | null = null;
let metaGardeInstallee = false;

function installerGardeMeta(): void {
  if (metaGardeInstallee || typeof document === "undefined") return;
  metaGardeInstallee = true;
  const reappliquer = () => {
    if (!metaAttendue) return;
    const titre = document.querySelector("title");
    if (titre && titre.textContent !== metaAttendue.titre) {
      titre.textContent = metaAttendue.titre;
    }
    const cibles: Array<[string, string]> = [
      ['meta[name="description"]', metaAttendue.description],
      ['meta[property="og:title"]', metaAttendue.titre],
      ['meta[property="og:description"]', metaAttendue.description],
      ['meta[name="twitter:title"]', metaAttendue.titre],
      ['meta[name="twitter:description"]', metaAttendue.description],
    ];
    for (const [sel, attendu] of cibles) {
      const el = document.querySelector(sel);
      if (el && el.getAttribute("content") !== attendu) {
        el.setAttribute("content", attendu);
      }
    }
  };
  new MutationObserver(reappliquer).observe(document.head, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["content"],
  });
}

export function RouterProvider({
  children,
  pageInitial,
}: {
  children: React.ReactNode;
  /* État de route rendu par le SERVEUR pour CETTE URL (volet 40) :
   * l'HTML envoyé au visiteur et aux crawlers est celui de la BONNE
   * page — plus d'écran d'amorçage, plus de remplacement après
   * hydratation. */
  pageInitial: RouterState;
}) {
  const [state, setState] = useState<RouterState>(pageInitial);
  const { lang } = useLang();

  /* popstate : boutons précédent/suivant du navigateur (et les
   * pushState d'ailleurs). L'état suit TOUJOURS l'URL affichée. */
  useEffect(() => {
    const onPop = () => setState(parseChemin(window.location.pathname, window.location.hash));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /* Métadonnées au changement de langue : PAGES est traduit via
   * traduit() — la langue courante ré-écrit les méta de la page
   * affichée (le serveur, lui, sert toujours le français). */
  useEffect(() => {
    const applyMeta = (title: string, description: string) => {
      metaAttendue = { titre: title, description };
      installerGardeMeta();
      document.title = title;
      const setContent = (selector: string, value: string) => {
        document
          .querySelectorAll(selector)
          .forEach((el) => el.setAttribute("content", value));
      };
      setContent('meta[name="description"]', description);
      setContent('meta[property="og:title"]', title);
      setContent('meta[property="og:description"]', description);
      setContent('meta[name="twitter:title"]', title);
      setContent('meta[name="twitter:description"]', description);
    };
    if (state.page === "projet") {
      const project = PROJECTS.find((p) => p.id === state.section);
      applyMeta(
        project
          ? traduitModele("{name} — Projet web | Stevens Akpovi", { name: project.name }, lang)
          : traduit("Réalisations — Projets web | Stevens Akpovi", lang),
        project ? traduit(project.description, lang) : traduit(PAGES.realisations.description, lang)
      );
      return;
    }
    const meta = state.page !== "admin" ? PAGES[PAGE_KEYS[state.page] as keyof typeof PAGES] : null;
    if (meta) {
      applyMeta(traduit(meta.title, lang), traduit(meta.description, lang));
    }
  }, [state.page, state.section, lang]);

  /* Défilement après changement de page : ancre de section si le
   * fragment en porte une, sinon retour en haut. Réessaie jusqu'à ce
   * que la section existe (transition de page, borné ~1 s). */
  useEffect(() => {
    let tries = 0;
    let rafId = 0;
    const attempt = () => {
      if (state.section && state.page !== "projet") {
        const el = document.getElementById(state.section);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        if (tries++ < 60) {
          rafId = requestAnimationFrame(attempt);
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    rafId = requestAnimationFrame(attempt);
    return () => cancelAnimationFrame(rafId);
  }, [state.page, state.section]);

  const navigate = useCallback((page: AppPage, section: string | null = null) => {
    const cible = cheminDe(page, section);
    const courant = `${window.location.pathname}${window.location.hash}`;
    if (courant === cible) {
      // Même cible : forcer l'ancrage / le retour en haut
      if (section) {
        const el = document.getElementById(section);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    /* URL réelle : pushState — aucun rechargement, l'état React
     * prend le relais (transitions et préchargements inchangés). */
    window.history.pushState(null, "", cible);
    setState({ page, section });
  }, []);

  const href = useCallback((page: AppPage, section: string | null = null) => {
    return cheminDe(page, section);
  }, []);

  const value = useMemo<RouterContextValue>(
    () => ({ ...state, navigate, href }),
    [state, navigate, href]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRouter doit être utilisé dans RouterProvider");
  return ctx;
}

/* Ré-exports pour les consommateurs historiques (Marketing.tsx
 * importe le type AppPage d'ici ; PAGE_KEYS reste exposé). */
export { PAGE_KEYS } from "@/lib/routes";
export type { AppPage } from "@/lib/routes";
