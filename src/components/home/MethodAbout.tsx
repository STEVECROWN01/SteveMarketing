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
 *
 * VOLET 64 — L'ORDRE MOBILE REMIS À LA DEMANDE DE L'ÉDITEUR :
 * - le PORTRAIT (image principale) revient AU-DESSUS du nom de la
 *   section « QUI SUIS-JE » sur mobile et les écrans sans deux
 *   colonnes (il était passé sous le texte au volet 59) ;
 * - l'IMAGE ÉPINGLÉE (espace de travail) vit DANS LA BIOGRAPHIE :
 *   entre l'avant-dernier et le dernier paragraphe — plus de
 *   collage oblique en bas du portrait sur mobile (le chevauchement
 *   RESTE sur bureau, où les deux images partagent la colonne
 *   gauche) ;
 * - les deux images gardent l'EFFET DE ZOOM au survol (classe
 *   .couleur-zoom, volet 64) ;
 * - VOLET 76 — L'IMAGE ÉPINGLÉE (espace de travail) REDEVIENT
 *   L'EXCEPTION : noir et blanc PAR DÉFAUT (demande de
 *   l'éditeur : « dans la section qui suis-je, l'image épinglée
 *   doit être en noir et blanc par défaut. Sur desktop, au
 *   survol, la vraie couleur apparaît, et quand on retire le
 *   curseur, ça revient en noir et blanc. Sur tablette et
 *   mobile, un appui sur l'image révèle la vraie couleur, et un
 *   appui à l'extérieur de l'image la fait revenir en noir et
 *   blanc ») : la prop `color` est retirée des DEUX instances
 *   (bureau et mobile) — .mono-media + le composant
 *   InteractionCouleurs fournissent EXACTEMENT ce comportement
 *   (noir et blanc au repos, couleur + zoom au survol sur bureau,
 *   couleur à l'appui et retour au noir et blanc à l'appui
 *   extérieur sur tactile). Le PORTRAIT garde ses couleurs
 *   d'origine (volet 62) — l'exception ne porte que sur
 *   l'épinglée.
 * La disposition bureau (deux colonnes : portrait + épinglée à
 * gauche, texte à droite) ne change pas.
 */
