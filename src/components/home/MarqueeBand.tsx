import React from "react";
/* i18n : mots-clés et aria-label traduits via t — la
   piste défilante devient bilingue (valeurs de key non visibles). */
import { useT } from "@/i18n";

/**
 * BANDE DÉFILANTE — placée
 * sur l'accueil entre la section « Projets Réalisés » (NOS
 * RÉALISATIONS) et la section qui suit (QUI SUIS-JE).
 * Défilement CONTINU de la droite vers la gauche (animation CSS
 * .marquee-track de globals.css) : les mots-clés du copywriting du
 * site — optimisés SEO — séparés par un GROS point de séparation.
 * La piste embarque deux copies identiques de la liste : la
 * boucle translateX(0 → -50 %) est parfaitement continue, sans
 * couture. La seconde copie est masquée aux lecteurs d'écran
 * (aria-hidden) pour ne pas doubler la lecture.
 * En `prefers-reduced-motion`, la règle globale du site fige le
 * défilement : les mots-clés restent statiques et lisibles.
 *
 * VOLET 64 — LA VARIANTE « CITRON » (demande de l'éditeur : la
 * bande au bas de « COMMENT JE TRAVAILLE » passe sur un fond VERT
 * CITRON PUR avec les mots-clés et les points de séparation en
 * NOIR, sur TOUS les appareils) : même bande, même défilement —
 * fond #BFFF00 (le citron pur des CTA du site), texte et points
 * noirs. La variante « noire » (fond #070707, texte blanc) reste
 * celle d'origine. */

/** Mots-clés du site (optimisés SEO) — reprennent exactement
 * le vocabulaire de l'offre : le titre du hero (« sites
 * web qui génèrent des ventes »), les avantages inclus
 * (« rédaction professionnelle incluse », « SEO »), les services
 * (site vitrine, page de vente, refonte) et les pages Méthode /
 * Référencement / Publicité. Vocabulaire volontairement SANS jargon
 * marketing : « Copywriting Inclus » → « Rédaction
 * Professionnelle Incluse », « Trafic Qualifié » → « Attirer Les
 * Bons Visiteurs », « Optimisation De Conversion » → « Transformer
 * Les Visiteurs En Clients ». */
const KEYWORDS: readonly string[] = [
  "Création De Sites Web",
  "Sites Web Qui Génèrent Des Ventes",
  "Rédaction Professionnelle Incluse",
  "Référencement SEO",
  "Attirer Les Bons Visiteurs",
  "Publicité Meta Ads",
  "Design Premium",
  /* mot-clé demandé par l'éditeur :
     « Web Design » rejoint la bande (identique en anglais et en
     français — aucune traduction nécessaire). */
  "Web Design",
  "Site Vitrine Professionnel",
  "Page De Vente",
  "Refonte De Site Web",
  "Transformer Les Visiteurs En Clients",
  "Présence Professionnelle En Ligne",
] as const;

export function MarqueeBand({ variante = "noire" }: { variante?: "noire" | "citron" } = {}) {
  const { t } = useT();
  /* VOLET 64 — la variante CITRON : fond vert citron pur, texte et
     points NOIRS (tous appareils) ; la variante d'origine reste
     noire, texte blanc. */
  const citron = variante === "citron";
  return (
    <section
      aria-label={t("Expertises de Stevens Akpovi — création de sites web, rédaction professionnelle, référencement SEO, publicité")}
      className={`relative overflow-hidden py-4 sm:py-5 ${
        citron ? "bg-[#BFFF00]" : "bg-[#070707]"
      }`}
    >
      {/* Liserés discrets en haut et en bas de la bande, comme les
          bords doux du site — aucune ligne dure. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${
          citron ? "via-[#1c1c1c]/20" : "via-[#e4e4e4]/15"
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent ${
          citron ? "via-[#1c1c1c]/20" : "via-[#e4e4e4]/15"
        }`}
      />

      <div className="marquee-track">
        {/* Deux copies identiques : la seconde (aria-hidden) boucle
            la première sans couture. */}
        {[0, 1].map((copy) => (
          <div
            key={copy}
            className="flex shrink-0 items-center"
            aria-hidden={copy === 1 ? "true" : undefined}
          >
            {KEYWORDS.map((keyword) => (
              <span key={`${copy}-${keyword}`} className="flex shrink-0 items-center">
                <span
                  className={`whitespace-nowrap px-5 font-display text-[13px] font-semibold uppercase tracking-[0.14em] sm:px-7 sm:text-base ${
                    citron ? "text-[#1c1c1c]" : "text-white"
                  }`}
                >
                  {t(keyword)}
                </span>
                {/* Gros point de séparation entre les mots-clés. */}
                <span
                  aria-hidden="true"
                  className={`text-xl leading-none sm:text-2xl ${
                    citron ? "text-[#1c1c1c]" : "text-[#e4e4e4]"
                  }`}
                >
                  •
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
