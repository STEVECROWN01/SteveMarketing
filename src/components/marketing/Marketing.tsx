"use client";

import React from "react";
import { ArrowRight, ArrowUpRight, ArrowDown, CalendarCheck, Eye, FileText, SearchCheck } from "lucide-react";
import { useRouter } from "@/components/router-context";
import { useCalendly } from "@/components/calendly/CalendlyContext";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { AppPage } from "@/components/router-context";
/* i18n : réassurance par défaut (barre sans mention)
   traduite via t(). */
import { useT } from "@/i18n";

/* ============================ Texte multi-paragraphes ============================ */

/**
 * Description multi-paragraphes — espacement inter-paragraphe resserré
 * (mt-3) au lieu du saut de ligne complet hérité de whitespace-pre-line.
 * Un seul paragraphe : rendu <p> simple ; plusieurs : <div> de <p>.
 * précision : à l'intérieur d'un paragraphe,
 * un retour à la ligne simple « \n » devient un SAUT DE LIGNE <br>
 * (demande de l'éditeur : la biographie « Qui suis-je ? » regroupe ses
 * phrases en trois paragraphes avec des retours à la ligne simples
 * à l'intérieur) ; « \n\n » et plus sépare toujours les paragraphes.
 * Aucun autre texte du site ne contient de « \n » simple : le rendu des
 * contenus existants est strictement inchangé.
 */
export function RichText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (paragraphs.length <= 1) {
    return (
      <p className={className}>
        {renderLignes(paragraphs[0] ?? text)}
      </p>
    );
  }
  return (
    <div className={className}>
      {paragraphs.map((paragraph, i) => (
        <p key={i} className={i > 0 ? "mt-3" : undefined}>
          {renderLignes(paragraph)}
        </p>
      ))}
    </div>
  );
}

/** Rendu des lignes d'UN paragraphe : chaque « \n » simple devient un
 * <br> — la phrase suivante démarre dessous, sans créer de nouveau
 * paragraphe (pas d'espacement mt-3, retour à la ligne nu). */
function renderLignes(paragraphe: string) {
  return paragraphe.split("\n").map((ligne, j) => (
    <React.Fragment key={j}>
      {j > 0 && <br />}
      {ligne}
    </React.Fragment>
  ));
}

/* ============================ En-têtes de section ============================ */

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "left",
  tone = "dark",
  className = "",
  as = "h2",
  titleId,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  align?: "left" | "center";
  tone?: "dark" | "light";
  className?: string;
  /** Niveau du titre : h2 par défaut (en-tête de SECTION) ; h1
   * lorsque la section porte le titre PRINCIPAL de la page —
   * ex. page Réservation d'appel, seule page sans PageHero
   * (audit intégral du : chaque page doit avoir
   * exactement un H1). */
  as?: "h1" | "h2" | "h3";
  /** Identifiant DOM du titre — quand une section le désigne par
   * aria-labelledby (aria brisée sinon). */
  titleId?: string;
}) {
  const centered = align === "center";
  return (
    <div className={`${centered ? "mx-auto max-w-3xl text-center" : "max-w-3xl"} ${className}`}>
      <Reveal direction="up">
        <p className="text-eyebrow">{eyebrow}</p>
      </Reveal>
      <RevealText
        as={as}
        text={title}
        delay={0.05}
        id={titleId}
        className={`text-section-title mt-4 ${tone === "dark" ? "text-white" : "on-paper"}`}
      />
      {intro && (
        <Reveal direction="up" delay={0.12}>
          <p className={`text-body mt-5 ${tone === "dark" ? "on-dark-muted" : "on-paper-muted"}`}>
            {intro}
          </p>
        </Reveal>
      )}
    </div>
  );
}

