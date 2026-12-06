import React from "react";

/**
 * MOCKUPS 3D RÉALISTES
 *
 * Demande de l'éditeur : « je veux que les mockups de projets
 * soient présentés comme des vrais mockups, comme si c'était un
 * ordinateur qui est déposé et le site est affiché à l'écran de
 * l'ordinateur. Voilà, en 3D réel, le très réel, réaliste. Voilà
 * pour tous les projets. Si possible, ou la version téléphone
 * aussi sur la page dédiée à la présentation de chaque projet. »
 *
 * - ComputerMockup3D : un MONITEUR posé, légèrement tourné en
 *   vraie perspective CSS (perspective + rotateX/rotateY +
 *   transform-style: preserve-3d), coque avec épaisseur réelle
 *   (faces avant / flanc / arrière), écran allumé montrant le
 *   site, menton gravé, pied + base elliptiques, ombre portée au
 *   sol. Au survol (bureau uniquement), l'appareil se redresse
 *   face au visiteur. (VOLET 61 : retour au MONITEUR —
 *   l'intermède « laptop » du volet 60, base clavier comprise, a
 *   été retiré à la demande de l'éditeur : « ramène-les à leur
 *   style de mockup précédent… le mockup desktop qui était là ».)
 * - PhoneMockup3D : un SMARTPHONE en relief — cadre métal,
 *   tranche visible, boutons latéraux, îlot dynamique, reflet
 *   d'écran, ombre au sol. Même redressement au survol.
 *
 * Zéro image supplémentaire, zéro librairie 3D : tout est CSS
 * composited sur GPU, la réserve de place de chaque capture reste
 * assurée par l'aspect-ratio inline (aucun CLS), et la règle
 * globale prefers-reduced-motion du site neutralise la transition
 * de redressement pour les visiteurs qui la demandent.
 *
 * Aucun texte n'est rendu dans les appareils (pas d'URL ni de
 * marque : demande de l'éditeur — « je ne veux pas
 * que l'URL soit affichée ») : seuls une caméra, une graveur de
 * menton et un îlot muet suggèrent le matériel.
 */

/* ------------------------------------------------------------------ */
/* Ordinateur posé (moniteur) */
/* ------------------------------------------------------------------ */

