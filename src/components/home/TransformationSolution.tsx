"use client";

import React, { useState } from "react";
import { Clock, TrendingUp, Users, Home, RefreshCw, Plus, Minus } from "lucide-react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { SectionHeading, CTAButton, CTAIcons, RichText } from "@/components/marketing/Marketing";
import { StartProjectButton } from "@/components/marketing/StartProjectButton";
import { useRouter } from "@/components/router-context";
import { MonoImage } from "@/components/media/Media";
/* i18n : TRANSFORMATION / SOLUTION traduits via useContenu. */
import { useContenu, useT } from "@/i18n";
import { ASSETS } from "@/lib/site";

const BENEFIT_ICONS = [Clock, TrendingUp, Users, Home, RefreshCw];

/**
 * SECTION 04 — LA TRANSFORMATION — VOLET 78 (14/12/2026) :
 * DÉPLACÉE à l'emplacement de l'ancienne section « VOUS AVEZ
 * DÉJÀ UN SITE ? » et renommée « VOTRE ACTIVITÉ MÉRITE MIEUX »
 * (demande de l'éditeur : « supprime complètement et définitivement
 * le contenu de la section “VOUS AVEZ DÉJÀ UN SITE ?” pour le
 * remplacer — le fond blanc en grille reste intacte, tout en
 * supprimant donc la section “ET SI VOTRE SITE DEVENAIT UN
 * VÉRITABLE ATOUT ?” actuelle puisqu'on l'a déplacée — avec le
 * contenu de la section “ET SI VOTRE SITE DEVENAIT UN VÉRITABLE
 * ATOUT ?” »).
 * VOLET 80 (15/12/2026) — TROIS corrections de couleurs demandées
 * par l'éditeur sur cette section :
 * - LE FOND DE SECTION : « cette session ne soit pas blanc, mais
 *   de couleur grise… on maintient aussi la grille du fond
 *   arrière » — le #f5f5f5 (perçu blanc) devient le GRIS ÉVIDENT
 *   #e4e4e4 (la couleur grise canonique du site — classe
 *   .section-gray de globals.css), LA GRILLE claire est
 *   conservée ;
 * - LE FOND ARRIÈRE DE L'IMAGE À DROITE : « le fond gris arrière
 *   de cette image, soit plutôt noir » — le rectangle incliné
 *   derrière l'image, gris léger (#1c1c1c à 8 %), devient NOIR
 *   PLEIN (#1c1c1c, opacité retirée) ;
 * - LES CINQ CADRES ALIGNÉS : « je veux que ces cadres soient des
 *   cadres noirs… comme le fond de la couleur du fond de la
 *   section Comment je travaille. Je veux que ces cadres soient
 *   de cette couleur, et le texte de couleur adaptée » — les cinq
 *   cartes deviennent NOIRES (#1c1c1c, le fond de « COMMENT JE
 *   TRAVAILLE ») avec textes CLAIRS adaptés (titre blanc, corps
 *   #c8c8c8, pastille d'icône claire).
 * SECTION 05 — MA SOLUTION (fond sombre, trois piliers)
 */
