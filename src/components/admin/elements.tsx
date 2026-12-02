"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Loader2, RefreshCw as RefreshCwRound } from "lucide-react";

/**
 * Éléments d'interface partagés du back-office —
 * habillage du site (cartes #232323, bordures #e4e4e4/12, textes
 * blanc/#c8c8c8) : le back-office garde le DESIGN DU SITE avec un
 * rendu plus professionnel et élégant.
 */

export const styleInput =
  "min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none";

/* ICÔNE CALENDRIER BLANCHE : les champs
 * type="date" rendent leur pictogramme natif selon le « color
 * scheme » du navigateur ; sur fond sombre #1c1c1c il ressortait
 * noir, invisible. [color-scheme:dark] demande au navigateur un
 * rendu SOMBRE de ses contrôles natifs (calendrier blanc). */
export const styleInputDate = `${styleInput} [color-scheme:dark]`;

export function Champ({
  label,
  children,
  className = "",
  indicatif,
  /* `blocLibre` : le champ contient des
   * CONTRÔLES INTERACTIFS (éditeur riche, boutons…) : le conteneur
   * est un <div> et non un <label>. Un <label> transmet le clic à
   * son premier contrôle labellisable — pour l'éditeur de texte
   * riche, le clic dans la zone de rédaction activait le PREMIER
   * BOUTON de la barre d'outils et le curseur disparaissait
   * (demande de l'éditeur : « quand on clique dans le champ, le
   * curseur doit se positionner et on doit pouvoir écrire ; le
   * bouton d'en-tête ne doit pas s'activer »). */
  blocLibre = false,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  indicatif?: string;
  blocLibre?: boolean;
}) {
  const entete = (
    <span className="mb-1.5 flex items-baseline justify-between gap-2">
      <span className="text-xs font-medium text-white">{label}</span>
      {indicatif ? <span className="text-[10px] text-[#c8c8c8]/70">{indicatif}</span> : null}
    </span>
  );
  if (blocLibre) {
    return (
      <div className={`block ${className}`}>
        {entete}
        {children}
      </div>
    );
  }
  return (
    <label className={`block ${className}`}>
      {entete}
      {children}
    </label>
  );
}