export function ComputerMockup3D({
  src,
  src2x,
  srcSmall,
  srcSmallWidth,
  alt,
  width = 1440,
  height = 900,
  priority = false,
  sizes,
  /** Direction vers laquelle l'ÉCRAN FACE (« gauche » ou « droite »)
   * typiquement vers le texte qui accompagne le projet. Le flanc
   * opposé devient visible. */
  face = "gauche",
  className = "",
}: {
  src: string;
  /** Variante haute densité @2x (voir MonoImage). */
  src2x?: string;
  /** Variante LÉGÈRE en tête du srcset (largeur réelle requise). */
  srcSmall?: string;
  srcSmallWidth?: number;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
  sizes?: string;
  face?: "gauche" | "droite";
  className?: string;
}) {
  /* Même mécanique de srcset que BrowserMockup (Media.tsx) :
     candidat léger en tête, 1x, puis @2x. */
  const srcSet = src2x
    ? `${srcSmall && srcSmallWidth ? `${srcSmall} ${srcSmallWidth}w, ` : ""}${src} 1440w, ${src2x} 1920w`
    : undefined;
  /* Le ratio de la CAPTURE (sans unité) — la classe
   * .mockup-ajuste-ecran (globals.css, volet 60) s'en sert pour que
   * la hauteur de l'APPAREIL ne dépasse JAMAIS l'écran du visiteur
   * (demande de l'éditeur : « il faut que la taille du mockup ne
   * dépasse pas la taille de l'écran… avec de léger espace entre le
   * top de l'écran et le mockup ainsi qu'entre le bottom de l'écran
   * et le mockup »). */
  const ratio = width > 0 && height > 0 ? width / height : 1.6;
  return (
    <span
      style={{ "--m3d-ratio": ratio } as React.CSSProperties}
      className={`mock3d-scene block ${face === "droite" ? "mock3d-scene--face-droite" : ""} ${className}`}
    >
      {/* Ombre portée au sol — devant l'assemblage dans le flux mais
          peinte derrière lui (DOM d'abord, position absolue). */}
      <span className="mock3d-ombre-sol" aria-hidden="true" />
      <span className="mock3d-assemblage block">
        {/* Écran avant : bezel, caméra, capture, reflet, menton. */}
        <figure className="mock3d-ecran">
          <span className="mock3d-camera" aria-hidden="true" />
          {/* Ratio porté par le WRAPPER (span) et non par l'img :
             un élément REMPLACÉ (img) avec srcset+sizes+aspect-ratio
             subit un dimensionnement fantôme mesuré à +1,7 % sous
             Chromium — la hauteur était verrouillée sur une largeur
             périmée. Le span n'est pas remplacé : sa hauteur est
             EXACTE (largeur ÷ ratio), l'img le remplit en absolu. */}
          <span
            className="mock3d-bloc-image"
            style={{ aspectRatio: `${width} / ${height}` }}
          >
            <img
              src={src}
              srcSet={srcSet}
              sizes={sizes}
              alt={alt}
              width={width}
              height={height}
              loading={priority ? "eager" : "lazy"}
              decoding={priority ? "sync" : "async"}
              fetchPriority={priority ? "high" : "auto"}
              className="mock3d-plein"
            />
            <span className="mock3d-reflet" aria-hidden="true" />
          </span>
          {/* Menton : graveur muet (aucun texte — voir l'en-tête). */}
          <figcaption className="mock3d-menton" aria-hidden="true">
            <span className="mock3d-graveur" />
          </figcaption>
          {/* Épaisseur de la coque : flanc visible + coque arrière
              (dans le contexte preserve-3d de l'écran). */}
          <span className="mock3d-flanc" aria-hidden="true" />
          <span className="mock3d-coque" aria-hidden="true" />
        </figure>
        {/* Pied + PLAQUE HORIZONTALE posée à plat. Le col trapézoïdal relie le menton à la
            plaque ; la face SUPÉRIEURE de la plaque est un vrai
            plan horizontal (rotateX(90°)) et son chant avant
            porte l'épaisseur réelle. */}
        <span className="mock3d-pied block" aria-hidden="true">
          <span className="mock3d-col block" />
        </span>
        <span className="mock3d-plaque-haut" aria-hidden="true" />
        <span className="mock3d-plaque-avant" aria-hidden="true" />
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Smartphone en relief */
/* ------------------------------------------------------------------ */

export function PhoneMockup3D({
  src,
  src2x,
  srcSmall,
  srcSmallWidth,
  alt,
  width = 390,
  height = 844,
  priority = false,
  sizes,
  /** Direction vers laquelle l'ÉCRAN FACE (par défaut « gauche » :
   * vers l'aperçu bureau qu'il accompagne). */
  face = "gauche",
  className = "",
}: {
  src: string;
  src2x?: string;
  srcSmall?: string;
  srcSmallWidth?: number;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
  sizes?: string;
  face?: "gauche" | "droite";
  className?: string;
}) {
  const srcSet = src2x
    ? `${srcSmall && srcSmallWidth ? `${srcSmall} ${srcSmallWidth}w, ` : ""}${src} 390w, ${src2x} 780w`
    : undefined;
  /* Le ratio de la capture (sans unité) — la classe
   * .mockup-ajuste-ecran-tel (globals.css, volet 60) s'en sert pour
   * que la hauteur du téléphone ne dépasse JAMAIS l'écran. */
  const ratio = width > 0 && height > 0 ? width / height : 0.462;
  return (
    <span
      style={{ "--m3d-ratio-tel": ratio } as React.CSSProperties}
      className={`mock3d-scene-tel block ${face === "droite" ? "mock3d-scene-tel--face-droite" : ""} ${className}`}
    >
      <span className="mock3d-tel-ombre" aria-hidden="true" />
      <span className="mock3d-tel block">
        {/* Boutons latéraux — tranche visible + tranche arrière. */}
        <span className="mock3d-tel-bouton mock3d-tel-bouton--alim" aria-hidden="true" />
        <span className="mock3d-tel-bouton mock3d-tel-bouton--vol1" aria-hidden="true" />
        <span className="mock3d-tel-bouton mock3d-tel-bouton--vol2" aria-hidden="true" />
        <span className="mock3d-tel-flanc" aria-hidden="true" />
        <span className="mock3d-tel-coque" aria-hidden="true" />
        <figure className="mock3d-tel-cadre">
          {/* Ratio sur le WRAPPER (même correctif anti-dimensionnement
              fantôme que l'ordinateur ci-dessus) — l'img remplit. */}
          <span
            className="mock3d-tel-ecran block"
            style={{ aspectRatio: `${width} / ${height}` }}
          >
            <img
              src={src}
              srcSet={srcSet}
              sizes={sizes}
              alt={alt}
              width={width}
              height={height}
              loading={priority ? "eager" : "lazy"}
              decoding={priority ? "sync" : "async"}
              fetchPriority={priority ? "high" : "auto"}
              className="mock3d-plein-haut"
            />
            {/* Îlot dynamique muet au-dessus de la capture. */}
            <span className="mock3d-tel-ilot" aria-hidden="true" />
            <span className="mock3d-tel-reflet" aria-hidden="true" />
          </span>
        </figure>
      </span>
    </span>
  );
}
