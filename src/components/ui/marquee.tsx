"use client";

import React, { ComponentPropsWithoutRef, useMemo } from "react";
import { cn } from "@/lib/utils";

/**
 * LE MARQUEE — le défilement continu des cartes témoignages
 * (composant de référence de l'éditeur, volet 54 : « je veux que les
 * cartes témoignages de section témoignages soient designées comme
 * ceci »). Le contenu se répète `repeat` fois ; la piste défile en
 * boucle sans couture (chaque copie mesure exactement 100 % + un
 * écart, voir les keyframes `marquee-defile` de globals.css).
 *
 * - `vertical` : défilement vertical (colonne) au lieu d'horizontal ;
 * - `reverse` : sens inverse (la colonne remonte au lieu de
 *   descendre) — l'effet « deux colonnes descendent, deux montent »
 *   du mur de témoignages 3D ;
 * - `pauseOnHover` : le défilement se fige au survol (le visiteur
 *   peut lire un témoignage long, déplier « Lire plus », etc.) ;
 * - `--duration` et `--gap` (variables CSS, via className) règlent la
 *   vitesse et l'écart entre les cartes.
 */

interface MarqueeProps extends ComponentPropsWithoutRef<"div"> {
  /** Classes supplémentaires (largeur de colonne, visibilité…). */
  className?: string;
  /** Inverser le sens du défilement. */
  reverse?: boolean;
  /** Figer le défilement au survol de la colonne. */
  pauseOnHover?: boolean;
  /** Le contenu défilant (les cartes). */
  children: React.ReactNode;
  /** Défiler verticalement (colonne) au lieu d'horizontalement. */
  vertical?: boolean;
  /** Nombre de copies du contenu dans la piste. */
  repeat?: number;
  /** Libellé d'accessibilité de la zone défilante. */
  ariaLabel?: string;
  /** Politesse de la zone aria-live. */
  ariaLive?: "off" | "polite" | "assertive";
  /** Rôle ARIA de la zone. */
  ariaRole?: string;
}

export function Marquee({
  className,
  reverse = false,
  pauseOnHover = false,
  children,
  vertical = false,
  repeat = 4,
  ariaLabel,
  ariaLive = "off",
  ariaRole = "marquee",
  ...props
}: MarqueeProps) {
  /* Les pistes répétées — mémorisées : le contenu ne change pas à
   * chaque rendu, seules les positions défilent (animation CSS).
   * Le sens inverse et la pause au survol sont portés par les
   * classes dédiées de globals.css (.marquee-inverse,
   * .marquee-pause-survol) — posées sur la COLONNE. */
  const pistes = useMemo(
    () =>
      Array.from({ length: repeat }, (_, i) => (
        <div
          key={i}
          className={cn(
            !vertical ? "flex-row [gap:var(--gap)]" : "flex-col [gap:var(--gap)]",
            "flex shrink-0 justify-around",
            !vertical && "animate-marquee flex-row",
            vertical && "animate-marquee-vertical flex-col",
          )}
        >
          {children}
        </div>
      )),
    [repeat, children, vertical],
  );

  return (
    <div
      {...props}
      data-slot="marquee"
      className={cn(
        "group flex overflow-hidden p-2 [--duration:40s] [--gap:1rem] [gap:var(--gap)]",
        {
          "flex-row": !vertical,
          "flex-col": vertical,
        },
        pauseOnHover && "marquee-pause-survol",
        reverse && "marquee-inverse",
        className,
      )}
      aria-label={ariaLabel}
      aria-live={ariaLive}
      role={ariaRole}
      tabIndex={0}
    >
      {pistes}
    </div>
  );
}
