"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useRouter } from "@/components/router-context";
import { ASSETS, NAV_ITEMS, SITE } from "@/lib/site";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { StartProjectButton } from "@/components/marketing/StartProjectButton";
import { useT } from "@/i18n";
import { BoutonLangue } from "@/i18n/BoutonLangue";
import {
  EmailBrandIcon,
  LinkedInBrandIcon,
  WhatsAppBrandIcon,
} from "@/components/media/BrandIcons";

/* chemins RÉELS : l'accueil vit à la racine. */
const NAV_PAGES: Record<string, string> = {
  accueil: "",
  processus: "methode",
  referencement: "referencement-seo",
  publicite: "publicite-meta-ads",
  realisations: "realisations",
  aPropos: "a-propos",
  contact: "contact",
  legal: "mentions-legales",
  /* VOLET 78 — le lien « Conditions Générales » vit désormais dans
     la colonne « Autres Liens » du menu plein écran (déplacé du
     footer, demande de l'éditeur). */
  cgu: "conditions-generales",
};

/** Navigation du header (bureau) : « Accueil » n'y figure pas (le
 * logo ramène déjà à l'accueil), de même que « Contact » et « À
 * propos ». Ordre éditorial : Méthode, Référencement, Publicité,
 * Portfolio. */
const HEADER_NAV_ITEMS = NAV_ITEMS.filter(
  (item) =>
    item.key !== "accueil" &&
    item.key !== "contact" &&
    item.key !== "aPropos",
);

/** PREMIÈRE colonne du menu plein écran (demande de l'éditeur,
* : les pages majeures — Méthode, Référencement SEO,
 * Publicité Meta Ads, puis Mes Réalisations. L'entrée
 * « Référencement International SEO » (ancre de section sur la page
 * Référencement) n'y figure pas. Libellés traduits via t — le site
 * devient bilingue. */
const MENU_MAIN_ITEMS: { key: string; label: string; section?: string }[] = [
  { key: "processus", label: "Méthode" },
  { key: "referencement", label: "Référencement SEO" },
  { key: "publicite", label: "Publicité Meta Ads" },
  { key: "realisations", label: "Mes Réalisations" },
];

/** DEUXIÈME colonne du menu plein écran, nommée « Autre Liens »
 * (demande de l'éditeur, , renommée de « Autre » le
* : À propos, Contact et Mentions légales.
 * : les trois icônes réseaux sociaux s'y ajoutent À
 * LA SUITE des liens — sans décalage au-dessus et SANS trait de
 * séparation (demande de l'éditeur : le séparateur du panneau
 * disparaît, les pastilles sociales suivent les éléments
 * « autres liens »).
 * VOLET 78 (14/12/2026) — « Conditions Générales » et « Cookies »
 * REJOIGNENT la colonne (demande de l'éditeur : « Déplace-les et
 * amène-les dans la colonne autres liens du panel plein écran du
 * menu hamburger ») : les deux liens quittaient la colonne
 * « Professionnel » du footer. « Cookies » ROUVRE le bandeau de
 * consentement (volet 75) — même comportement qu'avant, nouvelle
 * adresse. */
const MENU_OTHER_ITEMS: { key: string; label: string }[] = [
  { key: "aPropos", label: "À propos" },
  { key: "contact", label: "Contact" },
  { key: "legal", label: "Mentions légales" },
  { key: "cgu", label: "Conditions Générales" },
];

/**
 * EN-TÊTE — présentation calquée sur le header de sheragency.com :
 * trois blocs sombres #1c1c1c posés sur un bandeau transparent :
 * 1. pastille logo à gauche, collée au bord haut, coins arrondis
 * en bas uniquement (tab 94×98 sur bureau) ;
 * 2. pilule de navigation centrale (85px, arrondie 9px) : liens
 * blancs 16px + soulignement qui s'étend depuis le centre au
 * survol, bouton blanc « Démarrer un projet » à droite (pastille
 * flèche ↗) — mène à la page de demande de devis ;
 * 3. pastille hamburger à droite, collée au bord haut — ouvre le
 * menu plein écran, comme la référence.
 * Le bandeau reste fixe : les pastilles étant opaques, la présentation
 * est identique sur tous les fonds.
 *
 * MENU PLEIN ÉCRAN — deux colonnes (demande de l'éditeur,
* : pages majeures à gauche, colonne « Autre » à droite,
 * puis barre de séparation à extrémités fondues et les trois VRAIES
 * icônes de réseaux (email, LinkedIn, WhatsApp) en monochrome.
 */
