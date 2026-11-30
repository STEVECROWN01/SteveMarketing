/**
 * VOLET 38 (30/11/2026) — COMPOSANTS PARTAGÉS DES PAGES PILIERS SEO.
 *
 * Composants SERVEUR purs : aucun "use client", aucune hydration, aucun
 * framer-motion. Le HTML est prérendu au build et servi tel quel —
 * crawlers et visiteurs voient exactement la même chose, instantanément.
 * Le design reprend le système existant (classes de globals.css :
 * section-dark / section-deep / container-site / text-eyebrow /
 * text-section-title / btn-fill) pour une continuité visuelle parfaite
 * avec l'application.
 *
 * LIENS : les pages piliers vivent HORS du routeur par fragment ; tous
 * les liens vers l'application sont des chemins ABSOLUS depuis la
 * racine ("/#/demander-un-devis"…) : un clic recharge la page racine,
 * le script d'amorçage des liens profonds (layout.tsx) prend le relais
 * et l'application ouvre la page demandée — comportement identique à un
 * lien partagé, éprouvé depuis le volet 7.
 */

import React from "react";
import { ASSETS, PROJECTS, SITE } from "@/lib/site";
import { PILLIERS } from "@/lib/seo";

/* ------------------------------------------------------------------ */
/* CTA — même visuel que CTAButton (Marketing.tsx) en pur CSS          */
/* ------------------------------------------------------------------ */

/** Bouton d'action (variante « primary » du site : blanc, remplissage
 *  progressif au survol via .btn-fill de globals.css). */