export function TransformationSection() {
  const { TRANSFORMATION } = useContenu();
  const { t } = useT();

  return (
    <section
      id="transformation"
      aria-labelledby="transformation-titre"
      /* VOLET 80 — le fond devient GRIS ÉVIDENT (#e4e4e4, classe
       * .section-gray — demande de l'éditeur : « cette session ne
       * soit pas blanc, mais de couleur grise ») ; LA GRILLE du
       * fond arrière est MAINTENUE (bg-grid-light). */
      className="section-gray bg-grid-light scroll-mt-20 py-20 sm:py-24 lg:py-32"
    >
      <div className="container-site">
        <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 xl:gap-24">
          {/* VOLET 64 — LE VISUEL D'ABORD dans le flux (demande de
              l'éditeur : sur mobile et les écrans sans deux
              colonnes, l'illustration doit venir AU-DESSUS du nom
              de la section « ET SI VOTRE SITE DEVENAIT UN VÉRITABLE
              ATOUT ? ») ; sur bureau le texte reste à GAUCHE
              (première colonne, lg:order-1) et le visuel à DROITE
              (lg:order-2) : la disposition desktop ne change pas. */}
          {/* Visuel */}
          <div className="relative mx-auto w-full max-w-md lg:order-2 lg:max-w-none">
            {/* VOLET 80 — LE FOND ARRIÈRE DE L'IMAGE DEVIENT NOIR
                (demande de l'éditeur : « le fond gris arrière de
                cette image, soit plutôt noir ») : le rectangle
                incliné derrière l'illustration, #1c1c1c à 8 %
                d'opacité (gris léger), passe au NOIR PLEIN —
                l'opacité-[0.08] est retirée. */}
            <div
              aria-hidden="true"
              className="absolute -inset-3 -rotate-[2.5deg] rounded-[2rem] bg-[#1c1c1c]"
            />
            <Reveal direction="right">
              {/* VOLET 62 — COULEURS D'ORIGINE sur TOUS les écrans
                  (demande de l'éditeur : « dans toutes les sections
                  restantes de l'accueil là où il y a des images, les
                  images doivent être en couleur originale, que ce
                  soit sur mobile ou sur desktop. Exclusivement leurs
                  couleurs originales sur tous les appareils »).
                  VOLET 64 — le ZOOM léger au survol est RÉTABI
                  (.couleur-zoom posé par MonoImage en mode
                  couleur).
                  VOLET 78 — sur fond clair : bordure et ombre
                  adaptées. */}
              <MonoImage
                src={ASSETS.benefitGrowth}
                alt={t("Illustration : croissance de l'activité grâce à une présence professionnelle en ligne")}
                width={1280}
                height={853}
                color
                className="relative rounded-2xl border border-[#e4e4e4] shadow-[0_30px_70px_-30px_rgba(28,28,28,0.35)]"
              />
            </Reveal>
          </div>

          <div className="lg:order-1">
            {/* VOLET 78 — tone="light" : la section vit sur un fond
                clair ; VOLET 80 — le fond est désormais GRIS #e4e4e4,
                les textes sombres du ton clair restent adaptés. */}
            <SectionHeading eyebrow={TRANSFORMATION.eyebrow} title={TRANSFORMATION.title} tone="light" />
            <Reveal direction="up" delay={0.15}>
              <RichText text={TRANSFORMATION.text} className="text-body mt-6 max-w-xl on-paper-muted" />
            </Reveal>
          </div>
        </div>

        {/* Bénéfices — VOLET 80 : les CINQ CADRES deviennent NOIRES
            comme le fond de « COMMENT JE TRAVAILLE » (#1c1c1c —
            demande de l'éditeur : « je veux que ces cadres soient
            des cadres noirs… comme le fond de la couleur du fond
            de la section Comment je travaille. Je veux que ces
            cadres soient de cette couleur, et le texte de couleur
            adaptée ») : titre blanc, corps #c8c8c8, pastille
            d'icône claire — textes ADAPTÉS au cadre sombre. */}
        <div className="mt-16 sm:mt-20">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {TRANSFORMATION.benefits.map((benefit, i) => {
              const Icon = BENEFIT_ICONS[i] ?? TrendingUp;
              return (
                <Reveal key={benefit.title} direction="up" delay={i * 0.06} as="article">
                  <div className="group h-full rounded-2xl border border-[#e4e4e4]/12 bg-[#1c1c1c] p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(0,0,0,0.6)]">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e4e4e4]/15 text-[#e4e4e4]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-display text-base font-semibold text-white">
                      {benefit.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#c8c8c8]">{benefit.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <Reveal direction="up" delay={0.15}>
            <div className="mt-12">
              <CTAButton
                action={{ kind: "page", page: "devis" }}
                variant="primary"
                size="lg"
                icon={CTAIcons.quote}
              >
                {TRANSFORMATION.cta}
              </CTAButton>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** SECTION 05 — « COMMENT JE TRAVAILLE » (fond sombre)
 * Grand titre « Comment Je Travaille » (grande typographie
 * display, graisse normale) et, à droite, les SIX cartes à
 * accordéon « + »/« − » — numéros stylisés en angle supérieur
 * GAUCHE. Le trait vertical de séparation a été SUPPRIMÉ à la
 * demande de l'éditeur : les deux colonnes sont
 * simplement séparées par la gouttière standard de la grille. */
export function SolutionSection() {
  const router = useRouter();
  const { SOLUTION } = useContenu();
  const { t } = useT();
  // Une seule étape ouverte à la fois — la première par défaut,
  // comme le déroulé de lecture de la référence.
  const [open, setOpen] = useState<number | null>(0);

  const goToDevis = () => router.navigate("devis");

  return (
    <section
      id="solution"
      aria-label={t("Comment je travaille — processus de collaboration")}
      className="section-dark relative scroll-mt-20 py-20 sm:py-24 lg:py-32"
    >
      {/* Barre de séparation à extrémités fondues — fade-in à gauche,
          fade-out à droite, comme toutes les barres de séparation du
          site ; remplace l'ancienne
          bordure pleine. */}
      <div aria-hidden="true" className="separator-fade absolute inset-x-0 top-0" />
      <div className="container-site">
        <div className="grid gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 xl:gap-20">
          {/* Colonne gauche : GRAND TITRE, texte, boutons. */}
          <div className="lg:sticky lg:top-28 lg:self-start lg:py-1.5">
            {/* GRAND TITRE « Comment Je Travaille » — grande
                typographie display, graisse normale, comme les grands
                titres de la page Réalisations.
                VOLET 81 (15/12/2026) — SAUTS DE LIGNE IMPOSÉS
                (demande de l'éditeur : « au niveau du titre de cette
                section, le mot Comment et le mot je travaille doit
                être à la ligne. C'est-à-dire on aura Comment en
                première ligne et à la ligne on aura je travaille ») :
                « Comment » sur la PREMIÈRE ligne, « Je Travaille »
                sur la DEUXIÈME — SOLUTION.titleLines (convention
                HERO.h1Lines, title === titleLines.join(" ")), sur
                TOUTES les tailles d'écran. */}
            <RevealText
              as="h2"
              text={SOLUTION.title}
              lines={SOLUTION.titleLines as readonly string[] as unknown as string[]}
              delay={0.05}
              className="font-display text-[clamp(2.5rem,4.5vw,3.75rem)] font-normal leading-[1.05] tracking-[-0.02em] text-white"
            />
            <Reveal direction="up" delay={0.15}>
              <RichText text={SOLUTION.text} className="text-body mt-6 max-w-xl on-dark-muted" />
            </Reveal>
            <Reveal direction="up" delay={0.2}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {/* Bouton blanc « Démarrons Votre Projet » — exactement
                    comme celui du header (pastille flèche ↗) ; mène à la
                    page de demande de devis. */}
                <StartProjectButton
                  label={SOLUTION.cta1}
                  onClick={goToDevis}
                  className="min-h-[52px]"
                />
                {/* Bouton BLANC « Voir Mes Travaux » — VOLET 61 (chasse
                    aux ghost buttons : le bouton secondaire d'une section
                    sombre devient blanc, il était noir) ; mène aux
                    réalisations. */}
                <CTAButton
                  action={{ kind: "page", page: "realisations" }}
                  variant="dark"
                  size="lg"
                >
                  {SOLUTION.cta2}
                </CTAButton>
              </div>
            </Reveal>
          </div>

          {/* Colonne droite : les six cartes à accordéon. Le trait
              vertical de séparation a été supprimé — la gouttière de la grille
              sépare naturellement les deux colonnes. */}
          <div className="lg:py-1.5">
            <ol className="flex flex-col gap-4">
            {SOLUTION.steps.map((step, i) => {
              const isOpen = open === i;
              return (
                <Reveal key={step.name} direction="left" delay={0.06 * i} as="li">
                  <div
                    className={`relative overflow-hidden rounded-2xl border bg-[#232323] transition-colors duration-300 ${
                      isOpen ? "border-[#e4e4e4]/35" : "border-[#e4e4e4]/12"
                    }`}
                  >
                    {/* Numérotation stylisée — angle supérieur GAUCHE
                        (demande de l'éditeur ; elle était à droite). */}
                    <span
                      aria-hidden="true"
                      className="font-display pointer-events-none absolute -left-2 -top-6 select-none text-[5.5rem] font-bold leading-none text-[#e4e4e4]/10"
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>

                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : i)}
                      aria-expanded={isOpen}
                      aria-controls={`etape-panneau-${i}`}
                      id={`etape-bouton-${i}`}
                      className="relative flex w-full items-center justify-between gap-4 px-6 py-6 text-left focus-visible:outline-2 focus-visible:outline-offset-4 sm:px-8"
                    >
                      <span className="font-display text-xl font-semibold leading-snug text-white sm:text-2xl">
                        {step.name}
                      </span>
                      {/* Bascule « + »/« − » à droite de la carte */}
                      <span
                        aria-hidden="true"
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${
                          isOpen
                            ? "border-[#e4e4e4] bg-[#e4e4e4] text-[#1c1c1c]"
                            : "border-[#e4e4e4]/25 text-[#e4e4e4]"
                        }`}
                      >
                        {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </span>
                    </button>

                    {/* Panneau : hauteur animée via grid-template-rows */}
                    <div
                      id={`etape-panneau-${i}`}
                      role="region"
                      aria-labelledby={`etape-bouton-${i}`}
                      className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-6 pb-7 sm:px-8">
                          <RichText
                            text={step.text}
                            className="max-w-xl text-[15px] leading-relaxed text-[#c8c8c8]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
