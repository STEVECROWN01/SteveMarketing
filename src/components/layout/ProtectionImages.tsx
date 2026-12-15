"use client";

import { useEffect } from "react";

/**
 * VOLET 82 — PROTECTION DES IMAGES DU SITE (demande de l'éditeur :
 * « d'habitude, sur le web, un clic droit sur une image permet de
 * la télécharger ou de la copier, et sur mobile un appui long fait
 * pareil. Je veux que tu prennes cette disposition pour notre
 * site : que ce ne soit PAS possible. Toutes les images du site,
 * de toutes les pages — aucune image copiable ou téléchargeable,
 * ni par appui long, ni par clic droit »).
 *
 * Composant SANS RENDU, monté dans le RootLayout : il couvre TOUTES
 * les pages (accueil, pages internes, 404, back-office) et TOUTES
 * les images — y compris celles ajoutées plus tard — par des
 * écouteurs DÉLÉGUÉS en phase de CAPTURE (avant tout autre
 * gestionnaire) :
 *
 * - « contextmenu » (clic droit bureau + appui long Android) :
 *   AUCUN menu sur une image — donc pas de « Enregistrer l'image
 *   sous… », « Copier l'image », « Ouvrir l'image dans un onglet » ;
 * - « dragstart » : l'image ne se laisse plus GLISSER vers le
 *   bureau ou un dossier (l'autre chemin d'enregistrement) ;
 * - CSS global (globals.css) : -webkit-touch-callout: none (pas de
 *   feuille d'appui long iOS), -webkit-user-drag: none et
 *   user-select: none (pas de sélection-copie).
 *
 * Les clics GAUCHE restent INTACTS : les images cliquables du site
 * (photos du hero → témoignages, cartes projet, modales) continuent
 * de fonctionner exactement comme avant. */
export function ProtectionImages() {
  useEffect(() => {
    /* Le menu contextuel est refusé sur les images ET les icônes
     * vectorielles (svg) — le reste de la page garde son menu
     * normal (l'éditeur conserve ses outils de développement). */
    const surMenuContextuel = (e: MouseEvent) => {
      const cible = e.target as Element | null;
      if (cible?.closest("img, svg, [role='img']")) e.preventDefault();
    };
    /* Le glissement d'une image hors de la page est refusé. */
    const surGlissement = (e: DragEvent) => {
      const cible = e.target as Element | null;
      if (cible?.closest("img, svg, [role='img']")) e.preventDefault();
    };
    document.addEventListener("contextmenu", surMenuContextuel, true);
    document.addEventListener("dragstart", surGlissement, true);
    return () => {
      document.removeEventListener("contextmenu", surMenuContextuel, true);
      document.removeEventListener("dragstart", surGlissement, true);
    };
  }, []);
  return null;
}