export function Carte({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] ${className}`}>{children}</div>
  );
}

export function TitreSection({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="font-display text-base font-semibold text-white sm:text-lg">{children}</h3>
      {note ? <p className="text-xs text-[#c8c8c8]">{note}</p> : null}
    </div>
  );
}

export function BoutonAction({
  children,
  onClick,
  variant = "secondaire",
  disabled,
  titre,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "principal" | "secondaire" | "danger" | "attention";
  disabled?: boolean;
  titre?: string;
  className?: string;
}) {
  const styles: Record<string, string> = {
    principal:
      "border-[#e4e4e4] bg-white text-[#1c1c1c] hover:bg-[#e4e4e4] font-medium",
    secondaire:
      "border-[#e4e4e4]/25 text-white hover:border-[#e4e4e4] font-normal",
    danger:
      "border-[#ea384c]/40 text-[#ffdede] hover:border-[#ea384c] font-normal",
    /* variante JAUNE pour les confirmations de
     * DÉPUBLICATION (alerte sans gravité — rien n'est supprimé) : la
     * couleur rouge reste réservée aux suppressions. */
    attention:
      "border-[#f5b700]/45 text-[#ffe9a3] hover:border-[#f5b700] font-normal",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={titre}
      aria-label={titre}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm transition-colors disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Pastille({
  children,
  ton = "neutre",
  title,
}: {
  children: React.ReactNode;
  ton?: "neutre" | "valide" | "alerte";
  /** Info-bulle explicative (survol). */
  title?: string;
}) {
  const tons: Record<string, string> = {
    neutre: "bg-[#e4e4e4]/12 text-[#e4e4e4]",
    valide: "bg-[#22c55e]/15 text-[#86efac] border border-[#22c55e]/30",
    alerte: "bg-[#ea384c]/10 text-[#ffdede] border border-[#ea384c]/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${tons[ton]}`}
      title={title}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------
 * MENU DÉROULANT EN BOUTON ICÔNE — le gabarit partagé des menus de
 * l'espace Scraping (sélection des prospects, filtres), désormais
 * aussi celui des espaces Prospects, Clients et Avis : UNE SEULE
 * implémentation, le même comportement au pixel près (position
 * automatique au-dessus s'il manquerait de place en dessous).
 * ------------------------------------------------------------------ */

/** Positionne un menu déroulant : au-dessus s'il manque de place
 * en dessous (hauteur max calculée selon l'espace disponible). */
export function usePositionMenu(ouvert: boolean, racine: React.RefObject<HTMLDivElement | null>) {
  const [versLeHaut, setVersLeHaut] = useState(false);
  const [hauteurMax, setHauteurMax] = useState(320);
  useEffect(() => {
    if (!ouvert) return;
    const rect = racine.current?.getBoundingClientRect();
    if (!rect) return;
    const dessous = window.innerHeight - rect.bottom;
    const dessus = rect.top;
    if (dessous < 260 && dessus > dessous) {
      setVersLeHaut(true);
      setHauteurMax(Math.max(180, Math.min(320, dessus - 20)));
    } else {
      setVersLeHaut(false);
      setHauteurMax(Math.max(180, Math.min(320, dessous - 20)));
    }
  }, [ouvert, racine]);
  return { versLeHaut, hauteurMax };
}

/** Menu déroulant générique en BOUTON ICÔNE. */
export function MenuIcone({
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
  compte?: number;
  aligne?: "gauche" | "droite";
  children: (fermer: () => void) => React.ReactNode;
}) {
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { versLeHaut, hauteurMax } = usePositionMenu(ouvert, racine);

  /* JAMAIS HORS DE L'ÉCRAN, HORIZONTALEMENT NON PLUS (demande
   * de l'éditeur : « tous les dropdown du back-office ne doivent
   * jamais déborder l'écran ») : le menu ouvert est MESURÉ puis
   * DÉCALÉ pour rester ENTIEREMENT dans la fenêtre — un menu aligné
   * à gauche d'un bouton proche du bord droit glisse vers la
   * gauche, un menu trop large se cale avec 8 px de marge. Le
   * calcul se fait AVANT la peinture (useLayoutEffect) : aucun
   * clignotement. */
  const [decalageX, setDecalageX] = useState(0);
  React.useLayoutEffect(() => {
    if (!ouvert) return;
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let dx = 0;
    if (rect.right > window.innerWidth - 8) dx = window.innerWidth - 8 - rect.right;
    if (rect.left + dx < 8) dx = 8 - rect.left;
    setDecalageX(dx);
  }, [ouvert]);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  /* ÉCHAP ferme le menu (comportement standard des menus
   * déroulants — chaque instance ouverte réagit, les fermées
   * restent silencieuses). */
  useEffect(() => {
    if (!ouvert) return;
    function touche(e: KeyboardEvent) {
      if (e.key === "Escape") setOuvert(false);
    }
    document.addEventListener("keydown", touche);
    return () => document.removeEventListener("keydown", touche);
  }, [ouvert]);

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
          ref={menuRef}
          role="menu"
          className={`scroll-slim absolute z-50 ${aligne === "gauche" ? "left-0" : "right-0"} ${versLeHaut ? "bottom-full mb-2" : "mt-2"} ${largeur} overflow-y-auto rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]`}
          style={{ maxHeight: hauteurMax, transform: `translateX(${decalageX}px)` }}
        >
          {children(() => setOuvert(false))}
        </div>
      ) : null}
    </div>
  );
}

