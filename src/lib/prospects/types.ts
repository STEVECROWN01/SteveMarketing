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

/** Le suivi d'un prospect — LE STATUT DU TABLEAU (demande de
 * l'éditeur, volet 55 : les deux colonnes à cocher « Contacté » /
 * « Converti » sont devenues UNE SEULE COLONNE « Statut » avec un
 * menu déroulant) :
 * - « A contacter » (par défaut) — le dropdown prend la COULEUR
 *   GRISE ;
 * - « Intéressé » — VERT PUR ;
 * - « Pas intéressé » — ROUGE ;
 * - « RDV pris » — JAUNE ;
 * - « Signé » — VERT, et après 2 secondes le prospect est
 *   automatiquement TRANSFÉRÉ dans l'espace Clients ;
 * - « A relancer » — ORANGE PUR. */
export type StatutProspect =
  | "a-contacter"
  | "interesse"
  | "pas-interesse"
  | "rdv-pris"
  | "signe"
  | "a-relancer";

/** Les statuts du menu déroulant, dans l'ordre du travail de
 * prospection — `texte` est la couleur de lisibilité posée sur le
 * fond coloré du dropdown. */
export const STATUTS_PROSPECT: {
  cle: StatutProspect;
  libelle: string;
  couleur: string;
  texte: string;
}[] = [
  /* « A contacter » — gris PLUS SOMBRE (demande de l'éditeur,
   * volet 58 : « cette couleur grise façon blanche, ce qui fait
   * que le texte n'est pas lisible… rends cette couleur grise-là
   * un peu plus sombre pour que le texte puisse être lisible »). */
  { cle: "a-contacter", libelle: "A contacter", couleur: "#4b5563", texte: "#ffffff" },
  { cle: "interesse", libelle: "Intéressé", couleur: "#22c55e", texte: "#0d3b1e" },
  { cle: "pas-interesse", libelle: "Pas intéressé", couleur: "#ef4444", texte: "#ffffff" },
  { cle: "rdv-pris", libelle: "RDV pris", couleur: "#facc15", texte: "#3b2f05" },
  { cle: "signe", libelle: "Signé", couleur: "#22c55e", texte: "#0d3b1e" },
  { cle: "a-relancer", libelle: "A relancer", couleur: "#f97316", texte: "#3b1d05" },
];

/** Le libellé affiché d'un statut. */
export function statutLibelle(cle: StatutProspect): string {
  return STATUTS_PROSPECT.find((s) => s.cle === cle)?.libelle ?? cle;
}

/** La couleur d'un statut (le fond du dropdown). */
export function statutCouleur(cle: StatutProspect): string {
  return STATUTS_PROSPECT.find((s) => s.cle === cle)?.couleur ?? "#6b7280";
}

/** La couleur de lisibilité d'un statut (le texte du dropdown). */
export function statutTexte(cle: StatutProspect): string {
  return STATUTS_PROSPECT.find((s) => s.cle === cle)?.texte ?? "#ffffff";
}

/** LA MIGRATION d'un prospect lu dans le classeur vers le statut
 * du menu déroulant : les ANCIENS statuts et les anciennes coches
 * « Contacté » / « Converti » (avant le volet 55) deviennent le
 * statut équivalent — un prospect contacté sans suite est « A
 * relancer », un RDV accepté ou tenu est « RDV pris », un perdu est
 * « Pas intéressé », un signé ou converti est « Signé ». */
