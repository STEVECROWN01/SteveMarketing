"use client";

import React from "react";

/**
 * VOLET 67 — L'AVATAR PAR DÉFAUT D'UN AVIS SANS PHOTO DE PROFIL
 * (demande de l'éditeur : « quand la photo de profil n'est pas
 * ajoutée à travers l'adresse email qui a été remplie, on récupère
 * la photo de profil Google de cette adresse email et c'est ça qui
 * sera affiché. Ou bien on ajoute un truc par défaut que la manière
 * dont Google le fait et c'est la photo de profil, un truc comme
 * avec le symbole du nom, un peu comme les photos de profil par
 * défaut qui sont au niveau des avis sur le site, ce genre »).
 *
 * GOOGLE NE FOURNIT PAS les photos de profil par adresse e-mail à
 * des tiers — aucune API publique ne l'autorise, et l'adresse e-mail
 * d'un avis est de toute façon JAMAIS publiée sur le site (elle ne
 * sert qu'à recontacter le client). C'est donc le « OU BIEN » qui
 * est implémenté : l'avatar par défaut à la manière de Google, AVEC
 * LE SYMBOLE DU NOM — les initiales du client en blanc sur un
 * dégradé coloré DÉTERMINISTE (le même nom porte toujours le même
 * dégradé), exactement comme les photos de profil par défaut des
 * avis du site (public/assets/avis/defaut-*.svg : dégradé bicolore
 * + initiales blanches en gras).
 *
 * Quand le client ajoute sa photo, c'est ELLE qui s'affiche — cet
 * avatar ne vit que pour les avis SANS photo. Partagé par le mur
 * des témoignages (cartes + pied de la fenêtre) et la preuve
 * sociale du hero (avatars empilés + mention du bas).
 */

/* Les six dégradés des avatars par défaut du site (defaut-1..6) :
 * le même registre coloré, du violet-indigo au vert en passant par
 * le teal, l'ambre, le rose et le bleu. */
const DEGRADES: readonly (readonly [string, string])[] = [
  ["#6366F1", "#4338CA"],
  ["#14B8A6", "#0F766E"],
  ["#F59E0B", "#D97706"],
  ["#EC4899", "#BE185D"],
  ["#3B82F6", "#1D4ED8"],
  ["#84CC16", "#4D7C0F"],
];

/** Le dégradé d'un nom — DÉTERMINISTE : la somme des codes des
 * lettres choisit le dégradé ; le même nom le porte toujours. */
function degradeDuNom(nom: string): readonly [string, string] {
  let somme = 0;
  for (let i = 0; i < nom.length; i++) somme += nom.charCodeAt(i);
  return DEGRADES[somme % DEGRADES.length];
}

/** L'avatar par défaut : initiales blanches en gras sur un dégradé
 * bicolore — `classe` porte la taille et la police (comme
 * PhotoTemoignage), `habillage` les classes d'entourage du thème
 * (bordure, survol). */
export function AvatarDefaut({
  nom,
  classe = "h-10 w-10 text-sm",
  habillage = "",
}: {
  nom: string;
  classe?: string;
  habillage?: string;
}) {
  const initiales = nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m.charAt(0).toUpperCase())
    .join("");
  const [debut, fin] = degradeDuNom(nom);
  return (
    <span
      aria-hidden="true"
      className={`flex ${classe} ${habillage} shrink-0 items-center justify-center rounded-full font-semibold text-white`}
      style={{ background: `linear-gradient(135deg, ${debut} 0%, ${fin} 100%)` }}
    >
      {initiales || "—"}
    </span>
  );
}
