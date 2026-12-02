/**
 * OUTILS DE SCRAPING POUR LA PROSPECTION.
 *
 * Trois outils de prospection (Google Maps, Instagram, LinkedIn) :
 * - fiches d'entreprises PAR LIEU ET PAR NICHE (outil « Google Maps ») ;
 * - pages d'entreprises Instagram (bio, catégorie, email, site web…) ;
 * - pages d'entreprises LinkedIn (industrie, employés, siège, site…).
 *
 * Champs demandés par l'éditeur, pour CHAQUE outil (ceux disponibles
 * selon la source) : nom de l'entreprise, ce qu'elle fait (niche /
 * bio), localisation (pays au minimum), email, téléphone, lien * site web, nombre d'employés — plus le FILTRE « avec site web /
 * sans site web » : c'est en fonction de ce filtre que l'outil scrape.
 */

/** Filtre « site web » : ce que l'outil doit renvoyer. */
export type FiltreSiteWeb = "tous" | "avec" | "sans";

/** Une entreprise prospectée par un outil de scraping. */
export type EntrepriseScraped = {
  /** Outil d'origine. */
  source: "google-maps" | "instagram" | "linkedin";
  /** Nom de l'entreprise. */
  nom: string;
  /** Ce que fait l'entreprise : catégorie / industrie / niche. */
  niche: string;
  /** clé de la niche du fichier de prospection quand la
   * recherche en partait (ex. « #11 ») : sert à adapter le message
   * personnalisé envoyé au prospect. */
  nicheProspection?: string;
  /** Description / bio (ce que fait l'entreprise). */
  bio?: string;
  /** Localisation : ville, quartier… au minimum le pays. */
  localisation?: string;
  /** Pays seul (quand disponible séparément). */
  pays?: string;
  /** adresse complète de l'entreprise (quand disponible). */
  adresse?: string;
  /** Numéro de téléphone (si disponible). */
  telephone?: string;
  /** Adresse email (si disponible). */
  email?: string;
  /** Lien du site web de l'entreprise (si disponible). */
  siteWeb?: string;
  /** Nombre d'employés (LinkedIn) ou taille d'audience, si connu. */
  employes?: string;
  /** nom du dirigeant / propriétaire de l'entreprise
   * (recherché sur son site web — « s'il le trouve » ; sinon absent
   * et l'espace affiche « Non trouvé »). */
  dirigeant?: string;
  /** horaires d'ouverture (quand disponibles). */
  horaires?: string;
  /** NOTE GOOGLE de l'entreprise (étoiles sur 5 — fiches Google
   * Maps) : la réputation du prospect. */
  noteGoogle?: number;
  /** NOMBRE D'AVIS GOOGLE de l'entreprise. */
  avisGoogle?: number;
  /** LIEN GOOGLE MAPS localisant l'entreprise : l'adresse est
   * CLIQUABLE et ouvre Google Maps directement sur le lieu
   * (demande de l'éditeur : « quand on clique dessus, ça doit nous
   * amener directement dans Google Maps en localisant ça »). */
  lienLocalisation?: string;
  /** ancienneté de l'entreprise : depuis quand elle
   * existe (quand la source la publie). */
  anciennete?: string;
  /** Identifiant public (username Instagram / slug LinkedIn). */
  contact?: string;
  /** Lien de la fiche d'origine (page publique). */
  urlSource?: string;
  /** RÉSEAUX SOCIAUX de l'entreprise détectés
   * sur son site web (liens <a> et JSON-LD sameAs) — comme les
   * enrichissements des meilleurs scrapeurs (Outscraper, Apify,
   * GoHighLevel) : Facebook, Instagram, LinkedIn, X, TikTok,
   * YouTube. */
  reseauxSociaux?: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    x?: string;
    tiktok?: string;
    youtube?: string;
  };
  /** SCORE PROSPECT composite (modèle GoHighLevel
   * « Prospect Score ») : priorité du prospect pour la prospection,
   * de 0 à 100 — combine l'absence de site, le diagnostic de son
   * site, sa joignabilité (email, téléphone), l'ancienneté et les
   * réseaux sociaux. Calculé pour TOUTE entreprise scrapée. */
  scoreProspect?: number;
  /** diagnostic de la qualité du site web (quand la
   * page d'accueil a pu être lue) : plateforme, année de mise à
   * jour, HTTPS, mobile, score 0-100, verdict et problèmes —
   * c'est le « pourquoi ce prospect a besoin de vous ». */
  qualiteSite?: import("./qualite-site").QualiteSite;
  /** le site web existe mais NE RÉPOND PAS
   * (délai dépassé, erreur serveur) : c'est un site CASSÉ — exactement
   * la cible demandée par l'éditeur (« des sites web qui ne
   * répondent pas, qui sont broken »). Positionné quand le
   * diagnostic a été TENTÉ et a échoué. */
  siteMuet?: boolean;
  /** le site web est VIVANT mais PROTÉGÉ contre les robots
   * (403/429 Cloudflare…) : il s'ouvre très bien dans un
   * navigateur — il n'est PAS cassé, mais son contenu n'a pas pu
   * être lu automatiquement (demande de l'éditeur : « ça dit que
   * le site ne répond pas mais quand moi je clique sur l'URL, le
   * site s'ouvre »). */
  siteProtege?: boolean;
  /** Le site web est-il présent ? (calculé par l'outil) */
  siteWebPresent: boolean;
  /** ÉTOILE « ÉPINGLÉ POUR MOI » : marquée dans les résultats de
   * scraping, elle SURVIT À L'IMPORT — le prospect arrive dans
   * l'espace Prospects déjà épinglé (demande de l'éditeur). */
  epingle?: boolean;
};

/** Réponse commune des trois outils. */
export type ResultatScraping = {
  ok: boolean;
  /** Entreprises APRÈS application du filtre « site web ». */
  entreprises: EntrepriseScraped[];
  /** Total trouvé AVANT le filtre. */
  totalTrouvees: number;
  /** Combien n'ont PAS de site web (prospection). */
  sansSiteWeb: number;
  /** Message d'information (source partielle, moteur indisponible…). */
  avertissement?: string;
  /** Message d'erreur fatale (si ok = false). */
  erreur?: string;
};