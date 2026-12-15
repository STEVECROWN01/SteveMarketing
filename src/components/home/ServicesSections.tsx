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
 * VOLET 80 — fond clair au lieu du noir d'origine.
 * VOLET 82 — FOND GRIS COMME « QUI SUIS-JE ? » (demande de
 * l'éditeur : « le fond de la section davantage de valeur, sans
 * frais supplémentaires, devrait être de couleur grise comme la
 * couleur du fond de la section Qui suis-je ? ») : la section
 * passe de section-bright (#ffffff) à section-light (#f5f5f5),
 * EXACTEMENT le fond de la section « QUI SUIS-JE ? » — et ses
 * DEUX cartes gagnent un EFFET DE SURVOL (soulevées, ombre
 * douce) ; les icônes à gauche des titres CHANGENT DE COULEUR
 * au survol (leur tuile passe au CITRON #BFFF00) ; les icônes
 * des mentions « INCLUS SANS FRAIS SUPPLÉMENTAIRES » deviennent
 * VERT CITRON #BFFF00. Textes foncés conservés (le CTA reste
 * vert citron pur, la couleur de la section). */
export function IncludedSection() {
  const { INCLUDED } = useContenu();
  const { t } = useT();

  return (
    <section
      id="avantages-inclus"
      aria-labelledby="inclus-titre"
      /* VOLET 82 — fond GRIS (section-light, #f5f5f5), EXACTEMENT
          comme la section « QUI SUIS-JE ? ». */
      className="section-light scroll-mt-20 py-20 sm:py-24 lg:py-32"
    >
      <div className="container-site">
        <SectionHeading eyebrow={INCLUDED.eyebrow} title={INCLUDED.title} tone="light" align="center" className="mx-auto" />

        <div className="mx-auto mt-12 grid max-w-5xl gap-5 sm:mt-14 md:grid-cols-2">
          {INCLUDED.items.map((item, i) => {
            const Icon = INCLUDED_ICONS[i] ?? BadgeCheck;
            return (
              <Reveal key={item.title} direction={i === 0 ? "right" : "left"} delay={0.1 * i} as="article">
                {/* VOLET 82 — cartes BLANCHES sur fond gris, AVEC
                    EFFET DE SURVOL (soulevées + ombre douce, comme
                    les cartes des solutions) ; l'icône à gauche du
                    titre CHANGE DE COULEUR au survol : sa tuile
                    passe du gris #e4e4e4 au VERT CITRON PUR
                    #BFFF00 (demande de l'éditeur) ; l'icône des
                    mentions « INCLUS SANS FRAIS SUPPLÉMENTAIRES »
                    est VERT CITRON #BFFF00. */}
                <div className="group flex h-full flex-col rounded-2xl border border-[#e4e4e4] bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#a9d400]/60 hover:shadow-[0_24px_50px_-28px_rgba(28,28,28,0.35)] sm:p-8">
                  <div className="flex items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e4e4e4] text-[#1c1c1c] transition-colors duration-300 group-hover:bg-[#BFFF00] group-hover:text-[#1c1c1c]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-xl font-semibold text-[#1c1c1c]">{item.title}</h3>
                  </div>
                  <RichText
                    text={item.text}
                    className="mt-5 text-[15px] leading-relaxed text-[#525252]"
                  />
                  <p className="mt-auto inline-flex items-center gap-2 pt-6 text-xs font-medium tracking-widest text-[#1c1c1c]">
                    <BadgeCheck className="h-4 w-4 text-[#BFFF00]" aria-hidden="true" />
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
