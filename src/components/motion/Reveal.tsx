"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Animations au scroll — EXCLUSIVEMENT au défilement vers le bas
 * :
 * - en descendant, chaque élément s'anime (translation + fondu) à
 * l'entrée dans le viewport ;
 * - en remontant, le contenu apparaît immédiatement, sans rejouer
 * l'animation — aucune animation ne se déclenche au scroll-up ;
 * - un élément qui quitte le viewport est masqué instantanément et
 * se réanimera à la prochaine descente.
 *
 * Implémentation IntersectionObserver + transitions CSS (remplace les
 * états whileInView de framer-motion) : l'opacité et la translation
 * suivent à tout instant l'état réel d'intersection — un texte ne peut
 * plus rester bloqué invisible après un défilement rapide. Respect de
 * prefers-reduced-motion (contenu statique).
 *
 * MODE « aboveFold » :
 * pour le contenu visible DÈS LE PREMIER RENDU (texte du hero de
 * l'accueil), l'animation d'entrée devient une ANIMATION CSS
 * (.reveal-fold--up / .reveal-fold-word dans globals.css) : elle
 * démarre au premier rendu, SANS attendre l'hydratation ni
 * l'IntersectionObserver. Raison : le mode scroll ci-dessus sert le
 * HTML avec opacity: 0 en état initial — l'élément LCP de l'accueil
 * (le paragraphe du hero) n'était donc peint qu'après chargement * JS + hydratation + retour de l'observateur + délai, mesuré à
 * ~950 ms en laboratoire (FCP 168 ms) : tout l'écart entre les deux
 * était du temps d'attente JavaScript. Mêmes courbes, durées et
 * décalages que les transitions JS — seul le déclencheur change.
 */

type Direction = "up" | "down" | "left" | "right" | "fade" | "zoom";

const OFFSET = 28;
const DURATION = 700;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Style « masqué » (hors viewport) selon la direction. */
function hiddenStyle(direction: Direction): React.CSSProperties {
  const style: React.CSSProperties = { opacity: 0 };
  switch (direction) {
    case "up":
      return { ...style, transform: `translateY(${OFFSET}px)` };
    case "down":
      return { ...style, transform: `translateY(-${OFFSET}px)` };
    case "left":
      return { ...style, transform: `translateX(${OFFSET}px)` };
    case "right":
      return { ...style, transform: `translateX(-${OFFSET}px)` };
    case "zoom":
      return { ...style, transform: "scale(0.96)" };
    case "fade":
    default:
      return style;
  }
}

/* ---------- Direction de défilement (partagée, passive) ---------- */

const scrollState = {
  direction: "down" as "down" | "up",
  lastY: 0,
  bound: false,
};

/** Branche un unique écouteur passif partagé par toutes les révélations. */
function ensureScrollListener() {
  if (scrollState.bound || typeof window === "undefined") return;
  scrollState.bound = true;
  scrollState.lastY = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      const y = window.scrollY;
      if (Math.abs(y - scrollState.lastY) > 2) {
        scrollState.direction = y > scrollState.lastY ? "down" : "up";
      }
      scrollState.lastY = y;
    },
    { passive: true }
  );
}

