/**
 * VOLET 38 (30/11/2026) — PAGE PILIER SEO : CONCEPTION DE SITE WEB.
 *
 * Route RÉELLE et INDEXABLE (contrairement aux fragments #/ de
 * l'application) ciblant la requête « conception de site web ».
 * Statique : prérendue au build, HTML complet pour les crawlers,
 * zéro JavaScript client.
 *
 * CONTENU : intégralement ancré dans le contenu éditorial réel du
 * site (src/content/site-content.ts — document copywriting validé,
 * « aucun témoignage, chiffre ou résultat inventé ») : HERO, PROBLEM,
 * SERVICES, INCLUDED, METHOD, FAQ, FINAL_CTA. Les FAQ ci-dessous
 * reprennent les réponses officielles ; seules les formulations des
 * questions sont adaptées au mot-clé de la page.
 *
 * MÉTADONNÉES : title ≤ 60 caractères avec le mot-clé EXACT en tête ;
 * description ≤ 155 caractères (contrat de longueur du projet,
 * vérifiable par scripts/mesurer-metas-2026-11-18.py pour PAGES ; ce
 * fichier est vérifié par scripts/verif-volet38-seo.mjs).
 * JSON-LD : WebPage + Service (hasOfferCatalog) + FAQPage (les
 * questions VISIBLES — exigence Google) + BreadcrumbList.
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

const TITRE = "Conception de site web professionnel — Stevens Akpovi";
const DESCRIPTION =
  "Conception de site web orientée conversion : site vitrine, multipages, landing page ou page de vente. Copywriting et SEO inclus. Devis personnalisé.";

/* Les six offres réelles de la section SERVICES (site-content.ts). */
type OffrePilier = { titre: string; texte: string; lien?: string };
const OFFRES: OffrePilier[] = [
  {
    titre: "Site vitrine professionnel",
    texte:
      "Présentez votre entreprise, vos services et votre identité avec une véritable présence professionnelle sur Internet.",
  },
  {
    titre: "Site web multipages",
    texte:
      "Structurez vos différentes activités et offres dans une expérience cohérente et complète.",
  },
  {
    titre: "Landing page",
    texte:
      "Concentrez l'attention de vos visiteurs sur une seule offre et une action précise.",
  },
  {
    titre: "Page de vente",
    texte:
      "Présentez votre offre, valorisez ses bénéfices, répondez aux hésitations et facilitez le passage à l'action.",
  },
  {
    titre: "Refonte de site web",
    texte:
      "Modernisez votre site, améliorez son expérience et donnez une nouvelle dimension à votre présence digitale.",
    lien: PILLIERS.refonte,
  },
  {
    titre: "Système d'acquisition client",
    texte:
      "Associez plusieurs pages et parcours commerciaux pour accompagner les visiteurs de leur première découverte jusqu'à la prise de contact.",
  },
];

/* FAQ — questions adaptées au mot-clé, réponses officielles (FAQ de
 * site-content.ts) ou directement dérivées de contenus réels. */
const FAQ = [
  {
    q: "Puis-je créer mon premier site web sans connaissances techniques ?",
    a: "Oui. Je vous accompagne depuis la définition de votre besoin jusqu'à la mise en ligne.",
  },
  {
    q: "Combien coûte la conception d'un site web ?",
    a: "Le montant dépend du type de site, de son périmètre et de sa complexité. Un devis personnalisé est établi à partir de votre besoin.",
  },
  {
    q: "La rédaction des textes est-elle facturée séparément ?",
    a: "Non. La rédaction professionnelle des textes du site est incluse dans votre projet.",
  },
  {
    q: "Le référencement est-il inclus ?",
    a: "L'optimisation SEO de base est incluse. Une stratégie approfondie de référencement constitue une prestation complémentaire.",
  },
  {
    q: "En combien de temps un site est-il livré ?",
    a: "Chaque site est conçu avec du code pur et livré dans un délai très court, défini avec vous selon le périmètre du projet.",
  },
  {
    q: "Comment démarrer mon projet de site web ?",
    a: "Réservez un appel stratégique de 30 minutes (gratuit et sans engagement) ou décrivez votre projet via le formulaire de devis : je vous réponds avec une proposition adaptée à votre besoin.",
  },
];

