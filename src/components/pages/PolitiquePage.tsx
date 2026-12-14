"use client";

import React from "react";
import { PageHero } from "@/components/marketing/Marketing";
import { Reveal } from "@/components/motion/Reveal";
/* i18n : textes inline via t/tf, SITE via useSite — le même
   mécanisme que la page Mentions légales (phrases RECONSTITUÉES
   autour des valeurs dynamiques par découpe défensive). */
import { useSite, useT } from "@/i18n";

/**
 * PAGE POLITIQUE DE CONFIDENTIALITÉ (VOLET 64 — demande de
 * l'éditeur, après étude : les MENTIONS LÉGALES identifient l'éditeur
 * et l'hébergeur du site (LCEN) ; la POLITIQUE DE CONFIDENTIALITÉ
 * explique CE QUE LE SITE FAIT DES DONNÉES PERSONNELLES (RGPD) —
 * elle est nécessaire dès qu'un site collecte des données, ce que
 * font les formulaires de contact, de demande de devis, d'audit et
 * d'avis de ce site. La page reprend le DESIGN des Mentions légales
 * (PageHero + sections), les couleurs et le ton du site.
 */
export function PolitiquePage() {
  const { t, tf } = useT();
  const { SITE } = useSite();

  /* Découpe défensive d'une phrase traduite autour d'une valeur
     dynamique : valeur introuvable ⇒ phrase entière avant, rien
     après (aucun crash, le texte reste affiché). */
  const couper = (phrase: string, libelle: string): [string, string] => {
    const i = phrase.indexOf(libelle);
    return i === -1 ? [phrase, ""] : [phrase.slice(0, i), phrase.slice(i + libelle.length)];
  };

  /* Responsable — nom en <strong> dans la phrase d'ouverture. */
  const nomEditeur = t("Stevens Akpovi");
  const [avantNom, apresNom] = couper(
    t(
      "Le responsable du traitement des données personnelles collectées sur ce site est Stevens Akpovi, concepteur de sites web professionnels.",
    ),
    nomEditeur,
  );

  /* Puce « <strong>Libellé :</strong> suite » — le libellé gras est
     tout ce qui précède le PREMIER « : ». */
  const puce = (cle: string, valeurs?: Record<string, string>): [string, string] => {
    const phrase = valeurs ? tf(cle, valeurs) : t(cle);
    const i = phrase.indexOf(":");
    return i === -1 ? [phrase, ""] : [phrase.slice(0, i + 1), phrase.slice(i + 1)];
  };

  const sections: { title: string; body: React.ReactNode }[] = [
    {
      title: t("Responsable du traitement"),
      body: (
        <>
          <p>
            {avantNom}
            <strong>{nomEditeur}</strong>
            {apresNom}
          </p>
          <ul>
            <li>
              {t("Adresse email :")}{" "}
              <a className="mail-link" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>
            </li>
            <li>{t("Pays d'exercice : Bénin — collaboration à distance, au-delà des frontières.")}</li>
          </ul>
        </>
      ),
    },
    {
      title: t("Données collectées"),
      body: (
        <>
          <p>
            {t(
              "Ce site collecte uniquement les données strictement nécessaires au traitement de vos demandes, via ses formulaires :",
            )}
          </p>
          <ul>
            <li>
              <strong>{puce("Formulaires de demande (devis, audit gratuit, contact) : nom, adresse email, éventuellement téléphone, site web concerné et contenu de votre message.")[0]}</strong>
              {puce("Formulaires de demande (devis, audit gratuit, contact) : nom, adresse email, éventuellement téléphone, site web concerné et contenu de votre message.")[1]}
            </li>
            <li>
              <strong>{puce("Formulaire d'avis client : nom, adresse email (jamais publiée), entreprise et site livré (facultatifs), témoignage, note attribuée et photo de profil (facultative).")[0]}</strong>
              {puce("Formulaire d'avis client : nom, adresse email (jamais publiée), entreprise et site livré (facultatifs), témoignage, note attribuée et photo de profil (facultative).")[1]}
            </li>
            <li>
              <strong>{puce("Réservation de rendez-vous : les données saisies sur Calendly relèvent de la politique de confidentialité de cette plateforme.")[0]}</strong>
              {puce("Réservation de rendez-vous : les données saisies sur Calendly relèvent de la politique de confidentialité de cette plateforme.")[1]}
            </li>
          </ul>
          <p>
            {t(
              "Aucune donnée n'est collectée à votre insu : tout part d'un formulaire que vous remplissez vous-même.",
            )}
          </p>
        </>
      ),
    },
    {
      title: t("Finalités et base légale"),
      body: (
        <ul>
          <li>
            <strong>{puce("Répondre à votre demande : réponse commerciale, suivi de projet et communication pratique — base légale : votre demande (mesures précontractuelles).")[0]}</strong>
            {puce("Répondre à votre demande : réponse commerciale, suivi de projet et communication pratique — base légale : votre demande (mesures précontractuelles).")[1]}
          </li>
          <li>
            <strong>{puce("Publier votre témoignage : présentation des avis clients sur le site — base légale : votre consentement, matérialisé par l'envoi volontaire du formulaire d'avis.")[0]}</strong>
            {puce("Publier votre témoignage : présentation des avis clients sur le site — base légale : votre consentement, matérialisé par l'envoi volontaire du formulaire d'avis.")[1]}
          </li>
          <li>
            {/* VOLET 78 — PLUS AUCUNE MENTION DE LA GESTION DE
                DOCUMENTS (demande de l'éditeur : « rassure toi que
                le site ne parle jamais de notre gestion de
                document, notre stockage github, comme notre
                back-office ») : la finalité de gestion d'activité
                (suivi des demandes et des clients) et sa base
                légale RESTENT — la mention des documents
                commerciaux disparaît. */}
            <strong>{puce("Gestion de l'activité : suivi des demandes et des clients — base légale : intérêt légitime à gérer son activité.")[0]}</strong>
            {puce("Gestion de l'activité : suivi des demandes et des clients — base légale : intérêt légitime à gérer son activité.")[1]}
          </li>
        </ul>
      ),
    },
    {
      title: t("Destinataires et sous-traitants"),
      body: (
        <>
          <p>
            {t("Vos données ne sont ni vendues, ni louées, ni partagées à des tiers à des fins commerciales. Elles sont traitées par Stevens Akpovi, avec le concours de :")}
          </p>
          <ul>
            <li>
              <strong>{puce("Hébergement : Vercel (vercel.com) — stockage et diffusion du site.", )[0]}</strong>
              {puce("Hébergement : Vercel (vercel.com) — stockage et diffusion du site.", )[1]}
            </li>
            {/* VOLET 78 (14/12/2026) — LA LIGNE DU DÉPÔT GITHUB EST
                SUPPRIMÉE DÉFINITIVEMENT (demande de l'éditeur :
                « supprime la ligne “Stockage des documents et
                réglages : un dépôt GitHub privé dédié.” et
                rassure-toi que le site ne parle jamais de notre
                gestion de document, notre stockage GitHub, comme
                notre back-office ») : PLUS AUCUNE page du site
                public ne mentionne le stockage GitHub, la gestion
                de documents ou le back-office (vérifié sur toutes
                les pages visiteur). */}
            <li>
              <strong>{puce("Réservation de rendez-vous : Calendly, selon sa propre politique de confidentialité.", )[0]}</strong>
              {puce("Réservation de rendez-vous : Calendly, selon sa propre politique de confidentialité.", )[1]}
            </li>
          </ul>
        </>
      ),
    },
    {
      title: t("Durée de conservation"),
      body: (
        <p>
          {t(
            "Les données des demandes commerciales sont conservées le temps nécessaire au traitement, puis archivées selon la durée légale applicable à l'activité. Les avis publiés restent en ligne tant qu'ils ne sont pas retirés (vous pouvez demander leur retrait à tout moment).",
          )}
        </p>
      ),
    },
    {
      title: t("Vos droits"),
      body: (
        <>
          <p>
            {t(
              "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de retrait de votre consentement à tout moment.",
            )}
          </p>
          <p>
            {tf("Pour les exercer, écrivez à {email} en précisant votre demande — elle est traitée rapidement.", { email: SITE.email })}
          </p>
          <p>
            {t(
              "Vous pouvez également introduire une réclamation auprès de l'autorité de contrôle compétente.",
            )}
          </p>
        </>
      ),
    },
    {
      title: t("Cookies"),
      body: (
        <>
          {/* VOLET 76 — LE PARAGRAPHE EST MIS EN CONFORMITÉ AVEC LE
              BANDEAU DE CONSENTEMENT (volet 75) : la mesure
              d'audience Google Analytics 4 n'est chargée QU'APRÈS
              le clic « Accepter » du bandeau (et uniquement si
              l'identifiant de mesure est configuré) ; le refus ne
              charge RIEN ; le choix est mémorisé et modifiable à
              tout moment via le lien « Cookies » (retrait du
              consentement aussi simple que l'acceptation — CNIL).
              VOLET 78 (14/12/2026) — LA PHRASE DES ÉCHANGES
              TECHNIQUES EST SUPPRIMÉE DÉFINITIVEMENT (demande de
              l'éditeur : « Dans la partie “Cookies”, supprime
              définitivement la phrase “Seuls les échanges
              techniques indispensables au fonctionnement (session
              administrateur, soumission de formulaires) peuvent
              déposer des données éphémères.” ») : la mention d'une
              « session administrateur » révélait l'existence d'une
              administration interne — elle disparaît, seule la
              phrase d'ouverture demeure. */}
          <p>
            {t(
              "Ce site ne dépose pas de cookies publicitaires ni de traceurs tiers à des fins de profilage.",
            )}
          </p>
          <p>
            {t(
              "La mesure d'audience Google Analytics 4 n'est chargée qu'après votre accord, recueilli via le bandeau de cookies : si vous acceptez, des cookies de mesure peuvent être déposés pour améliorer le site ; si vous refusez, aucun traceur n'est chargé. Votre choix est conservé sur votre appareil et peut être modifié à tout moment via le lien « Cookies » du menu du site.",
            )}
          </p>
          <p>
            {t(
              "L'outil Calendly, intégré pour la réservation de rendez-vous, est susceptible de déposer ses propres cookies conformément à sa politique.",
            )}
          </p>
        </>
      ),
    },
    {
      title: t("Sécurité"),
      body: (
        <p>
          {/* VOLET 67 — LA PHRASE SUR LE BACK-OFFICE EST SUPPRIMÉE
              (demande de l'éditeur : « Sur la page de Politique de
              confidentialité, supprime la phrase "L'accès au
              back-office est protégé par mot de passe, et les
              documents commerciaux sont conservés dans un dépôt privé
              inaccessible au public." ») : la section Sécurité ne
              garde que le chiffrement des échanges. */}
          {t("Les échanges avec le site sont chiffrés (HTTPS).")}
        </p>
      ),
    },
  ];

  return (
    <>
      <PageHero
        eyebrow={t("VOS DONNÉES PERSONNELLES")}
        title={t("Politique de confidentialité")}
        intro={t(
          "Ce que ce site collecte, pourquoi, combien de temps — et les droits que vous avez sur vos données.",
        )}
      />
      <section aria-labelledby="politique-confidentialite-contenu" className="section-light py-16 sm:py-20 lg:py-24">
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
                  <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-[#555555] [&_a]:text-[#1c1c1c] [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-[#1c1c1c]">
                    {section.body}
                  </div>
                </div>
              </Reveal>
            ))}
            {/* Le lien vers les MENTIONS LÉGALES — l'éditeur du site
                et l'hébergement y sont identifiés (LCEN). */}
            <Reveal direction="up" delay={0.1} as="article">
              <p className="mt-12 rounded-2xl border border-[#e4e4e4] bg-white px-6 py-5 text-[15px] leading-relaxed text-[#555555]">
                {t("Pour l'éditeur du site, l'hébergement et la propriété intellectuelle, consultez la page")}{" "}
                <a className="font-medium text-[#1c1c1c] underline underline-offset-4" href="/mentions-legales">
                  {t("Mentions légales")}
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
