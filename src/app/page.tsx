import type { Metadata } from "next";
import AppShell from "@/components/AppShell";
import { ASSETS, PAGES, SITE } from "@/lib/site";

/**
 * ACCUEIL — VOLET 40 (30/11/2026) : URLs RÉELLES.
 *
 * La coquille applicative (anciennement ici, entière) vit dans
 * src/components/AppShell.tsx ; chaque URL publique est rendue par
 * une vraie route serveur : celle-ci pour / et la route attrape-tout
 * src/app/[...slug]/page.tsx pour /methode, /contact, /projet/<id>…
 * L'état initial de page est passé au routeur : l'HTML envoyé au
 * visiteur est celui de la page demandée (SSR), métadonnées incluses.
 *
 * Métadonnées explicites de l'accueil (title, description, Open
 * Graph, Twitter, canonical) — le layout ne porte plus que les
 * valeurs PAR DÉFAUT communes (voir layout.tsx).
 */

export const metadata: Metadata = {
  title: PAGES.accueil.title,
  description: PAGES.accueil.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: SITE.url,
    siteName: "Stevens Akpovi",
    title: PAGES.accueil.title,
    description: PAGES.accueil.description,
    images: [
      {
        url: ASSETS.ogImage,
        width: 1200,
        height: 630,
        alt: PAGES.accueil.title,
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGES.accueil.title,
    description: PAGES.accueil.description,
    images: [ASSETS.ogImage],
  },
};

export default function Page() {
  return <AppShell pageInitial={{ page: "accueil", section: null }} />;
}
