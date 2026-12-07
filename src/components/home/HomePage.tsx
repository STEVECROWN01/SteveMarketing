"use client";

import React from "react";
import { Hero } from "@/components/home/Hero";
import { ProblemSection, QuestioningSection } from "@/components/home/ProblemQuestioning";
import { TransformationSection, SolutionSection } from "@/components/home/TransformationSolution";
import { ServicesSection, IncludedSection } from "@/components/home/ServicesSections";
import { WorksSection } from "@/components/home/WorksSection";
import { TemoignagesSection } from "@/components/home/Temoignages";
import { AboutSection } from "@/components/home/MethodAbout";
import { MarqueeBand } from "@/components/home/MarqueeBand";
import { FaqSection, FinalCtaSection } from "@/components/home/FaqFinal";
import { FadeSeparator } from "@/components/marketing/Marketing";
import { Reveal } from "@/components/motion/Reveal";
/* i18n : TARGETS traduit via useContenu, aria-label via t. */
import { useContenu, useT } from "@/i18n";

/** Bandeau « à qui s'adressent les services » — sous le Hero.
 * Plus de trait supérieur : le hero se fond dans cette section par un
 * dégradé. */
function AudienceStrip() {
  const { t } = useT();
  const { TARGETS } = useContenu();
  return (
    <section
      aria-label={t("À qui s'adressent les services de Stevens Akpovi")}
      className="section-dark py-10 sm:py-12"
    >
      <div className="container-site">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-10">
          <Reveal direction="right" className="shrink-0">
            <p className="text-eyebrow">{TARGETS.eyebrow}</p>
            <h2 className="text-card-title mt-2 max-w-xs text-white">{TARGETS.title}</h2>
          </Reveal>
          <Reveal direction="left" delay={0.1} className="min-w-0 flex-1">
            <ul className="flex flex-wrap gap-2.5">
              {TARGETS.items.map((target) => (
                <li
                  key={target}
                  className="inline-flex min-h-[40px] items-center rounded-full border border-[#e4e4e4]/15 bg-[#232323] px-4 py-2 text-[13px] text-[#d9d9d9]"
                >
                  {target}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** Page d'accueil — composition des sections.
 * : la bande de mots-clés défilante remplace le trait de
 * séparation entre « COMMENT JE TRAVAILLE » et « DAVANTAGE DE
 * VALEUR… » (demande de l'éditeur, volet 60 : « je veux que tu
 * remplaces le trait horizontal de séparation qui est entre la
 * section “Comment Je Travaille” et la section “DAVANTAGE DE
 * VALEUR, SANS FRAIS SUPPLÉMENTAIRES” par la bande de mots-clés de
 * défilement ») — la MÊME bande (composant partagé MarqueeBand)
 * que celle qui vit entre « Projets Réalisés » et « QUI SUIS-JE ? »,
 * qui reste en place ; le trait demi-largeur reste lui aussi entre
 * « POUR QUI JE CONÇOIS CES SITES » et « VOTRE ACTIVITÉ MÉRITE… ». */
export function HomePage() {
  return (
    <>
      <Hero />
      <AudienceStrip />
      {/* Demi-largeur à la demande de l'éditeur : ce
          trait-là était trop long — réduit de moitié, centré. */}
      <FadeSeparator className="separator-fade-half" />
      <ProblemSection />
      <QuestioningSection />
      <TransformationSection />
      <ServicesSection />
      {/* « COMMENT JE TRAVAILLE » : grand titre, trait
          vertical à hauteur de la liste, espaces symétriques. */}
      <SolutionSection />
      {/* VOLET 60 — la bande de mots-clés défilante remplace le
          trait de séparation. VOLET 64 — elle passe en VERT CITRON
          PUR, mots-clés et points NOIRS (demande de l'éditeur), sur
          TOUS les appareils. */}
      <MarqueeBand variante="citron" />
      <IncludedSection />
      <WorksSection />
      {/* LES TÉMOIGNAGES des clients publiés (design stagger) — la
          section vit uniquement avec des avis publiés. */}
      <TemoignagesSection />
      {/* VOLET 64 — LA BANDE DÉFILANTE QUI VIVAIT ICI (entre les
          témoignages et « QUI SUIS-JE ? ») est SUPPRIMÉE à la
          demande de l'éditeur : la section « QUI SUIS-JE » commence
          directement, son portrait ouvrant la section sur mobile. */}
      <AboutSection />
      <FaqSection />
      <FinalCtaSection />
    </>
  );
}
