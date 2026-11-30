import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { PILLIERS } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  /* VOLET 38 (30/11/2026) — TROIS ENTRÉES INDEXABLES.
   * Historique : le site étant une application à routage par fragment
   * (#/methode, #/contact…), les crawleurs ignorent les fragments —
   * le sitemap honnête était d'une seule entrée, la racine (audit
   * serveur du 19/11). Les pages piliers SEO du volet 38 sont de
   * VRAIES ROUTES statiques, indexables chacune sous sa propre URL :
   *   /conception-site-web  — pilier « conception de site web »
   *   /refonte-site-web     — pilier « refonte de site web »
   * La racine reste l'entrée prioritaire : elle porte l'application
   * complète. Les pages virtuelles restent atteignables par la
   * navigation sur l'URL racine. lastModified : date du build. */
  return [
    {
      url: `${SITE.url}/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${SITE.url}${PILLIERS.conception}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE.url}${PILLIERS.refonte}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
  ];
}