export function migrerStatutProspect(p: {
  statut?: string;
  contacte?: boolean;
  converti?: boolean;
  signe?: boolean;
}): StatutProspect {
  const brut = p.statut as string | undefined;
  if (
    brut === "a-contacter" ||
    brut === "interesse" ||
    brut === "pas-interesse" ||
    brut === "rdv-pris" ||
    brut === "signe" ||
    brut === "a-relancer"
  ) {
    return brut;
  }
  if (p.signe || p.converti || brut === "converti") return "signe";
  if (brut === "rdv-accepte" || brut === "rdv-tenu") return "rdv-pris";
  if (brut === "perdu") return "pas-interesse";
  if (p.contacte || brut === "contacte") return "a-relancer";
  return "a-contacter";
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
  /** Le suivi du prospect — LE STATUT DU MENU DÉROULANT du tableau
   * (volet 55) : « A contacter » par défaut, « Intéressé », « Pas
   * intéressé », « RDV pris », « Signé » (transfert automatique vers
   * l'espace Clients après 2 secondes) ou « A relancer ». */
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
  /** ANCIEN SUIVI COMMERCIAL EN COCHES (avant le volet 55 : les deux
   * colonnes « Contacté » / « Converti » sont devenues la colonne
   * « Statut ») — ces champs ne servent plus qu'à la MIGRATION des
   * données historiques (migrerStatutProspect) et à l'historique du
   * prospect devenu client. */
  contacte?: boolean;
  converti?: boolean;
  /** SIGNÉ : le prospect est devenu CLIENT — il est TRANSFÉRÉ vers
   * l'espace Clients (depuis le rapport, ou automatiquement 2
   * secondes après le choix de « Signé » dans le menu déroulant). */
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
export type StatutClient = "nouveau" | "demarre" | "en-cours" | "livre" | "termine";

/* LES STATUTS DU PROJET CLIENT (demande de l'éditeur, volet 58) : le
 * vocabulaire est « PROJET » partout — « Projet en cours » (plus
 * jamais « Chantier en cours »), « Projet livré » (plus jamais
 * « Travail livré ») — et une NOUVELLE option « Projet démarré ».
 * Les BOUTONS sont organisés comme ceux de l'espace Prospects : un
 * menu déroulant au FOND COLORÉ (texte lisible), couleurs adaptées
 * au sens de chaque statut. */
export const STATUTS_CLIENT: { cle: StatutClient; libelle: string; couleur: string; texte: string }[] = [
  { cle: "nouveau", libelle: "Nouveau client", couleur: "#4b5563", texte: "#ffffff" },
  { cle: "demarre", libelle: "Projet démarré", couleur: "#3b82f6", texte: "#ffffff" },
  { cle: "en-cours", libelle: "Projet en cours", couleur: "#facc15", texte: "#3b2f05" },
  { cle: "livre", libelle: "Projet livré", couleur: "#22c55e", texte: "#0d3b1e" },
  { cle: "termine", libelle: "Terminé", couleur: "#e4e4e4", texte: "#1c1c1c" },
];

export function statutClientLibelle(cle: StatutClient): string {
  return STATUTS_CLIENT.find((s) => s.cle === cle)?.libelle ?? cle;
}

/** La couleur d'un statut client (le fond du dropdown). */
export function statutClientCouleur(cle: StatutClient): string {
  return STATUTS_CLIENT.find((s) => s.cle === cle)?.couleur ?? "#4b5563";
}

/** La couleur de lisibilité d'un statut client (le texte). */
export function statutClientTexte(cle: StatutClient): string {
  return STATUTS_CLIENT.find((s) => s.cle === cle)?.texte ?? "#ffffff";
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
  /** L'ADRESSE GÉOGRAPHIQUE du client (demande de l'éditeur, volet
   * 58 : la colonne « Ville » devient la colonne « Adresse » —
   * cliquable, elle ouvre Google Maps pour localiser le client). */
  adresse?: string;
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
  /* LES DOCUMENTS LIÉS par type (demande de l'éditeur, volet 58 :
   * la colonne « Devis » devient la colonne « Doc » — un menu
   * déroulant qui ouvre le document en aperçu, ou propose de le
   * LIER s'il ne l'est pas encore). L'identifiant du document
   * (documents du back-office) par type. */
  docsLies?: { proposition?: string; devis?: string; facture?: string };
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