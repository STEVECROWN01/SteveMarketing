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
 * #a9d400 (citron soutenu). VOLET 61 — LE SURVOL RESTE CITRON
 * (demande de l'éditeur : « la couleur du hover sera une couleur
 * légèrement inférieure à la couleur citron vert pur ») : le
 * remplissage progressif qui entre du bas et COUVRE le bouton passe
 * du gris #e4e4e4 au CITRON SOUTENU #a9d400 — même balayage, un
 * cran d'intensité en moins. LA PASTILLE FLÈCHE EST NOIRE PAR
 * DÉFAUT (demande de l'éditeur, volet 61 : « la flèche plein
 * circulaire qui est dans le CTA du header doit être noire par
 * défaut et non blanche — au survol ça va ») : la pastille porte
 * le noir #1c1c1c et la flèche le blanc, au repos comme au survol.
 * Extrait du header pour être réutilisé par la section
 * « Comment ça fonctionne ? » (« Démarrons Votre Projet ») —
 * le libellé est paramétrable.
 *
 * VOLET 73 — LE CONTENU CENTRÉ DANS LE BOUTON (demande de
 * l'éditeur sur la section « COMMENT JE TRAVAILLE » de l'accueil :
 * « le texte du premier CTA “Démarrer mon projet” […] n'est pas
 * centré dans le bouton — centre-le comme le deuxième CTA ») :
 * sur mobile, la rangée des deux CTA de la section est une
 * COLONNE flex (flex-col) — les boutons s'étirent alors sur toute
 * la largeur (align-items: stretch) ; le CTAButton voisin centre
 * déjà son contenu (justify-center), mais ce bouton-ci gardait le
 * contenu ALIGNÉ À GAUCHE dans son corps étiré. justify-center
 * corrige le centrage là où le bouton s'étire ; là où il épouse
 * son contenu (header, rangées horizontales, PageHero), il n'y a
 * PAS d'espace libre et le centrage est sans aucun effet — le
 * bureau est donc visuellement inchangé.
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
      className={`group/cta btn-fill inline-flex min-h-[52px] items-center justify-center gap-3 rounded-full border border-[#a9d400] bg-[#BFFF00] py-2 pl-6 pr-2.5 font-medium tracking-[0.01em] text-[#1c1c1c] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-[#c9baac] focus-visible:outline-2 focus-visible:outline-offset-4 [&::before]:bg-[#a9d400] ${className}`}
    >
      <span className="text-[15px]">{t(label)}</span>
      {/* Pastille flèche NOIRE par défaut (volet 61) — flèche blanche
          pour le contraste ; identique au survol (« au survol ça
          va »). */}
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1c1c1c]">
        <ArrowUpRight className="h-3.5 w-3.5 text-white" aria-hidden="true" />
      </span>
    </button>
  );
}
