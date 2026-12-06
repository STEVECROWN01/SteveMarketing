"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";
/* i18n : libellé par défaut et aria-label via t/tf. */
import { useT } from "@/i18n";

/**
 * Bouton « style header » (pastille flèche ↗, style sheragency) —
 * VOLET 60 : VERT CITRON PUR (#BFFF00) comme TOUS les CTA principaux
 * du site (demande de l'éditeur : « une couleur verte citron pur…
 * tous les CTA principaux du site sur toutes les pages. Aussi,
 * surtout le CTA du header également. Tout en gardant le même style
 * de hover, le même style d'animation hover et la couleur hover qui
 * entre et couvre le bouton façon hover ») : fond #BFFF00, bordure
 * #a9d400 (citron soutenu), remplissage progressif #e4e4e4 au
 * survol qui ENTRE DU BAS ET COUVRE le bouton, légère élévation.
 * Extrait du header pour être réutilisé par la section
 * « Comment ça fonctionne ? » (« Démarrons Votre Projet ») —
 * le libellé est paramétrable.
 */
export function StartProjectButton({
  label = "Démarrer Un Projet",
  className = "",
  onClick,
  ariaLabel,
}: {
  label?: string;
  className?: string;
  onClick: (e?: React.MouseEvent) => void;
  ariaLabel?: string;
}) {
  const { t, tf } = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? tf("{label} — page de demande de devis", { label: t(label) })}
      className={`group/cta btn-fill inline-flex min-h-[52px] items-center gap-3 rounded-full border border-[#a9d400] bg-[#BFFF00] py-2 pl-6 pr-2.5 font-medium tracking-[0.01em] text-[#1c1c1c] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-[#c9baac] focus-visible:outline-2 focus-visible:outline-offset-4 [&::before]:bg-[#e4e4e4] ${className}`}
    >
      <span className="text-[15px]">{t(label)}</span>
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e4e4e4] transition-colors duration-300 group-hover/cta:bg-[#1c1c1c]">
        <ArrowUpRight
          className="h-3.5 w-3.5 text-[#1c1c1c] transition-colors duration-300 group-hover/cta:text-white"
          aria-hidden="true"
        />
      </span>
    </button>
  );
}
