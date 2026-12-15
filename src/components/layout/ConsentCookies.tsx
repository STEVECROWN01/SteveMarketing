"use client";

import React, { useEffect, useState } from "react";
import { CookieIcon } from "lucide-react";

/**
 * BANDEAU DE CONSENTEMENT COOKIES (VOLET 75 — point 7 de la
 * checklist de mise en ligne de l'éditeur).
 *
 * RÉGIME RGPD du site (cohérent avec la Politique de
 * confidentialité) : le site ne dépose AUCUN cookie de mesure
 * d'audience par défaut. La mesure d'audience Google Analytics 4
 * n'est chargée QUE si le visiteur clique « Accepter » — et
 * uniquement si l'identifiant de mesure est configuré à la
 * construction (NEXT_PUBLIC_GA_ID, voir DEPLOIEMENT.md ; sinon le
 * bandeau n'active RIEN, il n'y a rien à mesurer).
 *
 * - Choix persisté en localStorage (« consentement-cookies » :
 *   "accorde" | "refuse") ;
 * - « Refuser » est aussi facile à trouver qu'« Accepter » (CNIL) ;
 * - au RETOUR d'un visiteur ayant accepté, GA4 est rechargé
 *   silencieusement ;
 * - le lien « Politique de confidentialité » en bas du bandeau
 *   explique la finalité ;
 * - un événement global « rouvrir-consentement » (lien « Cookies »
 *   du menu plein écran du hamburger — VOLET 78, déplacé du pied
 *   de page à la demande de l'éditeur) réaffiche le bandeau pour
 *   CHANGER d'avis — retrait du consentement conforme (CNIL :
 *   aussi simple d'accepter que de refuser/retirer). Le VOLET 79
 *   (15/12/2026) fait fermer le menu plein écran au clic sur ce
 *   lien : ce bandeau vit en bas à GAUCHE (z-30), SOUS l'overlay
 *   opaque du menu (z-40) — sans fermeture, il restait invisible.
 *
 * Monté dans le RootLayout (couvre TOUTES les pages : accueil,
 * pages internes ET la 404 personnalisée). Hors LangProvider : le
 * bandeau est en français, la langue du site — comme la 404.
 * Position : bas GAUCHE (z-30) — le bouton « retour en haut » vit
 * en bas à droite (z-30), aucun chevauchement.
 */

/** Clé localStorage du choix du visiteur. */
export const CLE_CONSENTEMENT_COOKIES = "consentement-cookies";

/** Identifiant GA4 — vide ⇒ rien à mesurer, le bandeau reste
 * purement informatif (aucun script injecté, jamais). */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID?.trim() || null;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** Charge Google Analytics 4 (une seule fois) — uniquement sur
 * consentement « accorde ». */
function chargerGa4(): void {
  if (!GA_ID) return;
  if (document.querySelector('script[data-consentement="ga4"]')) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  s.dataset.consentement = "ga4";
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  /* Équivalent du bloc retiré de layout.tsx : configuration GA4,
     IP anonymisée (déjà le comportement par défaut de GA4). */
  const config = document.createElement("script");
  config.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}',{'anonymize_ip':true});`;
  document.head.appendChild(config);
}

export function ConsentCookies() {
  const [visible, setVisible] = useState(false);

  /* La page 404 (plein écran, SANS défilement) recentre son contenu
     au-dessus du bandeau tant que celui-ci est visible : la classe
     « bandeau-consentement » est posée sur <html> à l'apparition et
     retirée au choix (règle .page-404 de globals.css, mobile
     uniquement — sur bureau et tablette le bandeau est posé au coin
     bas-GAUCHE et ne recouvre jamais le contenu centré). */
  const majClasseHtml = (ajouter: boolean) => {
    document.documentElement.classList.toggle("bandeau-consentement", ajouter);
  };

  /* Au montage : afficher le bandeau SANS choix enregistré ;
     recharger GA4 pour un visiteur revenu avec « accorde ».
     (Monté après hydratation : aucun écart SSR/client.) */
  useEffect(() => {
    let aAfficher = false;
    try {
      const stocke = window.localStorage.getItem(CLE_CONSENTEMENT_COOKIES);
      if (stocke === "accorde") chargerGa4();
      else if (stocke !== "refuse") aAfficher = true;
    } catch {
      /* localStorage indisponible (navigation privée stricte) :
         bandeau affiché, choix tenu en mémoire pour la visite. */
      aAfficher = true;
    }
    /* VOLET 82 — RÈGLES REACT (react-hooks/set-state-in-effect) :
       la décision de visibilité part en MICROTÂCHE — plus aucun
       setState SYNCHRONE dans le corps de l'effet ; le bandeau
       apparaît un battement plus tard, imperceptiblement, et
       l'implantation reste strictement identique (lecture du
       stockage, classe <html>, GA4 pour le retour « accorde »). */
    queueMicrotask(() => {
      setVisible(aAfficher);
      majClasseHtml(aAfficher);
    });

    /* Lien « Cookies » (menu plein écran du hamburger, VOLET 78) :
       réafficher le bandeau (changement d'avis = retrait du
       consentement possible). Le VOLET 79 fait fermer le menu au
       clic — l'événement part APRÈS closeMenu() du Header : ce
       composant n'a rien à gérer, le bandeau apparaît quand
       l'overlay s'efface. */
    const rouvrir = () => {
      setVisible(true);
      majClasseHtml(true);
    };
    window.addEventListener("rouvrir-consentement", rouvrir);
    return () => window.removeEventListener("rouvrir-consentement", rouvrir);
  }, []);

  const choisir = (choix: "accorde" | "refuse") => {
    try {
      window.localStorage.setItem(CLE_CONSENTEMENT_COOKIES, choix);
    } catch {
      /* Sans stockage : le choix ne survit pas à la page — pour
         l'audience, ne rien charger sans certitude. */
    }
    if (choix === "accorde") chargerGa4();
    setVisible(false);
    majClasseHtml(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Consentement aux cookies"
      className="fixed bottom-5 left-4 right-4 z-30 sm:right-auto sm:max-w-[420px]"
    >
      <div className="rounded-2xl border border-[#2f2f2f] bg-[#1c1c1c] p-4 shadow-[0_18px_50px_rgba(0,0,0,0.45)] sm:p-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-[#2f2f2f] bg-[#262626]">
            <CookieIcon className="size-4 text-[#e4e4e4]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-[15px] font-semibold text-white">
              Cookies
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#c8c8c8]">
              Ce site respecte votre vie privée : aucune mesure d&apos;audience
              n&apos;est déposée sans votre accord. Acceptez-vous l&apos;utilisation de
              Google Analytics pour améliorer votre expérience&nbsp;?{" "}
              <a
                href="/politique-de-confidentialite"
                className="text-[#9a9a9a] underline underline-offset-4 transition-colors hover:text-white"
              >
                Politique de confidentialité
              </a>
            </p>
          </div>
        </div>
        <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:mt-4">
          <button
            type="button"
            onClick={() => choisir("accorde")}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#1c1c1c] transition-colors hover:bg-[#e4e4e4] sm:flex-none"
          >
            Accepter
          </button>
          <button
            type="button"
            onClick={() => choisir("refuse")}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-2 rounded-full border border-[#3d3d3d] bg-transparent px-5 text-[13px] font-semibold text-white transition-colors hover:border-white hover:bg-[#262626] sm:flex-none"
          >
            Refuser
          </button>
        </div>
      </div>
    </div>
  );
}
