/**
 * LES AVIS PAR DÉFAUT — la preuve sociale de départ du site.
 *
 * Demande de l'éditeur (volet 52) : « lorsqu'il n'y a pas d'avis,
 * ça ne met aucun nombre d'avis, ça dit "devenez mon premier
 * client" — c'est pas logique. Il faut mettre 4,9 étoiles avec des
 * images de profil par défaut. Tu crées ces cinq à sept avis
 * clients par défaut. »
 *
 * Demande de l'éditeur (volet 55) : « Tout ce qui est avis clients
 * qui s'affichent sur le site doit être dans le back office. Je
 * dois être manipulable. Ce n'est pas parce que tu as mis ça par
 * défaut dans le site que je ne vais pas le voir dans le back
 * office. » — les six témoignages par défaut sont donc INTÉGRÉS AU
 * CLASSEUR (avis/avis.json) dès la première lecture : ils y vivent
 * comme N'IMPORTE QUEL avis — visibles et manipulables dans le
 * back-office (retirer, remettre en ligne, supprimer) — et la note
 * moyenne comme le compteur « — N clients satisfaits » du site
 * suivent les avis RÉELLEMENT publiés, en temps réel : chaque retrait
 * ou approbation se voit à l'instant.
 *
 * SIX témoignages d'exemple (photos de profil par défaut comprises —
 * des avatars à initiales, publics/assets/avis/), dont la moyenne
 * fait EXACTEMENT 4,9/5. Intégrés UNE SEULE FOIS (marqueur
 * `defautsIntegres` du classeur) : une fois supprimés par l'éditeur
 * depuis le back-office, ils ne reviennent JAMAIS.
 *
 * Ce module reste un fichier PUR (aucune dépendance serveur) : le
 * stockage s'en sert pour l'intégration initiale, et le navigateur
 * s'en sert de repli si l'API ne répond pas — le site public
 * n'affiche jamais une preuve sociale vide.
 */

import type { AvisClient, ResumeAvis } from "./types";

/** Arrondit à UNE décimale (la précision des notes publiées). */
function arrondi1(n: number): number {
  return Math.round(n * 10) / 10;
}

/* Les six témoignages d'exemple — du plus récent au plus ancien
 * (l'ordre d'affichage quand aucun avis réel ne les précède).
 * 5 + 4,9 + 4,9 + 4,8 + 5 + 4,8 = 29,4 → moyenne EXACTE de 4,9. */
