"use client";

import React from "react";
import { useRouter } from "@/components/router-context";
import { ASSETS, SITE } from "@/lib/site";
import { Reveal } from "@/components/motion/Reveal";
import { Star } from "lucide-react";
import {
  EmailBrandIcon,
  LinkedInBrandIcon,
  WhatsAppBrandIcon,
} from "@/components/media/BrandIcons";
/* i18n : textes en dur via t/tf ; les libellés des
   colonnes de liens (constantes module-level) sont enveloppés AU
   RENDU pour rester réactifs à la langue. */
import { useT } from "@/i18n";
/* La note et le LIEN D'AVIS GOOGLE du hero et du pied de page : si
 * GOOGLE_AVIS_URL est configuré, le bouton du footer y mène
 * directement (demande de l'éditeur : « quand le lien sera
 * disponible, on va remplacer ça dans le bouton du footer ») —
 * sinon il ouvre la page « Laisser un avis » du site. */
import { useResumeAvis } from "@/lib/avis/client";

/** Liens de la colonne « Services ». « Conception de site web » et
 * « Refonte de site web » sont présentées par la section « services »
 * de l'ACCUEIL (ancrage /#services) ; « Référencement SEO » et
 * « Publicité Meta Ads » ont leur page dédiée. L'ancre exacte * mot-clé enlace la section qui le présente, depuis toutes les
 * pages du site. */
type LienService = { label: string; page: string; section?: string } | { label: string; href: string };
const FOOTER_SERVICES: LienService[] = [
  { label: "Conception de site web", page: "accueil", section: "services" },
  { label: "Refonte de site web", page: "accueil", section: "services" },
  { label: "Référencement SEO", page: "referencement" },
  { label: "Publicité Meta Ads", page: "publicite" },
];

/** Liens de la colonne « Professionnel » (demande de l'éditeur,
* : le nom de colonne ne doit plus évoquer une
 * entreprise — Stevens Akpovi est un professionnel indépendant
 * freelance, concepteur et vendeur de sites web. « Portfolio »
 * (conservé, comme la référence), « Contact » et « À propos ». */
const FOOTER_PROFESSIONAL = [
  { label: "Portfolio", page: "realisations" },
  { label: "Contact", page: "contact" },
  { label: "À propos", page: "aPropos" },
  /* la page où les clients déposent leur témoignage (note +
   * commentaire — publié depuis le back-office). */
  { label: "Laisser un avis", page: "avis" },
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
  avis: "/laisser-un-avis",
  legal: "/mentions-legales",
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
  const { resume } = useResumeAvis();
  /* Le bouton « avis » du pied de page : vers la fiche Google quand
   * le lien est configuré, sinon vers la page « Laisser un avis ». */
  const lienAvis = resume.lienGoogle ?? null;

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

              {/* ---------- L'invitation à laisser un avis ----------
                  (demande de l'éditeur : sous la phrase ci-dessus, une
                  toute petite ligne de séparation avec NOTRE effet de
                  fondu — la même que les séparateurs du site, fondu à
                  gauche et à droite — puis une courte phrase suivie
                  d'un petit bouton : le client qui a déjà travaillé
                  avec Stevens est invité à laisser un avis sur la page
                  dédiée ; dès que le lien d'avis Google sera configuré
                  (GOOGLE_AVIS_URL), le bouton y mènera directement. */}
              <div
                aria-hidden="true"
                className="mt-4 h-px w-[130px] bg-gradient-to-r from-transparent via-white/40 to-transparent"
              />
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="text-[13px] leading-relaxed text-[#c8c8c8]">
                  {t("Vous avez déjà travaillé avec moi ?")}
                </p>
                {lienAvis ? (
                  <a
                    href={lienAvis}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#e4e4e4]/30 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#e4e4e4] hover:bg-[#e4e4e4] hover:text-[#1c1c1c]"
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("Laisser un avis Google")}
                  </a>
                ) : (
                  <a
                    href={FOOTER_LINK_PAGES.avis}
                    onClick={(e) => go(e, "avis")}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#e4e4e4]/30 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#e4e4e4] hover:bg-[#e4e4e4] hover:text-[#1c1c1c]"
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("Laisser un avis")}
                  </a>
                )}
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
                      <a
                        href={FOOTER_LINK_PAGES[item.page]}
                        onClick={(e) => go(e, item.page)}
                        className={FOOTER_LINK_CLASS}
                      >
                        {t(item.label)}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
        </Reveal>

        {/* ---------- Barre de séparation avant le copyright ----------
            La même que celle des sections du site : demi-largeur,
            centrée, fade-in à gauche et fade-out à droite. */}
        <div aria-hidden="true" className="separator-fade separator-fade-half" />

        {/* ---------- Barre copyright (comme la référence) ----------
            « © Stevens Akpovi - {année} » à gauche, « Mentions
            légales » à droite — TOUJOURS sur la même ligne
            horizontale, quelle que soit la taille d'écran : le premier totalement à
            gauche, le second totalement à droite ; sur mobile, la
            taille de police est réduite (13 px) pour que les deux
            restent alignés sans retour à la ligne. */}
        <div className="flex items-center justify-between gap-3 py-[15px] text-[13px] sm:text-[18px]">
          <p className="whitespace-nowrap text-[#f5f5f5]">{tf("© Stevens Akpovi - {annee}", { annee: new Date().getFullYear() })}</p>
          <a
            href={FOOTER_LINK_PAGES.legal}
            onClick={(e) => go(e, "legal")}
            className="relative inline-block w-fit whitespace-nowrap text-white after:absolute after:bottom-0 after:left-1/2 after:h-px after:w-0 after:bg-white after:transition-all after:duration-300 hover:after:left-0 hover:after:w-full focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {t("Mentions légales")}
          </a>
        </div>
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" aria-hidden="true" />
    </footer>
  );
}