export function AboutSection() {
  const { ABOUT } = useContenu();
  const { t } = useT();

  /* La biographie, découpée en PARAGRAPHES (\n\n) APRÈS traduction —
   * la version anglaise conserve exactement la même structure de
   * paragraphes : l'image épinglée s'intercale au même endroit dans
   * les deux langues. Tout ce qui précède le dernier paragraphe
   * reste au-dessus de l'image, le DERNIER paragraphe la suit. */
  const paragraphes = ABOUT.textHome
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const texteAvantImage = paragraphes.slice(0, -1).join("\n\n");
  const dernierParagraphe = paragraphes[paragraphes.length - 1] ?? "";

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
          {/* PORTRAIT (image principale) — PREMIER dans le flux :
              AU-DESSUS du nom de la section sur mobile et les
              écrans sans deux colonnes (VOLET 64 — retour à
              l'ordre d'origine demandé par l'éditeur) ;
              `lg:order-1` le maintient à GAUCHE sur bureau.
              L'IMAGE ÉPINGLÉE reste dans CETTE colonne sur bureau
              (chevauchement oblique en bas à gauche) — sur mobile
              elle vit dans la biographie (voir ci-dessous). */}
          <div className="relative mx-auto w-full max-w-md lg:order-1 lg:max-w-none lg:self-start">
            <div
              aria-hidden="true"
              className="absolute -inset-2 rotate-[2deg] rounded-[2rem] bg-[#e4e4e4] opacity-[0.25] sm:-inset-3"
            />
            <Reveal direction="right">
              {/* VOLET 62 — COULEURS D'ORIGINE sur TOUS les écrans
                  (section « QUI SUIS-JE ? ») ; VOLET 64 — le ZOOM
                  léger au survol est rétabli (.couleur-zoom posé par
                  MonoImage en mode couleur). */}
              <MonoImage
                src={ASSETS.portrait}
                alt={t("Portrait professionnel de Stevens Akpovi, concepteur de sites web")}
                width={1024}
                height={1536}
                color
                className="relative rounded-2xl border border-[#e4e4e4] shadow-[0_30px_60px_-30px_rgba(28,28,28,0.4)]"
              />
            </Reveal>

            {/* IMAGE ÉPINGLÉE — BUREAU EXCLUSIVEMENT : posée
                PAR-DESSUS le portrait, en bas, de façon oblique
                (espace entre les deux images quasi supprimé, 72 %
                de la largeur — demande de l'éditeur). Sur mobile,
                elle est rendue DANS LA BIOGRAPHIE (entre
                l'avant-dernier et le dernier paragraphe) — voir la
                colonne de texte.
                VOLET 76 — NOIR ET BLANC PAR DÉFAUT (demande de
                l'éditeur) : la prop `color` est retirée — la
                vraie couleur se révèle au SURVOL (bureau) ou à
                l'APPUI (tactile), le retrait du curseur ou l'appui
                extérieur ramènent le noir et blanc (mécanisme
                .mono-media + InteractionCouleurs, comme le reste
                du site). */}
            <Reveal direction="up" delay={0.2} className="absolute -bottom-12 -left-3 hidden w-[72%] sm:-left-6 lg:-left-8 lg:block">
              <MonoImage
                src={ASSETS.workspace}
                alt={t("Espace de travail de Stevens Akpovi — conception web en situation réelle")}
                width={1536}
                height={1024}
                className="rotate-[3deg] rounded-2xl border border-[#e4e4e4] bg-white shadow-[0_25px_50px_-20px_rgba(28,28,28,0.5)]"
              />
            </Reveal>
          </div>

          {/* Colonne TEXTE — `lg:order-2` la maintient à DROITE sur
              bureau ; sur mobile : titre, biographie (avec l'image
              épinglée INTERCALÉE avant le dernier paragraphe), CTA. */}
          <div className="lg:order-2 lg:pt-2">
            <SectionHeading eyebrow={ABOUT.eyebrow} title={ABOUT.title} tone="light" />
            <Reveal direction="up" delay={0.15}>
              {/* Biographie de la section « QUI SUIS-JE ? » de l'accueil —
                  TOUS LES PARAGRAPHES SAUF LE DERNIER : l'image
                  épinglée s'intercale juste avant le dernier
                  paragraphe (VOLET 64, demande de l'éditeur). */}
              <RichText text={texteAvantImage} className="text-body mt-6 max-w-xl on-paper-muted" />
            </Reveal>

            {/* L'IMAGE ÉPINGLÉE DANS LA BIOGRAPHIE — MOBILE ET
                ÉCRANS SANS DEUX COLONNES : entre l'avant-dernier et
                le dernier paragraphe, dans le fil du texte, avec sa
                pose oblique et son ombre (le même habillage que le
                chevauchement bureau). Masquée sur bureau (lg:hidden)
                où elle chevauche le portrait dans la colonne
                gauche.
                VOLET 73 — PLEINE LARGEUR DE LA SECTION (demande de
                l'éditeur : « dans la section qui suis-je ? […] le
                problème c'est que l'image horizontale de la
                description est petite à cause des marges
                extérieures gauche et droite qu'elle a […] elle doit
                couvrir toute la largeur de la section. Puisque
                c'est une image horizontale, il n'y a pas de raison
                de la contraindre ») : w-[80 %] + max-w-sm + mx-auto
                supprimés — l'image couvre TOUTE la largeur de la
                colonne (= la section sur mobile, une image
                horizontale n'a pas à être contrainte) ; le socle
                rotate-[3deg] reste (la boîte tournée tient dans les
                marges du conteneur, vérifié sans débordement). Les
                espaces au-dessus et en-dessous sont réduits de
                MOITIÉ (demande : my-10 → my-5, 40 px → 20 px).
                VOLET 76 — NOIR ET BLANC PAR DÉFAUT (demande de
                l'éditeur) : même exception que l'instance bureau —
                appui sur l'image → vraie couleur, appui à
                l'extérieur → retour au noir et blanc. */}
            <Reveal direction="up" delay={0.18} className="my-5 lg:hidden">
              <MonoImage
                src={ASSETS.workspace}
                alt={t("Espace de travail de Stevens Akpovi — conception web en situation réelle")}
                width={1536}
                height={1024}
                className="w-full rotate-[3deg] rounded-2xl border border-[#e4e4e4] bg-white shadow-[0_25px_50px_-20px_rgba(28,28,28,0.5)]"
              />
            </Reveal>

            <Reveal direction="up" delay={0.2}>
              {/* Le DERNIER paragraphe de la biographie — il suit
                  l'image épinglée (VOLET 64). */}
              <RichText text={dernierParagraphe} className="text-body max-w-xl on-paper-muted" />
            </Reveal>

            {/* Les trois blocs « Approche », « Inclus dans chaque projet » et
                « Mode de collaboration » ont été retirés à la demande de
                l'éditeur — les faits qu'ils résumaient restent
                présentés dans les sections dédiées de l'offre. */}

            <Reveal direction="up" delay={0.24}>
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
        </div>
      </div>
    </section>
  );
}
