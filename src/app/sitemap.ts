import type { MetadataRoute } from "next";
import { SITE, PROJECTS } from "@/lib/site";
import { CHEMINS_PUBLICS } from "@/lib/routes";

export default function sitemap(): MetadataRoute.Sitemap {
  /* Sitemap complet : chaque page du site vit sous sa propre URL
   * réelle servie côté serveur.
   *
   * Priorités : racine (1) > pages de service (0.8) > pages de
   * conversion (0.7) > pages annexes (0.5). /admin est un espace
   * privé : HORS sitemap et noindex. Les pages projet suivent
   * (une URL chacune, métadonnées dédiées).
   *
   * lastModified : date du build. */
  const maintenant = new Date();

  const entree = (chemin: string, priorite: number, frequence: "monthly" | "yearly" = "monthly") => ({
    url: `${SITE.url}${chemin}`,
    lastModified: maintenant,
    changeFrequency: frequence,
    priority: priorite,
  });

  return [
    entree("/", 1),
    /* Pages de service. */
    entree("/methode", 0.8),
    entree("/referencement-seo", 0.8),
    entree("/publicite-meta-ads", 0.8),
    entree("/realisations", 0.8),
    /* Pages de conversion. */
    entree("/demander-un-devis", 0.7),
    entree("/devis-referencement-seo", 0.7),
    entree("/devis-publicite-meta-ads", 0.7),
    entree("/audit-gratuit", 0.7),
    entree("/reserver-un-appel", 0.7),
    /* Pages annexes. */
    entree("/a-propos", 0.5),
    entree("/contact", 0.5),
    entree("/mentions-legales", 0.5, "yearly"),
    /* VOLET 75 — pages légales et l'avis, absentes du sitemap :
       politique de confidentialité (volet 64), Conditions
       Générales (volet 75) et la page « Laisser un avis » sont
       des pages PUBLIQUES indexables — elles rejoignent le
       fichier comme les mentions légales (fréquence « yearly »
       pour les textes légaux). */
    entree("/politique-de-confidentialite", 0.5, "yearly"),
    entree("/conditions-generales", 0.5, "yearly"),
    entree("/laisser-un-avis", 0.5),
    /* Pages projet — une URL réelle par réalisation. */
    ...PROJECTS.map((p) => entree(`/projet/${p.id}`, 0.6)),
  ];
}
