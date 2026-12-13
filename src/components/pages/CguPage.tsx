"use client";

import React from "react";
import { PageHero } from "@/components/marketing/Marketing";
import { Reveal } from "@/components/motion/Reveal";
/* i18n : textes inline via t/tf — le même mécanisme que les pages
   Mentions légales et Politique de confidentialité. */
import { useT } from "@/i18n";

/**
 * PAGE CONDITIONS GÉNÉRALES (VOLET 75 — point 6 de la checklist de
 * mise en ligne de l'éditeur : une page CGU dédiée, distincte des
 * mentions légales qui identifient l'éditeur et l'hébergeur).
 *
 * Le contenu reflète les conditions RÉELLES de travail du site :
 * propositions commerciales et factures d'acompte générées par le
 * back-office (acompte 1/2 au démarrage, acompte 2/2 à la
 * livraison), collaboration à distance, réservation d'appel via
 * Calendly, avis clients après validation. Design identique à la
 * Politique de confidentialité (PageHero + sections).
 */
export function CguPage() {
  const { t } = useT();

  /* Puce « <strong>Libellé :</strong> suite » — le libellé gras est
     tout ce qui précède le PREMIER « : ». */
  const puce = (cle: string): [string, string] => {
    const phrase = t(cle);
    const i = phrase.indexOf(":");
    return i === -1 ? [phrase, ""] : [phrase.slice(0, i + 1), phrase.slice(i + 1)];
  };

  const sections: { title: string; body: React.ReactNode }[] = [
    {
      title: t("Objet et acceptation"),
      body: (
        <p>
          {t(
            "Les présentes conditions générales régissent les prestations de création et de refonte de sites web, de référencement SEO, de publicité Meta Ads et de services associés, fournies par Stevens Akpovi, concepteur de sites web professionnels indépendant, aux clients qui acceptent une proposition commerciale ou règent un acompte. Toute commande vaut acceptation pleine et entière de ces conditions.",
          )}
        </p>
      ),
    },
    {
      title: t("Devis et commande"),
      body: (
        <>
          <p>
            {t(
              "Chaque projet démarre par une proposition commerciale détaillée : périmètre, livrables, délais et prix. Ce document, transmis depuis le site, fait foi. La commande devient ferme à réception du premier acompte.",
            )}
          </p>
          <ul>
            <li>
              <strong>{puce("Acompte 1/2 : 50 % au démarrage du projet, réglé sur la facture d'acompte 1/2.")[0]}</strong>
              {puce("Acompte 1/2 : 50 % au démarrage du projet, réglé sur la facture d'acompte 1/2.")[1]}
            </li>
            <li>
              <strong>{puce("Acompte 2/2 : 50 % à la livraison, réglé sur la facture d'acompte 2/2 avant la mise en ligne définitive ou la remise des fichiers.")[0]}</strong>
              {puce("Acompte 2/2 : 50 % à la livraison, réglé sur la facture d'acompte 2/2 avant la mise en ligne définitive ou la remise des fichiers.")[1]}
            </li>
          </ul>
        </>
      ),
    },
    {
      title: t("Réalisation, délais et retours client"),
      body: (
        <>
          <p>
            {t(
              "Les délais annoncés dans la proposition courent à compter de la réception de l'acompte 1/2 ET des contenus nécessaires (textes, images, accès). Les demandes hors périmètre font l'objet d'un devis complémentaire.",
            )}
          </p>
          <p>
            {t(
              "Chaque étape livrée est validée par le client ; sans retour sous 7 jours, l'étape est réputée acceptée. Deux séries de retours par étape sont incluses dans le périmètre ; les suivantes sont facturées.",
            )}
          </p>
        </>
      ),
    },
    {
      title: t("Obligations du client"),
      body: (
        <ul>
          <li>
            <strong>{puce("Fournir les contenus et accès : textes, visuels, logos, accès aux outils nécessaires, dans les délais convenus.")[0]}</strong>
            {puce("Fournir les contenus et accès : textes, visuels, logos, accès aux outils nécessaires, dans les délais convenus.")[1]}
          </li>
          <li>
            <strong>{puce("Garantir ses droits : le client atteste détenir les droits d'utilisation des contenus et marques qu'il fournit.")[0]}</strong>
            {puce("Garantir ses droits : le client atteste détenir les droits d'utilisation des contenus et marques qu'il fournit.")[1]}
          </li>
          <li>
            <strong>{puce("Régler aux échéances : un retard de paiement suspend l'exécution de la prestation.")[0]}</strong>
            {puce("Régler aux échéances : un retard de paiement suspend l'exécution de la prestation.")[1]}
          </li>
        </ul>
      ),
    },
    {
      title: t("Propriété intellectuelle"),
      body: (
        <p>
          {t(
            "Les maquettes, codes et contenus créés pour le projet restent la propriété de Stevens Akpovi jusqu'au paiement intégral du prix ; ce paiement opère le transfert au client des droits d'exploitation du livrable final. Les éléments tiers (polices, images sous licence, outils) restent soumis à leurs propres licences. Les méthodes, savoir-faire et gabarits internes restent la propriété de Stevens Akpovi.",
          )}
        </p>
      ),
    },
    {
      title: t("Maintenance et support"),
      body: (
        <p>
          {t(
            "Le périmètre livré est garanti fonctionnel 30 jours après la mise en ligne (correction des défauts signalés). Au-delà, toute intervention (modifications, mises à jour, assistance) fait l'objet d'un devis ou d'un accord de maintenance séparé.",
          )}
        </p>
      ),
    },
    {
      title: t("Responsabilité et force majeure"),
      body: (
        <p>
          {t(
            "Stevens Akpovi s'engage à fournir ses services avec soin, conformément aux règles de l'art. La responsabilité ne peut être engagée pour les dommages indirects (perte de revenus, de données, d'image) ni pour les faits imputables au client, à ses prestataires ou à des tiers (hébergeurs, plateformes). Les événements de force majeure suspendent les obligations réciproques.",
          )}
        </p>
      ),
    },
    {
      title: t("Réversibilité"),
      body: (
        <p>
          {/* VOLET 76 — LA SECONDE PHRASE EST SUPPRIMÉE À LA DEMANDE
              DE L'ÉDITEUR : « Le client peut demander, à tout moment
              et après paiement intégral, la remise des livrables
              finaux et des éléments nécessaires à la reprise du
              site. Les documents commerciaux (propositions,
              factures, reçus) restent accessibles et
              téléchargeables depuis le back-office du site. » → le
              texte s'arrête à « … reprise du site. » — ET pour la
              même raison (plus jamais le mot back-office devant un
              visiteur), la phrase ne reviendra nulle part. */}
          {t(
            "Le client peut demander, à tout moment et après paiement intégral, la remise des livrables finaux et des éléments nécessaires à la reprise du site.",
          )}
        </p>
      ),
    },
    {
      title: t("Données personnelles"),
      body: (
        <p>
          {t(
            "Les données échangées dans le cadre de la relation commerciale sont traitées selon la politique de confidentialité du site, consultable depuis le pied de page.",
          )}
        </p>
      ),
    },
    {
      title: t("Droit applicable"),
      body: (
        <p>
          {t(
            "Les présentes conditions sont soumises au droit béninois, Stevens Akpovi exerçant au Bénin avec une clientèle internationale, dans le cadre d'une collaboration à distance. En cas de litige, les parties recherchent d'abord une solution amiable.",
          )}
        </p>
      ),
    },
    {
      title: t("Modification des conditions"),
      body: (
        <p>
          {t(
            "Les conditions applicables à une commande sont celles acceptées au moment de la commande. Les mises à jour ultérieures s'appliquent aux nouvelles commandes uniquement.",
          )}
        </p>
      ),
    },
  ];

  return (
    <>
      <PageHero
        eyebrow={t("CONDITIONS DE PRESTATION")}
        title={t("Conditions Générales")}
        intro={t(
          "Devis, acomptes, livraison, propriété des travaux et responsabilités — le cadre de notre collaboration, en toute transparence.",
        )}
      />
      <section aria-labelledby="cgu-contenu" className="section-light py-16 sm:py-20 lg:py-24">
        <div className="container-site">
          <div className="mx-auto max-w-3xl">
            <p className="text-xs tracking-widest text-[#525252] uppercase">
              {t("Dernière mise à jour : décembre 2026")}
            </p>
            {sections.map((section, i) => (
              <Reveal key={section.title} direction="up" delay={i * 0.04} as="article">
                <div className="mt-10 scroll-mt-28">
                  <h2 className="font-display text-xl font-semibold text-[#1c1c1c] sm:text-2xl">
                    {section.title}
                  </h2>
                  <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-[#555555] [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-[#1c1c1c]">
                    {section.body}
                  </div>
                </div>
              </Reveal>
            ))}
            {/* Le lien vers la POLITIQUE DE CONFIDENTIALITÉ — le
                traitement des données y est détaillé (RGPD). */}
            <Reveal direction="up" delay={0.1} as="article">
              <p className="mt-12 rounded-2xl border border-[#e4e4e4] bg-white px-6 py-5 text-[15px] leading-relaxed text-[#555555]">
                {t("Pour le traitement de vos données personnelles, consultez la page")}{" "}
                <a className="font-medium text-[#1c1c1c] underline underline-offset-4" href="/politique-de-confidentialite">
                  {t("Politique de confidentialité")}
                </a>
                .
              </p>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
