"use client";

import React from "react";
import { PenTool, Search, BadgeCheck } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading, CTAButton, CTAIcons, RichText } from "@/components/marketing/Marketing";
/* i18n : INCLUDED traduit via useContenu. */
import { useContenu, useT } from "@/i18n";

const INCLUDED_ICONS = [PenTool, Search];

/* ==================== VOLET 78 — SECTION SUPPRIMÉE ====================
 * La SECTION « Création et refonte de site web » (id « services »,
 * résumé à trois cartes de l'offre, fond clair en grille) N'EXISTE
 * PLUS. À la demande de l'éditeur : « supprime définitivement la
 * section “Création et refonte de site web” en la remplaçant par la
 * section “Ils ont travaillé avec moi” (désormais en fond gris sans
 * grille en arrière plan : comme le fond de la section “QUI
 * SUIS-JE ?”, et non noir actuel, tout en gardant les cartes de
 * témoignages défilant en noir ainsi que le modal de présentation
 * qui s'ouvre au clic) » : le composant ServicesSection est retiré
 * de l'accueil ; la section TÉMOIGNAGES prend son emplacement
 * (voir Temoignages.tsx et HomePage.tsx). Les trois cartes de
 * l'offre vivent sur la page Méthode (ProcessPage, section « DES
 * SITES WEB QUI VENDENT »), désormais les TROIS SERVICES du site
 * (Site Web Professionnel, Référencement SEO, Publicité Meta). */

/**
 * SECTION 07 — AVANTAGES INCLUS
 * VOLET 80 (15/12/2026) — FOND BLANC AU LIEU DE NOIR (demande de
 * l'éditeur : « je veux que la session davantage de valeur, sans
 * frais supplémentaires, soit une session de couleur et avec
 * fond blanc, au lieu de noir ») : la section passe de
 * section-dark (#1c1c1c) à section-bright (#ffffff) et TOUS les
 * textes/cadres s'adaptent au fond clair — titre et conclusion
 * #1c1c1c, corps #525252, cartes BLANCHES à bordure #e4e4e4 (le
 * CTA reste vert citron pur, la couleur de la section). */
export function IncludedSection() {
  const { INCLUDED } = useContenu();
  const { t } = useT();

  return (
    <section
      id="avantages-inclus"
      aria-labelledby="inclus-titre"
      /* VOLET 80 — fond BLANC (section-bright) au lieu du noir. */
      className="section-bright scroll-mt-20 py-20 sm:py-24 lg:py-32"
    >
      <div className="container-site">
        <SectionHeading eyebrow={INCLUDED.eyebrow} title={INCLUDED.title} tone="light" align="center" className="mx-auto" />

        <div className="mx-auto mt-12 grid max-w-5xl gap-5 sm:mt-14 md:grid-cols-2">
          {INCLUDED.items.map((item, i) => {
            const Icon = INCLUDED_ICONS[i] ?? BadgeCheck;
            return (
              <Reveal key={item.title} direction={i === 0 ? "right" : "left"} delay={0.1 * i} as="article">
                {/* VOLET 80 — cartes BLANCHES à bordure claire sur le
                    fond blanc (comme les cartes des sections claires
                    du site), textes foncés adaptés. */}
                <div className="flex h-full flex-col rounded-2xl border border-[#e4e4e4] bg-white p-7 sm:p-8">
                  <div className="flex items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e4e4e4] text-[#1c1c1c]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-xl font-semibold text-[#1c1c1c]">{item.title}</h3>
                  </div>
                  <RichText
                    text={item.text}
                    className="mt-5 text-[15px] leading-relaxed text-[#525252]"
                  />
                  <p className="mt-auto inline-flex items-center gap-2 pt-6 text-xs font-medium tracking-widest text-[#1c1c1c]">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    {t("INCLUS SANS FRAIS SUPPLÉMENTAIRES")}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal direction="up" delay={0.2}>
          <p className="mx-auto mt-10 max-w-2xl text-center font-display text-lg font-medium text-[#1c1c1c] sm:text-xl">
            {INCLUDED.conclusion}
          </p>
          <div className="mt-7 text-center">
            <CTAButton
              action={{ kind: "calendly" }}
              variant="primary"
              size="lg"
              icon={CTAIcons.calendar}
              arrow="up-right"
            >
              {INCLUDED.cta}
            </CTAButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
