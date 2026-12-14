"use client";

import React from "react";
import { useRouter } from "@/components/router-context";
import { ASSETS, SITE } from "@/lib/site";
import { Reveal } from "@/components/motion/Reveal";
import {
  EmailBrandIcon,
  LinkedInBrandIcon,
  WhatsAppBrandIcon,
} from "@/components/media/BrandIcons";
/* LE BLOC D'AVIS DU FOOTER (volet 59, demande de l'éditeur : « dans
 * le footer au niveau de la première colonne en dessous du texte
 * “Votre activité mérite un site web qui travaille pour vous”… je
 * veux que tu mettes le bloc d'avis clients qui est en haut du
 * titre de la section Hero ») — le MÊME composant PARTAGÉ, dont
 * le GROUPE DE PHOTOS DE PROFIL est CLIQUABLE et mène à la section
 * témoignages. */
import { PreuveSocialeAvis } from "@/components/marketing/PreuveSociale";
/* i18n : textes en dur via t/tf ; les libellés des
   colonnes de liens (constantes module-level) sont enveloppés AU
   RENDU pour rester réactifs à la langue. */
import { useT } from "@/i18n";

/** Liens de la colonne « Services ». « Conception de site web » et
 * « Refonte de site web » sont présentées par la section « services »
 * de l'ACCUEIL (ancrage /#services) ; « Référencement SEO » et
 * « Publicité Meta Ads » ont leur page dédiée. L'ancre exacte * mot-clé enlace la section qui le présente, depuis toutes les
 * pages du site. */
type LienService = { label: string; page: string; section?: string } | { label: string; href: string };
const FOOTER_SERVICES: LienService[] = [
  /* VOLET 78 — la section « services » de l'accueil n'existe plus
   * (remplacée par les témoignages) : les deux liens mènent à la
   * page MÉTHODE, qui présente l'offre (les trois services :
   * Site Web Professionnel, Référencement SEO, Publicité Meta) —
   * plus d'ancre morte. */
  { label: "Conception de site web", page: "processus" },
  { label: "Refonte de site web", page: "processus" },
  { label: "Référencement SEO", page: "referencement" },
  { label: "Publicité Meta Ads", page: "publicite" },
];

/** Liens de la colonne « Professionnel » (demande de l'éditeur,
* : le nom de colonne ne doit plus évoquer une
 * entreprise — Stevens Akpovi est un professionnel indépendant
 * freelance, concepteur et vendeur de sites web. « Portfolio »
 * (conservé, comme la référence), « Contact » et « À propos ».
 * VOLET 64 — « Mentions légales » rejoint la colonne (demande de
 * l'éditeur) : le lien du BAS DU PIED devient la « Politique de
 * confidentialité », les mentions légales restent accessibles
 * depuis cette colonne.
 * VOLET 78 (14/12/2026) — « Conditions Générales » et « Cookies »
 * QUITTENT la colonne « Professionnel » (demande de l'éditeur :
 * « dans la colonne professionnelle footer je veux que tu
 * déplaces les liens liés conditions générales et cookies qui
 * sont là. Déplace-les et amène-les dans la colonne autres liens
 * du panel plein écran du menu hamburger ») : les DEUX liens
 * vivent désormais dans la colonne « Autres Liens » du menu plein
 * écran du hamburger (Header.tsx). */
const FOOTER_PROFESSIONAL = [
  { label: "Portfolio", page: "realisations" },
  { label: "Contact", page: "contact" },
  { label: "À propos", page: "aPropos" },
  { label: "Mentions légales", page: "legal" },
] as const;

/** Liens internes du pied de page — clés du routeur applicatif.
 * chemins RÉELS (l'accueil vit à la racine). */
const FOOTER_LINK_PAGES: Record<string, string> = {
  accueil: "/",
  processus: "/methode",
  referencement: "/referencement-seo",
  publicite: "/publicite-meta-ads",
  realisations: "/realisations",
  contact: "/contact",
  aPropos: "/a-propos",
  legal: "/mentions-legales",
  /* VOLET 64 — la page politique de confidentialité (RGPD). */
  confidentialite: "/politique-de-confidentialite",
  /* VOLET 75 — la page conditions générales (CGU). */
  cgu: "/conditions-generales",
};

