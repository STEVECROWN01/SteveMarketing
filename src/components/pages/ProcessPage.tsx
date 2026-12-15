"use client";

import React, { useState } from "react";
import { Plus, Minus, Building2, Search, Megaphone } from "lucide-react";
import { useCalendly } from "@/components/calendly/CalendlyContext";
import { PageHero, CTAButton, RichText } from "@/components/marketing/Marketing";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { StartProjectButton } from "@/components/marketing/StartProjectButton";
import { WorksSection } from "@/components/home/WorksSection";
/* i18n : CTA_LABELS / SERVICES_SUMMARY / SOLUTION via
   useContenu, textes inline via t()/tf(). */
import { useContenu, useT } from "@/i18n";

/* VOLET 78 — LES ICÔNES DES TROIS CARTES SUIVENT LES TROIS
 * SERVICES DU SITE (demande de l'éditeur) : carte 1 création de
 * site (bâtiment, inchangé), carte 2 Référencement SEO (loupe),
 * carte 3 Publicité Meta (mégaphone). */
const SERVICE_ICONS = [Building2, Search, Megaphone];

/**
 * PAGE MÉTHODE (ex « Mon Process », renommée à la demande de
 * l'éditeur) — elle remplace aussi l'ancienne page
 * Services (supprimée) : les trois cadres de l'offre y sont
 * reproduits. Structure voulue par l'éditeur :
 * 1. en-tête : surtitre « Processus » (ex « MÉTHODE · COMMENT JE
 * TRAVAILLE », simplifié à la demande de l'éditeur)
 * puis titre « Des sites web qui transforment vos visiteurs en
 * clients. » (ex « …pensés pour convertir. », reformulé le même
 * jour : « convertir » au sens marketing échappait à une partie
 * des prospects) et bouton « Réserver Un Appel » (pastille flèche
 * ↗ à l'intérieur droite, comme le header) ;
 * 2. section à deux colonnes : les trois cadres de l'offre (site web
 * professionnel, page de vente, refonte) empilés à gauche ; à
 * droite, le titre « Voici comment je crée des sites web qui
 * génèrent des ventes. » et le bouton « Voir Comment Je
 * Travaille » qui fait descendre à la section méthode (la
 * flèche sinusoïdale des 16-17/11 est SUPPRIMÉE à la demande
 * de l'éditeur) ;
 * 3. section « COMMENT JE TRAVAILLE » : titre écrit verticalement
 * (du bas vers le haut) à gauche, trait vertical de séparation à
 * extrémités fondues, et à droite les six déroulés à accordéon
 * « + »/« − » — cible du bouton ci-dessus (ancre interne
 * #comment-je-travaille) ;
 * 4. l'appel à l'action « Franchissons ensemble la première étape. »
 * (conservé) ;
 * 5. puis la section réalisations : titre « Sites web que nous avons
 * créés. » + bouton « Voir Plus De Projets » à gauche, la liste
 * des trois réalisations à droite.
 */