/* ============================ Boutons d'action ============================ */
/*
 * Trois styles canoniques :
 * - VERT CITRON PUR (volet 60, demande de l'éditeur : « je veux
 *   qu'au niveau des CTA uniquement et exclusivement au niveau des
 *   CTA et qu'on utilise pour diriger le prospect, pour captiver
 *   l'attention du prospect. Il faut qu'on utilise une couleur
 *   verte citron. Une couleur verte citron pur […] tous les CTA
 *   principaux du site sur toutes les pages ») : fond #BFFF00
 *   exact, texte #1c1c1c — les variantes PRIMARY et SECONDARY (les
 *   CTA PRINCIPAUX de toutes les pages : « Réserver Un Appel »,
 *   « Voir Le Site », « Voir Mes Réalisations »…) portent TOUS cette
 *   couleur. VOLET 61 — LE SURVOL RESTE CITRON : demande de
 *   l'éditeur (« la couleur du hover sera une couleur légèrement
 *   inférieure, un peu inférieure à la couleur citron vert pur…
 *   afin que l'intensité de la couleur se réduise ») : le
 *   remplissage progressif qui entre du bas et COUVRE le bouton
 *   (btn-fill) passe du gris #e4e4e4 au CITRON SOUTENU #a9d400 —
 *   la même couleur, un cran moins intense ; la bordure vire au
 *   beige #c9baac, l'élévation et le glissement de flèche demeurent.
 * - BLANC (volet 61, chasse aux ghost buttons — demande de
 *   l'éditeur : « les boutons de couleur noire qui sont dans les
 *   sections de couleur sombre… doivent être en couleur blanche »)
 *   : fond #ffffff, texte #1c1c1c, bordure #e4e4e4 → beige au
 *   survol, remplissage progressif #e4e4e4 — les variantes DARK et
 *   GHOSTLIGHT (actions secondaires en SECTION SOMBRE : « Voir Mes
 *   Réalisations » du hero, « Demander un devis » des finales,
 *   « Voir Mes Travaux » de la solution…).
 * - NOIR (volet 61 : « les boutons de couleur sans couleur,
 *   c'est-à-dire transparents qui sont dans les sections blanches…
 *   doivent être en couleur noire ») : fond #000000, texte blanc,
 *   bordure claire discrète, remplissage progressif #3c3c3c au
 *   survol — la variante GHOSTDARK (actions secondaires en SECTION
 *   CLAIRE : « Voir Le Projet » des cartes, « Voir Comment Je
 *   Travaille », « Discuter De Mon Projet »…) n'est plus
 *   transparente : le bouton a un corps.
 */

type CTAAction =
  | { kind: "calendly" }
  | { kind: "page"; page: AppPage; section?: string }
  | { kind: "external"; url: string }
  | { kind: "anchor"; sectionId: string };

type Variant = "primary" | "secondary" | "dark" | "ghostLight" | "ghostDark";

