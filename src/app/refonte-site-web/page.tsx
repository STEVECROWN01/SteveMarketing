/**
 * VOLET 38 (30/11/2026) — PAGE PILIER SEO : REFONTE DE SITE WEB.
 *
 * Route RÉELLE et INDEXABLE ciblant la requête « refonte de site web ».
 * Statique : prérendue au build, HTML complet pour les crawlers, zéro
 * JavaScript client. Mêmes principes que /conception-site-web (voir
 * l'en-tête de ce fichier).
 *
 * CONTENU : ancré dans le contenu éditorial réel (site-content.ts) —
 * QUESTIONING (déjà exactement le questionnement d'une refonte),
 * SERVICES « Refonte de site web », TRANSFORMATION, INCLUDED, METHOD,
 * FAQ. Le CTA principal est l'AUDIT GRATUIT (page réelle du site,
 * intention parfaite pour un propriétaire de site à refondre).
 */

import type { Metadata } from "next";
import {
  BlocRealisations,
  EntetePilier,
  EnteteSection,
  LienCta,
  LeveeAmorcagePilier,
  PiedPilier,
  SectionCtaFinale,
  SectionFaq,
} from "@/components/seo/Pilier";
import { PILLIERS, construitJsonLdPilier } from "@/lib/seo";
import { SITE } from "@/lib/site";

const TITRE = "Refonte de site web professionnel — Stevens Akpovi";
const DESCRIPTION =
  "Refonte de site web : modernisez votre site, améliorez son expérience et transformez vos visiteurs en clients. Audit gratuit et devis personnalisé.";

/* Ce que couvre la refonte — dérivé des contenus réels : SERVICES
 * (« Refonte de site web »), INCLUDED, SOLUTION (méthode), COMPLEMENTARY. */
const AXES = [
  {
    titre: "Un design moderne, à la hauteur de votre image",
    texte:
      "Modernisez votre site et donnez une nouvelle dimension à votre présence digitale : une expérience visuelle cohérente avec votre identité et votre audience.",
  },
  {
    titre: "Un parcours pensé pour convertir",
    texte:
      "Votre site refondu guide vos visiteurs : comprendre vos services, lever les hésitations, faciliter les prises de contact, les réservations et les demandes commerciales.",
  },
  {
    titre: "Des textes professionnels, réécrits pour vendre",
    texte:
      "La rédaction professionnelle est incluse : vos contenus sont repris, améliorés ou réécrits pour mettre en valeur votre activité et présenter vos offres.",
  },
  {
    titre: "Les bases du référencement, remises à neuf",
    texte:
      "Titres, descriptions, structure, images et éléments techniques de base : votre site refondu est optimisé pour être compris des moteurs de recherche.",
  },
  {
    titre: "Un rendu impeccable sur tous les écrans",
    texte:
      "Ordinateurs, tablettes et smartphones : votre site offre un rendu impeccable sur tous les formats d'écran.",
  },
  {
    titre: "Une base pour développer votre visibilité",
    texte:
      "Une fois la refonte en ligne, votre site peut aller plus loin : stratégie de référencement approfondie et campagnes Meta Ads vers vos objectifs.",
  },
];

/* FAQ — questions orientées refonte, réponses officielles (FAQ de
 * site-content.ts) ou directement dérivées de contenus réels. */
const FAQ = [
  {
    q: "Je possède déjà un site. Puis-je demander une refonte ?",
    a: "Oui. Je peux étudier votre site actuel et identifier les améliorations nécessaires.",
  },
  {
    q: "Comment savoir si mon site a besoin d'une refonte ?",
    a: "Si votre site ne reflète plus votre image professionnelle, ne vous apporte pas de demandes de devis ou n'est pas trouvé lorsqu'on recherche vos prestations sur Google, une refonte mérite d'être étudiée. L'audit gratuit permet d'objectiver la situation : ce qui fonctionne, ce qui freine vos visiteurs, les priorités.",
  },
  {
    q: "Que devient le référencement de mon site actuel ?",
    a: "Votre site refondu bénéficie de l'optimisation SEO de base incluse : titres, descriptions, structure, images et éléments techniques. Une stratégie approfondie de référencement constitue une prestation complémentaire.",
  },
  {
    q: "Faut-il réécrire tous les textes de mon site ?",
    a: "Pas nécessairement. La rédaction professionnelle est incluse dans la refonte : vos contenus peuvent être repris, améliorés ou réécrits selon les besoins de votre activité.",
  },
  {
    q: "Combien coûte une refonte de site web ?",
    a: "Le montant dépend du périmètre de la refonte et de la complexité de votre site actuel. Un devis personnalisé est établi après l'étude de votre besoin.",
  },
  {
    q: "Par quoi commence une refonte ?",
    a: "Par un audit gratuit de votre site actuel : ce qui fonctionne, ce qui freine vos visiteurs, les priorités. Un appel stratégique de 30 minutes, gratuit et sans engagement, permet ensuite de définir ensemble la suite.",
  },
];