export function ProcessPage() {
  const calendly = useCalendly();
  const { t } = useT();
  const { CTA_LABELS, SERVICES_SUMMARY, SOLUTION } = useContenu();
  // Une seule étape ouverte à la fois — la première par défaut,
  // comme le déroulé de lecture de la section d'accueil.
  const [open, setOpen] = useState<number | null>(0);

  return (
    <>
      {/* ---------- 1. En-tête de page : titre + « Réserver Un Appel » ---------- */}
      <PageHero
        eyebrow={t("Processus")}
        title={t("Des sites web qui transforment vos visiteurs en clients.")}
      >
        {/* Bouton blanc style header (pastille flèche ↗ à l'intérieur
            droite) — ouvre la réservation d'appel Calendly, comme le
            libellé l'annonce. */}
        <StartProjectButton
          label={CTA_LABELS.appel}
          ariaLabel={t("Réserver un appel stratégique de 30 minutes avec Stevens Akpovi")}
          onClick={() => calendly.openCalendly()}
          className="min-h-[52px]"
        />
      </PageHero>

      {/* ---------- 2. Les trois cadres de l'offre + titre/bouton ---------- */}
      <section
        aria-label={t("Offre : site web professionnel, référencement SEO et publicité Meta")}
        className="section-light bg-grid-light py-20 sm:py-24 lg:py-32"
      >
        <div className="container-site">
          <div
            className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 xl:gap-20"
          >
          {/* ORDRE DU DOM (audit intégral du ) : la
              colonne TITRE (h2) est PREMIÈRE dans le DOM pour que la
              hiérarchie des titres soit correcte (h1 → h2 « Voici
              comment… » → h3 des cartes — les cartes venaient AVANT
              le h2 de leur propre section) ; les classes order-1 /
              order-2 conservent le rendu VISUEL À L'IDENTIQUE :
              cartes à gauche (colonne 1, 1.05fr) et titre à droite
              (colonne 2, 0.95fr) sur bureau, cartes puis titre sur
              mobile — exactement comme avant. */}
            {/* Colonne TITRE + bouton de descente. La flèche sinusoïdale d'origine est SUPPRIMÉE :
                c'est désormais
                le BOUTON qui dirige vers la section « Comment Je
                Travaille » ci-dessous — défilement fluide vers
                l'ancre interne #comment-je-travaille. */}
            <div className="order-2 flex flex-col justify-center lg:py-4">
              <Reveal direction="left">
                <p className="text-eyebrow">{t("DES SITES WEB QUI VENDENT")}</p>
              </Reveal>
              <RevealText
                as="h2"
                text={t("Voici comment je crée des sites web qui génèrent des ventes.")}
                delay={0.08}
                className="text-section-title mt-4 max-w-xl text-[#1c1c1c]"
              />
              <Reveal direction="up" delay={0.16}>
                <p className="text-body mt-5 max-w-xl text-[#555555]">
                  {t("Chaque projet suit la même exigence : comprendre votre activité, concevoir un parcours clair et amener vos visiteurs à passer à l'action.")}
                </p>
                <div className="mt-8">
                  <CTAButton
                    action={{ kind: "anchor", sectionId: "comment-je-travaille" }}
                    variant="ghostDark"
                    size="lg"
                    ariaLabel={t("Voir Comment Je Travaille — la méthode de collaboration, étape par étape")}
                    /* VOLET 78 — LA FLÈCHE POINTE VERS LE BAS
                       (demande de l'éditeur : « ce bouton voir
                       comment je travaille, je veux que tu corriges
                       l'icône flèche qui est à l'intérieur. L'icône
                       flèche qui est à l'intérieur pointe vers la
                       droite. Ça devait pointer vers le bas puisque
                       la session est en dessous ») : la cible du
                       bouton est la section « COMMENT JE TRAVAILLE »
                       placée EN DESSOUS — la variante « down » de
                       CTAButton (voir Marketing.tsx). */
                    arrow="down"
                  >
                    {t("Voir Comment Je Travaille")}
                  </CTAButton>
                </div>
              </Reveal>
            </div>

            {/* Colonne CARTES : les trois cadres actuels de l'offre
                (ex-page Services), reproduits en colonne — les mêmes
                cartes que la section « DES SOLUTIONS ADAPTÉES À VOS
                OBJECTIFS » de l'accueil (demande de l'éditeur). */}
            <div className="order-1 flex flex-col gap-4">
              {SERVICES_SUMMARY.items.map((service, i) => {
                const Icon = SERVICE_ICONS[i] ?? Building2;
                return (
                  <Reveal key={service.title} direction="up" delay={i * 0.05} as="article">
                    <div className="group flex h-full flex-col gap-4 rounded-2xl border border-[#e4e4e4] bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(28,28,28,0.3)] sm:flex-row sm:items-start sm:gap-5 sm:p-7">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1c1c1c] text-[#e4e4e4] transition-colors duration-300 group-hover:bg-[#e4e4e4] group-hover:text-[#1c1c1c]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-display text-lg font-semibold text-[#1c1c1c]">
                            {service.title}
                          </h3>
                          <span className="font-display text-sm font-semibold text-[#525252]">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#555555]">
                          {service.text}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 3. « COMMENT JE TRAVAILLE » : grand titre vertical +
          déroulés ----------
          À gauche, le titre en GRANDE taille, EN GRAS, écrit
          verticalement (du bas vers le haut) ; puis un trait vertical
          de séparation à extrémités fondues qui s'étend EXACTEMENT à
          la hauteur de la liste des étapes ; puis la liste. Le MÊME
          espace (48 px, légèrement agrandi le ) sépare le
          trait du titre et le trait de la liste. L'ENSEMBLE
          (titre + trait + liste) est CENTRÉ horizontalement dans la
          page — plus rien n'est
          rangé à gauche. Sur mobile : titre horizontal, trait de
          séparation horizontal fondu, déroulés.
          TITRE + TRAIT CALÉS PENDANT LE
          DÉFILEMENT (demande de l'éditeur : « je veux que au scroll
          le titre qui est écrit verticalement à gauche avec le trait
          de séparation vertical se cale à l'écran afin que les étapes
          listées à droite puissent scroller. Et c'est jusqu'à la fin
          d'arriver à la fin du scroll que la section toute entière
          va scroller pour continuer en dessous ») : le groupe
          titre + trait est STICKY — il reste fixé à l'écran pendant
          que la liste défile, et la section entière reprend son
          défilement une fois la dernière étape passée. Le trait suit
          la HAUTEUR DE L'ÉCRAN (il ne s'étend plus seulement à la
          hauteur de la liste).
          CIBLE DU BOUTON « Voir Comment Je Travaille » de la
          section ci-dessus : ancre interne #comment-je-travaille
          (scroll-mt-20 compense le header fixe). */}
      <section
        id="comment-je-travaille"
        aria-labelledby="methode-processus-titre"
        className="section-dark relative scroll-mt-20 py-20 sm:py-24 lg:py-32"
      >
        {/* Barre de séparation à extrémités fondues — comme toutes les
            barres de séparation du site. */}
        <div aria-hidden="true" className="separator-fade absolute inset-x-0 top-0" />
        <div className="container-site">
          <div className="lg:flex lg:items-start lg:justify-center lg:gap-12">
            {/* Titre vertical + trait (bureau) — STICKY : calés à
                l'écran pendant le défilement des étapes.
                Titre : du bas vers le haut, GRANDE taille, EN GRAS
                . Trait : fondu en
                haut et en bas, étendu sur la hauteur de l'écran. */}
            <div className="hidden shrink-0 self-start lg:sticky lg:top-32 lg:z-10 lg:flex lg:h-[calc(100svh-13rem)] lg:items-center lg:gap-12">
              {/* VOLET 81 (15/12/2026) — DEUX LIGNES VERTICALES IMPOSÉES
                  (demande de l'éditeur : « le titre est écrit de façon
                  verticale. Je veux, actuellement il est mis Comment Je
                  et Travaille est à la ligne. C'est pas bien. C'est
                  Comment qui sera sur la première ligne verticale et
                  je travaille sera sur la deuxième ligne verticale ») :
                  PLUS JAMAIS le retour à la ligne naturel « Comment
                  Je » / « Travaille » — « Comment » vit sur la
                  PREMIÈRE ligne verticale, « Je Travaille » sur la
                  DEUXIÈME, par DEUX blocs <span className="block">.
                  En writing-mode:vertical-rl tourné de 180° (lecture
                  de bas en haut), la PREMIÈRE ligne verticale est la
                  plus à GAUCHE — SOLUTION.titleLines (convention
                  HERO.h1Lines, title === titleLines.join(" ")), les
                  mêmes lignes que le titre horizontal de la section
                  « Comment Je Travaille » de l'accueil. */}
              <h2
                id="methode-processus-titre"
                className="font-display text-[clamp(2.25rem,3vw,3.25rem)] font-bold leading-tight tracking-[0.01em] text-white [writing-mode:vertical-rl] rotate-180"
              >
                {SOLUTION.titleLines.map((ligne) => (
                  <span key={ligne} className="block">
                    {ligne}
                  </span>
                ))}
              </h2>

              {/* Trait vertical de séparation — fondu en haut et en
                  bas, étendu sur la hauteur du groupe sticky (la
                  hauteur de l'écran, il accompagne le
                  titre pendant tout le défilement des étapes). */}
              <div
                aria-hidden="true"
                className="hidden w-px shrink-0 self-stretch bg-gradient-to-b from-transparent via-[#e4e4e4]/40 to-transparent lg:block"
              />
            </div>

            {/* Titre horizontal (mobile/tablette) + trait fondu */}
            <div className="lg:hidden">
              <h2 id="methode-processus-titre" className="text-section-title text-white">
                {t("Comment Je Travaille")}
              </h2>
              <div aria-hidden="true" className="separator-fade mt-6" />
            </div>

            {/* Les six étapes à accordéon « + »/« − » — mêmes cartes que
                la section « Comment Je Travaille » de l'accueil. Le
                même espace (gap-12, 48 px — un peu plus que les 40 px
                d'avant, demande de l'éditeur ) sépare le
                trait du titre et le trait de la liste. Largeur fixe
                sur bureau : avec justify-center, l'ensemble
                titre + trait + liste est centré dans la page. */}
            <ol className="mt-10 flex w-full flex-col gap-4 lg:mt-0 lg:w-[min(768px,62vw)]">
              {SOLUTION.steps.map((step, i) => {
                const isOpen = open === i;
                return (
                  <Reveal key={step.name} direction="left" delay={0.06 * i} as="li">
                    <div
                      className={`relative overflow-hidden rounded-2xl border bg-[#232323] transition-colors duration-300 ${
                        isOpen ? "border-[#e4e4e4]/35" : "border-[#e4e4e4]/12"
                      }`}
                    >
                      {/* Numérotation stylisée — angle supérieur gauche */}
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
                        aria-controls={`process-etape-panneau-${i}`}
                        id={`process-etape-bouton-${i}`}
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
                        id={`process-etape-panneau-${i}`}
                        role="region"
                        aria-labelledby={`process-etape-bouton-${i}`}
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
      </section>

      {/* ---------- 4. MES RÉALISATIONS (avant l'appel à l'action).
          VOLET 78 (14/12/2026) — LES PROJETS SONT PRÉSENTÉS
          EXACTEMENT COMME LA SECTION RÉALISATIONS DE L'ACCUEIL
          (demande de l'éditeur : « Et dans la session mes
          réalisations de la page méthode, je veux que le projet
          soit actuellement on défile et il s'agit d'une colonne. Je
          veux que ce soit plutôt présenté comment exactement la
          session mes réalisations de l'accueil. Voilà comment les
          projets sont en deux colonnes défilant. Voilà, je veux que
          ce soit exactement comme cela ») : l'ancienne colonne
          verticale de ProjectCard est REMPLACÉE par LE MÊME
          composant WorksSection que l'accueil — grille épinglée,
          titre + bouton à GAUCHE, les DEUX colonnes de projets à
          DROITE défilant en sens inverse, carrousel à glisser sur
          mobile — seuls les contenus de la colonne gauche restent
          propres à la page (eyebrow « MES RÉALISATIONS », titre
          « Sites web que j'ai créés. », bouton « Voir Plus De
          Projets ») ; les projets suivent useTousLesProjets
          (statiques + publiés depuis l'espace admin), comme
          l'accueil. ---------- */}
      <WorksSection
        eyebrow={t("MES RÉALISATIONS")}
        title={t("Sites web que j'ai créés.")}
        intro=""
        idSection="methode-realisations"
        boutons={
          /* VOLET 80 — le bouton « Voir Plus De Projets » passe de
            ghostDark (corps noir — invisible sur le NOUVEAU fond
            noir de la section) à DARK (corps blanc) : la section
            réalisations est noire comme sur l'accueil, la règle du
            VOLET 61 sur section sombre s'applique. */
          <CTAButton
            action={{ kind: "page", page: "realisations" }}
            variant="dark"
            size="lg"
          >
            {t("Voir Plus De Projets")}
          </CTAButton>
        }
      />

      {/* ---------- 5. Appel à l'action « Franchissons ensemble… »
          (APRÈS la section réalisations, demande de l'éditeur,
          ) ---------- */}
      <section aria-labelledby="process-cta-titre" className="section-deep relative overflow-hidden py-20 sm:py-24 lg:py-28">
        <div className="bg-grid-dark absolute inset-0" aria-hidden="true" />
        <div className="container-site relative text-center">
          <Reveal direction="up">
            <p className="text-eyebrow">{t("PARLONS DE VOTRE PROJET")}</p>
            <h2 id="process-cta-titre" className="text-section-title mx-auto mt-4 max-w-2xl text-white">
              {t("Franchissons ensemble la première étape.")}
            </h2>
          </Reveal>
          <Reveal direction="up" delay={0.12}>
            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <CTAButton action={{ kind: "calendly" }} variant="primary" size="lg" arrow="up-right">
                {CTA_LABELS.appel}
              </CTAButton>
              <CTAButton action={{ kind: "page", page: "devis" }} variant="ghostLight" size="lg">
                {CTA_LABELS.devis}
              </CTAButton>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
