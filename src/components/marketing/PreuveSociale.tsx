"use client";

import React from "react";
import { Star, UserRound } from "lucide-react";
import { useT } from "@/i18n";
import { useResumeAvis } from "@/lib/avis/client";
import { AvatarDefaut } from "@/components/marketing/AvatarDefaut";

/**
 * LA PREUVE SOCIALE — le bloc d'avis clients AU-DESSUS DU TITRE DU
 * HERO et SOUS LE TITRE de la section témoignages : les PHOTOS DE
 * PROFIL des derniers clients publiés empilées | les CINQ ÉTOILES
 * jaunes remplies au prorata de la MOYENNE RÉELLE | la note « X,X/5 »
 * et « — N clients satisfaits ». Un SEUL composant pour les deux
 * emplacements (demande de l'éditeur, volet 54) : mêmes dimensions
 * réduites partout — pastilles 20 px, étoiles 12 px, textes 10/11 px,
 * 6 px seulement de chaque côté du trait vertical de séparation.
 *
 * LA NOTE « X,X/5 » ET « — N CLIENTS SATISFAITS » (demande de
 * l'éditeur, volet 54 : « la note doit être sur cinq — au lieu de
 * 4,9 par exemple, ça doit être 4,9/5. Au niveau du nombre de
 * clients affiché en dessous, ça doit être par exemple 6 clients
 * satisfaits et non 6 clients simplement »). L'espace entre les deux
 * lignes (note / nombre de clients) est resserré (demande du même
 * volet).
 *
 * EXCLUSIVEMENT DANS SA COULEUR ORIGINALE (demande de
 * l'éditeur, volet 57 : « je veux que le bloc d'avis au-dessus du
 * titre du hero soit exclusivement dans sa couleur originale ») :
 * fini le noir et blanc du volet 54 (niveaux de gris + couleurs
 * révélées au survol) — les photos de profil ET les étoiles
 * jaunes vivent TOUJOURS dans leurs vraies couleurs, dans le hero
 * comme dans la section témoignages, SANS AUCUN filtre.
 * Le bloc reste en `w-fit` (sa largeur est exactement son
 * contenu visible).
 *
 * LA NOTE, LE « /5 » ET « — N CLIENTS SATISFAITS » EN BLANC PUR
 * (demande de l'éditeur, volet 55 : « tu as mis la portion sur cinq
 * en gris ainsi que le texte du nombre de clients satisfaits,
 * tandis que la note est pure — la note, le sur cinq et le texte
 * du nombre de clients doivent être purs comme la note »).
 *
 * Sans aucun avis publié, le bloc DISPARAÎT (jamais de fausse
 * preuve sociale) ; mise à jour AUTOMATIQUE en temps réel dès
 * qu'un avis est publié, retiré ou supprimé depuis le back-office.
 *
 * LE GROUPE DE PHOTOS DE PROFIL CLIQUABLE (volet 59, demande de
 * l'éditeur : « les photos de profil qui sont groupées à gauche du
 * trait vertical […] lorsqu'on clique dessus, ça doit nous amener,
 * ça doit scroller la page jusqu'au niveau de la section des
 * témoignages ») : la prop `onClicPhotos` ne rend CLIQUABLE que le
 * GROUPE DE PHOTOS — JAMAIS le bloc des étoiles et du nombre de
 * clients satisfaits à droite du trait (« Non, non, non, je parle
 * bien précisément sur les photos de profil »). Utilisé dans le
 * HERO et dans le FOOTER (volet 59 : le bloc vit aussi sous la
 * mention du footer, mêmes photos cliquables) ; le bloc DANS la
 * section témoignages ne le passe pas (scroller vers soi-même
 * n'aurait pas de sens).
 */
