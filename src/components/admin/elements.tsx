"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Copy, Loader2 } from "lucide-react";

/**
 * Éléments d'interface partagés du back-office —
 * habillage du site (cartes #232323, bordures #e4e4e4/12, textes
 * blanc/#c8c8c8) : le back-office garde le DESIGN DU SITE avec un
 * rendu plus professionnel et élégant.
 */

export const styleInput =
  "min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none";

/* ------------------------------------------------------------------
 * LE MENU DÉROULANT DE STATUT (volet 58) — partagé par l'espace
 * Prospects et l'espace Clients : un BOUTON au fond COLORÉ du
 * statut (texte lisible), coins arrondis AU MÊME RAYON que les
 * boutons d'action (rounded-full), LARGEUR COMPACTE (demande de
 * l'éditeur : « les boutons de ces statuts sont trop larges —
 * réduis la largeur horizontalement légèrement ») et le PANNEAU
 * OUVERT porte un LÉGER BORDER RADIUS (demande de l'éditeur :
 * « le dropdown qui s'ouvre doit avoir de léger border radius »),
 * chose impossible avec un <select> natif : c'est un VRAI menu
 * fait main. Il se referme au clic dehors ou à la touche Échap.
 *
 * TEXTE TOUJOURS ENTIÈREMENT VISIBLE (demande de l'éditeur, fin du
 * volet 58 : « le texte des options doit être entièrement visible
 * sur ce bouton statut ») : plus AUCUNE largeur FIXE ni rognage —
 * le bouton garde sa LARGEUR MINIMALE compacte pour les statuts
 * courts et S'ÉLARGIT pour suivre son libellé (jamais de
 * « Pas intéressé » ou « Projet démarré » coupés).
 * ------------------------------------------------------------------ */
