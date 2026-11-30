/**
 * VOLET 38 (30/11/2026) — SOCLE SEO : PAGES PILIERS INDEXABLES.
 *
 * CONSTAT À L'ORIGINE DU VOLET : le site est une application à routage
 * par fragment (#/methode, #/contact…). Les crawleurs IGNARENT les
 * fragments d'URL : « https://…/#/methode » est lu comme « https://…/ »
 * — Google ne peut donc indexer QU'UNE seule URL (la racine), et il
 * est impossible de positionner une page dédiée sur « conception de
 * site web » ou « refonte de site web ». Demande de l'éditeur :
 * « lorsque les gens recherchent sur Google des services de conception
 * de site web ou de refonte de site web, que je sois classé au top 1 ».
 *
 * RÉPONSE TECHNIQUE : deux VRAIES ROUTES statiques (prérendues au
 * build, HTML complet servi au crawleur sans JavaScript) :
 *   /conception-site-web  — pilier « conception de site web »
 *   /refonte-site-web     — pilier « refonte de site web »
 * Chaque pilier porte : métadonnées optimisées (mot-clé exact dans le
 * title ≤ 60 et la description ≤ 155), H1 sémantique, contenu ancré
 * dans le contenu ÉDITORIAL RÉEL du site (site-content.ts — aucun
 * fait inventé), FAQ visible + FAQPage JSON-LD, Service JSON-LD,
 * fil d'Ariane BreadcrumbList, liens internes croisés et vers
 * l'application (CTA vers /#/demander-un-devis, /#/audit-gratuit…).
 *
 * HONNÊTETÉ (à relire dans toute communication) : le classement
 * dépend aussi de facteurs hors code — autorité du domaine, liens
 * entrants, concurrence des requêtes. Ce volet pose TOUT ce qui
 * dépend du site lui-même ; le dépôt du sitemap dans Google Search
 * Console et l'acquisition de signaux externes restent des actions
 * complémentaires côté éditeur.
 */

import { SITE } from "@/lib/site";

/** URLs des pages piliers (routes RÉELLES, pas des fragments). */
export const PILLIERS = {
  conception: "/conception-site-web",
  refonte: "/refonte-site-web",
} as const;

/** Personne compacte pour les JSON-LD des pages piliers : le graphe
 *  de la racine (layout.tsx) définit l'entité complète ; ici, un
 *  nœud autonome (même @id) suffit aux crawlers qui ne lisent qu'une
 *  page. Aucune donnée inventée : tout vient de SITE (lib/site.ts). */
export function personneCompacte() {
  return {
    "@type": "Person",
    "@id": `${SITE.url}/#person`,
    name: "Stevens Akpovi",
    jobTitle: "Concepteur de sites web professionnels",
    url: SITE.url,
    email: `mailto:${SITE.email}`,
  };
}

/** JSON-LD d'une page pilier — @graph : WebPage + Service (avec
 *  catalogue d'offres) + FAQPage (les questions VISIBLES de la page,
 *  exigence Google : le contenu balisé doit correspondre au contenu
 *  rendu) + BreadcrumbList (Accueil > pilier).
 *  Tous les textes sont fournis par la page appelante. */
export function construitJsonLdPilier(params: {
  /** Chemin du pilier, ex. "/conception-site-web". */
  chemin: string;
  /** Nom de la page (title SEO). */
  nom: string;
  /** Description SEO (≤ 155 caractères). */
  description: string;
  /** Nom du service, ex. "Conception de site web professionnel". */
  nomService: string;
  /** Type de service (mot-clé), ex. "Conception de site web". */
  typeService: string;
  /** Offres du catalogue (libellés courts, réels). */
  offres: string[];
  /** Questions/réponses exactement telles qu'affichées sur la page. */
  faq: { q: string; a: string }[];
}) {
  const url = `${SITE.url}${params.chemin}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: params.nom,
        description: params.description,
        inLanguage: "fr-FR",
        isPartOf: { "@id": `${SITE.url}/#website` },
        about: { "@id": `${url}#service` },
      },
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: params.nomService,
        serviceType: params.typeService,
        url,
        description: params.description,
        provider: personneCompacte(),
        areaServed: "Worldwide",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: params.nomService,
          itemListElement: params.offres.map((offre) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: offre },
          })),
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: params.faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#fil-ariane`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE.url}/` },
          { "@type": "ListItem", position: 2, name: params.nom, item: url },
        ],
      },
    ],
  };
}