/** Classe commune des liens des colonnes : AUCUN changement de
 * couleur au survol — un soulignement qui s'étend depuis le centre,
 * exactement comme les menus du header. Taille responsive : les deux
 * colonnes étant côte à côte sur TOUTES les tailles d'écran, les
 * liens sont légèrement plus compacts sur téléphone. */
const FOOTER_LINK_CLASS =
  "relative inline-block text-[15px] leading-[24px] text-white after:absolute after:bottom-0 after:left-1/2 after:h-px after:w-0 after:bg-white after:transition-all after:duration-300 hover:after:left-0 hover:after:w-full focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-[18px] sm:leading-[26px]";

/**
 * PIED DE PAGE — présentation calquée sur le footer de
 * sheragency.com :
 * 1. logo (même taille que celui du header) avec, à sa droite,
 * trois pastilles blanches circulaires — VRAIES icônes des
 * réseaux (glyphes officiels monochromes « en blanc-noir ») :
 * email, LinkedIn et WhatsApp, réduites à la demande de
 * l'éditeur ;
 * 2. à la place de leurs deux logos de reconnaissance sous le
 * logo, notre mention : « Conception de Sites Web
 * Professionnel qui Vendent. » ;
 * 3. colonne « Services » : Conception de Sites Web,
 * Référencement SEO, Publicité Meta Ads — chacun vers sa page ;
 * 4. colonne « Professionnel » : « Portfolio », « Contact » et
 * « À propos » ;
 * 5. barre de séparation à extrémités fondues (la même que celle
 * des sections du site) avant la barre de copyright ;
 * 6. copyright : « © Stevens Akpovi - {année} » à gauche et
 * « Mentions légales » à droite.
 * Le fondu statique au sommet du pied de page (comme le bas * hero) est conservé.
 */
