import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import { ASSETS, PROJECTS, SITE } from "@/lib/site";
import { resoudreSegments, metaDeChemin, CHEMINS_PUBLICS } from "@/lib/routes";

/**
 * ROUTE ATTRAPE-TOUT — VOLET 40 (30/11/2026) : URLs RÉELLES.
 *
 * AVANT : tout le site vivait derrière des fragments (#/methode…) —
 * le serveur ne voyait QU'UNE page (l'accueil) : Google n'indexait
 * que la racine et les métadonnées étaient posées côté client.
 *
 * MAINTENANT : chaque chemin public (/methode, /referencement-seo,
 * /contact, /demander-un-devis, /projet/<id>…) est servi ICI avec :
 *  - l'HTML de la BONNE page, rendu côté serveur (pageInitial) ;
 *  - ses MÉTADONNÉES dédiées (title, description, Open Graph,
 *    Twitter, canonical) issues de PAGES (source unique) ;
 *  - les anciens alias en 301 (/processus, /services → /methode ;
 *    /accueil → /) ;
 *  - 404 pour tout chemin inconnu (page not-found.tsx, comportement
 *    du 19/11 préservé).
 *
 * Les pages piliers SEO statiques (/conception-site-web,
 * /refonte-site-web, volet 38) et les routes /api/* restent des
 * routes propres : les segments statiques priment sur l'attrape-tout.
 */

type Props = { params: Promise<{ slug: string[] }> };

/** Prérendu STATIQUE de toutes les pages connues (volet 40) : chaque
 *  URL publique — pages principales, pages projet, et l'écran de
 *  connexion admin — est générée au build avec son HTML complet et
 *  ses métadonnées, comme les pages piliers du volet 38. Les chemins
 *  inconnus restent dynamiques → 404 ; les alias sont résolus en
 *  redirection AVANT tout prérendu. */
export function generateStaticParams(): { slug: string[] }[] {
  return [
    ...CHEMINS_PUBLICS.map((chemin) => ({ slug: chemin.replace(/^\//, "").split("/") })),
    ...PROJECTS.map((p) => ({ slug: ["projet", p.id] })),
    { slug: ["admin"] },
  ];
}

/** Segments d'URL décodés (les identifiants de projet peuvent porter
 *  des caractères encodés). */
function segmentsPropres(slug: string[] | undefined): string[] {
  return (slug ?? []).map((s) => decodeURIComponent(s)).filter((s) => s.length > 0);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const segments = segmentsPropres(slug);
  const resolution = resoudreSegments(segments);

  /* Les redirections et 404 sont tranchées AVANT les métadonnées :
   * permanentRedirect/notFound lèvent l'exception Next adéquate. */
  if (resolution.kind === "redirection") permanentRedirect(resolution.cible);
  if (resolution.kind === "introuvable") notFound();

  const chemin = `/${segments.join("/")}`;

  /* Page projet : titre et description DÉDIÉS au projet (identiques
   * à ceux que le routeur client posait — source PROJECTS). */
  if (resolution.etat.page === "projet") {
    const projet = PROJECTS.find((p) => p.id === resolution.etat.section);
    if (projet) {
      const title = `${projet.name} — Projet web | Stevens Akpovi`;
      return {
        title,
        description: projet.description,
        alternates: { canonical: chemin },
        openGraph: {
          type: "website",
          locale: "fr_FR",
          url: `${SITE.url}${chemin}`,
          siteName: "Stevens Akpovi",
          title,
          description: projet.description,
          images: [
            {
              url: projet.desktop,
              alt: title,
              type: "image/webp",
            },
          ],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description: projet.description,
          images: [projet.desktop],
        },
      };
    }
  }

  const meta = metaDeChemin(segments);
  if (!meta) notFound();

  /* Espace admin : page PRIVÉE — pas d'indexation, contenu neutre. */
  if (resolution.etat.page === "admin") {
    return {
      title: meta.title,
      description: meta.description,
      robots: { index: false, follow: false },
    };
  }

  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: chemin },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      url: `${SITE.url}${chemin}`,
      siteName: "Stevens Akpovi",
      title: meta.title,
      description: meta.description,
      images: [
        {
          url: ASSETS.ogImage,
          width: 1200,
          height: 630,
          alt: meta.title,
          type: "image/jpeg",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [ASSETS.ogImage],
    },
  };
}

export default async function PageAttrapeTout({ params }: Props) {
  const { slug } = await params;
  const segments = segmentsPropres(slug);
  const resolution = resoudreSegments(segments);

  if (resolution.kind === "redirection") permanentRedirect(resolution.cible);
  if (resolution.kind === "introuvable") notFound();

  /* Le serveur CONNAÎT la page demandée : l'HTML initial est le
   * sien (plus d'écran d'amorçage, plus de remplacement après
   * hydratation — voir AppShell et router-context). */
  return <AppShell pageInitial={resolution.etat} />;
}