export function MenuStatut({
  valeur,
  options,
  onChoisir,
  ariaLabel,
  largeur = "min-w-[104px]",
}: {
  valeur: string;
  options: { cle: string; libelle: string; couleur: string; texte?: string }[];
  onChoisir: (cle: string) => void;
  ariaLabel?: string;
  /** Classes de LARGEUR MINIMALE (min-w-*) : le bouton s'élargit
   * au-delà si son libellé est plus long. */
  largeur?: string;
}) {
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const panneau = useRef<HTMLDivElement>(null);
  const { versLeHaut, hauteurMax, decalageX } = usePositionMenu(ouvert, racine, panneau);


  /* le clic dehors (ou Échap) referme le panneau. */
  useEffect(() => {
    if (!ouvert) return;
    const auClic = (e: MouseEvent) => {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    };
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("mousedown", auClic);
    document.addEventListener("keydown", auClavier);
    return () => {
      document.removeEventListener("mousedown", auClic);
      document.removeEventListener("keydown", auClavier);
    };
  }, [ouvert]);

  const active = options.find((o) => o.cle === valeur);
  const fond = active?.couleur ?? "#4b5563";
  const texte = active?.texte ?? "#ffffff";

  return (
    <div ref={racine} className="relative inline-block text-left">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label={ariaLabel}
        title={ariaLabel}
        onClick={() => setOuvert((o) => !o)}
        data-statut-bouton={valeur}
        className={`flex ${largeur} w-auto shrink-0 cursor-pointer items-center justify-between gap-1 rounded-full border border-black/25 py-1.5 pl-2.5 pr-2 text-xs font-medium transition-colors focus:outline-none`}
        style={{ backgroundColor: fond, color: texte }}
      >
        <span className="whitespace-nowrap">{active?.libelle ?? valeur}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {ouvert ? (
        <div
          ref={panneau}
          role="listbox"
          data-statut-menu="ouvert"
          aria-label={ariaLabel}
          /* LE CALAGE HORIZONTAL (volet 64) : left est posé par le
           * hook — le panneau reste TOUJOURS dans la carte du
           * tableau, même sur la colonne Statut collée au bord
           * droit. */
          style={{ maxHeight: hauteurMax, left: decalageX }}
          className={`absolute z-40 ${versLeHaut ? "bottom-full mb-1.5" : "top-full mt-1.5"} w-max min-w-full overflow-y-auto rounded-lg border border-[#e4e4e4]/15 bg-[#1c1c1c] py-1 shadow-[0_16px_50px_-12px_rgba(0,0,0,0.85)]`}
        >
          {options.map((o) => {
            const estActif = o.cle === valeur;
            return (
              <button
                key={o.cle}
                type="button"
                role="option"
                aria-selected={estActif}
                data-statut-option={o.cle}
                onClick={() => {
                  setOuvert(false);
                  if (!estActif) onChoisir(o.cle);
                }}
                className={`flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors hover:bg-[#e4e4e4]/8 ${
                  estActif ? "bg-[#e4e4e4]/6 text-white" : "text-[#e4e4e4]"
                }`}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/30" style={{ backgroundColor: o.couleur }} aria-hidden="true" />
                <span className="whitespace-nowrap font-medium">{o.libelle}</span>
                {estActif ? <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-[#86efac]" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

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
  ...reste
}: React.HTMLAttributes<HTMLDivElement>) {
  /* Les props supplémentaires (data-*, aria-*, rôle…) sont
   * TRANSMISES à la <div> — les cartes peuvent porter des marqueurs
   * de test ou d'accessibilité (volet 58 : data-avis-carte des
   * cartes d'avis). */
  return (
    <div className={`rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] ${className}`} {...reste}>
      {children}
    </div>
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
    /* VOLET 61 — VERT CITRON PUR (#BFFF00), comme les CTA principaux
     * du site (demande de l'éditeur : « Je veux que tu le fasses
     * pour le back-office également ») : fond citron, texte noir,
     * bordure citron soutenu #a9d400 ; le survol DESCEND D'UN CRAN
     * (#a9d400 — la même couleur, un peu moins intense, le même
     * langage que le balayage des CTA du site). */
    principal:
      "border-[#a9d400] bg-[#BFFF00] text-[#1c1c1c] hover:bg-[#a9d400] font-medium",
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
 * LES MENUS DÉROULANTS EN BOUTON ICÔNE — partagés par tous les
 * espaces du back-office (scraping, prospects, avis…).
 *
 * RÈGLE ABSOLUE : JAMAIS DE DÉBORDEMENT D'ÉCRAN. Le menu mesure
 * l'espace disponible SOUS son déclencheur ; si cet espace est
 * insuffisant, il s'ouvre VERS LE HAUT et sa hauteur s'ajuste à la
 * place réelle. Le clic À CÔTÉ le referme.
 *
 * VOLET 64 — LE CALAGE HORIZONTAL (demande de l'éditeur : « quand
 * le dropdown s'ouvre, ça déborde à droite dans le tableau, ce qui
 * fait qu'une partie se cache et on est obligé de scroller à
 * droite… le tableau s'allonge et s'élargit. Le dropdown ne doit
 * pas être débordé ») : le menu mesure AUSSI sa largeur et se
 * DÉCALE pour rester ENTIÈREMENT dans la carte qui porte le
 * tableau (l'ancêtre .overflow-x-clip) — s'il dépasserait à
 * droite, il se cale sur le bord droit de la carte ; s'il
 * dépasserait à gauche, sur le bord gauche ; à défaut de carte, il
 * reste dans la fenêtre. Le tableau n'est PLUS JAMAIS élargi par
 * l'ouverture d'un menu.
 *
 * VOLET 67 — JAMAIS DE DÉBORDEMENT D'ÉCRAN, MÊME EN PLEIN ÉCRAN
 * (demande de l'éditeur sur le menu de tri de l'espace Prospects :
 * « le dropdown déborde l'écran. Ce n'est pas possible. Le dropdown
 * ne doit JAMAIS déborde l'écran ») : le calage horizontal
 * s'applique désormais AUSSI aux menus d'entête (MenuIcone) —
 * l'ancre (gauche/droite) du panneau est prise en compte pour
 * calculer sa position NATURELLE, puis les bornes la resserrent
 * dans la carte ou, à défaut, la fenêtre : aucun menu du
 * back-office ne dépasse plus l'écran, ni à droite ni à gauche.
 * ------------------------------------------------------------------ */
export function usePositionMenu(
  ouvert: boolean,
  racine: React.RefObject<HTMLDivElement | null>,
  /* Le panneau ouvert (absolu, w-max) : transmis pour mesurer sa
   * largeur réelle et lecaler horizontalement. Les panneaux
   * w-full (listes déroulantes de formulaires) n'en ont pas
   * besoin — leur largeur suit leur bouton, ils ne débordent
   * jamais. */
  panneau?: React.RefObject<HTMLDivElement | null>,
  /* Le bord du DÉCLENCHEUR sur lequel le panneau s'ancre
   * naturellement : "gauche" (left-0) ou "droite" (right-0 — le
   * panneau s'étend vers la gauche du bouton). Le calage horizontal
   * a besoin de cette ancre pour connaître la position naturelle
   * du panneau AVANT de la resserrer dans les bornes. */
  ancre: "gauche" | "droite" = "gauche",
) {
  const [versLeHaut, setVersLeHaut] = useState(false);
  const [hauteurMax, setHauteurMax] = useState(300);
  const [decalageX, setDecalageX] = useState(0);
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
    /* LE CALAGE HORIZONTAL (volet 64) : la borne est la CARTE du
     * tableau (premier ancêtre .overflow-x-clip) — à défaut, la
     * fenêtre entière. Le panneau garde sa largeur naturelle
     * (w-max) mais son bord droit ne dépasse JAMAIS la borne.
     * L'ANCRE (volet 67) donne la position NATURELLE du panneau :
     * ancré à droite, il s'étend vers la gauche du bouton
     * (rect.right - largeur) ; ancré à gauche, il part du bord
     * gauche du bouton. */
    if (panneau?.current) {
      const largeur = panneau.current.getBoundingClientRect().width;
      let borneGauche = 8;
      let borneDroite = window.innerWidth - 8;
      let el: HTMLElement | null = racine.current.parentElement;
      while (el) {
        if (String(el.className).includes("overflow-x-clip")) {
          const r = el.getBoundingClientRect();
          borneGauche = r.left + 4;
          borneDroite = r.right - 4;
          break;
        }
        el = el.parentElement;
      }
      let gauche = ancre === "droite" ? rect.right - largeur : rect.left; /* position naturelle */
      if (gauche + largeur > borneDroite) gauche = borneDroite - largeur;
      if (gauche < borneGauche) gauche = borneGauche;
      setDecalageX(Math.round(gauche - rect.left));
    } else {
      setDecalageX(0);
    }
  }, [ouvert]);
  return { versLeHaut, hauteurMax, decalageX };
}

/* ------------------------------------------------------------------
 * LE PANNEAU FLOTTANT DES LISTES DÉROULANTES DE FORMULAIRE (volet
 * 67) — pays / ville du client et du prospect.
 *
 * Demande de l'éditeur sur la modale « Ajouter un prospect » : «
 * lorsqu'on ouvre le modal et le dropdown de sélection de ville, ça
 * déborde le modal et une partie du dropdown est cachée. Ce n'est
 * pas possible. Le dropdown ne doit jamais déborder. » La modale
 * (ModaleContenu) garde son contenu dans overflow-y-auto : tout
 * panneau posé EN ABSOLU dans le formulaire est ROGNÉ au bord de la
 * modale dès qu'il descend plus bas — ou pousse une barre de
 * défilement.
 *
 * LA SOLUTION : le panneau est rendu dans un PORTAL (document.body)
 * en position FIXE — plus AUCUN ancêtre ne peut le rogner, ni la
 * modale ni aucune carte. Il se cale sur le bouton qui l'ouvre
 * (mêmes largeur et bord gauche), s'ouvre vers le bas s'il y a de
 * la place, SINON VERS LE HAUT, sa hauteur s'ajuste à l'espace réel
 * de la fenêtre (moins la zone de recherche), et il RECALCULE sa
 * position au moindre défilement — y compris celui du contenu de
 * la modale (écouteur en phase de capture) — ou au
 * redimensionnement : il reste collé à son bouton, toujours
 * entièrement visible à l'écran.
 * ------------------------------------------------------------------ */
export function usePanneauFlottant(
  ouvert: boolean,
  racine: React.RefObject<HTMLDivElement | null>,
): {
  /** À poser sur le panneau du portal (le clic dedans n'est pas un clic « dehors »). */
  panneau: React.RefObject<HTMLDivElement | null>;
  /** Hauteur max déjà ajustée pour la zone de recherche du panneau. */
  hauteurMax: number;
  /** Style fixe calé sur le bouton (left/width/top ou bottom). */
  style: React.CSSProperties;
} {
  const panneau = useRef<HTMLDivElement | null>(null);
  const [hauteurMax, setHauteurMax] = useState(240);
  const [style, setStyle] = useState<React.CSSProperties>({ position: "fixed", left: -9999, top: -9999 });

  React.useLayoutEffect(() => {
    if (!ouvert) return;
    const MARGE = 8;
    const caler = () => {
      const bouton = racine.current?.getBoundingClientRect();
      if (!bouton || bouton.width === 0) return;
      const dessous = window.innerHeight - bouton.bottom - MARGE;
      const dessus = bouton.top - MARGE;
      const versLeHaut = dessous < 260 && dessus > dessous;
      /* ~64 px sont réservés à la zone de recherche au sommet du
       * panneau : la liste tient dans le reste. */
      setHauteurMax(Math.max(120, Math.min(320, (versLeHaut ? dessus : dessous) - 64)));
      setStyle({
        position: "fixed",
        left: Math.round(bouton.left),
        width: Math.round(bouton.width),
        ...(versLeHaut
          ? { bottom: Math.round(window.innerHeight - bouton.top + MARGE), top: undefined }
          : { top: Math.round(bouton.bottom + MARGE), bottom: undefined }),
      });
    };
    caler();
    window.addEventListener("resize", caler);
    /* la phase de CAPTURE attrape le défilement du contenu de la
     * modale (l'événement scroll des éléments ne bouillonne pas). */
    document.addEventListener("scroll", caler, true);
    return () => {
      window.removeEventListener("resize", caler);
      document.removeEventListener("scroll", caler, true);
    };
  }, [ouvert, racine]);

  return { panneau, hauteurMax, style };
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
  const panneau = useRef<HTMLDivElement>(null);
  /* VOLET 67 — LE PANNEAU EST MESURÉ ET CALÉ HORIZONTALEMENT (lui
   * aussi) : le calage respecte son ANCRE (gauche/droite) et le
   * resserre dans la fenêtre — le menu de tri comme tous les
   * autres ne déborde PLUS JAMAIS l'écran. */
  const { versLeHaut, hauteurMax, decalageX } = usePositionMenu(ouvert, racine, panneau, aligne);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  /* FERMETURE À LA TOUCHE ÉCHAP — les menus déroulants du
   * back-office se referment à Échap (et au clic à côté). */
  useEffect(() => {
    if (!ouvert) return;
    function surTouche(e: KeyboardEvent) {
      if (e.key === "Escape") setOuvert(false);
    }
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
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
          ref={panneau}
          role="menu"
          style={{ maxHeight: hauteurMax, left: decalageX }}
          className={`scroll-slim absolute z-50 ${versLeHaut ? "bottom-full mb-2" : "mt-2"} ${largeur} overflow-y-auto rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]`}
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
  grand = false,
  className = "",
}: {
  /** Libellé de l'info-bulle ET de l'accessibilité. */
  titre: string;
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  ton?: "neutre" | "valide" | "danger";
  /** Gabarit HAUT de 44 px (h-11) — pour les boutons d'EN-TÊTE
   * d'espace, À CÔTÉ des menus déroulants et boutons d'action
   * (demande de l'éditeur : « le bouton actualiser doit être de
   * même hauteur que les autres boutons »). Par défaut 36 px. */
  grand?: boolean;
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
        className={`flex ${grand ? "h-11 w-11" : "h-9 w-9"} items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${fonds[ton]} ${className}`}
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
  auDessus = false,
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
  /** La confirmation s'ouvre PAR-DESSUS UNE AUTRE MODALE (fiche
   * client, rapport d'entreprise…) : son z-index passe DEVANT (120)
   * — la confirmation reste toujours VISIBLE, jamais cachée derrière
   * la modale qui l'a ouverte. */
  auDessus?: boolean;
  onAnnuler: () => void;
  onConfirmer: () => void;
}) {
  if (!ouvert) return null;
  const jaune = ton === "jaune";
  return (
    <div
      className={`fixed inset-0 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm ${auDessus ? "z-[120]" : "z-[90]"}`}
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
  enteteSupplement,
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
  /** Élément supplémentaire dans l'ENTÊTE (à gauche du bouton
   * Fermer) — ex. l'étoile d'épinglage du rapport d'entreprise. */
  enteteSupplement?: React.ReactNode;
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
        {/* VOLET 64 — ENTÊTE ET PIED DE MODALE RÉDUITS EN HAUTEUR
            (demande de l'éditeur sur la modale du visuel du hero :
            py-5 → py-3 sur l'entête, py-4 → py-2.5 sur le pied) :
            davantage de place au CONTENU, toutes les modales du
            back-office suivent le même rythme. */}
        <div className="flex items-start justify-between gap-3 border-b border-[#e4e4e4]/10 px-6 py-3">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-white">{titre}</h3>
            {sousTitre ? <p className="mt-0.5 text-sm text-[#c8c8c8]">{sousTitre}</p> : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {enteteSupplement}
            <BoutonIcone titre="Fermer" onClick={onClose}>
              <span className="text-lg leading-none" aria-hidden="true">
                ×
              </span>
            </BoutonIcone>
          </div>
        </div>
        <div className="scroll-slim flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {pied ? (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#e4e4e4]/10 px-6 py-2.5">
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