export function Footer() {
  const router = useRouter();
  const { t, tf } = useT();

  const go = (e: React.MouseEvent, key: string, section?: string) => {
    e.preventDefault();
    router.navigate(key as never, section ?? null);
  };

  return (
    <footer className="section-deep relative mt-auto overflow-hidden">
      {/* Fondu au sommet du pied de page (comme le fondu bas du hero) : un voile blanc doux né sur
          la limite avec la section précédente, qui s'estompe vers le
          bas — aucune ligne dure ni animation. Pur décor, rogné par
          overflow-hidden. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#ffffff]/[0.08] to-transparent sm:h-14"
      />

      <div className="container-site relative pb-[10px] pt-12 sm:pt-[50px]">
        <Reveal direction="up" amount={0.15}>
          {/* Grille principale — comme la référence : colonne de
              marque à gauche, colonnes de menus à droite. */}
          <div className="grid gap-12 pb-10 lg:grid-cols-[minmax(0,375px)_minmax(0,1fr)] lg:gap-4">
            {/* ---------- Colonne de marque ---------- */}
            <div>
              <div className="flex items-center gap-4">
                {/* Logo officiel (version blanche, fond sombre) —
                    légèrement AGRANDI sur tablette et mobile à la
                    demande de l'éditeur : il reste
                    nettement plus grand que les pastilles réseaux à
                    sa droite. */}
                <a
                  href={FOOTER_LINK_PAGES.accueil}
                  onClick={(e) => go(e, "accueil")}
                  aria-label={t("Stevens Akpovi — retour à l'accueil")}
                  className="inline-flex shrink-0"
                >
                  <img
                    src={ASSETS.logoLight}
                    alt={t("Stevens Akpovi")}
                    width={240}
                    height={192}
                    loading="lazy"
                    className="h-12 w-auto sm:h-14 lg:h-[72px]"
                  />
                </a>

                {/* Trois pastilles de contact — VRAIES icônes des
                    réseaux (glyphes officiels en monochrome), à la
                    taille RESPONSIVE :
                    32 px sur téléphone, 36 px à partir de sm — toujours
                    plus PETITES que le logo à leur gauche (c'est
                    l'inverse qui était reproché). Au survol, la pastille
                    prend la couleur OFFICIELLE du réseau et le glyphe
                    passe en blanc : LinkedIn #0A66C2,
                    WhatsApp #25D366 ; l'email n'ayant pas de couleur
                    officielle, il prend le noir #1c1c1c du site. */}
                <div className="flex items-center gap-2.5 pb-2.5">
                  <a
                    href={`mailto:${SITE.email}`}
                    aria-label={tf("Écrire un email à Stevens Akpovi — {email}", { email: SITE.email })}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1c1c1c] transition-colors duration-300 hover:bg-[#1c1c1c] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 sm:h-9 sm:w-9"
                  >
                    <EmailBrandIcon className="h-[13px] w-[13px] sm:h-[15px] sm:w-[15px]" />
                  </a>
                  <a
                    href={SITE.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("LinkedIn — Stevens Akpovi")}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1c1c1c] transition-colors duration-300 hover:bg-[#0A66C2] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 sm:h-9 sm:w-9"
                  >
                    <LinkedInBrandIcon className="h-[13px] w-[13px] sm:h-[15px] sm:w-[15px]" />
                  </a>
                  <a
                    href={SITE.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("WhatsApp — Stevens Akpovi")}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1c1c1c] transition-colors duration-300 hover:bg-[#25D366] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 sm:h-9 sm:w-9"
                  >
                    <WhatsAppBrandIcon className="h-[13px] w-[13px] sm:h-[15px] sm:w-[15px]" />
                  </a>
                </div>
              </div>

              {/* Mention sous le logo — graisse NORMALE (l'éditeur
                  l'avait demandée en gras le puis s'est
                  ravisé dans la foulée : gras retiré), à la place des
                  deux logos de reconnaissance de la référence. */}
              <p className="mt-5 max-w-[294px] text-sm leading-relaxed text-[#c8c8c8]">
                {t("Votre activité mérite un site web qui travaille pour vous.")}
              </p>

              {/* LE BLOC D'AVIS CLIENTS (volet 59) — le MÊME bloc que
                  celui du hero (photos empilées, étoiles, note et
                  nombre de clients satisfaits), SOUS la mention. Le
                  GROUPE DE PHOTOS DE PROFIL est CLIQUABLE : il mène à
                  la section témoignages (sur l'accueil : défilement
                  doux ; depuis une autre page : navigation puis
                  défilement) — le bloc des étoiles ne l'est pas
                  (demande de l'éditeur : « je parle bien précisément
                  sur les photos de profil »). */}
              <div className="mt-4">
                <PreuveSocialeAvis onClicPhotos={() => router.navigate("accueil", "temoignages")} />
              </div>
            </div>

            {/* ---------- Colonnes de menus ---------- */}
            {/* Les deux colonnes « Services » et « Professionnel » sont
                alignées horizontalement — côte à côte, titres sur la
                même ligne — sur TOUTES les tailles d'écran ; sur téléphone, titres et liens
                sont légèrement plus compacts pour tenir. */}
            <div className="grid grid-cols-2 gap-6 sm:gap-10 lg:gap-20">
              <nav aria-label={t("Services — pied de page")}>
                <p className="font-display text-[20px] font-semibold text-white sm:text-[32px]">
                  {t("Services")}
                </p>
                <ul className="mt-[25px]">
                  {FOOTER_SERVICES.map((item) => (
                    <li key={item.label} className="mb-[5px]">
                      {"href" in item ? (
                        <a href={item.href} className={FOOTER_LINK_CLASS}>
                          {t(item.label)}
                        </a>
                      ) : (
                        <a
                          href={item.section ? `/#${item.section}` : FOOTER_LINK_PAGES[item.page]}
                          onClick={(e) => go(e, item.page, item.section)}
                          className={FOOTER_LINK_CLASS}
                        >
                          {t(item.label)}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>

              <nav aria-label={t("Professionnel — pied de page")}>
                <p className="font-display text-[20px] font-semibold text-white sm:text-[32px]">
                  {t("Professionnel")}
                </p>
                <ul className="mt-[25px]">
                  {FOOTER_PROFESSIONAL.map((item) => (
                    <li key={item.label} className="mb-[5px]">
                      {"consentement" in item ? (
                        /* « Cookies » : rouvre le bandeau de
                            consentement (VOLET 75) — pas une page :
                            un bouton qui redonne le choix. */
                        <button
                          type="button"
                          onClick={() =>
                            window.dispatchEvent(new Event("rouvrir-consentement"))
                          }
                          className={`${FOOTER_LINK_CLASS} cursor-pointer text-left`}
                        >
                          {t(item.label)}
                        </button>
                      ) : (
                        <a
                          href={FOOTER_LINK_PAGES[item.page]}
                          onClick={(e) => go(e, item.page)}
                          className={FOOTER_LINK_CLASS}
                        >
                          {t(item.label)}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
        </Reveal>

        {/* ---------- L'INVITATION À LAISSER UN AVIS ----------
            Séparateur fondu, puis « Vous avez déjà travaillé avec
            moi ? » et le bouton « Laisser un avis » (demande de
            l'éditeur — la page vit à /laisser-un-avis).
            VOLET 71 — LE SURVOL DU BOUTON COMME LES AUTRES CTA DU
            SITE (même demande que le bouton de la section
            témoignages) : le remplissage #e4e4e4 ENTRE DU BAS et
            COUVRE le bouton (.btn-fill de globals.css — même
            mécanisme que la variante « dark » de CTAButton), bordure
            → beige #c9baac, élévation d'un demi-pixel — plus aucun
            simple swap de fond. */}
        <div aria-hidden="true" className="separator-fade separator-fade-half" />
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-[#c8c8c8] sm:text-base">{t("Vous avez déjà travaillé avec moi ?")}</p>
          <a
            href="/laisser-un-avis"
            className="btn-fill inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#e4e4e4] bg-white px-7 py-2.5 text-sm font-medium text-[#1c1c1c] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-[#c9baac] focus-visible:outline-2 focus-visible:outline-offset-3 [&::before]:bg-[#e4e4e4]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="#FACC15" stroke="#FACC15" strokeWidth="1.6" aria-hidden="true">
              <path d="M12 2l2.9 6.26 6.6.56-5 4.36 1.5 6.45L12 16.9l-6 3.73 1.5-6.45-5-4.36 6.6-.56L12 2z" />
            </svg>
            {t("Laisser un avis")}
          </a>
        </div>

        {/* ---------- Barre copyright (comme la référence) ----------
            « © Stevens Akpovi - {année} » à gauche, et à droite —
            VOLET 64 (demande de l'éditeur) — le lien « Politique de
            confidentialité » (les mentions légales ont rejoint la
            colonne « Professionnel ») ; TOUJOURS sur la même ligne
            horizontale, quelle que soit la taille d'écran : le
            premier totalement à gauche, le second totalement à
            droite ; sur mobile, la taille de police est réduite
            (13 px) pour que les deux restent alignés sans retour à
            la ligne. */}
        <div className="flex items-center justify-between gap-3 py-[15px] text-[13px] sm:text-[18px]">
          <p className="whitespace-nowrap text-[#f5f5f5]">{tf("© Stevens Akpovi - {annee}", { annee: new Date().getFullYear() })}</p>
          <a
            href={FOOTER_LINK_PAGES.confidentialite}
            onClick={(e) => go(e, "confidentialite")}
            className="relative inline-block w-fit whitespace-nowrap text-white after:absolute after:bottom-0 after:left-1/2 after:h-px after:w-0 after:bg-white after:transition-all after:duration-300 hover:after:left-0 hover:after:w-full focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {t("Politique de confidentialité")}
          </a>
        </div>
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" aria-hidden="true" />
    </footer>
  );
}
