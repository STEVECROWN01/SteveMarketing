"use client";

import React from "react";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading, CTAButton, CTAIcons, RichText } from "@/components/marketing/Marketing";
import { MonoImage } from "@/components/media/Media";
/* i18n : ABOUT traduit via useContenu. */
import { useContenu, useT } from "@/i18n";
import { ASSETS } from "@/lib/site";

/**
 * SECTION 10 — QUI SUIS-JE ? (fond clair)
 * NB : la section « COMMENT NOUS ALLONS TRAVAILLER ENSEMBLE » a été
 * supprimée de l'accueil à la demande de l'éditeur —
 * le processus est désormais présenté par « COMMENT ÇA FONCTIONNE ? »
 * (voir TransformationSolution.tsx).
 */
export function AboutSection() {
  const { ABOUT } = useContenu();
  const { t } = useT();

  return (
    /* Padding supérieur réduit d'un cran l'espace clair entre la bande noire défilante
       qui précède et le titre « QUI SUIS-JE » était trop généreux —
       80/96/128 px → 64/80/96 px. Le padding inférieur (vers la
       section suivante) est inchangé. */
    <section
      id="a-propos"
      aria-labelledby="a-propos-titre"
      className="section-light scroll-mt-20 py-20 pt-16 sm:py-24 sm:pt-20 lg:py-32 lg:pt-24"
    >
      <div className="container-site">
        <div className="grid gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 xl:gap-24">
          {/* VOLET 59 — LE TEXTE D'ABORD dans le flux (demande de
              l'éditeur : sur mobile et les écrans sans deux colonnes,
              l'image doit venir EN DESSOUS du nom de la section
              « QUI SUIS-JE », jamais avant) ; `lg:order-2` la
              maintient à DROITE sur bureau, le portrait restant à
              gauche (`lg:order-1` ci-dessous) — la disposition
              desktop ne change pas. */}
          <div className="lg:order-2 lg:pt-2">
            <SectionHeading eyebrow={ABOUT.eyebrow} title={ABOUT.title} tone="light" />
            <Reveal direction="up" delay={0.15}>
              {/* Biographie de la section « QUI SUIS-JE ? » de l'accueil —
                  sans le dernier paragraphe (« Je travaille à distance… »),
                  retiré à la demande de l'éditeur. */}
              <RichText text={ABOUT.textHome} className="text-body mt-6 max-w-xl on-paper-muted" />
            </Reveal>

            {/* Les trois blocs « Approche », « Inclus dans chaque projet » et
                « Mode de collaboration » ont été retirés à la demande de
                l'éditeur — les faits qu'ils résumaient restent
                présentés dans les sections dédiées de l'offre. */}

            <Reveal direction="up" delay={0.2}>
              <div className="mt-9">
                <CTAButton
                  action={{ kind: "calendly" }}
                  variant="secondary"
                  size="lg"
                  icon={CTAIcons.calendar}
          arrow="up-right"
        >
                  {ABOUT.cta}
                </CTAButton>
              </div>
            </Reveal>
          </div>

          {/* Portrait (image principale) + image épinglée par-dessus,
              en bas, de façon oblique — demande de l'éditeur : espace
              entre les deux images quasi supprimé, seconde image
              ENCORE plus grande (72 % de la largeur, ) ;
               : l'image épinglée est désormais
              stevens-akpovi-workspace.webp (fournie par l'éditeur).
              VOLET 59 : `lg:order-1` garde le portrait À GAUCHE sur
              bureau — sur mobile il suit le texte (après le nom de
              la section). */}
          <div className="relative mx-auto w-full max-w-md lg:order-1 lg:max-w-none lg:self-start">
            <div
              aria-hidden="true"
              className="absolute -inset-2 rotate-[2deg] rounded-[2rem] bg-[#e4e4e4] opacity-[0.25] sm:-inset-3"
            />
            <Reveal direction="right">
              {/* VOLET 62 — COULEURS D'ORIGINE sur TOUS les écrans
                  (section « QUI SUIS-JE ? ») : plus AUCUN noir et
                  blanc au repos — voir la demande citée dans
                  TransformationSolution.tsx. */}
              <MonoImage
                src={ASSETS.portrait}
                alt={t("Portrait professionnel de Stevens Akpovi, concepteur de sites web")}
                width={1024}
                height={1536}
                color
                className="relative rounded-2xl border border-[#e4e4e4] shadow-[0_30px_60px_-30px_rgba(28,28,28,0.4)]"
              />
            </Reveal>
            <Reveal direction="up" delay={0.2} className="absolute -bottom-12 -left-3 w-[72%] sm:-left-6 lg:-left-8">
              {/* VOLET 62 — COULEURS D'ORIGINE sur TOUS les écrans
                  (image épinglée de la section « QUI SUIS-JE ? »). */}
              <MonoImage
                src={ASSETS.workspace}
                alt={t("Espace de travail de Stevens Akpovi — conception web en situation réelle")}
                width={1536}
                height={1024}
                color
                className="rotate-[3deg] rounded-2xl border border-[#e4e4e4] bg-white shadow-[0_25px_50px_-20px_rgba(28,28,28,0.5)]"
              />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
