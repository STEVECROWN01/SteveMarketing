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
 * - LaptopMockup3D (volet 60) : un ORDINATEUR PORTABLE — l'écran
 *   (bezel, caméra, capture, reflet, coque, flanc) articulé sur sa
 *   BASE CLAVIER (touches suggérées, trackpad, chant avant), en
 *   vraie perspective CSS (perspective + rotateX/rotateY +
 *   transform-style: preserve-3d). Au survol (bureau uniquement),
 *   l'appareil se redresse face au visiteur — l'écran bureautique
 *   (moniteur posé sur sa plaque) a été retiré : demande de
 *   l'éditeur, volet 60 : « plutôt laptop ».
 * - PhoneMockup3D : un SMARTPHONE en relief — cadre métal,
 * tranche visible, boutons latéraux, îlot dynamique, reflet
 * d'écran, ombre au sol. Même redressement au survol.
 *
 * Zéro image supplémentaire, zéro librairie 3D : tout est CSS
 * composited sur GPU, la réserve de place de chaque capture reste
 * assurée par l'aspect-ratio inline (aucun CLS), et la règle
 * globale prefers-reduced-motion du site neutralise la transition
 * de redressement pour les visiteurs qui la demandent.
 *
 * Aucun texte n'est rendu dans les appareils (pas d'URL ni de
 * marque : demande de l'éditeur — « je ne veux pas
 * que l'URL soit affichée ») : seuls une caméra et un îlot muet
 * suggèrent le matériel.
 */

/* ------------------------------------------------------------------ */
/* LE LAPTOP (volet 60) — un ORDINATEUR PORTABLE, pas un écran
 * bureautique (demande de l'éditeur : « il faut que les mockups des
 * desktops ne soient pas comme écran bureautique mais plutôt
 * laptop ») : l'écran (même famille que le moniteur — bezel,
 * caméra, capture, reflet, coque, flanc) posé sur sa BASE CLAVIER
 * — un vrai plan en 3D articulé à l'arête inférieure de l'écran
 * (touches suggérées par un quadrillage, trackpad, chant avant
 * épais) — même redressement face au visiteur au survol. */
/* ------------------------------------------------------------------ */

export function LaptopMockup3D({
  src,
  src2x,
  srcSmall,
  srcSmallWidth,
  alt,
  width = 1440,
  height = 900,
  priority = false,
  sizes,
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
    ? `${srcSmall && srcSmallWidth ? `${srcSmall} ${srcSmallWidth}w, ` : ""}${src} 1440w, ${src2x} 1920w`
    : undefined;
  /* Le ratio de la CAPTURE (sans unité) — la classe
   * .mockup-ajuste-ecran (globals.css) s'en sert pour que la
   * hauteur de l'APPAREIL ne dépasse JAMAIS l'écran du visiteur
   * (volet 60 : « il faut que la taille du mockup ne dépasse pas la
   * taille de l'écran… avec de léger espace entre le top de l'écran
   * et le mockup ainsi qu'entre le bottom de l'écran et le
   * mockup »). */
  const ratio = width > 0 && height > 0 ? width / height : 1.6;
  return (
    <span
      style={{ "--m3d-ratio": ratio } as React.CSSProperties}
      className={`mock3d-scene-portable block ${face === "droite" ? "mock3d-scene-portable--face-droite" : ""} ${className}`}
    >
      <span className="mock3d-ombre-sol" aria-hidden="true" />
      <span className="mock3d-assemblage-portable block">
        {/* L'ÉCRAN du portable — bezel plus fin, menton réduit à un
            filet (un portable n'a pas la bavette d'un moniteur). */}
        <figure className="mock3d-ecran mock3d-ecran--portable">
          <span className="mock3d-camera" aria-hidden="true" />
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
          <figcaption className="mock3d-menton mock3d-menton--fin" aria-hidden="true" />
          <span className="mock3d-flanc" aria-hidden="true" />
          <span className="mock3d-coque" aria-hidden="true" />
          {/* LA BASE CLAVIER — le plan articulé à l'arête INFÉRIEURE
              DE L'ÉCRAN (top: 100 % de la figure) : touches
              suggérées, trackpad, chant avant. Aucun texte
              (graveurs muets, voir l'en-tête). */}
          <span className="mock3d-clavier" aria-hidden="true">
            <span className="mock3d-clavier-touches" />
            <span className="mock3d-clavier-trackpad" />
            <span className="mock3d-clavier-chant" />
          </span>
        </figure>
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
