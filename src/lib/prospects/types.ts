/**
 * L'ESPACE « PROSPECTS » DU BACK-OFFICE.
 *
 * Demande de l'éditeur : les résultats de scraping SÉLECTIONNÉS sont
 * importés dans un espace dédié qui présente TOUS les prospects dans
 * un tableau façon Excel (entreprise, dirigeant, email, téléphone,
 * adresse, site web, message personnalisé, suivi RDV / converti…).
 * Chaque ensemble importé en un clic forme un LOT, séparé * suivant par une ligne en gras plus claire, avec la date et l'heure
 * d'importation affichées VERTICALEMENT au début du lot.
 *
 * Les données sont SAUVEGARDÉES dans le dépôt GitHub privé de
 * stockage du back-office : le fichier prospects/prospects.json
 * (source de vérité de l'espace) et le classeur prospects/
 * prospects.xlsx, MIS À JOUR à chaque import (jamais un nouveau
 * fichier) — on ne perd jamais les données.
 */

import type { EntrepriseScraped } from "@/lib/scraping/types";
import type { QualiteSite } from "@/lib/scraping/qualite-site";

/** Le suivi d'un prospect : contacté, rendez-vous, conversion. */
export type StatutProspect =
  | "non-contacte"
  | "contacte"
  | "rdv-accepte"
  | "rdv-tenu"
  | "converti"
  | "perdu";

/** Les statuts du suivi, dans l'ordre du travail de prospection. */
export const STATUTS_PROSPECT: { cle: StatutProspect; libelle: string; couleur: string }[] = [
  { cle: "non-contacte", libelle: "Non contacté", couleur: "#c8c8c8" },
  { cle: "contacte", libelle: "Contacté", couleur: "#86efac" },
  { cle: "rdv-accepte", libelle: "RDV accepté", couleur: "#a3c4ff" },
  { cle: "rdv-tenu", libelle: "RDV tenu", couleur: "#ffe9a3" },
  { cle: "converti", libelle: "Converti", couleur: "#22c55e" },
  { cle: "perdu", libelle: "Perdu", couleur: "#ff8080" },
];

/** Le libellé affiché d'un statut. */
export function statutLibelle(cle: StatutProspect): string {
  return STATUTS_PROSPECT.find((s) => s.cle === cle)?.libelle ?? cle;
}

/** La couleur d'un statut (points, pastilles). */
export function statutCouleur(cle: StatutProspect): string {
  return STATUTS_PROSPECT.find((s) => s.cle === cle)?.couleur ?? "#c8c8c8";
}

/** Un prospect enregistré dans l'espace Prospects. */
export type ProspectEnregistre = {
  /** Identifiant stable (lot + index). */
  id: string;
  /** Nom de l'entreprise. */
  nom: string;
  /** Ce que fait l'entreprise (niche scrapée). */
  niche: string;
  /** Clé de la niche du fichier de prospection (ex. « #11 »). */
  nicheProspection?: string;
  /** Nom du dirigeant / propriétaire — « Non trouvé » si absent. */
  dirigeant?: string;
  /** Email de l'entreprise. */
  email?: string;
  /** Téléphone de l'entreprise. */
  telephone?: string;
  /** Adresse de localisation. */
  adresse?: string;
  /** Ville / quartier. */
  localisation?: string;
  /** Pays. */
  pays?: string;
  /** Site web. */
  siteWeb?: string;
  /** Horaires d'ouverture. */
  horaires?: string;
  /** Depuis quand l'entreprise existe. */
  anciennete?: string;
  /** Nombre d'employés. */
  employes?: string;
  /** Note Google (étoiles) au moment du scraping. */
  noteGoogle?: number;
  /** Nombre d'avis Google au moment du scraping. */
  avisGoogle?: number;
  /** Lien direct de la fiche Google Maps de l'entreprise. */
  lienLocalisation?: string;
  /** Le site existe mais est PROTÉGÉ contre la lecture automatique. */
  siteProtege?: boolean;
  /** Ce que fait l'entreprise (bio). */
  bio?: string;
  /** Le suivi du prospect. */
  statut: StatutProspect;
  /** Outil d'origine du scraping — ou « manuel » pour un prospect
   * ajouté à la main depuis l'espace. */
  source: EntrepriseScraped["source"] | "manuel";
  /** Fiche d'origine. */
  urlSource?: string;
  /** diagnostic de la qualité du site web au moment * scraping (plateforme, année, score, verdict, problèmes) : le
   * « pourquoi ce prospect a besoin de vous » suit le prospect
   * jusque dans le classeur Excel. */
  qualiteSite?: QualiteSite;
  /** le site existait mais NE RÉPOND PAS au moment * scraping (site cassé) : suit le prospect comme le diagnostic. */
  siteMuet?: boolean;
  /** réseaux sociaux de l'entreprise détectés sur son
   * site (Facebook, Instagram, LinkedIn, X, TikTok, YouTube) :
   * ils suivent le prospect dans le classeur. */
  reseauxSociaux?: import("@/lib/scraping/types").EntrepriseScraped["reseauxSociaux"];
  /** SCORE PROSPECT composite (0-100) au moment de
   * l'import : la priorité de prospection du prospect. */
  scoreProspect?: number;
  /** SUIVI COMMERCIAL EN COLONNES DU TABLEAU : « Contacté »
   * (premier contact effectué) et « Converti » (le prospect a
   * accepté le projet). Chaque coche est auto-enregistrée dans
   * l'espace ET dans le classeur Excel GitHub. */
  contacte?: boolean;
  converti?: boolean;
  /** SIGNÉ : le prospect est devenu CLIENT — la coche passe
   * par la modale de choix du devis correspondant, puis le
   * prospect QUITTE l'espace pour l'ESPACE CLIENTS. */
  signe?: boolean;
  /** Le numéro du devis correspondant à la signature. */
  devisLie?: string;
  /** Date de signature (ISO). */
  signeLe?: string;
  /** ÉPINGLÉ : le prospect mis de côté par une étoile — il suit
   * l'éditeur (filtre « Prospects épinglés », épinglage depuis la
   * ligne du tableau ou depuis l'entête du rapport). */
  epingle?: boolean;
  /** NOTE PERSONNELLE de l'éditeur sur ce prospect : les défauts
   * constatés en visitant MANUELLEMENT le site (lagunes, failles,
   * détails à corriger) — relue au moment de contacter le prospect
   * pour savoir quoi dire. Enregistrée avec le prospect. */
  note?: string;
  /** Date d'import dans l'espace (ISO). */
  importeLe: string;
};

