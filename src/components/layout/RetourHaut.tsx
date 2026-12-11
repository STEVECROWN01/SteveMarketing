"use client";

import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
/* i18n : aria-label traduit via t(). */
import { useT } from "@/i18n";

/**
 * VOLET 71 — LE BOUTON FLÈCHE DE RETOUR EN HAUT (demande de
 * l'éditeur : « sur le site, je veux que lorsque nous sommes […]
 * loin du top, qu'il y ait un bouton de flèche fixé dans l'angle
 * inférieur droit de l'écran qui va permettre, lorsqu'on clique
 * dessus, de scroller up pour nous ramener au top. Et le design du
 * bouton doit respecter le design du site et l'animation du
 * hover, etc. »).
 *
 * LE COMPORTEMENT :
 * - INVISIBLE EN HAUT DE LA PAGE : le bouton n'existe visuellement
 *   que lorsqu'on a défilé LOIN DU TOP (au-delà de 600 px, environ
 *   un écran de téléphone) — à l'arrivée sur une page, l'angle
 *   inférieur droit reste vide ;
 * - APPARITION / DISPARITION EN DOUCEUR : fondu + petit glissement
 *   vertical (300 ms), jamais de saut ; caché, il est hors du
 *   parcours de tabulation et ne capture ni le clic ni le survol
 *   (pointer-events-none sur l'enveloppe) ;
 * - UN CLIC RAMÈNE AU TOP : défilement fluide du navigateur — le
 *   même mécanisme que la navigation interne du site
 *   (router-context : window.scrollTo({ top: 0, behavior:
 *   "smooth" })), donc compatible avec le défilement Lenis ; en
 *   « mouvement réduit » (prefers-reduced-motion), le retour est
 *   instantané.
 *
 * LE DESIGN — CELUI DES CTA DU SITE (aucune couleur citron : le
 * vert citron est réservé aux CTA qui dirigent le prospect, volet
 * 60) : pastille circulaire BLANCHE, bordure grise #e4e4e4, flèche
 * noire vers le haut, ombre douce pour se détacher du contenu qui
 * défile dessous. Le survol est le MÉCANISME UNIVERSEL des boutons
 * du site (classe .btn-fill de globals.css) : le remplissage
 * #e4e4e4 ENTRE DU BAS et COUVRE le bouton, la bordure vire au
 * beige #c9baac, le bouton se soulève d'un demi-pixel.
 *
 * LE PLACEMENT — ENVELOPPE ET BOUTON SÉPARÉS : .btn-fill pose
 * `position: relative` (il place son remplissage ::before en
 * absolu DANS le bouton) et, à spécificité égale, cette règle
 * l'emportait sur l'utilitaire Tailwind `fixed` — le bouton
 * flottait dans le flux au lieu de rester dans l'angle. La pastille
 * `fixed` vit donc sur une ENVELOPPE (position, apparition,
 * disparition), le bouton .btn-fill dedans (remplissage, survol) —
 * chaque règle reste maître de sa propriété, sans !important.
 *
 * z-30 : SOUS l'entête fixe (z-50), le menu plein écran (z-40) et
 * la fenêtre des témoignages (z-100) — jamais au-dessus d'eux.
 * Monté une seule fois dans la branche PUBLIQUE de la coquille
 * (AppShell) — le back-office ne l'affiche pas.
 */
export function RetourHaut() {
  const { t } = useT();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    /* Seuil d'apparition : 600 px de défilement (≈ un écran de
       téléphone) — « loin du top ». Le test est REFAIT à chaque
       défilement (écouteur passif : jamais de blocage du fil de
       défilement), l'état React ne change que lors du passage du
       seuil (aucun re-rendu pendant le défilement). */
    const SEUIL = 600;
    const tester = () => setVisible(window.scrollY > SEUIL);
    tester();
    window.addEventListener("scroll", tester, { passive: true });
    window.addEventListener("resize", tester, { passive: true });
    return () => {
      window.removeEventListener("scroll", tester);
      window.removeEventListener("resize", tester);
    };
  }, []);

  const remonter = () => {
    const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: mouvementReduit ? "auto" : "smooth" });
  };

  return (
    <div
      className={`fixed bottom-5 right-5 z-30 transition-[opacity,transform] duration-300 ${
        visible
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <button
        type="button"
        onClick={remonter}
        aria-label={t("Revenir en haut de la page")}
        aria-hidden={!visible}
        tabIndex={visible ? 0 : -1}
        className="btn-fill flex h-11 w-11 items-center justify-center rounded-full border border-[#e4e4e4] bg-white text-[#1c1c1c] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.5)] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-[#c9baac] focus-visible:outline-2 focus-visible:outline-offset-3 motion-safe:enabled:active:translate-y-0 [&::before]:bg-[#e4e4e4] sm:h-12 sm:w-12"
      >
        <ArrowUp className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