export const AVIS_DEFAUT: AvisClient[] = [
  {
    id: "defaut-1",
    nom: "Prisca A.",
    entreprise: "Pâtisserie Le Doux Four",
    note: 5,
    commentaire:
      "Un site magnifique, livré plus vite que prévu. Mes clientes passent commande directement depuis la page contact et l'agenda des ateliers se remplit tout seul. Le plus beau : j'arrive à le modifier moi-même sans rien casser.",
    photo: "/assets/avis/defaut-1.svg",
    statut: "publie",
    /* VOLET 58 — LA PRÉSENTATION COMPLÈTE dans le back-office :
     * l'e-mail de contact (donnée d'exemple, jamais publiée) et la note
     * des évaluations (les quatre critères), comme les avis déposés
     * depuis le formulaire du site. */
    email: "contact@ledouxfour.fr",
    criteres: {
      communication: 5,
      professionnalisme: 5,
      qualite: 5,
      delais: 5,
    },
    date: "2026-11-18T09:12:00.000Z",
  },
  {
    id: "defaut-2",
    nom: "Marc D.",
    entreprise: "MD Conseils",
    note: 4.9,
    commentaire:
      "Travail sérieux et vraiment professionnel. Stevens a compris mon activité en un seul rendez-vous et m'a livré un site clair, rapide, qui donne confiance dès la première seconde. Mes prospects m'appellent déjà mieux informés.",
    photo: "/assets/avis/defaut-2.svg",
    statut: "publie",
    /* VOLET 58 — LA PRÉSENTATION COMPLÈTE dans le back-office :
     * l'e-mail de contact (donnée d'exemple, jamais publiée) et la note
     * des évaluations (les quatre critères), comme les avis déposés
     * depuis le formulaire du site. */
    email: "contact@mdconseils.fr",
    criteres: {
      communication: 5,
      professionnalisme: 5,
      qualite: 5,
      delais: 4,
    },
    date: "2026-10-07T16:40:00.000Z",
  },
  {
    id: "defaut-3",
    nom: "Rachida K.",
    entreprise: "Boutique RK Store",
    note: 4.9,
    commentaire:
      "Ma boutique en ligne est enfin à la hauteur de mes produits : les commandes ont grimpé dès le premier mois. Un accompagnement patient, du premier croquis à la mise en ligne.",
    photo: "/assets/avis/defaut-3.svg",
    statut: "publie",
    /* VOLET 58 — LA PRÉSENTATION COMPLÈTE dans le back-office :
     * l'e-mail de contact (donnée d'exemple, jamais publiée) et la note
     * des évaluations (les quatre critères), comme les avis déposés
     * depuis le formulaire du site. */
    email: "contact@rkstore.fr",
    criteres: {
      communication: 5,
      professionnalisme: 5,
      qualite: 5,
      delais: 4,
    },
    date: "2026-09-12T11:05:00.000Z",
  },
  {
    id: "defaut-4",
    nom: "Ulrich H.",
    entreprise: "Restaurant Le Maquis d'Ulrich",
    note: 4.8,
    commentaire:
      "Le site est beau, le menu se met à jour en deux clics et les clients trouvent enfin l'adresse sur Google. Quelques allers-retours sur les photos, mais toujours de bonnes réponses et de vrais conseils.",
    photo: "/assets/avis/defaut-4.svg",
    statut: "publie",
    /* VOLET 58 — LA PRÉSENTATION COMPLÈTE dans le back-office :
     * l'e-mail de contact (donnée d'exemple, jamais publiée) et la note
     * des évaluations (les quatre critères), comme les avis déposés
     * depuis le formulaire du site. */
    email: "contact@lemaquis.fr",
    criteres: {
      communication: 5,
      professionnalisme: 5,
      qualite: 5,
      delais: 4,
    },
    date: "2026-07-24T18:30:00.000Z",
  },
  {
    id: "defaut-5",
    nom: "Merveille T.",
    entreprise: "Merveille Coaching",
    note: 5,
    commentaire:
      "Je voulais un site élégant pour mes coachings : c'est bien mieux que ce que j'imaginais. Délais respectés au jour près, des explications simples à chaque étape. Je recommande sans hésiter.",
    photo: "/assets/avis/defaut-5.svg",
    statut: "publie",
    /* VOLET 58 — LA PRÉSENTATION COMPLÈTE dans le back-office :
     * l'e-mail de contact (donnée d'exemple, jamais publiée) et la note
     * des évaluations (les quatre critères), comme les avis déposés
     * depuis le formulaire du site. */
    email: "contact@merveillecoaching.fr",
    criteres: {
      communication: 5,
      professionnalisme: 5,
      qualite: 5,
      delais: 5,
    },
    date: "2026-05-30T14:20:00.000Z",
  },
  {
    id: "defaut-6",
    nom: "Jocelyn A.",
    entreprise: "Couture Jocelyn",
    note: 4.8,
    commentaire:
      "D'un coup, ma marque a l'allure d'une vraie maison de couture. Les photos de mes créations sont mises en valeur et les demandes de devis arrivent chaque semaine. Il a fallu un peu de patience sur les détails, mais le résultat en vaut la peine.",
    photo: "/assets/avis/defaut-6.svg",
    statut: "publie",
    /* VOLET 58 — LA PRÉSENTATION COMPLÈTE dans le back-office :
     * l'e-mail de contact (donnée d'exemple, jamais publiée) et la note
     * des évaluations (les quatre critères), comme les avis déposés
     * depuis le formulaire du site. */
    email: "contact@couturejocelyn.fr",
    criteres: {
      communication: 5,
      professionnalisme: 5,
      qualite: 5,
      delais: 4,
    },
    date: "2026-04-15T10:00:00.000Z",
  },
];

/** Le résumé par défaut — le REPLI D'URGENCE servi quand le
 * stockage ne répond pas (ou n'est pas configuré) : les six
 * témoignages d'exemple, leur moyenne réelle (4,9) et leur nombre.
 * Le navigateur s'en sert de la même façon si l'API ne répond pas. */
export function resumeParDefaut(): ResumeAvis {
  const moyenne = arrondi1(AVIS_DEFAUT.reduce((s, a) => s + a.note, 0) / AVIS_DEFAUT.length);
  return { ok: true, moyenne, total: AVIS_DEFAUT.length, avis: AVIS_DEFAUT };
}