/** Un ensemble de prospects importés en un clic (un lot). */
export type LotProspects = {
  /** Identifiant du lot. */
  id: string;
  /** Date et heure d'importation (ISO). */
  importeLe: string;
  /** La niche / la recherche d'origine, pour mémoire. */
  intitule: string;
  /** Les prospects du lot. */
  prospects: ProspectEnregistre[];
};

/** Le classeur des prospects : la liste des lots, du plus récent au
 * plus ancien. */
export type ClasseurProspects = {
  lots: LotProspects[];
};

/* ------------------------------------------------------------------
 * L'ESPACE « CLIENTS » — les prospects SIGNÉS (devenus clients) et
 * les clients ajoutés à la main. Même esprit que l'espace
 * Prospects : les données vivent dans clients/clients.json (dépôt
 * GitHub privé de stockage) et suivent le client jusqu'au travail
 * livré (URL + captures, publication portfolio).
 * ------------------------------------------------------------------ */

/** Le suivi d'un client : les étapes de la vie du chantier. */
export type StatutClient = "nouveau" | "en-cours" | "livre" | "termine";

export const STATUTS_CLIENT: { cle: StatutClient; libelle: string; couleur: string }[] = [
  { cle: "nouveau", libelle: "Nouveau client", couleur: "#86efac" },
  { cle: "en-cours", libelle: "Chantier en cours", couleur: "#a3c4ff" },
  { cle: "livre", libelle: "Travail livré", couleur: "#ffe9a3" },
  { cle: "termine", libelle: "Terminé", couleur: "#e4e4e4" },
];

export function statutClientLibelle(cle: StatutClient): string {
  return STATUTS_CLIENT.find((s) => s.cle === cle)?.libelle ?? cle;
}

/** Le travail livré au client (URL + captures + publication). */
export type TravailClient = {
  url: string;
  titre?: string;
  description?: string;
  /** Capture ordinateur (base64 WebP — même forme que le portfolio). */
  desktop?: { data: string; mime: string } | null;
  /** Capture mobile (base64 WebP). */
  mobile?: { data: string; mime: string } | null;
  /** Publié dans le portfolio du site public ? */
  publiePortfolio?: boolean;
  ajouteLe: string;
};

/** Un client de l'espace Clients. */
export type ClientEnregistre = {
  /** Identifiant stable. */
  id: string;
  /** Date de création (ISO). */
  creeLe: string;
  /** « prospect » (signé depuis l'espace Prospects) ou « manuel ». */
  origine: "prospect" | "manuel";
  /** Le prospect d'origine, conservé pour l'historique complet. */
  prospect?: ProspectEnregistre;
  /** Nom du client (contact ou professionnel). */
  nom: string;
  /** Nom de l'entreprise si professionnel. */
  entreprise?: string;
  /** Ville (France si possible). */
  ville?: string;
  /** Pays. */
  pays?: string;
  /** Téléphone. */
  telephone?: string;
  /** Email. */
  email?: string;
  /** Ce que fait le client / son domaine d'activité. */
  activite?: string;
  /** Où le client a été trouvé : LinkedIn, Facebook, vie active,
   * prospection scraping Google / LinkedIn / Instagram… */
  source?: string;
  /** Site web éventuel. */
  siteWeb?: string;
  /** Le NOUVEAU site créé pour ce client (l'URL du travail livré). */
  nouveauSiteWeb?: string;
  /** Le numéro du devis signé correspondant. */
  devisNumero?: string;
  /** Le suivi du chantier. */
  statut: StatutClient;
  /** Notes libres. */
  notes?: string;
  /** Le travail livré (URL + captures). */
  travail?: TravailClient;
};

/** Le classeur des clients. */
export type ClasseurClients = {
  clients: ClientEnregistre[];
};