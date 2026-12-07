"use client";

import React from "react";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading, CTAButton, CTAIcons } from "@/components/marketing/Marketing";
import { ProjectCard } from "@/components/marketing/ProjectCard";
/* i18n : CTA_LABELS / WORKS traduits via useContenu.
 * PORTFOLIO ÉVOLUTIF : les projets PUBLIÉS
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
 * ligne — grande capture, nom, catégorie
 * et bouton « Voir Le Projet » ouvrant la page de présentation * projet (#/projet/<id>), exactement comme la référence ouvre ses
 * pages de case study. Captures en COULEUR.
 */
export function WorksSection() {
  const { CTA_LABELS, WORKS } = useContenu();
  const { projets: PROJECTS } = useTousLesProjets();

  return (
    /* Padding inférieur réduit d'un cran l'espace clair entre les dernières cartes et la
       bande noire défilante qui suit était trop généreux —
       80/96/128 px → 64/80/96 px. Le padding supérieur (vers la
       section précédente) est inchangé. */
    <section
      id="realisations"
      aria-labelledby="realisations-titre"
      className="section-bright relative scroll-mt-20 py-20 pb-16 sm:py-24 sm:pb-20 lg:py-32 lg:pb-24"
    >
      {/* VOLET 64 — LA LUEUR « GLACE » EST RETIRÉE (demande de
          l'éditeur : les mockups des cartes projet paraissaient
          FLOUS à cause de la lueur bleue/blanche — halos beige et
          gris-bleu — posée derrière la grille) : le fond de la
          section redevient NET, uni, sans aucune couche ; seule la
          ZONE BASSE des cartes garde son verre dépoli
          (.carte-ice-bas). */}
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
                variant="secondary"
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
            RÈGLE DE PRÉSENTATION (demande de
            l'éditeur) : TROIS projets → TROIS SUR LA MÊME LIGNE ;
            QUATRE OU PLUS → TOUJOURS DEUX PAR LIGNE. Les projets
            ajoutés depuis l'espace admin suivent la même
            présentation, partout.
            mockups réduits sur tablette et
            bureau (demande de l'éditeur).
            REMONTÉE D'UN CRAN (demande de
            l'éditeur : « je veux que tu augmentes un peu légèrement
            la taille des mockups des projets parce que c'est trop
            petit sur desktop ») : les plafonds de largeur remontent
            légèrement — trois projets : 700 px / 880 px (au lieu de
            640 / 800) ; quatre et plus : 580 px / 780 px (au lieu de
            540 / 720). Le mobile (< 768 px) garde ses cartes pleine
            largeur. — NOUVELLE REMONTÉE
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
            /* VOLET 62 — captures en COULEURS D'ORIGINE sur tous les
               écrans (demande de l'éditeur : « dans toutes les
               sections restantes de l'accueil là où il y a des
               images, les images doivent être en couleur originale,
               que ce soit sur mobile ou sur desktop »). */
            <ProjectCard key={project.id} project={project} index={i} couleurOriginale />
          ))}
        </div>
      </div>
    </section>
  );
}
