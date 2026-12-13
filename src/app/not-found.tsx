import type { Metadata } from "next";

import { NotFound2 } from "@/components/ui/not-found-2";

/**
 * PAGE 404 DU SITE (VOLET 75) — toute URL inconnue (/nimporte-quoi,
 * faute de frappe dans un lien partagé) reçoit désormais la page 404
 * PERSONNALISÉE du prompt de l'éditeur : composant shadcn/ui
 * NotFound2 (« 404 » géant au bas fondu par masque, Empty, deux
 * boutons lucide « Retour à l'accueil » / « Explorer »), monté au
 * niveau de la route — il couvre l'attrape-tout ET la racine, sans
 * contexte de routeur applicatif. Composant serveur : seules les
 * métadonnées vivent ici.
 */
export const metadata: Metadata = {
  title: "Page introuvable — Stevens Akpovi",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFound2 />;
}