export function PreuveSocialeAvis({ onClicPhotos, tone = "dark" }: { onClicPhotos?: () => void; tone?: "dark" | "light" } = {}) {
  const { tf } = useT();
  const { resume: resumeAvis, chargement } = useResumeAvis();
  const resume = resumeAvis ?? { ok: true as const, moyenne: null, total: 0, avis: [] };

  /* VOLET 78 — LE TON DU BLOC SUIT LE FOND DE SA SECTION : « dark »
   * (défaut — hero et pied de page, fonds noirs : textes gris
   * clair / blanc) ou « light » (section Témoignages, désormais
   * sur le fond gris de « QUI SUIS-JE ? » : textes gris foncé /
   * noir). */
  const couleurTexte = tone === "light" ? "text-[#525252]" : "text-[#c8c8c8]";
  const couleurNote = tone === "light" ? "text-[#1c1c1c]" : "text-white";

  /* AUCUN AVIS PUBLIÉ (l'éditeur a tout retiré) : pas de bloc du
   * tout — jamais un faux nombre, jamais un faux vide qui clignote. */
  if (!chargement && resume.total === 0) return null;
  const moyenne = resume.moyenne;

  /* PENDANT LE CHARGEMENT du résumé : le SQUELETTE du bloc — cinq
   * cercles gris à l'icône de profil, cinq étoiles vides — aux
   * dimensions du bloc final (zéro saut de mise en page). */
  if (moyenne === null) {
    return (
      <div className="flex items-center divide-x divide-[#e4e4e4]/20" aria-hidden="true">
        <span className="flex -space-x-1.5 pr-1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="relative inline-flex" style={{ zIndex: 5 - i }}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-[#070707] bg-[#e4e4e4]/15">
                <UserRound className="h-2.5 w-2.5 text-[#c8c8c8]/70" aria-hidden="true" />
              </span>
            </span>
          ))}
        </span>
        <span className="pl-1.5">
          <span className="flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} className="h-3 w-3 text-[#525252]" strokeWidth={1.5} />
            ))}
          </span>
        </span>
      </div>
    );
  }

  /* Les photos de profil des DERNIERS clients (jusqu'à 5, de la plus
   * récente à la plus ancienne — les suivantes seules se chevauchent
   * en piles), puis les CINQ ÉTOILES JAUNES (#FACC15) remplies au
   * prorata, la note « X,X/5 » et « — N clients satisfaits » —
   * séparées par de fins traits verticaux (divide-x), 6 px de chaque
   * côté du trait. `w-fit` : la largeur du bloc est exactement son
   * contenu visible. */
  const noteAffichee = moyenne.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const derniers = resume.avis.slice(0, 5);
  return (
    <div
      className={`flex w-fit max-w-full flex-wrap items-center divide-x divide-[#e4e4e4]/20 text-[10px] font-medium leading-[1.4] tracking-[0.02em] ${couleurTexte} sm:text-[11px]`}
      aria-label={tf("Note moyenne de {note} sur 5, {total} avis clients", { note: noteAffichee, total: resume.total })}
    >
      {/* LES AVATARS EMPILÉS — VOLET 67 : un avis sans photo retombe
          sur l'AVATAR PAR DÉFAUT du site (initiales sur dégradé,
          AvatarDefaut — jamais d'image cassée). VOLET 59 : quand
          `onClicPhotos` est fourni, le GROUPE ENTIER devient un
          BOUTON qui mène à la section témoignages (le tooltip du
          nom reste).
          CORRECTIF VOLET 59 : le bouton reste STRICTEMENT aux
          dimensions du groupe qu'il remplace (même gabarit que le
          span ci-dessous) — JAMAIS de rounded-full ni de padding :
          le trait vertical de séparation (divide-x) vit sur CE
          PREMIER ENFANT en Tailwind v4 (border-inline-end), donc
          tout arrondi du bouton COURBERAIT le trait en arc
          circulaire (demande de l'éditeur : « Ramène les barres
          verticales de séparation dans l'état normal »). */}
      {onClicPhotos ? (
        <button
          type="button"
          onClick={onClicPhotos}
          data-avis-photos="cliquables"
          aria-label="Voir les témoignages de clients"
          className="flex -space-x-1.5 cursor-pointer pr-1.5 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {derniers.map((avis, i) => {
            return (
              <span key={avis.id} className="relative inline-flex" style={{ zIndex: derniers.length - i }} title={avis.nom}>
                {avis.photo ? (
                  <img
                    src={avis.photo}
                    alt={`Photo de profil de ${avis.nom}`}
                    width={20}
                    height={20}
                    loading="lazy"
                    className="h-5 w-5 rounded-full border-[1.5px] border-[#070707] object-cover transition-transform hover:-translate-y-0.5"
                    onError={(e) => {
                      /* l'image ne charge pas : la pastille initiales
                       * la remplace (jamais d'image cassée). */
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <AvatarDefaut
                    nom={avis.nom}
                    classe="h-5 w-5 text-[8px]"
                    habillage="border-[1.5px] border-[#070707] transition-transform hover:-translate-y-0.5"
                  />
                )}
              </span>
            );
          })}
        </button>
      ) : (
        <span className="flex -space-x-1.5 pr-1.5">
          {derniers.map((avis, i) => {
            return (
              <span
                key={avis.id}
                className="relative inline-flex"
                style={{ zIndex: derniers.length - i }}
                title={avis.nom}
              >
                {avis.photo ? (
                  <img
                    src={avis.photo}
                    alt={`Photo de profil de ${avis.nom}`}
                    width={20}
                    height={20}
                    loading="lazy"
                    className="h-5 w-5 rounded-full border-[1.5px] border-[#070707] object-cover transition-transform hover:-translate-y-0.5"
                    onError={(e) => {
                      /* l'image ne charge pas : la pastille initiales
                       * la remplace (jamais d'image cassée). */
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <AvatarDefaut
                    nom={avis.nom}
                    classe="h-5 w-5 text-[8px]"
                    habillage="border-[1.5px] border-[#070707] transition-transform hover:-translate-y-0.5"
                  />
                )}
              </span>
            );
          })}
        </span>
      )}
      {/* LES CINQ ÉTOILES JAUNES + LA NOTE « X,X/5 », puis « — N
          clients satisfaits » (espace resserré entre les deux lignes). */}
      <span className="pl-1.5">
        <span className="flex flex-wrap items-center gap-x-1 gap-y-1">
          <span className="flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => {
              /* la part remplie de cette étoile (0 → 1) — la
               * fraction remplit la dernière en largeur. */
              const part = Math.max(0, Math.min(1, moyenne - (i - 1)));
              if (part >= 1) return <Star key={i} fill="#FACC15" strokeWidth={0} className="h-3 w-3" />;
              if (part <= 0) return <Star key={i} className="h-3 w-3 text-[#525252]" strokeWidth={1.5} />;
              return (
                <span key={i} className="relative inline-flex h-3 w-3 items-center justify-center">
                  <Star className="absolute h-3 w-3 text-[#525252]" strokeWidth={1.5} />
                  <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.round(part * 100)}%` }}>
                    <Star fill="#FACC15" strokeWidth={0} className="h-3 w-3" />
                  </span>
                </span>
              );
            })}
          </span>
          <span className={`font-semibold ${couleurNote}`}>
            {noteAffichee}
            {/* le « /5 » porte la MÊME COULEUR PURE que la note
             * (demande de l'éditeur : plus jamais de gris). */}
            <span className={`font-medium ${couleurNote}`}>/5</span>
          </span>
        </span>
        {/* le nombre de clients satisfaits — couleur PURE comme la
         * note (demande de l'éditeur : plus jamais de gris), ton
         * de la section (VOLET 78). */}
        <span className={`mt-0 block text-[9px] font-normal leading-[1.3] ${couleurNote} sm:text-[10px]`}>
          {tf(
            resume.total > 1 ? "— {total} clients satisfaits" : "— {total} client satisfait",
            { total: resume.total },
          )}
        </span>
      </span>
    </div>
  );
}