/** Vrai tant que l'élément observé intersecte le viewport (les deux sens). */
function useInView<T extends HTMLElement>(threshold: number) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  const [animated, setAnimated] = useState(true);
  /* (LCP ≤ 1 s) : « visible dès le montage » — vrai lorsque la
   * PREMIÈRE intersection arrive sans aucun défilement, sur une page
   * ouverte par LIEN PROFOND (écran d'amorçage — window.__amorcageProfond
   * posé par le script boot-deep-route de layout.tsx). Le composant
   * Reveal s'en sert pour sauter le FONDU : une transition d'opacité
   * est pilotée par le compositeur — AUCUNE repaint n'est émise
   * pendant le fondu, donc l'API LCP n'enregistre l'élément qu'à la
   * prochaine paint forcée (mesuré : contenu rendu à ~670 ms, candidate
   * LCP à ~1476 ms — 800 ms de fondu invisibles pour la mesure, et un
   * premier écran qui tarde). Pour du contenu déjà dans le viewport à
   * son montage, il n'y a d'ailleurs rien à « révéler » : le fondu n'a
   * de sens que pour du contenu qui ENTRE dans l'écran au défilement
   * comportement inchangé dans tous les autres cas (navigation
   * interne, défilement, remontée). */
  const [visibleDesMontage, setVisibleDesMontage] = useState(false);
  const dejaVu = useRef(false);

  useEffect(() => {
    const element = ref.current;
    // Navigateurs sans IntersectionObserver (obsolètes) : contenu
    // laissé masqué — tous les navigateurs cibles (svh, :where…) le
    // prennent en charge depuis 2019.
    if (!element || typeof IntersectionObserver === "undefined") return;
    ensureScrollListener();
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          const premiereIntersection = !dejaVu.current;
          dejaVu.current = true;
          // Animation uniquement en défilement descendant ; en
          // remontant, le contenu apparaît d'emblée (sans animation).
          setAnimated(scrollState.direction === "down");
          setVisibleDesMontage(
            premiereIntersection &&
              scrollState.lastY < 1 &&
              (window as unknown as { __amorcageProfond?: boolean }).__amorcageProfond === true
          );
          setInView(true);
        } else {
          setInView(false);
        }
      },
      { threshold }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView, animated, visibleDesMontage };
}

interface RevealProps {
  children: React.ReactNode;
  direction?: Direction;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "article" | "li" | "span" | "figure" | "header" | "footer";
  amount?: number;
  /** Contenu visible dès le premier rendu (au-dessus du pli) :
   * animation CSS au lieu de l'attente hydratation + IO.
   * Valeur spéciale "rise" : translation SEULE, sans fondu — pour
   * l'ÉLÉMENT LCP : les animations d'opacité ne reçoivent aucune
   * repaint du compositeur, l'API LCP n'enregistrerait l'élément
   * qu'à la prochaine paint forcée (mesuré 1584 ms pour un texte
   * visible dès 200 ms) ; en transform seul l'élément est peint
   * dès la première frame et devient candidate LCP immédiatement. */
  aboveFold?: boolean | "rise";
}

export function Reveal({
  children,
  direction = "up",
  delay = 0,
  className,
  as = "div",
  amount = 0.25,
  aboveFold = false,
}: RevealProps) {
  const reduce = useReducedMotion();
  const { ref, inView, animated, visibleDesMontage } = useInView<HTMLDivElement>(
    Math.min(Math.max(amount, 0.05), 0.9)
  );
  const Comp = as as React.ElementType;

  if (reduce) {
    // Mouvement réduit : contenu statique, aucune animation
    return <Comp className={className}>{children}</Comp>;
  }

  if (aboveFold) {
    // animation CSS au premier rendu — voir l'en-tête // fichier. « both » : l'élément tient son état initial pendant
    // son délai, comme le font les chorégraphies .hero-anim-* // bloc visuel (même mécanique, déjà utilisée depuis le 15/11).
    // aboveFold="rise" : voir RevealProps — réservé à l'élément LCP.
    const foldClass =
      aboveFold === "rise" ? "reveal-fold-rise" : direction === "up" ? "reveal-fold--up" : null;
    return (
      <Comp
        className={foldClass ? `${className ?? ""} ${foldClass}`.trim() : className}
        style={{ animationDelay: `${delay}ms` }}
      >
        {children}
      </Comp>
    );
  }

  const transition = `opacity ${DURATION}ms ${EASE} ${delay}ms, transform ${DURATION}ms ${EASE} ${delay}ms`;
  const style: React.CSSProperties = inView
    ? visibleDesMontage
      ? {
          /* opacité INSTANTANÉE (la candidate LCP est
           * enregistrée dès la paint de bascule), translation
           * conservée — voir useInView. */
          opacity: 1,
          transform: "none",
          transition: `opacity 0ms, transform ${DURATION}ms ${EASE} ${delay}ms`,
        }
      : { opacity: 1, transform: "none", transition: animated ? transition : "none" }
    : { ...hiddenStyle(direction), transition: "none" };

  return (
    <Comp ref={ref} className={className} style={style}>
      {children}
    </Comp>
  );
}