export function CTAButton({
  action,
  variant = "primary",
  children,
  icon,
  className = "",
  size = "md",
  ariaLabel,
  hideArrow = false,
  hideArrowBelowSm = false,
  arrow = "right",
}: {
  action: CTAAction;
  variant?: Variant;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  size?: "md" | "lg";
  ariaLabel?: string;
  /** Masque la flèche droite (demande de l'éditeur : « Voir Mes Réalisations »
   * du hero sans icône flèche à droite). */
  hideArrow?: boolean;
  /** Masque la flèche droite UNIQUEMENT sous 640 px — utilisé par le CTA principal
   * du hero : sur téléphone, les deux boutons n'affichent alors que
   * leur libellé (l'icône œil du second est déjà masquée sous sm),
   * ce qui garantit la rangée sur une seule ligne jusqu'à 280 px
   * de large. La flèche revient dès 640 px. */
  hideArrowBelowSm?: boolean;
  /** Forme de la flèche de droite —, précision :
   * « right » (flèche horizontale →, défaut historique de tous les
   * CTA du site), « up-right » (flèche OBLIQUE ASCENDANTE ↗,
   * comme celle du CTA « Démarrer Un Projet » du header — demande
   * de l'éditeur pour le CTA « Réserver Un Appel » du hero ; au
   * survol elle glisse en diagonale vers le haut à droite) ou
   * « down » (flèche DESCENDANTE ↓ — VOLET 78 : le bouton
   * « Voir Comment Je Travaille » de la page Méthode cible une
   * section EN DESSOUS de lui : « l'icône flèche qui est à
   * l'intérieur pointe vers la droite. Ça devait pointer vers le
   * bas puisque la session est en dessous » ; au survol elle glisse
   * vers le bas). */
  arrow?: "right" | "up-right" | "down";
}) {
  const router = useRouter();
  const calendly = useCalendly();

  const handleClick = (e: React.MouseEvent) => {
    if (action.kind === "calendly") {
      e.preventDefault();
      calendly.openCalendly();
      return;
    }
    if (action.kind === "page") {
      e.preventDefault();
      router.navigate(action.page, action.section ?? null);
      return;
    }
    if (action.kind === "anchor") {
      e.preventDefault();
      const el = document.getElementById(action.sectionId);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    // external : comportement natif (nouvel onglet)
  };

  // Le href passe par router.href : les fragments réels peuvent différer
  // de la clé applicative (ex. aPropos → #/a-propos, devis →
  // #/demander-un-devis) — un lien direct reste copiable/ouvrable.
  const href =
    action.kind === "calendly"
      ? SITE.calendly
      : action.kind === "page"
        ? router.href(action.page, action.section ?? null)
        : action.kind === "external"
          ? action.url
          : `#${action.sectionId}`;

  const base =
    "group/btn btn-fill inline-flex items-center justify-center gap-2.5 rounded-full font-medium tracking-[0.01em] transition-[transform,box-shadow,border-color] duration-300 focus-visible:outline-2 focus-visible:outline-offset-3 hover:-translate-y-0.5";
  // Taille « lg » compacte sur téléphone (44 px, texte 12 px) ;
  // pleine taille dès 640 px. Le HERO du site ne s'en contente plus
  // depuis l'unification du libellé en « Voir Mes Réalisations »
  // : ses deux CTA
  // passent leurs propres classes compactes (padding 8 px, police
  // fluide clamp(10px, 3vw, 12px)) pour tenir sur UNE SEULE ligne à
  // toutes les largeurs — voir Hero.tsx.
  const sizes =
    size === "lg"
      ? "px-3 py-2.5 text-[12px] min-h-[44px] sm:px-7 sm:py-4 sm:text-[15px] sm:min-h-[52px]"
      : "px-6 py-3.5 text-sm min-h-[48px]";

  const variants: Record<Variant, string> = {
    /* VOLET 60 — VERT CITRON PUR (#BFFF00) sur les CTA PRINCIPAUX
     * (primary + secondary, identiques) : la bordure #a9d400 (citron
     * soutenu) dessine le contour sans le souligner. VOLET 61 — LE
     * BALAYAGE AU SURVOL DEVIENT CITRON MOINS INTENSE (demande de
     * l'éditeur : « la couleur du hover sera une couleur légèrement
     * inférieure à la couleur citron vert pur ») : le remplissage
     * passe de #e4e4e4 à #a9d400 — même balayage du bas, même
     * couverture, couleur un cran en dessous. */
    primary:
      "bg-[#BFFF00] text-[#1c1c1c] border border-[#a9d400] hover:border-[#c9baac] [&::before]:bg-[#a9d400]",
    secondary:
      "bg-[#BFFF00] text-[#1c1c1c] border border-[#a9d400] hover:border-[#c9baac] [&::before]:bg-[#a9d400]",
    /* VOLET 61 — CHASSE AUX GHOST BUTTONS : en SECTION SOMBRE, le
     * bouton secondaire est BLANC (il était noir — demande de
     * l'éditeur : « les boutons de couleur noire qui sont dans les
     * sections de couleur sombre doivent être en couleur blanche »)
     * ; le style du survol d'origine est conservé (remplissage
     * #e4e4e4 du bas, bordure → beige, élévation). */
    dark: "bg-white text-[#1c1c1c] border border-[#e4e4e4] hover:border-[#c9baac] [&::before]:bg-[#e4e4e4]",
    ghostLight:
      "bg-white text-[#1c1c1c] border border-[#e4e4e4] hover:border-[#c9baac] [&::before]:bg-[#e4e4e4]",
    /* VOLET 61 — en SECTION CLAIRE, le bouton secondaire a un CORPS
     * NOIR (il était transparent — demande de l'éditeur : « les
     * boutons de couleur sans couleur, c'est-à-dire transparents
     * qui sont dans les sections blanches doivent être en couleur
     * noire ») : le style noir historique (texte blanc, bordure
     * claire discrète, remplissage #3c3c3c au survol). */
    ghostDark: "bg-[#000000] text-white border border-[#e4e4e4]/30 [&::before]:bg-[#3c3c3c]",
  };

  const external = action.kind === "external";

  // cn (tailwind-merge) : les classes passées via className remplacent
  // PROPREMENT celles de base en cas de conflit — auparavant la
  // concaténation naive laissait l'ordre du CSS compilé décider
  // (px-3 du base vs px-2 du hero).
  return (
    <a
      href={href}
      onClick={handleClick}
      aria-label={ariaLabel}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn(base, sizes, variants[variant], className)}
    >
      <span className="inline-flex items-center gap-2.5">
        {icon}
        {children}
        {!hideArrow &&
          (arrow === "up-right" ? (
            /* Flèche oblique ascendante ↗ — même glyphe que la pastille * CTA « Démarrer Un Projet » du header (StartProjectButton) ;
             * au survol, le glissement se fait en DIAGONALE (droite + haut). */
            <ArrowUpRight
              className={cn(
                "h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1 group-hover/btn:-translate-y-0.5",
                hideArrowBelowSm && "hidden sm:block",
              )}
              aria-hidden="true"
            />
          ) : arrow === "down" ? (
            /* VOLET 78 — flèche DESCENDANTE ↓ : le bouton cible une
             * section placée EN DESSOUS (page Méthode, « Voir
             * Comment Je Travaille ») ; au survol, elle glisse vers
             * le bas. */
            <ArrowDown
              className={cn(
                "h-4 w-4 transition-transform duration-300 group-hover/btn:translate-y-1",
                hideArrowBelowSm && "hidden sm:block",
              )}
              aria-hidden="true"
            />
          ) : (
            <ArrowRight
              className={cn(
                "h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1",
                hideArrowBelowSm && "hidden sm:block",
              )}
              aria-hidden="true"
            />
          ))}
      </span>
    </a>
  );
}

