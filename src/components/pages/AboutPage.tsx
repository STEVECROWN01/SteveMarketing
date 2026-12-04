"use client";

import React from "react";
import { PageHero, SectionHeading, CTAButton, CTAIcons, ReassuranceBar, RichText } from "@/components/marketing/Marketing";
import { Reveal } from "@/components/motion/Reveal";
import { MonoImage } from "@/components/media/Media";
/* i18n : ABOUT / ABOUT_APPROACH / CTA_LABELS / METHOD / FAQ
   via useContenu, SITE via useSite (mention affichée), textes inline
   via t()/tf(). */
import { useContenu, useSite, useT } from "@/i18n";
import { ASSETS } from "@/lib/site";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/** PAGE À PROPOS — contenu du document éditorial (section 11). */
export function AboutPage() {
  const { t, tf } = useT();
  const { ABOUT, ABOUT_APPROACH, CTA_LABELS, METHOD, FAQ } = useContenu();
  const { SITE } = useSite();

  return (
    <>
      <PageHero
        eyebrow={t("QUI SUIS-JE ? · CONCEPTEUR DE SITES WEB")}
        title={ABOUT.title}
        intro={t("Concepteur de sites web professionnels orientés conversion. Stratégie, design et parcours de décision — au service de votre activité.")}
      >
        <div className="flex flex-col gap-3.5 sm:flex-row sm:flex-wrap">
          <CTAButton action={{ kind: "calendly" }} variant="primary" size="lg" icon={CTAIcons.calendar} arrow="up-right">
            {ABOUT.cta}
          </CTAButton>
          <CTAButton action={{ kind: "page", page: "contact" }} variant="ghostLight" size="lg" icon={CTAIcons.quote}>
            {t("Me Contacter")}
          </CTAButton>
        </div>
        <ReassuranceBar className="mt-6" />
      </PageHero>

      {/* Portrait + texte intégral */}
      <section aria-labelledby="a-propos-texte" className="section-light py-20 sm:py-24 lg:py-28">
        <div className="container-site">
          <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 xl:gap-20">
            {/* VOLET 59 — LE TEXTE D'ABORD dans le flux (même demande
                que l'accueil : sur mobile et les écrans sans deux
                colonnes, l'image vient EN DESSOUS du nom de la
                section, jamais avant) ; `lg:order-2` le maintient à
                DROITE sur bureau — la disposition desktop ne change
                pas. */}
            <div className="lg:order-2">
              <SectionHeading eyebrow={ABOUT.eyebrow} title={t("Une conviction simple.")} tone="light" />
              <Reveal direction="up" delay={0.12}>
                <RichText text={ABOUT.text} className="text-body mt-6 max-w-xl on-paper-muted" />
              </Reveal>
              {/* Les trois petites cartes « Approche / Inclus dans
                  chaque projet / Mode de collaboration » ont été
                  SUPPRIMÉES définitivement à la demande de l'éditeur, tout comme la dernière phrase de la
                  description. */}
              <Reveal direction="up" delay={0.18}>
                <div className="mt-9 rounded-2xl bg-[#1c1c1c] px-6 py-6 sm:px-8 sm:py-7">
                  <p className="font-display text-lg font-medium leading-relaxed text-white sm:text-xl">
                    {t("Faisons connaissance — 30 minutes suffisent pour commencer.")}
                  </p>
                  <div className="mt-5">
                    <CTAButton action={{ kind: "calendly" }} variant="primary" icon={CTAIcons.calendar} arrow="up-right">
                      {CTA_LABELS.appel}
                    </CTAButton>
                  </div>
                  <p className="mt-4 text-xs text-[#c8c8c8]">{SITE.calendlyMention}</p>
                </div>
              </Reveal>
            </div>

            {/* Portrait éditeur (APROPOS-PORTRAIT) + espace de travail
                épinglé par-dessus, en bas, de façon oblique — image
                remplacée par stevens-akpovi-workspace.png (version webp
                optimisée) et ENCORE agrandie (72 % de la largeur) à la
                demande de l'éditeur. VOLET 59 : `lg:order-1` garde le
                portrait À GAUCHE sur bureau — sur mobile il suit le
                texte (après le nom de la section). */}
            <div className="relative mx-auto w-full max-w-md lg:order-1 lg:max-w-none lg:self-start">
              <div aria-hidden="true" className="absolute -inset-2 rotate-[2deg] rounded-[2rem] bg-[#e4e4e4] opacity-25 sm:-inset-3" />
              <Reveal direction="right">
                <MonoImage
                  src={ASSETS.aboutPortrait}
                  alt={t("Portrait professionnel de Stevens Akpovi, concepteur de sites web professionnels")}
                  width={1024}
                  height={1536}
                  className="relative rounded-2xl border border-[#e4e4e4] shadow-[0_30px_60px_-30px_rgba(28,28,28,0.4)]"
                />
              </Reveal>
              <Reveal direction="up" delay={0.2} className="absolute -bottom-12 -right-3 w-[72%] sm:-right-6 lg:-right-8">
                <MonoImage
                  src={ASSETS.workspace}
                  alt={t("Espace de travail de Stevens Akpovi — conception de sites web professionnels")}
                  width={1536}
                  height={1024}
                  className="rotate-[3deg] rounded-2xl border border-[#e4e4e4] bg-white shadow-[0_25px_50px_-20px_rgba(28,28,28,0.5)]"
                />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Trois piliers (rappel de l'approche) */}
      <section aria-labelledby="a-propos-piliers" className="section-dark py-20 sm:py-24 lg:py-28">
        <div className="container-site">
          <SectionHeading eyebrow={ABOUT_APPROACH.eyebrow} title={ABOUT_APPROACH.title} tone="dark" align="center" className="mx-auto" />
          <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
            {ABOUT_APPROACH.pillars.map((pillar, i) => (
              <Reveal key={pillar.name} direction="up" delay={i * 0.08} as="article">
                <div className="h-full rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-7">
                  <p className="text-eyebrow">{tf("Pilier {num}", { num: String(i + 1).padStart(2, "0") })}</p>
                  <h3 className="mt-3 font-display text-xl font-semibold text-white">{pillar.name}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#c8c8c8]">{pillar.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Méthode (rappel) */}
      <section aria-labelledby="a-propos-methode" className="section-light py-20 sm:py-24 lg:py-28">
        <div className="container-site">
          <SectionHeading eyebrow={METHOD.eyebrow} title={METHOD.title} tone="light" />
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {METHOD.steps.map((step, i) => (
              <Reveal key={step.name} direction="up" delay={i * 0.05} as="li">
                <div className="h-full rounded-2xl border border-[#e4e4e4] bg-white p-6 sm:p-7">
                  <p className="text-[11px] font-semibold tracking-widest text-[#525252] uppercase">
                    {tf("Étape {num}", { num: String(i + 1).padStart(2, "0") })}
                  </p>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#1c1c1c]">{step.name}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#555555]">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ (extraits pertinents) */}
      <section aria-labelledby="a-propos-faq" className="section-dark py-20 sm:py-24 lg:py-28">
        <div className="container-site">
          <SectionHeading eyebrow={t("QUESTIONS FRÉQUENTES")} title={FAQ.title} tone="dark" />
          <Reveal direction="up" delay={0.1}>
            <Accordion type="single" collapsible className="mt-10 flex max-w-3xl flex-col gap-3.5">
              {FAQ.items.slice(0, 4).map((item, i) => (
                <AccordionItem
                  key={item.q}
                  value={`about-faq-${i}`}
                  className="rounded-xl border border-[#e4e4e4]/12 bg-[#232323] px-5 data-[state=open]:border-[#e4e4e4]/35"
                >
                  <AccordionTrigger className="py-5 text-left font-display text-[15px] font-medium text-white hover:text-[#e4e4e4] hover:no-underline">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 text-sm leading-relaxed text-[#c8c8c8]">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </div>
      </section>
    </>
  );
}