/** Révélation mot à mot pour les titres (dévoilement progressif des textes).
 * `boldText` : fragment final du texte à afficher en gras (700) — le reste
 * du titre reste en graisse normale (400), quel que soit le poids porté
 * par la classe du conteneur.
 * `lines` : SAUTS DE LIGNE IMPOSÉS — chaque
 * chaîne du tableau occupe sa PROPRE LIGNE (<span class="block">),
 * quel que soit l'écran (demande de l'éditeur : le titre du hero
 * reste TOUJOURS en trois lignes, mobile / tablette / bureau).
 * `lines.join(" ")` doit reconstituer le texte complet ; le repérage
 * du fragment en gras se fait sur ce texte reconstitué, il peut donc
 * chevaucher deux lignes sans perdre un mot. Sans `lines`, le ren * des appelants existants est strictement inchangé. */
export function RevealText({
  text,
  lines,
  boldText,
  className,
  as: Tag = "span",
  delay = 0,
  id,
  aboveFold = false,
}: {
  text: string;
  /** Découpage du texte en lignes imposées (optionnel). */
  lines?: string[];
  boldText?: string;
  className?: string;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  delay?: number;
  /** Identifiant DOM du titre — nécessaire quand une section le
   * désigne par aria-labelledby (ex. page Réservation d'appel,
   * audit intégral du ). */
  id?: string;
  /** Titre visible dès le premier rendu : cascade de mots en
   * animation CSS, sans attendre l'hydratation. */
  aboveFold?: boolean;
}) {
  const reduce = useReducedMotion();
  const { ref, inView, animated } = useInView<HTMLElement>(0.3);
  const Comp = Tag as React.ElementType;

  const useLines = Boolean(lines && lines.length > 0);

  // Découpage pur : tête (graisse normale) + partie en gras, dans
  // l'ordre du texte d'origine. la construction se fait
  // LIGNE PAR LIGNE avec des décalages cumulés sur le texte
  // reconstitué — le fragment en gras reste gras exactement là où il
  // se trouve, même à cheval sur deux lignes.
  const sourceLines = useLines ? lines! : [text];
  const fullText = sourceLines.join(" ");
  const boldStart = boldText ? fullText.indexOf(boldText) : -1;
  const hasBold = boldStart >= 0;

  const perLine: { word: string; bold: boolean }[][] = [];
  let offset = 0;
  for (const line of sourceLines) {
    const wordsInLine: { word: string; bold: boolean }[] = [];
    for (const word of line.split(" ")) {
      if (!word) continue;
      wordsInLine.push({
        word,
        bold: hasBold && offset >= boldStart && offset < boldStart + boldText!.length,
      });
      offset += word.length + 1;
    }
    perLine.push(wordsInLine);
  }
  const entries = perLine.flatMap((wordsInLine, line) =>
    wordsInLine.map((e) => ({ ...e, line })),
  );
  const totalWords = entries.length;

  if (reduce) {
    if (useLines) {
      return (
        <Comp className={className} ref={ref} id={id}>
          {perLine.map((wordsInLine, li) => (
            <span key={li} className="block">
              {wordsInLine.map(({ word, bold }, k) => (
                <React.Fragment key={`${k}-${word}`}>
                  {k > 0 ? " " : ""}
                  <span style={bold ? { fontWeight: 700 } : undefined}>{word}</span>
                </React.Fragment>
              ))}
            </span>
          ))}
        </Comp>
      );
    }
    return (
      <Comp className={className} ref={ref} id={id}>
        {hasBold ? (
          <>
            {fullText.slice(0, boldStart)}
            <span style={{ fontWeight: 700 }}>{boldText}</span>
          </>
        ) : (
          fullText
        )}
      </Comp>
    );
  }

  if (aboveFold) {
    // cascade de mots en animations CSS (reveal-fold-word)
    // même cadence (35 ms/mot), même durée (550 ms), même courbe que
    // la version scroll, mais déclenchée au premier rendu (rien sur le
    // chemin critique : ni hydratation, ni IntersectionObserver).
    // avec `lines`, chaque ligne imposée est un conteneur
    // de niveau BLOC — la cascade continue de mot à mot à travers les
    // lignes (index global).
    if (useLines) {
      // Compteur global : la cadence de la cascade (35 ms/mot) traverse
      // les lignes sans repartir de zéro à chaque ligne imposée.
      let idx = 0;
      return (
        <Comp className={className} id={id}>
          {perLine.map((wordsInLine, li) => (
            <span key={li} className="block">
              {wordsInLine.map(({ word, bold }) => {
                const i = idx++;
                return (
                  <span key={`${i}-${word}`} className="inline-block overflow-hidden align-bottom">
                    <span
                      className="reveal-fold-word inline-block"
                      style={{
                        animationDelay: `${delay + i * 35}ms`,
                        fontWeight: hasBold ? (bold ? 700 : 400) : undefined,
                      }}
                    >
                      {word}
                      {i < totalWords - 1 ? "\u00A0" : ""}
                    </span>
                  </span>
                );
              })}
            </span>
          ))}
        </Comp>
      );
    }
    return (
      <Comp className={className} id={id}>
        {entries.map(({ word, bold }, i) => (
          <span key={`${i}-${word}`} className="inline-block overflow-hidden align-bottom">
            <span
              className="reveal-fold-word inline-block"
              style={{
                animationDelay: `${delay + i * 35}ms`,
                fontWeight: hasBold ? (bold ? 700 : 400) : undefined,
              }}
            >
              {word}
              {i < entries.length - 1 ? "\u00A0" : ""}
            </span>
          </span>
        ))}
      </Comp>
    );
  }

  /* VOLET 81 (15/12/2026) — LE CHEMIN SCROLL RESPECTE ENFIN `lines` :
   * le contrat documenté (« chaque chaîne du tableau occupe sa
   * PROPRE LIGNE, <span class="block">, quel que soit l'écran »)
   * n'était tenu que par les chemins reduced-motion et aboveFold ;
   * le chemin scroll aplatistait les mots SANS regroupement — les
   * sauts imposés étaient PERDUS (le titre « Comment Je Travaille »
   * de l'accueil revenait au retour naturel « Comment Je /
   * Travaille »). Même gabarit que le chemin aboveFold : chaque
   * LIGNE IMPOSÉE est un conteneur bloc, la révélation mot à mot
   * continue à travers les lignes (compteur GLOBAL — la cadence ne
   * repart pas de zéro à chaque ligne). */
  if (useLines) {
    let idx = 0;
    return (
      <Comp className={className} ref={ref} id={id}>
        {perLine.map((wordsInLine, li) => (
          <span key={li} className="block">
            {wordsInLine.map(({ word, bold }) => {
              const i = idx++;
              const wordDelay = delay + i * 35;
              const transition = animated
                ? `transform 550ms ${EASE} ${wordDelay}ms, opacity 550ms ${EASE} ${wordDelay}ms`
                : "none";
              const style: React.CSSProperties = inView
                ? {
                    transform: "translateY(0)",
                    opacity: 1,
                    transition,
                    fontWeight: hasBold ? (bold ? 700 : 400) : undefined,
                  }
                : {
                    transform: "translateY(0.9em)",
                    opacity: 0,
                    transition: "none",
                    fontWeight: hasBold ? (bold ? 700 : 400) : undefined,
                  };
              return (
                <span key={`${i}-${word}`} className="inline-block overflow-hidden align-bottom">
                  <span className="inline-block" style={style}>
                    {word}
                    {i < totalWords - 1 ? "\u00A0" : ""}
                  </span>
                </span>
              );
            })}
          </span>
        ))}
      </Comp>
    );
  }
  return (
    <Comp className={className} ref={ref} id={id}>
      {entries.map(({ word, bold }, i) => {
        const wordDelay = delay + i * 35;
        const transition = animated
          ? `transform 550ms ${EASE} ${wordDelay}ms, opacity 550ms ${EASE} ${wordDelay}ms`
          : "none";
        const style: React.CSSProperties = inView
          ? {
              transform: "translateY(0)",
              opacity: 1,
              transition,
              fontWeight: hasBold ? (bold ? 700 : 400) : undefined,
            }
          : {
              transform: "translateY(0.9em)",
              opacity: 0,
              transition: "none",
              fontWeight: hasBold ? (bold ? 700 : 400) : undefined,
            };
        return (
          <span key={`${i}-${word}`} className="inline-block overflow-hidden align-bottom">
            <span className="inline-block" style={style}>
              {word}
              {i < entries.length - 1 ? "\u00A0" : ""}
            </span>
          </span>
        );
      })}
    </Comp>
  );
}
