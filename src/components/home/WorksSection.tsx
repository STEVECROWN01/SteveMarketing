"use client";

import React from "react";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading, CTAButton, CTAIcons } from "@/components/marketing/Marketing";
import { ProjectCard } from "@/components/marketing/ProjectCard";
/* VOLET 18 — i18n : CTA_LABELS / WORKS traduits via useContenu.
 * VOLET 19 (26/11/2026) — PORTFOLIO ÉVOLUTIF : les projets PUBLIÉS
 * depuis l'espace admin s'ajoutent aux projets statiques
 * (useTousLesProjets) ; la grille suit la règle demandée par
 * l'éditeur — TROIS projets : trois sur la MÊME ligne ; QUATRE ou
 * plus : TOUJOURS deux par ligne. */
import { useContenu } from "@/i18n";
import { useTousLesProjets } from "@/hooks/use-projets-admin";

/**
 * SECTION 09 — RÉALISATIONS (fond blanc)
 * Présentation calquée sur la section « Websites We Created » de
 * sheragency.com : titre + double CTA (bouton noir « Demander Un
 * Devis », bouton contour « Voir Mes Réalisations »), puis
 * grille de cartes projet — les TROIS projets sur une seule
 * ligne (demande de l'éditeur) — grande capture, nom, catégorie
 * et bouton « Voir Le Projet » ouvrant la page de présentation du
 * projet (#/projet/<id>), exactement comme la référence ouvre ses
 * pages de case study. Captures en COULEUR (16/11/2026).
 */
export function WorksSection() {
  const { CTA_LABELS, WORKS } = useContenu();
  const { projets: PROJECTS } = useTousLesProjets();

  return (
    /* Padding inférieur réduit d'un cran (demande de l'éditeur,
       16/11/2026) : l'espace clair entre les dernières cartes et la
       bande noire défilante qui suit était trop généreux —
       80/96/128 px → 64/80/96 px. Le padding supérieur (vers la
       section précédente) est inchangé. */
    <section
      id="realisations"
      aria-labelledby="realisations-titre"
      className="section-bright relative scroll-mt-20 py-20 pb-16 sm:py-24 sm:pb-20 lg:py-32 lg:pb-24"
    >
      {/* VOLET 34 — ambiance derrière la grille : la matière que
          le verre « ice » des cartes réfracte (halos très doux). */}
      <div className="glace-halo" aria-hidden="true" />
      <div className="container-site">
        {/* Titre + double CTA — comme la colonne gauche de la référence */}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow={WORKS.eyebrow}
            title={WORKS.title}
            intro={WORKS.intro}
            tone="light"
            className="max-w-2xl"
          />
          <Reveal direction="up" delay={0.15}>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <CTAButton
                action={{ kind: "page", page: "devis" }}
                variant="dark"
                size="lg"
                icon={CTAIcons.quote}
              >
                {CTA_LABELS.devis}
              </CTAButton>
              <CTAButton
                action={{ kind: "page", page: "realisations" }}
                variant="ghostDark"
                size="lg"
                icon={CTAIcons.works}
              >
                {CTA_LABELS.realisations}
              </CTAButton>
            </div>
          </Reveal>
        </div>

        {/* Grille des projets — captures en COULEUR + « Voir Le
            Projet ».
            VOLET 19 (26/11/2026) — RÈGLE DE PRÉSENTATION (demande de
            l'éditeur) : TROIS projets → TROIS SUR LA MÊME LIGNE ;
            QUATRE OU PLUS → TOUJOURS DEUX PAR LIGNE. Les projets
            ajoutés depuis l'espace admin suivent la même
            présentation, partout.
            VOLET 20 (26/11/2026) — mockups réduits sur tablette et
            bureau (demande de l'éditeur).
            VOLET 33 (29/11/2026) — REMONTÉE D'UN CRAN (demande de
            l'éditeur : « je veux que tu augmentes un peu légèrement
            la taille des mockups des projets parce que c'est trop
            petit sur desktop ») : les plafonds de largeur remontent
            légèrement — trois projets : 700 px / 880 px (au lieu de
            640 / 800) ; quatre et plus : 580 px / 780 px (au lieu de
            540 / 720). Le mobile (< 768 px) garde ses cartes pleine
            largeur.
            VOLET 34 (29/11/2026, même jour) — NOUVELLE REMONTÉE
            « légère » demandée par l'éditeur : +8 % de plus —
            trois projets : 760 px / 950 px ; quatre et plus :
            640 px / 860 px. */}
        <div
          className={`mx-auto mt-12 grid w-full gap-5 sm:mt-14 ${
            PROJECTS.length === 3
              ? "md:max-w-[760px] md:grid-cols-3 lg:max-w-[950px]"
              : "md:max-w-[640px] md:grid-cols-2 lg:max-w-[860px]"
          }`}
        >
          {PROJECTS.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
