/**
 * LES AVIS CLIENTS DU SITE PUBLIC.
 *
 * Demande de l'éditeur : proposer aux clients de laisser un AVIS
 * (avec étoiles et PHOTO DE PROFIL), qui se met à jour
 * AUTOMATIQUEMENT sur le site — note moyenne dans le hero (bloc de
 * preuve sociale au-dessus du titre), section témoignages qui
 * n'apparaît que lorsqu'il existe des avis, et gestion complète
 * dans le back-office.
 *
 * LES AVIS vivent dans avis/avis.json du dépôt GitHub privé de
 * stockage. Un avis déposé par un client naît « en attente » : il
 * n'apparaît sur le site qu'une fois PUBLIÉ depuis le back-office.
 *
 * LE CYCLE DES AVIS (demande de l'éditeur) : tout avis peut être
 * APPROUVÉ (il paraît sur le site) ou RETIRÉ (il quitte le site
 * mais RESTE dans le back-office, section « Retirés », remis en
 * ligne à tout moment). La SUPPRESSION est DÉFINITIVE : l'avis
 * disparaît du site ET du back-office, sans retour — elle demande
 * toujours une confirmation. Même un avis retiré peut être supprimé.
 *
 * TERMINOLOGIE (demande de l'éditeur) : le terme « désapprouvé » a
 * disparu au profit de « RETIRÉ » — le libellé de la section, le
 * badge, le tooltip du bouton (« Retirer ») et celui des avis
 * retirés (« Remettre en ligne ») le disent simplement. La valeur
 * interne du statut (« desapprouve », dans le classeur enregistré)
 * ne change pas : les données déjà stockées restent lisibles.
 *
 * L'E-MAIL DE CONTACT (demande de l'éditeur) : le formulaire public
 * exige l'adresse e-mail du client — elle ne sert QU'À LE
 * RECONTACTER et n'est JAMAIS affichée sur le site public :
 * réservée au back-office (elle est retirée du résumé public).
 *
 * L'ÉVALUATION DÉTAILLÉE (demande de l'éditeur) : à côté du
 * formulaire, le client note quatre critères (communication,
 * professionnalisme, qualité du travail livré, respect des délais)
 * — l'ensemble de ces évaluations complète la note globale publiée.
 */

/* La valeur « desapprouve » est l'identifiant interne historique du
 * statut RETIRÉ (affiché « Retiré » partout dans le back-office). */
export type StatutAvis = "en-attente" | "publie" | "desapprouve";

/** L'évaluation détaillée du travail réalisé — chaque critère noté
 * de 1 à 5 étoiles (formulaire public, à côté des champs). */
export type CriteresAvis = {
  communication: number;
  professionnalisme: number;
  /** La qualité du travail livré. */
  qualite: number;
  /** Le respect des délais. */
  delais: number;
};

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
  /** PHOTO DE PROFIL du client (data URL JPEG carrée ~256 px,
   * compressée par le navigateur — ~15-25 Ko). Affichée dans la
   * carte du témoignage À GAUCHE du nom ; sans photo (ou image
   * cassée), la carte retombe sur les INITIALES du client. */
  photo?: string;
  /** L'ADRESSE E-MAIL du client — OBLIGATOIRE au dépôt mais JAMAIS
   * publiée : elle sert uniquement à recontacter le client et ne
   * quitte jamais le back-office (retirée du résumé public). */
  email?: string;
  /** L'ÉVALUATION DÉTAILLÉE (critères notés 1 à 5) — collectée à
   * côté du formulaire, consultée dans le back-office. */
  criteres?: CriteresAvis;
  statut: StatutAvis;
  date: string;
};

/** Le classeur des avis. */
export type ClasseurAvis = {
  avis: AvisClient[];
  /** Les TÉMOIGNAGES PAR DÉFAUT ont été intégrés au classeur (une
   * seule fois) : ils vivent ensuite comme N'IMPORTE QUEL avis —
   * visibles et manipulables dans le back-office, retirables,
   * supprimables — et ne REVIENNENT jamais une fois supprimés. */
  defautsIntegres?: boolean;
};

/** Le résumé public servi au site (hero + témoignages) — SANS les
 * e-mails (jamais publics). */
export type ResumeAvis = {
  ok: true;
  /** Note moyenne sur 5 (ex. 4,9) — null si aucun avis publié. */
  moyenne: number | null;
  /** Nombre d'avis publiés. */
  total: number;
  /** Les avis publiés (du plus récent au plus ancien), sans e-mail. */
  avis: AvisClient[];
};
