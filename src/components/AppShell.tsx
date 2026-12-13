"use client";

import React, { Suspense, useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RouterProvider, useRouter, type AppPage } from "@/components/router-context";
import { CalendlyProvider } from "@/components/calendly/CalendlyContext";
import { LangProvider } from "@/i18n";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
/* VOLET 71 — le bouton flèche de retour en haut (fixé en bas à
   droite, apparaît loin du top). */
import { RetourHaut } from "@/components/layout/RetourHaut";
import { HomePage } from "@/components/home/HomePage";
import { InteractionCouleurs } from "@/components/media/InteractionCouleurs";
import { Toaster } from "@/components/ui/toaster";
import { SmoothScroll } from "@/components/motion/SmoothScroll";

/**
 * Coquille applicative.
 *
 * Le serveur connaît désormais la page demandée (route attrape-tout
 * src/app/[...slug]/page.tsx) et la passe en `pageInitial` : l'HTML
 * SSR est celui de LA BONNE PAGE — plus besoin de l'écran d'amorçage
 * des liens profonds du (le serveur ne voyait pas le
 * fragment ; il voit le chemin).
 *
 * Performance : seule la page d'accueil est dans le paquet
 * initial ; les autres pages sont des morceaux chargés à la demande
 * (React.lazy) puis PRÉCHARGÉS à l'inactivité.
 */

/* Pages secondaires — morceaux séparés, préchargés à l'inactivité. */
const ProcessPage = React.lazy(() =>
  import("@/components/pages/ProcessPage").then((m) => ({ default: m.ProcessPage })),
);
const SeoPage = React.lazy(() =>
  import("@/components/pages/SeoPage").then((m) => ({ default: m.SeoPage })),
);
const MetaAdsPage = React.lazy(() =>
  import("@/components/pages/MetaAdsPage").then((m) => ({ default: m.MetaAdsPage })),
);
const PortfolioPage = React.lazy(() =>
  import("@/components/pages/PortfolioPage").then((m) => ({ default: m.PortfolioPage })),
);
const ProjectPage = React.lazy(() =>
  import("@/components/pages/ProjectPage").then((m) => ({ default: m.ProjectPage })),
);
const AboutPage = React.lazy(() =>
  import("@/components/pages/AboutPage").then((m) => ({ default: m.AboutPage })),
);
const ContactPage = React.lazy(() =>
  import("@/components/pages/ContactPage").then((m) => ({ default: m.ContactPage })),
);
const DevisPage = React.lazy(() =>
  import("@/components/pages/DevisPage").then((m) => ({ default: m.DevisPage })),
);
const AuditPage = React.lazy(() =>
  import("@/components/pages/AuditPage").then((m) => ({ default: m.AuditPage })),
);
const CallBookingPage = React.lazy(() =>
  import("@/components/pages/CallBookingPage").then((m) => ({ default: m.CallBookingPage })),
);
const LegalPage = React.lazy(() =>
  import("@/components/pages/LegalPage").then((m) => ({ default: m.LegalPage })),
);
/* VOLET 64 — LA PAGE POLITIQUE DE CONFIDENTIALITÉ (RGPD). */
const PolitiquePage = React.lazy(() =>
  import("@/components/pages/PolitiquePage").then((m) => ({ default: m.PolitiquePage })),
);
/* VOLET 75 — LA PAGE CONDITIONS GÉNÉRALES (CGU, checklist de mise en ligne). */
const CguPage = React.lazy(() =>
  import("@/components/pages/CguPage").then((m) => ({ default: m.CguPage })),
);
const AvisPage = React.lazy(() =>
  import("@/components/pages/AvisPage").then((m) => ({ default: m.AvisPage })),
);
const AdminPage = React.lazy(() =>
  import("@/components/pages/AdminPage").then((m) => ({ default: m.AdminPage })),
);

/** Préchargement à l'inabilité : navigations instantanées sans rien
 * ajouter au chargement initial (déclenché APRÈS le LCP — 28/11). */
const PREFETCH_PAGES = [
  () => import("@/components/pages/ProcessPage"),
  () => import("@/components/pages/SeoPage"),
  () => import("@/components/pages/MetaAdsPage"),
  () => import("@/components/pages/PortfolioPage"),
  () => import("@/components/pages/ProjectPage"),
  () => import("@/components/pages/AboutPage"),
  () => import("@/components/pages/ContactPage"),
  () => import("@/components/pages/DevisPage"),
  () => import("@/components/pages/AuditPage"),
  () => import("@/components/pages/CallBookingPage"),
  () => import("@/components/pages/LegalPage"),
  () => import("@/components/pages/PolitiquePage"),
  () => import("@/components/pages/CguPage"),
];

