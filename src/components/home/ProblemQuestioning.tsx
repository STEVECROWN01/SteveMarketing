"use client";

import React from "react";
import { XCircle } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading, CTAButton, RichText } from "@/components/marketing/Marketing";
import { MonoImage } from "@/components/media/Media";
/* i18n : PROBLEM traduit via useContenu. VOLET 78 — la SECTION 03
 * « REMISE EN QUESTION » (« VOUS AVEZ DÉJÀ UN SITE ? ») est
 * SUPPRIMÉE : son contenu est intégralement remplacé par celui de
 * la section TRANSFORMATION (renommée « VOTRE ACTIVITÉ MÉRITE
 * MIEUX »), qui vit désormais sur son fond blanc en grille — voir
 * TransformationSolution.tsx et HomePage.tsx. */
import { useContenu, useT } from "@/i18n";
import { ASSETS } from "@/lib/site";

/**
 * SECTION 02 — LE PROBLÈME (fond sombre)
 */
export function ProblemSection() {
  const { PROBLEM } = useContenu();
  const { t } = useT();

  return (
    <section id="probleme" aria-labelledby="probleme-titre" className="section-dark scroll-mt-20 py-20 sm:py-24 lg:py-32">
      <div className="container-site">
        <div className="grid gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 xl:gap-24">
          <div>
            <SectionHeading
              eyebrow={PROBLEM.eyebrow}
              title={PROBLEM.title}
              tone="dark"
            />
            <Reveal direction="up" delay={0.15}>
              <RichText text={PROBLEM.text} className="text-body mt-6 max-w-xl on-dark-muted" />
            </Reveal>

            <Reveal direction="up" delay={0.2}>
              <ul className="mt-9 grid gap-3 sm:grid-cols-2">
                {PROBLEM.pains.map((pain) => (
                  <li
                    key={pain}
                    className="flex items-start gap-3 rounded-xl border border-[#e4e4e4]/12 bg-[#232323] px-4 py-3.5 text-sm leading-relaxed text-[#d9d9d9]"
                  >
                    <XCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#e4e4e4]" aria-hidden="true" />
                    {pain}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

            {/* Visuel : image principale « problème » + seconde
                illustration épinglée PAR-DESSUS, en bas, de façon
                oblique — agrandie encore davantage (74 % de la largeur).
                Image PRINCIPALE : comportement standard du site — noir et blanc au repos sur bureau,
                couleur au survol, couleur d'origine sur tablette et
                mobile.
                Image ÉPINGLÉE : EXCLUSIVEMENT en noir et blanc
                (demande de l'éditeur, : « Je veux que
                l'image épinglée […] soit exclusivement en
                blanc-noir ») — forceMono verrouille le filtre sur
                TOUS les écrans, mobile et tablette compris, et
                supprime la couleur au survol ; seul le zoom léger
                du survol (bureau) subsiste. */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none lg:self-start">
            <Reveal direction="left" delay={0.1}>
              <MonoImage
                src={ASSETS.problemNoWebsite}
                alt={t("Illustration : professionnel sans site web, dépendant des réseaux sociaux")}
                width={900}
                height={1350}
                className="rounded-2xl border border-[#e4e4e4]/12 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.7)]"
              />
            </Reveal>
            <Reveal direction="right" delay={0.25} className="absolute -bottom-12 -right-3 w-[74%] sm:-right-6 lg:-right-8">
              <MonoImage
                src={ASSETS.problemIneffective}
                alt={t("Illustration : site web inefficace qui n'apporte pas de résultats")}
                width={1280}
                height={853}
                forceMono
                className="rotate-[3deg] rounded-2xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_30px_70px_-25px_rgba(0,0,0,0.8)]"
              />
            </Reveal>
          </div>
        </div>

        <Reveal direction="up" delay={0.1}>
          <div className="mt-20 max-w-3xl rounded-2xl border-l-2 border-[#e4e4e4] bg-[#232323]/60 px-6 py-6 sm:px-8 sm:py-7">
            <p className="font-display text-lg font-medium leading-relaxed text-white sm:text-xl">
              {PROBLEM.conclusion}
            </p>
            <CTAButton
              action={{ kind: "page", page: "devis" }}
              variant="primary"
              className="mt-6"
              /* VOLET 78 — L'ICÔNE DE GAUCHE DU BOUTON EST SUPPRIMÉE
               * (demande de l'éditeur : « renomme le bouton en
               * “Démarrer mon projet” au lieu de “Construire Mon Site
               * Professionnel” (tout en supprimant l'icône de gauche
               * du bouton) ») — la prop `icon` disparaît, seule la
               * flèche de droite du CTA demeure. */
            >
              {PROBLEM.cta}
            </CTAButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ==================== VOLET 78 — SECTION SUPPRIMÉE ====================
 * La SECTION 03 « REMISE EN QUESTION » (« VOUS AVEZ DÉJÀ UN SITE ? »,
 * fond blanc en grille, six bandes de questions, conclusion et CTA
 * audit) N'EXISTE PLUS. À la demande de l'éditeur : « supprime
 * complètement et définitivement le contenu de la section “VOUS
 * AVEZ DÉJÀ UN SITE ?” pour le remplacer avec le contenu de la
 * section “ET SI VOTRE SITE DEVENAIT UN VÉRITABLE ATOUT ?” » — le
 * composant QuestioningSection est retiré du site ; la section
 * TransformationSection (renommée « VOTRE ACTIVITÉ MÉRITE MIEUX »)
 * occupe son emplacement en conservant le fond blanc en grille —
 * voir TransformationSolution.tsx et HomePage.tsx. */