export const metadata: Metadata = {
  title: TITRE,
  description: DESCRIPTION,
  keywords: [
    "conception de site web",
    "création site web professionnel",
    "concepteur de sites web",
    "site vitrine",
    "site web multipages",
    "landing page",
    "page de vente",
    "Stevens Akpovi",
  ],
  alternates: { canonical: PILLIERS.conception },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: `${SITE.url}${PILLIERS.conception}`,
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

export default function PageConceptionSiteWeb() {
  const jsonLd = construitJsonLdPilier({
    chemin: PILLIERS.conception,
    nom: TITRE,
    description: DESCRIPTION,
    nomService: "Conception de site web professionnel",
    typeService: "Conception de site web",
    offres: OFFRES.map((o) => o.titre),
    faq: FAQ,
  });

  return (
    <div className="section-dark flex min-h-screen flex-col">
      <LeveeAmorcagePilier />
      <EntetePilier actif="conception" />

      {/* ---------- HERO ---------- */}
      <section aria-labelledby="titre-hero" className="py-16 sm:py-24 lg:py-28">
        <div className="container-site">
          <p className="text-eyebrow">Conception de sites web professionnels</p>
          <h1 id="titre-hero" className="text-hero-title mt-5 max-w-4xl text-white">
            Conception de site web : un site professionnel qui génère des ventes.
          </h1>
          <p className="on-dark-soft mt-6 max-w-2xl text-body">
            Votre activité mérite un site web qui travaille pour vous. J&apos;accompagne entreprises,
            PME, agences, coachs, infopreneurs et freelances dans la création de sites stratégiques qui
            valorisent leur activité, attirent les bons visiteurs et transforment leur intérêt en
            clients — conçus avec du code pur, dans un délai très court.
          </p>
          <div className="mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
            <LienCta href="/#/demander-un-devis">Demander Un Devis Personnalisé</LienCta>
            <LienCta href="/#/reserver-un-appel">Réserver Un Appel</LienCta>
          </div>
          <p className="on-dark-muted mt-5 text-sm">30 minutes · Gratuit · Sans engagement</p>
        </div>
      </section>

      {/* ---------- POURQUOI UN SITE PROFESSIONNEL ---------- */}
      <section aria-labelledby="titre-pourquoi" className="section-deep py-16 sm:py-24">
        <div className="container-site">
          <EnteteSection
            id="titre-pourquoi"
            eyebrow="Votre activité mérite d'être davantage visible"
            titre="Disposez-vous réellement d'un site web capable d'aider votre activité ?"
            intro={
              <p>
                Sans un véritable espace professionnel sur Internet, vous limitez les possibilités de
                présenter vos services, de rassurer vos futurs clients et de recevoir de nouvelles
                demandes — car votre présence sur les réseaux sociaux ne suffit pas toujours à
                présenter toute la valeur de votre activité.
              </p>
            }
          />
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "Aucune vitrine professionnelle pour présenter votre activité.",
              "Une dépendance excessive aux réseaux sociaux.",
              "Des clients potentiels qui ne trouvent pas facilement vos informations.",
              "Une présentation qui ne reflète pas la qualité de votre travail.",
              "Des demandes et des réservations difficiles à organiser.",
              "Une activité qui dépend constamment de votre disponibilité pour expliquer vos services.",
            ].map((point) => (
              <li
                key={point}
                className="rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] px-5 py-4 text-[14.5px] leading-relaxed text-[#d9d9d9]"
              >
                {point}
              </li>
            ))}
          </ul>
          <p className="text-card-title mt-10 max-w-3xl text-white">
            Votre travail mérite d&apos;être vu. Votre expertise mérite d&apos;être valorisée. Votre
            entreprise mérite une présence digitale à la hauteur de ses ambitions.
          </p>
        </div>
      </section>

      {/* ---------- LES TYPES DE SITES ---------- */}
      <section aria-labelledby="titre-offres" className="py-16 sm:py-24">
        <div className="container-site">
          <EnteteSection
            id="titre-offres"
            eyebrow="Des solutions adaptées à vos objectifs"
            titre="Le bon site web pour le bon objectif commercial."
            intro={
              <p>
                Chaque projet est différent : selon votre activité et vos objectifs, la conception de
                votre site web prend la forme qui sert le mieux votre croissance.
              </p>
            }
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {OFFRES.map((offre) =>
              offre.lien ? (
                <a
                  key={offre.titre}
                  href={offre.lien}
                  className="group rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6 transition-colors duration-300 hover:border-[#e4e4e4]/35 focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  <h3 className="text-card-title text-white">{offre.titre}</h3>
                  <p className="on-dark-muted mt-3 text-[14.5px] leading-relaxed">{offre.texte}</p>
                  <p className="mt-4 text-sm font-medium text-white underline-offset-4 group-hover:underline">
                    Découvrir la prestation →
                  </p>
                </a>
              ) : (
                <div key={offre.titre} className="rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6">
                  <h3 className="text-card-title text-white">{offre.titre}</h3>
                  <p className="on-dark-muted mt-3 text-[14.5px] leading-relaxed">{offre.texte}</p>
                </div>
              ),
            )}
          </div>
        </div>
      </section>

      {/* ---------- INCLUS ---------- */}
      <section aria-labelledby="titre-inclus" className="section-deep py-16 sm:py-24">
        <div className="container-site">
          <EnteteSection
            id="titre-inclus"
            eyebrow="Davantage de valeur, sans frais supplémentaires"
            titre="Votre site est livré avec ses textes professionnels et ses bases de référencement."
          />
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6 sm:p-8">
              <h3 className="text-card-title text-white">Rédaction professionnelle incluse</h3>
              <p className="on-dark-soft mt-4 text-[15px] leading-relaxed">
                Vous n&apos;avez pas besoin de chercher un rédacteur supplémentaire. Je rédige les
                contenus de votre site pour mettre en valeur votre activité, présenter vos offres et
                encourager vos visiteurs à vous contacter.
              </p>
            </div>
            <div className="rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6 sm:p-8">
              <h3 className="text-card-title text-white">Optimisation SEO de base incluse</h3>
              <p className="on-dark-soft mt-4 text-[15px] leading-relaxed">
                Votre site bénéficie des optimisations essentielles pour faciliter sa compréhension
                par les moteurs de recherche : titres, descriptions, structure, images et éléments
                techniques de base.
              </p>
            </div>
          </div>
          <p className="on-dark-muted mt-8 text-[15px]">
            Deux éléments essentiels, intégrés à votre projet sans facturation supplémentaire.
          </p>
        </div>
      </section>

      {/* ---------- MÉTHODE ---------- */}
      <section aria-labelledby="titre-methode" className="py-16 sm:py-24">
        <div className="container-site">
          <EnteteSection
            id="titre-methode"
            eyebrow="Comment nous allons travailler ensemble"
            titre="Un processus clair. Une collaboration structurée. Un résultat pensé pour votre activité."
          />
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                nom: "Échange et compréhension",
                texte: "Je discute de votre activité, de vos besoins et de vos objectifs.",
              },
              {
                nom: "Stratégie et organisation",
                texte: "Je définis le message, les pages, les contenus et la structure de votre futur site.",
              },
              {
                nom: "Design et conception",
                texte:
                  "Je construis une expérience visuelle cohérente avec votre identité et votre audience.",
              },
              {
                nom: "Développement",
                texte:
                  "Je transforme la conception en un site fonctionnel, performant et impeccable sur tous les formats d'écran.",
              },
              {
                nom: "Tests et optimisation",
                texte:
                  "Je vérifie le comportement du site, ses liens, ses formulaires et son affichage sur tous les appareils.",
              },
              {
                nom: "Mise en ligne",
                texte: "Votre site est publié et prêt à accueillir ses premiers visiteurs.",
              },
            ].map((etape, index) => (
              <li key={etape.nom} className="rounded-2xl border border-[#e4e4e4]/15 bg-[#232323] p-6">
                <p className="text-eyebrow">Étape {index + 1}</p>
                <h3 className="text-card-title mt-3 text-white">{etape.nom}</h3>
                <p className="on-dark-muted mt-3 text-[14.5px] leading-relaxed">{etape.texte}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10">
            <LienCta href="/#/methode">Découvrir ma méthode en détail</LienCta>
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
