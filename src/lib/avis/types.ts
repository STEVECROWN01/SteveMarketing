/**
 * LES AVIS CLIENTS DU SITE PUBLIC.
 *
 * Demande de l'éditeur : proposer aux clients de laisser un AVIS
 * (avec étoiles), qui se met à jour AUTOMATIQUEMENT sur le site —
 * note moyenne dans le hero (au-dessus du titre), section
 * témoignages qui n'apparaît que lorsqu'il existe des avis, et
 * gestion complète dans le back-office (voir tout, retirer du site).
 *
 * Les avis vivent dans avis/avis.json du dépôt GitHub privé de
 * stockage. Un avis déposé par un client naît « en attente » : il
 * n'apparaît sur le site qu'une fois PUBLIÉ depuis le back-office.
 *
 * LE LIEN GOOGLE : la page « Laisser un avis » propose AUSSI le lien
 * d'avis Google de l'éditeur (variable d'environnement
 * GOOGLE_AVIS_URL — Google Business Profile → « Demander des avis »
 * → copier le lien court). Les avis LAISSÉS SUR GOOGLE ne peuvent
 * être relus automatiquement QUE via l'API Google Places (clé API +
 * fiche d'établissement vérifiée) ; sans clé, le site collecte les
 * témoignages ici et le lien Google ouvre la fiche dans un nouvel
 * onglet — les deux se complètent.
 */

export type StatutAvis = "en-attente" | "publie" | "rejete" | "supprime";

/** Un avis client. */
export type AvisClient = {
  id: string;
  /** Nom affiché (ex. « Marie D. — Le Gourmet Paris »). */
  nom: string;
  /** Entreprise / contexte (optionnel). */
  entreprise?: string;
  /** Note de 1 à 5 étoiles. */
  note: number;
  /** Le témoignage. */
  commentaire: string;
  /** URL du site réalisé (optionnel). */
  site?: string;
  /** PHOTO DE PROFIL du client (demande de l'éditeur : « on ne peut
   * pas avoir des témoignages sans photos de profil de la personne,
   * du client ») — image compressée côté navigateur puis embarquée
   * en data URL (data:image/jpeg;base64,…), affichée dans la carte
   * du témoignage À GAUCHE du nom et dans les avatars empilés de la
   * preuve sociale (hero + section témoignages). */
  photo?: string;
  statut: StatutAvis;
  date: string;
};

/** Le classeur des avis. */
export type ClasseurAvis = {
  avis: AvisClient[];
};

/** Le résumé public servi au site (hero + témoignages). */
export type ResumeAvis = {
  ok: true;
  /** Note moyenne sur 5 (ex. 4,9) — null si aucun avis publié. */
  moyenne: number | null;
  /** Nombre d'avis publiés. */
  total: number;
  /** Les avis publiés (du plus récent au plus ancien). */
  avis: AvisClient[];
  /** Lien d'avis Google (optionnel — variable GOOGLE_AVIS_URL). */
  lienGoogle?: string;
};