/* ============================ Icônes d'action ============================ */

export const CTAIcons = {
  calendar: <CalendarCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
  quote: <FileText className="h-[18px] w-[18px]" aria-hidden="true" />,
  audit: <SearchCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
  works: <Eye className="h-[18px] w-[18px]" aria-hidden="true" />,
};

/* ============================ Réassurance ============================ */

export function ReassuranceBar({
  tone = "dark",
  className = "",
  mention,
}: {
  tone?: "dark" | "light";
  className?: string;
  mention?: string;
}) {
  const { t } = useT();
  const items = (mention ?? t("30 minutes · Gratuit · Sans engagement")).split(" · ");
  return (
    <ul
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-sm ${
        tone === "dark" ? "text-[#c8c8c8]" : "on-paper-soft"
      } ${className}`}
    >
      {items.map((item, i) => (
        <li key={item} className="flex items-center gap-3">
          {i > 0 && <span className="h-1 w-1 rounded-full bg-[#e4e4e4]" aria-hidden="true" />}
          {item}
        </li>
      ))}
    </ul>
  );
}

/* ============================ Héro de page secondaire ============================ */

export function PageHero({
  eyebrow,
  title,
  intro,
  children,
  tone = "dark",
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children?: React.ReactNode;
  tone?: "dark" | "light";
}) {
  return (
    <header
      className={`${tone === "dark" ? "section-deep bg-grid-dark" : "section-light"} relative overflow-hidden pt-36 pb-16 sm:pt-44 sm:pb-20 lg:pt-48 lg:pb-24`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-[#e4e4e4] opacity-[0.07] blur-[110px]"
      />
      <div className="container-site relative">
        <Reveal direction="up">
          <p className="text-eyebrow">{eyebrow}</p>
        </Reveal>
        <RevealText
          as="h1"
          text={title}
          delay={0.08}
          className={`text-hero-title mt-5 max-w-4xl ${tone === "dark" ? "text-white" : "on-paper"}`}
        />
        {intro && (
          <Reveal direction="up" delay={0.16}>
            <p
              className={`text-body mt-6 max-w-2xl ${tone === "dark" ? "on-dark-muted" : "on-paper-muted"}`}
            >
              {intro}
            </p>
          </Reveal>
        )}
        {children && (
          <Reveal direction="up" delay={0.22}>
            <div className="mt-9">{children}</div>
          </Reveal>
        )}
      </div>
    </header>
  );
}

/* ============================ Séparation de sections ============================ */

/** Trait de séparation horizontal — les deux extrémités se fondent
 * (fade-in à gauche, fade-out à droite) entre deux sections de fond
 * sombre consécutives (demande de l'éditeur, : entre
 * « POUR QUI JE CONÇOIS CES SITES » / « VOTRE ACTIVITÉ MÉRITE… »
 * et entre « COMMENT ÇA FONCTIONNE ? » / « DAVANTAGE DE VALEUR… »).
 * Pur décor : aria-hidden, aucune interaction. */
export function FadeSeparator({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`separator-fade ${className}`} />;
}

/* ============================ Lien externe avec icône ============================ */

export function ExternalLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group/link inline-flex items-center gap-1.5 underline decoration-[#e4e4e4]/50 decoration-2 underline-offset-[6px] transition-colors hover:decoration-[#e4e4e4] ${className}`}
    >
      {children}
      <ArrowUpRight
        className="h-3.5 w-3.5 transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
        aria-hidden="true"
      />
    </a>
  );
}