export const metadata: Metadata = {
  title: TITRE,
  description: DESCRIPTION,
  keywords: [
    "refonte de site web",
    "refonte site internet",
    "modernisation site web",
    "améliorer son site web",
    "site web qui convertit",
    "audit site web gratuit",
    "Stevens Akpovi",
  ],
  alternates: { canonical: PILLIERS.refonte },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: `${SITE.url}${PILLIERS.refonte}`,
    siteName: "Stevens Akpovi",
    title: TITRE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITRE,
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export default function PageRefonteSiteWeb() {
  const jsonLd = construitJsonLdPilier({
    chemin: PILLIERS.refonte,
    nom: TITRE,
    description: DESCRIPTION,
    nomService: "Refonte de site web professionnel",
    typeService: "Refonte de site web",
    offres: AXES.map((a) => a.titre),
    faq: FAQ,
  });

  return (
    <div className="section-dark flex min-h-screen flex-col">
      <LeveeAmorcagePilier />
      <EntetePilier actif="refonte" />

      {/* ---------- HERO ---------- */}
      <section aria-labelledby="titre-hero" className="py-16 sm:py-24 lg:py-28">
        <div className="container-site">
          <p className="text-eyebrow">Refonte de site web</p>
          <h1 id="titre-hero" className="text-hero-title mt-5 max-w-4xl text-white">
            Refonte de site web : transformez votre site en véritable outil commercial.
          </h1>
          <p className="on-dark-soft mt-6 max-w-2xl text-body">
            Un site web peut être en ligne depuis plusieurs années, avoir une belle apparence et
            pourtant ne pas contribuer suffisamment à la croissance de votre activité. La refonte
            modernise votre site, améliore son expérience et donne une nouvelle dimension à votre
            présence digitale — pour qu&apos;il présente clairement votre valeur et transforme vos
            visiteurs en clients.
          </p>
          <div className="mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
            <LienCta href="/#/audit-gratuit">Demander Mon Audit Gratuit</LienCta>
            <LienCta href="/#/demander-un-devis">Demander Un Devis Personnalisé</LienCta>
          </div>
          <p className="on-dark-muted mt-5 text-sm">
            Audit concret : ce qui fonctionne, ce qui freine vos visiteurs, les priorités.
          </p>
        </div>
      </section>

      {/* ---------- LE QUESTIONNEMENT ---------- */}
      <section aria-labelledby="titre-bilan" className="section-deep py-16 sm:py-24">
        <div className="container-site">
          <EnteteSection
            id="titre-bilan"
            eyebrow="Vous avez déjà un site ?"
            titre="Votre site web vous rapporte-t-il réellement quelque chose ?"
            intro={<p>Posez-vous ces questions :</p>}
          />
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {[
              "Votre site est-il à la hauteur de votre image professionnelle actuelle ?",
              "Vos visiteurs comprennent-ils immédiatement vos services ?",
              "Votre site les encourage-t-il réellement à vous contacter ?",
              "Votre entreprise peut-elle être trouvée lorsqu'on recherche vos prestations sur Google ?",
              "Votre site vous apporte-t-il des demandes de rendez-vous et de devis ?",
              "Continue-t-il à présenter votre activité lorsque vous êtes absent ?",
            ].map((question) => (
              <li
                key={question}
                className="rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] px-5 py-4 text-[14.5px] leading-relaxed text-[#d9d9d9]"
              >
                {question}
              </li>
            ))}
          </ul>
          <p className="text-card-title mt-10 max-w-3xl text-white">
            Un site web ne devrait pas être une simple décoration numérique. Il devrait être un
            véritable outil au service de votre entreprise.
          </p>
          <div className="mt-8">
            <LienCta href="/#/audit-gratuit">Demander Mon Audit Gratuit</LienCta>
          </div>
        </div>
      </section>

      {/* ---------- CE QUE CHANGE LA REFONTE ---------- */}
      <section aria-labelledby="titre-axes" className="py-16 sm:py-24">
        <div className="container-site">
          <EnteteSection
            id="titre-axes"
            eyebrow="Et si votre site redevenait un véritable atout ?"
            titre="Ce que la refonte change pour votre activité."
            intro={
              <p>
                Imaginez une présence professionnelle qui travaille pour votre activité, même en
                votre absence : un visiteur découvre votre entreprise, consulte vos services,
                comprend votre proposition et peut facilement vous contacter.
              </p>
            }
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {AXES.map((axe) => (
              <div key={axe.titre} className="rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6">
                <h3 className="text-card-title text-white">{axe.titre}</h3>
                <p className="on-dark-muted mt-3 text-[14.5px] leading-relaxed">{axe.texte}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- MÉTHODE DE REFONTE ---------- */}
      <section aria-labelledby="titre-methode" className="section-deep py-16 sm:py-24">
        <div className="container-site">
          <EnteteSection
            id="titre-methode"
            eyebrow="Comment se déroule une refonte"
            titre="Un processus clair, de l'audit de votre site actuel à la mise en ligne du nouveau."
          />
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                nom: "Audit de votre site actuel",
                texte:
                  "J'étudie votre site existant et identifie les améliorations nécessaires : ce qui fonctionne, ce qui freine vos visiteurs, les priorités.",
              },
              {
                nom: "Échange et compréhension",
                texte:
                  "Nous discutons de votre activité, de vos besoins et de vos objectifs pour définir le périmètre de la refonte.",
              },
              {
                nom: "Stratégie et organisation",
                texte:
                  "Je définis le message, les pages, les contenus et la structure de votre futur site.",
              },
              {
                nom: "Design et conception",
                texte:
                  "Je construis une expérience visuelle cohérente avec votre identité et votre audience — charte graphique existante respectée ou repensée entièrement.",
              },
              {
                nom: "Rédaction et développement",
                texte:
                  "Je rédige les textes professionnels de votre site et transforme la conception en un site fonctionnel, performant et impeccable sur tous les formats d'écran.",
              },
              {
                nom: "Tests et mise en ligne",
                texte:
                  "Je vérifie le comportement du site, ses liens, ses formulaires et son affichage sur tous les appareils, puis je publie votre nouveau site.",
              },
            ].map((etape, index) => (
              <li key={etape.nom} className="rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6">
                <p className="text-eyebrow">Étape {index + 1}</p>
                <h3 className="text-card-title mt-3 text-white">{etape.nom}</h3>
                <p className="on-dark-muted mt-3 text-[14.5px] leading-relaxed">{etape.texte}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- PAS ENCORE DE SITE ? ---------- */}
      <section aria-labelledby="titre-creation" className="py-16 sm:py-24">
        <div className="container-site">
          <div className="rounded-3xl border border-[#e4e4e4]/15 bg-[#232323] p-8 sm:p-12">
            <p className="text-eyebrow">Vous n&apos;avez pas encore de site web ?</p>
            <h2 id="titre-creation" className="text-section-title mt-4 max-w-3xl text-white">
              Découvrez ma prestation de conception de site web.
            </h2>
            <p className="on-dark-soft mt-5 max-w-2xl text-body">
              Site vitrine, site multipages, landing page ou page de vente : chaque site est conçu
              avec du code pur, livré avec ses textes professionnels et ses bases de référencement.
            </p>
            <div className="mt-8">
              <LienCta href={PILLIERS.conception}>Conception de site web</LienCta>
            </div>
          </div>
        </div>
      </section>

      <BlocRealisations />
      <SectionFaq questions={FAQ} />
      <SectionCtaFinale />
      <PiedPilier />

      {/* Données structurées (voir construitJsonLdPilier). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  );
}