export function Header() {
  const router = useRouter();
  const { t, tf } = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const reduce = useReducedMotion();
  // Bouton hamburger — référence pour la RESTAURATION DU FOCUS à la
  // fermeture du menu (audit clavier du 19/11 : après Échap, le focus
  // tombait sur un lien du pied de page sous l'overlay).
  const burgerRef = useRef<HTMLButtonElement>(null);
  /* ALIGNEMENT « AUTRES LIENS » ↔ BOUTON SWITCH : le bord
   * DROIT de la colonne « Autres liens » doit s'aligner sur le bord
   * GAUCHE du bouton de switch bilingue du coin supérieur droit.
   * La largeur du bouton switch dépend de
   * son contenu (drapeau + code) : le retrait droit de la zone des
   * colonnes est MESURÉ au pixel près sur le groupe d'angle réel,
   * puis suivi au redimensionnement. */
  const colonnesRef = useRef<HTMLDivElement>(null);
  const groupeAngleRef = useRef<HTMLDivElement>(null);
  const [retraitColonnes, setRetraitColonnes] = useState<number | null>(null);

  /** Ferme le menu et rend le focus au bouton qui l'a ouvert — le
   * pattern dialog du WAI-ARIA : à la fermeture d'un dialogue modal,
   * le focus retourne sur son déclencheur (sinon l'utilisateur
   * clavier repart du début du document). La restauration ne joue
   * QUE si le menu était ouvert : le logo et le bouton « Démarrer
   * un projet » appellent cette fonction même menu fermé, et un
   * clic ordinaire ne doit jamais déplacer le focus. */
  const closeMenu = () => {
    if (menuOpen) burgerRef.current?.focus();
    setMenuOpen(false);
  };

  // Bloque le défilement quand le menu plein écran est ouvert —
  // y compris le défilement fluide Lenis (événement de contrôle).
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    window.dispatchEvent(
      new CustomEvent("app:lenis-control", { detail: menuOpen ? "stop" : "start" }),
    );
    return () => {
      document.body.style.overflow = "";
      window.dispatchEvent(new CustomEvent("app:lenis-control", { detail: "start" }));
    };
  }, [menuOpen]);

  // Clavier quand le menu est ouvert :
  // - Échap ferme le menu ;
  // - Tab/Shift+Tab restent PIÉGÉS dans l'en-tête : le menu plein
  // écran est un overlay modal opaque — sans piège, 14 des 25 Tab
  // mesurés sortaient vers des éléments de la page INVISIBLES sous
  // l'overlay (liens du main, CTA du pied de page…) : l'utilisateur
  // clavier tabulait dans le vide (WCAG 2.1.2 pas de piège inatten // ici le piège est ATTENDU, le menu étant modal ; 2.4.3 ordre de
  // focus). Le piège couvre tout l'en-tête (le menu y est imbriqué
  // dans le DOM) : le hamburger-croix, la croix dédiée, les liens
  // des deux colonnes et les trois pastilles sociales restent
  // atteignables, le reste du site ne l'est plus tant que le menu
  // est ouvert — exactement ce que voit un utilisateur voyant.
  // La navigation par fragment ferme aussi le menu.
  useEffect(() => {
    if (!menuOpen) return;
    const header = document.querySelector("header");
    const focusablesInHeader = (): HTMLElement[] =>
      header
        ? Array.from(
            header.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter(
            // tabIndex -1 = inerte par choix (lien d'évitement quand le
            // menu est ouvert) ; aria-hidden = retiré des lecteurs
            // d'écran — aucun des deux ne doit entrer dans le cycle // piège, sinon le wrap y POSE le focus (flash du lien
            // d'évitement + Enter mène sous l'overlay).
            (el) =>
              el.tabIndex !== -1 &&
              el.getAttribute("aria-hidden") !== "true" &&
              el.getClientRects().length > 0,
          )
        : [];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
        return;
      }
      if (e.key !== "Tab") return;
      const list = focusablesInHeader();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (active === first || !header?.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (active === last || !header?.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    /* routage par chemin réel — le menu se ferme au
       changement d'URL (navigation) et au fragment (ancre). */
    const onNav = () => setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", onNav);
    window.addEventListener("popstate", onNav);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", onNav);
      window.removeEventListener("popstate", onNav);
    };
  }, [menuOpen]);

  const isActive = (key: string) => router.page === key;

  /* MESURE de l'alignement « Autres liens » ↔ switch : le bord droit
   * de la zone des colonnes est ramené au bord GAUCHE du groupe
   * d'angle (switch bilingue + croix). Mesuré après montage (l'
   * animation d'entrée scale(0.995) est négligeable), revérifié
   * après 400 ms puis au redimensionnement — UNIQUEMENT quand les
   * deux colonnes sont côte à côte (≥ 560 px). Menu fermé : la
   * mesure est oubliée PENDANT le rendu (motif officiel React,
   * sans effet). */
  if (!menuOpen && retraitColonnes !== null) {
    setRetraitColonnes(null);
  }
  useEffect(() => {
    if (!menuOpen) return;
    const calc = () => {
      const colonnes = colonnesRef.current;
      const groupe = groupeAngleRef.current;
      if (!colonnes || !groupe) return;
      if (!window.matchMedia("(min-width: 560px)").matches) {
        setRetraitColonnes(null);
        return;
      }
      const rColonnes = colonnes.getBoundingClientRect();
      const rGroupe = groupe.getBoundingClientRect();
      setRetraitColonnes(Math.max(0, rColonnes.right - rGroupe.left));
    };
    calc();
    const t = window.setTimeout(calc, 400);
    window.addEventListener("resize", calc);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", calc);
    };
  }, [menuOpen]);

  /** « Démarrer un projet » → page dédiée de demande de devis
   * (#/demander-un-devis) — demande de l'éditeur, . */
  const startProject = (e?: React.MouseEvent) => {
    e?.preventDefault();
    closeMenu();
    router.navigate("devis");
  };

  const goPage = (e: React.MouseEvent, key: string, section?: string) => {
    e.preventDefault();
    closeMenu();
    router.navigate(key as never, section ?? null);
  };

  /** Icône hamburger à deux lignes inégales (style sher) / croix si ouvert. */
  const BurgerIcon = menuOpen ? (
    <X className="h-5 w-5 text-white" aria-hidden="true" />
  ) : (
    <span className="flex w-6 flex-col gap-[5px]" aria-hidden="true">
      <span className="block h-[2px] w-full bg-white" />
      <span className="block h-[2px] w-4 bg-white" />
    </span>
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Lien d'évitement — INERTE quand le menu plein écran est ouvert
          (audit clavier du 19/11) : sa cible (#contenu-principal) est
          sous l'overlay opaque, invisible et inert — l'activer menu
          ouvert enverrait le focus « au contenu » caché. Il redevient
          le premier focusable dès le menu fermé. */}
      <a
        href="#contenu-principal"
        tabIndex={menuOpen ? -1 : 0}
        aria-hidden={menuOpen}
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-[#e4e4e4] focus:px-5 focus:py-2.5 focus:text-sm focus:font-medium focus:text-[#1c1c1c]"
      >
        {t("Aller au contenu principal")}
      </a>

      <div className="mx-auto flex w-full max-w-[1400px] items-start justify-between px-5 sm:px-8 lg:px-10">
        {/* ---------- 1. Pastille logo — collée en haut, coins bas arrondis ---------- */}
        {/* Pastille légèrement AGRANDIE sur tablette et mobile (64 px) pour loger un logo plus
            grand — la pastille hamburger suit, par symétrie. */}
        <a
          href="/"
          onClick={(e) => goPage(e, "accueil")}
          aria-label={t("Stevens Akpovi — retour à l'accueil")}
          className="flex h-16 w-16 items-center justify-center rounded-b-lg bg-[#1c1c1c] transition-colors duration-300 hover:bg-[#232323] lg:h-[104px] lg:w-[100px] lg:rounded-b-[9px]"
        >
          {/* Logo officiel (version blanche, pour fond sombre) —
              légèrement AGRANDI sur tablette et mobile à la demande
              de l'éditeur. */}
          <img
            src={ASSETS.logoLight}
            alt="Stevens Akpovi"
            width={240}
            height={192}
            fetchPriority="high"
            className="h-[50px] w-auto lg:h-[72px]"
          />
        </a>

        {/* ---------- 2. Pilule de navigation (bureau) ---------- */}
        {/* Espaces à la demande de l'éditeur : air à
            gauche du premier lien ; l'espace à droite du bouton
            « Démarrer un projet », élargi puis jugé trop grand, est
            légèrement réduit (40 → 30px).
            ESPACE CTA ↔ MENU ALIGNÉ sur
            l'espace ENTRE LES MENUS : les liens portent mx-[10px]
            chacun (20 px entre deux liens) ; le gap-[10px] du nav,
            ajouté aux 10 px de marge droite du dernier lien, porte
            l'espace menu → CTA au MÊME 20 px (demande de l'éditeur :
            « augmente cet espace pour que ce soit égal à l'espace qui
            sépare les différents menus »). */}
        <nav
          aria-label={t("Navigation principale")}
          className="mt-[13px] hidden h-[85px] items-center justify-between gap-[10px] rounded-[9px] bg-[#1c1c1c] pl-[30px] pr-[30px] lg:flex"
        >
          <ul className="flex items-center">
            {HEADER_NAV_ITEMS.map((item) => (
              <li key={item.key}>
                {/* Soulignement actif : pleine largeur, aligné à gauche.
                    Chaque état porte ses propres utilitaires left/w. */}
                <a
                  href={`/${NAV_PAGES[item.key]}`.replace("//", "/")}
                  onClick={(e) => {
                    e.preventDefault();
                    router.navigate(item.key as never);
                  }}
                  aria-current={isActive(item.key) ? "page" : undefined}
                  className={`relative mx-[10px] py-2 text-[16px] font-normal leading-5 text-white transition-colors duration-300 hover:text-[#efefef] after:absolute after:bottom-0 after:h-px after:bg-white after:transition-all after:duration-300 ${
                    isActive(item.key)
                      ? "after:left-0 after:w-full"
                      : "after:left-1/2 after:w-0 hover:after:left-0 hover:after:w-full"
                  }`}
                >
                  {t(item.label)}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-3">
            <StartProjectButton onClick={startProject} />
            {/* bouton de switch bilingue : À DROITE bouton « Démarrer un projet », dans la bande de menus
                (demande de l'éditeur). */}
            <BoutonLangue taille="header" />
          </div>
        </nav>

        {/* ---------- 3. Pastille hamburger — collée en haut ---------- */}
        {/* Même hauteur que la pastille logo (64 px sur tablette et
            mobile, ) — les deux pastilles restent
            symétriques. */}
        <button
          ref={burgerRef}
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="menu-plein-ecran"
          aria-label={menuOpen ? t("Fermer le menu") : t("Ouvrir le menu")}
          className="flex h-16 w-16 items-center justify-center rounded-b-lg bg-[#1c1c1c] transition-colors duration-300 hover:bg-[#232323] lg:h-[104px] lg:w-[100px] lg:rounded-b-[9px]"
        >
          {BurgerIcon}
        </button>
      </div>

      {/* ---------- Menu plein écran (comme sheragency) ---------- */}
      {/* Hauteur 100svh, contenu compact : deux colonnes de menus,
          barre de séparation à extrémités fondues, trois vraies
          icônes de réseaux — tout est visible sans défilement. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="menu-plein-ecran"
            role="dialog"
            aria-modal="true"
            aria-label={t("Menu de navigation")}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.995 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.997 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#1c1c1c]"
          >
            <div className="container-site relative flex min-h-0 flex-1 flex-col pb-[28px] pt-[68px] sm:pb-[32px] sm:pt-[80px] lg:pb-[44px] lg:pt-[120px]">
              {/* bouton de switch bilingue À GAUCHE bouton de fermeture (demande de l'éditeur), dans le
                  même groupe d'angle supérieur droit. Croix dédiée
                  sous la pastille hamburger : au survol, TOUT le
                  bouton prend la couleur de survol du bouton du
                  header (remplissage #e4e4e4, croix sombre). */}
              {/* Groupe d'angle supérieur droit — bouton de
                  switch bilingue À GAUCHE du bouton de fermeture ;
                  réference de l'alignement de la colonne
                  « Autres liens » (son bord GAUCHE). */}
              <div ref={groupeAngleRef} className="absolute right-4 top-4 flex items-center gap-2.5 sm:right-6 sm:top-6 sm:gap-3">
                <BoutonLangue taille="panneau" />
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label={t("Fermer le menu")}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e4e4e4]/25 bg-[#232323] text-white transition-colors duration-300 hover:border-[#c9baac] hover:bg-[#e4e4e4] hover:text-[#1c1c1c] focus-visible:outline-2 focus-visible:outline-offset-4 sm:h-14 sm:w-14"
                >
                  <X className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                </button>
              </div>

              {/* Menus — deux colonnes pages majeures à gauche, « Autres
                  liens » à droite ; empilées sur très petits écrans.
                  ALIGNEMENT « AUTRES LIENS »
                  (demande de l'éditeur : « la colonne Autres liens
                  est trop allée vers la droite… il faut pousser ça
                  vers la gauche un peu afin que sa fin verticale
                  s'aligne avec le début vertical du bouton Switch
                  bilingue ») : le bord DROIT de la zone des colonnes
                  s'aligne sur le bord GAUCHE du bouton de switch
                  bilingue du coin supérieur droit — retrait MESURÉ
                  (voir useEffect ci-dessus), appliqué uniquement
                  quand les colonnes sont côte à côte (≥ 560 px). */}
              <div
                ref={colonnesRef}
                style={
                  retraitColonnes !== null && retraitColonnes > 0
                    ? { paddingRight: `${Math.round(retraitColonnes)}px` }
                    : undefined
                }
                className="flex min-h-0 flex-1 flex-col justify-center gap-9 py-4 min-[560px]:flex-row min-[560px]:items-start min-[560px]:gap-14 sm:gap-24"
              >
                <nav aria-label={t("Navigation plein écran — pages")} className="min-w-0 flex-1">
                  <ul className="flex flex-col">
                    {MENU_MAIN_ITEMS.map((item, i) => (
                      <motion.li
                        key={item.label}
                        initial={reduce ? undefined : { opacity: 0, x: -18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.08 + 0.05 * i, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <a
                          href={`/${NAV_PAGES[item.key]}${item.section ? `#${item.section}` : ""}`.replace("//", "/")}
                          onClick={(e) => goPage(e, item.key, item.section)}
                          aria-current={isActive(item.key) ? "page" : undefined}
                          className={`group relative inline-block py-1.5 font-display text-[clamp(1.25rem,5vw,2.5rem)] font-medium leading-tight text-white transition-colors duration-300 hover:text-[#efefef] after:absolute after:bottom-1.5 after:h-px after:bg-white after:transition-all after:duration-300 sm:py-2.5 lg:py-3 ${
                            isActive(item.key)
                              ? "after:left-0 after:w-full"
                              : "after:left-1/2 after:w-0 hover:after:left-0 hover:after:w-full"
                          }`}
                        >
                          {t(item.label)}
                        </a>
                      </motion.li>
                    ))}
                  </ul>
                </nav>

                {/* Colonne « Autres Liens » — à propos, contact,
                    mentions légales (nom demandé par l'éditeur).
                    Taille de police des liens : 16 px, EXACTEMENT
                    comme les liens des menus du header .
                    les trois pastilles
                    réseaux sociaux suivent À LA SUITE des liens, à
                    la suite sans décalage marqué et SANS trait de
                    séparation (demande de l'éditeur — l'ancien bloc
                    du bas avec sa barre de séparation est
                    supprimé). */}
                <nav aria-label={t("Navigation plein écran — autres liens")} className="min-w-0 shrink-0">
                  <p className="text-eyebrow mb-4 sm:mb-5">{t("Autres Liens")}</p>
                  <ul className="flex flex-col">
                    {MENU_OTHER_ITEMS.map((item, i) => (
                      <motion.li
                        key={item.label}
                        initial={reduce ? undefined : { opacity: 0, x: -14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.16 + 0.05 * i, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <a
                          href={`/${NAV_PAGES[item.key]}`.replace("//", "/")}
                          onClick={(e) => goPage(e, item.key)}
                          aria-current={isActive(item.key) ? "page" : undefined}
                          /* VOLET 67 — AUCUN SOULIGNEMENT AU REPOS dans la
                             colonne « Autres liens » (demande de
                             l'éditeur : « le texte-link mention légale
                             que tu as ajouté, pourquoi tu as souligné
                             ça ? Non, ça ne doit pas être souligné, ça
                             doit être comme les autres texte-link de
                             la colonne. Et ça va se souligner un peu
                             exactement comme les autres texte-link de
                             la colonne ») : l'ancienne marque
                             isActive posait un trait ENTIER persistant
                             sur le lien de la page active — le lien
                             « Mentions légales » apparaissait souligné.
                             Désormais TOUS les liens de la colonne se
                             comportent EXACTEMENT pareil : aucun
                             soulignement au repos, le petit trait ne
                             se dessine qu'au survol (aria-current est
                             conservé pour les lecteurs d'écran, sans
                             aucun effet visuel). */
                          className="group relative inline-block py-1.5 font-display text-[16px] font-medium leading-tight text-white transition-colors duration-300 hover:text-[#efefef] after:absolute after:bottom-1.5 after:h-px after:bg-white after:transition-all after:duration-300 after:left-1/2 after:w-0 hover:after:left-0 hover:after:w-full sm:py-2"
                        >
                          {t(item.label)}
                        </a>
                      </motion.li>
                    ))}
                    {/* VOLET 78 — « Cookies » REJOINT la colonne « Autres
                        Liens » (déplacé du footer, demande de l'éditeur) :
                        il ROUVRE le bandeau de consentement (volet 75) —
                        pas une page : un bouton avec le MÊME habillage que
                        les liens de la colonne (texte-link : trait qui
                        s'étend au survol, aucun soulignement au repos,
                        règle du VOLET 67).
                        VOLET 79 (15/12/2026) — le clic FERME AUSSI le menu
                        plein écran (demande de l'éditeur : « lorsqu'on
                        clique sur ce lien cookies, le panneau plein écran
                        du menu hamburger doit automatiquement se fermer
                        pour qu'on puisse voir le cookie et le panneau de
                        cookies affiché ») : le bandeau rouvert vit en bas
                        à GAUCHE (z-30), SOUS l'overlay opaque du menu
                        (fixed inset-0, z-40) — sans cette fermeture, le
                        clic « Cookies » réaffichait un bandeau que
                        l'overlay masquait ENTIÈREMENT. closeMenu() rend
                        aussi le focus au bouton hamburger (pattern
                        dialogue modal du WAI-ARIA, comme pour Échap). */}
                    <motion.li
                      initial={reduce ? undefined : { opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.16 + 0.05 * MENU_OTHER_ITEMS.length, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          /* VOLET 79 — fermer le menu PUIS rouvrir le
                             bandeau : le bandeau apparaît en bas à gauche
                             pendant que l'overlay s'efface (0,35 s) — il
                             est pleinement visible à la fin de l'anim de
                             sortie du menu. */
                          closeMenu();
                          window.dispatchEvent(new Event("rouvrir-consentement"));
                        }}
                        className="group relative inline-block cursor-pointer py-1.5 text-left font-display text-[16px] font-medium leading-tight text-white transition-colors duration-300 hover:text-[#efefef] after:absolute after:bottom-1.5 after:h-px after:bg-white after:transition-all after:duration-300 after:left-1/2 after:w-0 hover:after:left-0 hover:after:w-full sm:py-2"
                      >
                        {t("Cookies")}
                      </button>
                    </motion.li>
                  </ul>

                  {/* Trois VRAIES icônes de contact (email, LinkedIn,
                      WhatsApp) — glyphes officiels, mêmes pastilles
                      blanches que le pied de page, À LA SUITE des
                      liens ci-dessus. Au survol, chaque pastille
                      prend la couleur officielle de son réseau et le
                      glyphe passe en blanc LinkedIn #0A66C2, WhatsApp
                      #25D366 ; l'email n'ayant pas de couleur
                      officielle, il prend le noir #1c1c1c du site. */}
                  <motion.div
                    initial={reduce ? undefined : { opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.31, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-5 flex items-center gap-2.5 sm:mt-6"
                  >
                    <a
                      href={`mailto:${SITE.email}`}
                      aria-label={tf("Écrire un email à Stevens Akpovi — {email}", { email: SITE.email })}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1c1c1c] transition-colors duration-300 hover:bg-[#1c1c1c] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      <EmailBrandIcon className="h-4 w-4" />
                    </a>
                    <a
                      href={SITE.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("LinkedIn — Stevens Akpovi")}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1c1c1c] transition-colors duration-300 hover:bg-[#0A66C2] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      <LinkedInBrandIcon className="h-4 w-4" />
                    </a>
                    <a
                      href={SITE.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("WhatsApp — Stevens Akpovi")}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1c1c1c] transition-colors duration-300 hover:bg-[#25D366] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      <WhatsAppBrandIcon className="h-4 w-4" />
                    </a>
                  </motion.div>
                </nav>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