function PageSwitch() {
  const { page, section } = useRouter();
  const reduce = useReducedMotion();

  // Page projet : le chemin porte l'identifiant (/projet/<id>).
  // Identifiant inconnu → repli sur la liste des réalisations.
  const content = (() => {
    switch (page) {
      case "processus":
        return <ProcessPage />;
      case "referencement":
        return <SeoPage />;
      case "publicite":
        return <MetaAdsPage />;
      case "realisations":
        return <PortfolioPage />;
      case "projet": {
        /* les pages projet couvrent AUSSI les projets
           publiés depuis l'espace admin (chargés côté client) : la
           page elle-même attend brièvement les identifiants non
           statiques puis replie sur la liste des réalisations si
           l'identifiant est définitivement inconnu. */
        return section ? <ProjectPage projectId={section} /> : <PortfolioPage />;
      }
      case "aPropos":
        return <AboutPage />;
      case "contact":
        return <ContactPage />;
      case "devis":
        return <DevisPage />;
      /* pages de demande de devis DÉDIÉES par service
          (Référencement SEO, Publicité Meta Ads). */
      case "devisSeo":
        return <DevisPage service="seo" />;
      case "devisMetaAds":
        return <DevisPage service="metaads" />;
      case "audit":
        return <AuditPage />;
      case "appel":
        return <CallBookingPage />;
      case "legal":
        return <LegalPage />;
      /* VOLET 64 — la politique de confidentialité (RGPD). */
      case "confidentialite":
        return <PolitiquePage />;
      /* VOLET 75 — les conditions générales de prestation. */
      case "cgu":
        return <CguPage />;
      case "avis":
        return <AvisPage />;
      case "admin":
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  })();

  // Clé d'animation : les pages projets se distinguent par leur
  // identifiant pour que la transition se joue entre deux projets.
  const pageKey = page === "projet" ? `projet-${section}` : page;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={pageKey}
        id="contenu-principal"
        className="flex flex-col"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Attente discrète pendant le chargement d'un morceau
            (préchargés à l'inactivité : rare en navigation interne).
            Hauteur 100svh+2px : le footer reste sous le pli, CLS 0
            (sonde diagnostic-cls du 19/11). */}
        <Suspense
          fallback={
            <div className="flex min-h-[calc(100svh+2px)] items-center justify-center" aria-hidden="true">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#e4e4e4]/30 border-t-[#e4e4e4]" />
            </div>
          }
        >
          {content}
        </Suspense>
      </motion.main>
    </AnimatePresence>
  );
}

function Shell() {
  const { page } = useRouter();

  /* Préchargement des pages secondaires une fois le navigateur inactif
     — APRÈS LE LCP : le préchargement ne concurrence
     plus l'image du hero sur les connexions lentes. */
  useEffect(() => {
    const idle =
      (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback ??
      ((cb: () => void) => window.setTimeout(cb, 2500) as unknown as number);
    const cancel =
      (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback ??
      ((id: number) => window.clearTimeout(id));

    let idleId: number | undefined;
    let minuteurLcp: ReturnType<typeof setTimeout> | undefined;
    let minuteurFilet: ReturnType<typeof setTimeout> | undefined;
    let observeur: PerformanceObserver | undefined;
    let lance = false;
    const lancer = () => {
      if (lance) return;
      lance = true;
      try {
        observeur?.disconnect();
      } catch {}
      idleId = idle(() => {
        PREFETCH_PAGES.forEach((load) => {
          load().catch(() => undefined);
        });
      });
    };

    const apresChargement = () => {
      try {
        observeur = new PerformanceObserver(() => {
          if (minuteurLcp) clearTimeout(minuteurLcp);
          minuteurLcp = setTimeout(lancer, 800);
        });
        observeur.observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        /* observateur indisponible : filet seul */
      }
      minuteurFilet = setTimeout(lancer, 6000);
    };

    if (document.readyState === "complete") apresChargement();
    else window.addEventListener("load", apresChargement, { once: true });

    return () => {
      try {
        observeur?.disconnect();
      } catch {}
      if (minuteurLcp) clearTimeout(minuteurLcp);
      if (minuteurFilet) clearTimeout(minuteurFilet);
      if (idleId !== undefined) cancel(idleId);
    };
  }, []);

  // L'espace administrateur se présente sans navigation publique
  // NI EN-TÊTE NI PIED DE PAGE — demande réitérée de l'éditeur : le
  // back-office est un outil interne, il n'a rien à voir avec le site
  // public. AUCUN footer n'est rendu ici (règle de fer).
  if (page === "admin") {
    return (
      <div className="section-deep flex min-h-screen flex-col">
        <AdminPage />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#1c1c1c] text-white">
      <Header />
      {/* révélation de couleur à l'appui sur
          les écrans tactiles : monté UNE fois ici (la branche publique),
          ses écouteurs couvrent toutes les images de toutes les pages.
          Rend null : aucun nœud dans le DOM. */}
      <InteractionCouleurs />
      <PageSwitch />
      <Footer />
      {/* VOLET 71 — LE BOUTON FLÈCHE DE RETOUR EN HAUT : fixé en bas
          à droite de l'écran, il n'apparaît qu'une fois défilé loin du
          top (600 px) et ramène au début de la page au clic — sur
          TOUTES les pages publiques, jamais dans le back-office (le
          retour anticipé de la branche admin ci-dessus l'exclut). */}
      <RetourHaut />
    </div>
  );
}

export default function AppShell({
  pageInitial,
}: {
  pageInitial: { page: AppPage; section: string | null };
}) {
  return (
    <>
      {/* PRÉCHARGEMENT DES DEUX IMAGES DU HERO — chaque image pour
          SON écran seul : le portrait VERTICAL (bureau, lg:block) et
          la photo HORIZONTALE (mobile/tablette, lg:hidden).
          Découverts au parse du HTML, AVANT les scripts : l'image
          LCP part en tête de file. */}
      <link
        rel="preload"
        as="image"
        href="/assets/stevens-akpovi-portrait-long.webp"
        media="(max-width: 1023px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/assets/stevens-akpovi-portrait.webp"
        media="(min-width: 1024px)"
        fetchPriority="high"
      />
      <LangProvider>
        <RouterProvider pageInitial={pageInitial}>
          <CalendlyProvider>
            {/* Défilement fluide (inertie douce de la molette) —
                composant « sans rendu » monté une seule fois. */}
            <SmoothScroll />
            <Shell />
            <Toaster />
          </CalendlyProvider>
        </RouterProvider>
      </LangProvider>
    </>
  );
}