export function LienCta({
  href,
  children,
  compact = false,
}: {
  href: string;
  children: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <a
      href={href}
      className={`group/btn btn-fill inline-flex items-center justify-center gap-2.5 rounded-full border border-[#e4e4e4] bg-white font-medium tracking-[0.01em] text-[#1c1c1c] transition-[transform,box-shadow,border-color] duration-300 focus-visible:outline-2 focus-visible:outline-offset-3 hover:-translate-y-0.5 hover:border-[#c9baac] [&::before]:bg-[#e4e4e4] ${
        compact
          ? "min-h-[44px] px-5 py-2.5 text-[13px] sm:min-h-[48px] sm:px-6 sm:py-3 sm:text-sm"
          : "min-h-[48px] px-6 py-3.5 text-sm sm:min-h-[52px] sm:px-7 sm:py-4 sm:text-[15px]"
      }`}
    >
      <span>{children}</span>
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* En-tête léger                                                       */
/* ------------------------------------------------------------------ */

/** Navigation commune aux deux piliers. `actif` surligne le pilier
 *  courant (aria-current="page"). Liens vers l'application en chemins
 *  absolus — voir l'en-tête du fichier. */
export function EntetePilier({ actif }: { actif: keyof typeof PILLIERS }) {
  const lienNav =
    "relative inline-block text-sm text-[#c8c8c8] transition-colors duration-300 after:absolute after:bottom-0 after:left-1/2 after:h-px after:w-0 after:bg-white after:transition-all after:duration-300 hover:text-white hover:after:left-0 hover:after:w-full focus-visible:outline-2 focus-visible:outline-offset-4";
  return (
    <header className="sticky top-0 z-30 border-b border-[#e4e4e4]/10 bg-[#070707]/95 backdrop-blur">
      <div className="container-site flex h-16 items-center justify-between gap-4">
        <a href="/" aria-label="Stevens Akpovi — retour à l'accueil" className="inline-flex shrink-0">
          <img
            src={ASSETS.logoLight}
            alt="Stevens Akpovi"
            width={150}
            height={120}
            className="h-9 w-auto sm:h-10"
          />
        </a>
        <nav aria-label="Navigation principale" className="hidden items-center gap-6 lg:flex">
          <a
            href={PILLIERS.conception}
            aria-current={actif === "conception" ? "page" : undefined}
            className={lienNav}
          >
            Conception de site web
          </a>
          <a
            href={PILLIERS.refonte}
            aria-current={actif === "refonte" ? "page" : undefined}
            className={lienNav}
          >
            Refonte de site web
          </a>
          <a href="/realisations" className={lienNav}>
            Réalisations
          </a>
          <a href="/a-propos" className={lienNav}>
            À propos
          </a>
        </nav>
        <LienCta href="/demander-un-devis" compact>
          Demander Un Devis
        </LienCta>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ — accordéon <details> natif, zéro JavaScript                   */
/* ------------------------------------------------------------------ */

export function SectionFaq({ questions }: { questions: { q: string; a: string }[] }) {
  return (
    <section aria-labelledby="titre-faq" className="section-dark py-16 sm:py-24">
      <div className="container-site">
        <p className="text-eyebrow">Questions fréquentes</p>
        <h2 id="titre-faq" className="text-section-title mt-4 max-w-3xl text-white">
          Les réponses aux questions que l'on me pose le plus souvent.
        </h2>
        <div className="mt-10 grid gap-3 lg:grid-cols-2 lg:gap-4">
          {questions.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] px-5 py-4 transition-colors open:border-[#e4e4e4]/30 sm:px-6"
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-base">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-xl leading-none text-[#c8c8c8] transition-transform duration-300 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="on-dark-muted mt-3 text-[14.5px] leading-relaxed sm:text-[15px]">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Réalisations — les quatre projets réels (lib/site.ts)              */
/* ------------------------------------------------------------------ */

/** Cartes projets avec les visuels LÉGERS du dépôt (variantes 640 px
 *  quand elles existent) — loading="lazy", dimensions fixes : zéro
 *  décalage de mise en page, aucune pondération du premier rendu. */
export function BlocRealisations() {
  return (
    <section aria-labelledby="titre-realisations" className="section-deep py-16 sm:py-24">
      <div className="container-site">
        <p className="text-eyebrow">Projets réalisés</p>
        <h2 id="titre-realisations" className="text-section-title mt-4 max-w-3xl text-white">
          Des réalisations concrètes, pensées avec intention.
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {PROJECTS.map((projet) => {
            /* desktopSmall n'existe que sur certains projets (types
             * de PROJECTS hétérogènes) — accès sûr par index. */
            const avecVariante = projet as { desktopSmall?: string };
            const visuel = avecVariante.desktopSmall ?? projet.desktop;
            return (
              <a
                key={projet.id}
                href={`/projet/${projet.id}`}
                className="group overflow-hidden rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] transition-colors duration-300 hover:border-[#e4e4e4]/35 focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={visuel}
                    alt={`${projet.name} — ${projet.category}`}
                    width={640}
                    height={400}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="px-5 py-4 sm:px-6">
                  <p className="text-eyebrow">{projet.category}</p>
                  <p className="font-display mt-2 text-lg font-semibold text-white">{projet.name}</p>
                  <p className="on-dark-muted mt-2 text-[14px] leading-relaxed">{projet.description}</p>
                </div>
              </a>
            );
          })}
        </div>
        <div className="mt-10">
          <LienCta href="/realisations">Voir Mes Réalisations</LienCta>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* CTA final                                                           */
/* ------------------------------------------------------------------ */

export function SectionCtaFinale() {
  return (
    <section aria-labelledby="titre-cta-final" className="section-deep py-16 sm:py-24">
      <div className="container-site text-center">
        <p className="text-eyebrow">Il est temps de donner une nouvelle dimension à votre activité</p>
        <h2 id="titre-cta-final" className="text-section-title mx-auto mt-5 max-w-4xl text-white">
          Votre activité mérite un site web qui travaille pour vous. Et cela peut commencer aujourd&apos;hui.
        </h2>
        <p className="on-dark-soft mx-auto mt-6 max-w-2xl text-body">
          Construisons une présence en ligne professionnelle qui donne à votre entreprise les moyens de
          mieux se présenter, de toucher de nouvelles personnes et de transformer davantage d&apos;intérêt
          en clients.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <LienCta href="/reserver-un-appel">Réserver Un Appel</LienCta>
          <LienCta href="/demander-un-devis">Demander Un Devis Personnalisé</LienCta>
        </div>
        <p className="on-dark-muted mt-5 text-sm">30 minutes · Gratuit · Sans engagement</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Pied de page léger                                                  */
/* ------------------------------------------------------------------ */

const PIED_LIEN =
  "relative inline-block text-[14.5px] leading-[24px] text-white after:absolute after:bottom-0 after:left-1/2 after:h-px after:w-0 after:bg-white after:transition-all after:duration-300 hover:after:left-0 hover:after:w-full focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-[15px]";

export function PiedPilier() {
  return (
    <footer className="section-deep border-t border-[#e4e4e4]/10">
      <div className="container-site pb-[10px] pt-12">
        <div className="grid gap-10 pb-10 lg:grid-cols-[minmax(0,375px)_minmax(0,1fr)] lg:gap-4">
          <div>
            <a href="/" aria-label="Stevens Akpovi — retour à l'accueil" className="inline-flex">
              <img
                src={ASSETS.logoLight}
                alt="Stevens Akpovi"
                width={240}
                height={192}
                loading="lazy"
                className="h-12 w-auto lg:h-[72px]"
              />
            </a>
            <p className="on-dark-muted mt-5 max-w-[294px] text-sm leading-relaxed">
              Votre activité mérite un site web qui travaille pour vous.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-6 sm:gap-10 lg:gap-20">
            <nav aria-label="Services — pied de page">
              <p className="font-display text-[20px] font-semibold text-white sm:text-[32px]">Services</p>
              <ul className="mt-[25px]">
                <li className="mb-[5px]">
                  <a href={PILLIERS.conception} className={PIED_LIEN}>
                    Conception de site web
                  </a>
                </li>
                <li className="mb-[5px]">
                  <a href={PILLIERS.refonte} className={PIED_LIEN}>
                    Refonte de site web
                  </a>
                </li>
                <li className="mb-[5px]">
                  <a href="/referencement-seo" className={PIED_LIEN}>
                    Référencement SEO
                  </a>
                </li>
                <li className="mb-[5px]">
                  <a href="/publicite-meta-ads" className={PIED_LIEN}>
                    Publicité Meta Ads
                  </a>
                </li>
              </ul>
            </nav>
            <nav aria-label="Contact — pied de page">
              <p className="font-display text-[20px] font-semibold text-white sm:text-[32px]">Contact</p>
              <ul className="mt-[25px]">
                <li className="mb-[5px]">
                  <a href={`mailto:${SITE.email}`} className={PIED_LIEN}>
                    Email
                  </a>
                </li>
                <li className="mb-[5px]">
                  <a
                    href={SITE.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={PIED_LIEN}
                  >
                    WhatsApp
                  </a>
                </li>
                <li className="mb-[5px]">
                  <a
                    href={SITE.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={PIED_LIEN}
                  >
                    LinkedIn
                  </a>
                </li>
                <li className="mb-[5px]">
                  <a href="/reserver-un-appel" className={PIED_LIEN}>
                    Réserver Un Appel
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>
        <div aria-hidden="true" className="separator-fade separator-fade-half" />
        <div className="flex items-center justify-between gap-3 py-[15px] text-[13px] sm:text-[18px]">
          <p className="whitespace-nowrap text-[#f5f5f5]">© Stevens Akpovi - {new Date().getFullYear()}</p>
          <a href="/mentions-legales" className={PIED_LIEN}>
            Mentions légales
          </a>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Petit script utilitaire : levée immédiate du voile d'amorçage      */
/* ------------------------------------------------------------------ */

/** Cas marginal : un visiteur partage « /conception-site-web#/devis »
 *  — le script d'amorçage du layout (conçu pour l'application à
 *  fragment) poserait son voile data-boot="deep" pour 6 s sur une
 *  page qui ne montera JAMAIS NettoyageAmorcage (les piliers ne
 *  rendent pas le routeur applicatif). Ce script inline s'exécute au
 *  parse, immédiatement après celui du layout, et retire l'attribut :
 *  la page statique reste pleinement visible. */
export function LeveeAmorcagePilier() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `document.documentElement.removeAttribute("data-boot")`,
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Bloc de texte générique (eyebrow + titre + intro)                  */
/* ------------------------------------------------------------------ */

export function EnteteSection({
  eyebrow,
  titre,
  intro,
  id,
}: {
  eyebrow: string;
  titre: React.ReactNode;
  intro?: React.ReactNode;
  id: string;
}) {
  return (
    <>
      <p className="text-eyebrow">{eyebrow}</p>
      <h2 id={id} className="text-section-title mt-4 max-w-3xl text-white">
        {titre}
      </h2>
      {intro ? <div className="on-dark-soft mt-6 max-w-3xl text-body">{intro}</div> : null}
    </>
  );
}