/** Une ligne d'option d'un MenuIcone. */
export function LigneMenu({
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
 * BOUTON « ACTUALISER » — ICÔNE SEULE + INFO-BULLE.
 *
 * Demande de l'éditeur : « tous les boutons actualiser de tous les
 * espaces du back-office, je veux que tu supprimes le texte
 * actualiser des boutons. C'est en survolant que le tooltip
 * actualiser va s'afficher. Simplement. » Même gabarit visuel que
 * les autres boutons d'icône du back-office (pastille ronde,
 * info-bulle CSS immédiate au-dessus) ; l'icône TOURNE pendant le
 * rechargement.
 * ------------------------------------------------------------------ */
export function BoutonActualiser({
  onClick,
  enCours = false,
  titre = "Actualiser",
}: {
  onClick: () => void;
  enCours?: boolean;
  titre?: string;
}) {
  return (
    <BoutonIcone titre={titre} onClick={onClick}>
      <RefreshCwRound className={`h-4 w-4 ${enCours ? "animate-spin" : ""}`} aria-hidden="true" />
    </BoutonIcone>
  );
}

/* ------------------------------------------------------------------
 * BOUTON D'ICÔNE AVEC INFO-BULLE.
 *
 * Demande de l'éditeur : « au survol de chaque icône d'action des
 * listes (propositions, devis, factures), une INFO-BULLE explique
 * son rôle ». Ce bouton remplace les boutons d'action des listes :
 * même gabarit visuel (rond 36 px, bordures du back-office), plus
 * une info-bulle CSS AU-DESSUS de l'icône — visible immédiatement
 * au survol (le title natif mettait ~1 s à apparaître), accessible
 * (aria-label), et toujours lisible même sur un bouton désactivé.
 * ------------------------------------------------------------------ */
export function BoutonIcone({
  titre,
  children,
  onClick,
  disabled = false,
  ton = "neutre",
  className = "",
}: {
  /** Libellé de l'info-bulle ET de l'accessibilité. */
  titre: string;
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  ton?: "neutre" | "valide" | "danger";
  className?: string;
}) {
  const fonds: Record<string, string> = {
    neutre: "border-[#e4e4e4]/20 text-[#c8c8c8] hover:border-[#e4e4e4] hover:text-[#e4e4e4]",
    valide: "border-[#22c55e]/30 text-[#86efac] hover:border-[#22c55e]",
    danger: "border-[#ea384c]/30 text-[#ffdede] hover:border-[#ea384c]",
  };
  return (
    <span className="group/bi relative inline-flex">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={titre}
        className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${fonds[ton]} ${className}`}
      >
        {children}
      </button>
      {/* Info-bulle : au-dessus de l'icône, flèche discrète vers le
          bas ; survol de la zone (bouton OU info-bulle) — marche
          aussi sur un bouton désactivé (pointer-events sur le span).
          ANCRE À DROITE : l'info-bulle s'étend vers la
          GAUCHE du bouton. Les boutons d'action des listes vivent
          ALIGNÉS À DROITE de leur carte : l'ancrage centré faisait
          déborder la dernière info-bulle HORS de la carte — c'est
          ELLE qui créait la barre de défilement horizontal (et une
          fois la carte clippée, l'info-bulle du dernier bouton
          aurait été coupée). Ancrée à droite, l'info-bulle ne
          dépasse JAMAIS le bord droit. */}
      <span
        role="tooltip"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full right-0 z-50 mb-2 hidden whitespace-nowrap rounded-md border border-[#e4e4e4]/15 bg-[#0f0f0f] px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-[0_6px_20px_rgba(0,0,0,0.5)] transition-opacity duration-150 group-hover/bi:opacity-100 group-focus-within/bi:opacity-100 sm:block"
      >
        {titre}
        <span className="absolute right-[14px] top-full -mt-1 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-[#e4e4e4]/15 bg-[#0f0f0f]" />
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------
 * ICÔNE DE LA MODALE DE CONFIRMATION : ROUGE
 * et CENTRÉE horizontalement (demande de l'éditeur : « l'icône
 * d'alerte devrait être en rouge et centrée horizontalement, et non
 * à gauche du contenu du modal »). L'icône d'alerte (rouge pleine)
 * occupe sa propre ligne AU-DESSUS du titre, centrée ; le titre est
 * centré lui aussi, le message reste aligné à gauche (lisibilité des
 * avertissements en cascade).
 * `ton="jaune"` : la modale de DÉPUBLICATION
 * devient une alerte JAUNE (demande de l'éditeur : « lorsqu'on
 * clique sur le bouton Dépublier, le modal qui s'ouvre a une couleur
 * d'alerte rouge. Non, je veux que ça soit une couleur d'alerte
 * jaune »). La suppression (rouge, irréversible) reste `ton` par
 * défaut ; le bouton de confirmation suit le ton.
 * ------------------------------------------------------------------ */
export function ModaleConfirmation({
  ouvert,
  titre,
  message,
  libelleAnnuler = "Annuler",
  libelleConfirmer = "Supprimer",
  enCours = false,
  ton = "rouge",
  onAnnuler,
  onConfirmer,
}: {
  ouvert: boolean;
  titre: string;
  /** Message d'avertissement — ReactNode (peut inclure un bloc
   * d'avertissement en cascade). */
  message: React.ReactNode;
  libelleAnnuler?: string;
  libelleConfirmer?: string;
  enCours?: boolean;
  /** Couleur d'alerte : "rouge" (suppression — défaut) ou "jaune"
   * (dépublication : rien n'est effacé). */
  ton?: "rouge" | "jaune";
  onAnnuler: () => void;
  onConfirmer: () => void;
}) {
  if (!ouvert) return null;
  const jaune = ton === "jaune";
  return (
    /* Z-INDEX AU-DESSUS DE TOUTE MODALE DE CONTENU (z-[95]) :
     * demande de l'éditeur — la confirmation de suppression d'un
     * client s'ouvrait DERRIÈRE la fiche (modale ouverte) : « on ne
     * sait pas si le modal de confirmation est ouvert ». Toute
     * confirmation passe désormais DEVANT la modale qui l'a
     * appelée. */
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={titre}
      onClick={(e) => e.target === e.currentTarget && !enCours && onAnnuler()}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6 sm:p-7">
        {/* Icône d'alerte — CENTRÉE horizontalement ; ROUGE
            (suppression) ou JAUNE (dépublication : le retrait du
            site n'efface rien). */}
        <div className="flex justify-center">
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-full ${
              jaune ? "bg-[#f5b700]/12" : "bg-[#ea384c]/12"
            }`}
          >
            <AlertTriangle
              className={`h-7 w-7 ${jaune ? "text-[#f5b700]" : "text-[#ea384c]"}`}
              aria-hidden="true"
            />
          </span>
        </div>
        <h3 className="mt-4 text-center font-display text-lg font-semibold text-white">{titre}</h3>
        <div className="mt-2 text-sm leading-relaxed text-[#c8c8c8]">{message}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <BoutonAction onClick={onAnnuler} disabled={enCours}>
            {libelleAnnuler}
          </BoutonAction>
          <BoutonAction variant={jaune ? "attention" : "danger"} onClick={onConfirmer} disabled={enCours}>
            {enCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {libelleConfirmer}
          </BoutonAction>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
 * MODALE DE CONTENU (centrée, large).
 *
 * Modale générique du back-office : le contenu est libre (champ de
 * formulaire, message email d'un prospect, axes d'amélioration
 * d'un audit…). Fermeture au clic sur le fond ou sur le bouton
 * Fermer ; l'en-tête et le pied sont fournis par l'appelant.
 * ------------------------------------------------------------------ */
export function ModaleContenu({
  ouvert,
  titre,
  sousTitre,
  children,
  pied,
  onClose,
  large = "max-w-2xl",
}: {
  ouvert: boolean;
  titre: string;
  sousTitre?: string;
  children: React.ReactNode;
  /** Boutons du pied de modale (facultatifs). */
  pied?: React.ReactNode;
  onClose: () => void;
  /** Largeur max du contenu (classe Tailwind). */
  large?: string;
}) {
  if (!ouvert) return null;
  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={titre}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`flex max-h-[86vh] w-full ${large} flex-col rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] shadow-[0_24px_80px_rgba(0,0,0,0.6)]`}>
        <div className="flex items-start justify-between gap-3 border-b border-[#e4e4e4]/10 px-6 py-5">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">{titre}</h3>
            {sousTitre ? <p className="mt-0.5 text-sm text-[#c8c8c8]">{sousTitre}</p> : null}
          </div>
          <BoutonIcone titre="Fermer" onClick={onClose}>
            <span className="text-lg leading-none" aria-hidden="true">
              ×
            </span>
          </BoutonIcone>
        </div>
        <div className="scroll-slim flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {pied ? (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#e4e4e4]/10 px-6 py-4">
            {pied}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
 * ANNEAU DE CHARGEMENT CIRCULAIRE 0 → 100 %.
 *
 * Demandé pour l'analyse du devis signé téléversé (« lors de
 * l'upload il doit y avoir un chargement de 0 à 100, un symbole
 * circulaire qui montre un chargement de 0 à 100 qui remplit de
 * façon verte, avec le pourcentage affiché au centre ») puis pour
 * le scraping d'un projet du portfolio. L'anneau se remplit en
 * VERT ; le pourcentage est affiché AU CENTRE.
 * ------------------------------------------------------------------ */
export function AnneauProgression({
  pourcentage,
  taille = 88,
}: {
  pourcentage: number;
  taille?: number;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(pourcentage)));
  const rayon = 42;
  const circonference = 2 * Math.PI * rayon;
  const rempli = (pct / 100) * circonference;
  return (
    <div
      className="relative"
      style={{ width: `${taille}px`, height: `${taille}px` }}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Analyse en cours"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        {/* piste de fond */}
        <circle
          cx="50"
          cy="50"
          r={rayon}
          fill="none"
          stroke="#2f2f2f"
          strokeWidth="7"
        />
        {/* remplissage VERT, proportionnel au pourcentage */}
        <circle
          cx="50"
          cy="50"
          r={rayon}
          fill="none"
          stroke="#22c55e"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${rempli} ${circonference - rempli}`}
          style={{ transition: "stroke-dasharray 260ms linear" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-base font-semibold text-white">
        {pct}&nbsp;%
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------
 * BOUTON ICOÔNE « COPIER » — partagé par tous les rapports
 * (performance, SEO, responsivité) et les axes d'amélioration :
 * copier une recommandation pour l'envoyer au développeur qui
 * travaillera sur le site (demande de l'éditeur : « un bouton
 * icône copier pour copier la recommandation qu'on peut
 * directement envoyer à son développeur »).
 * ------------------------------------------------------------------ */
export function BoutonCopier({
  texte,
  reussite = "Recommandation copiée",
  titre = "Copier",
}: {
  /** Le texte placé dans le presse-papiers. */
  texte: string;
  /** Message de confirmation. */
  reussite?: string;
  /** Info-bulle du bouton. */
  titre?: string;
}) {
  const [copie, setCopie] = React.useState(false);
  return (
    <button
      type="button"
      title={titre}
      aria-label={titre}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texte);
          setCopie(true);
          setTimeout(() => setCopie(false), 1600);
        } catch {
          /* le presse-papiers n'est pas accessible : rien */
        }
      }}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#e4e4e4]/20 text-[#c8c8c8] transition-colors hover:border-[#e4e4e4] hover:text-white"
    >
      {copie ? <Check className="h-3.5 w-3.5 text-[#86efac]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
    </button>
  );
}
