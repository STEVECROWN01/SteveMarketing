import type { MetadataRoute } from "next";
import { SITE, PROJECTS } from "@/lib/site";
import { PILLIERS } from "@/lib/seo";
import { CHEMINS_PUBLICS } from "@/lib/routes";

export default function sitemap(): MetadataRoute.Sitemap {
  /* VOLET 40 (30/11/2026) — URLs RÉELLES : LE SITEMAP COMPLET.
   *
   * Historique : le site vivait en routage par fragment (#/methode,
   * #/contact…) — les crawleurs ignorent les fragments, le sitemap
   * honnête ne comptait que la racine (puis les deux pages piliers
   * du volet 38, seules vraies routes). La migration du volet 40
   * donne à CHAQUE page sa propre URL servie côté serveur : elles
   * entrent TOUTES au sitemap.
   *
   * Priorités éditoriales : racine (1) > piliers SEO ciblés (0.9) >
   * pages de service (0.8) > pages de conversion (0.7) > pages
   * annexes (0.5). /admin est un espace privé : HORS sitemap et
   * noindex (voir la route attrape-tout). Les pages projet suivent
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
    /* Pages piliers SEO (volet 38) — ciblent les requêtes
     * « conception de site web » et « refonte de site web ». */
    entree(PILLIERS.conception, 0.9),
    entree(PILLIERS.refonte, 0.9),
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
    /* Pages projet — une URL réelle par réalisation. */
    ...PROJECTS.map((p) => entree(`/projet/${p.id}`, 0.6)),
  ];
}
