"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";
import { useT } from "@/i18n";
import { useResumeAvis } from "@/lib/avis/client";
import type { AvisClient } from "@/lib/avis/types";

/**
 * LA PREUVE SOCIALE DES AVIS — le bloc « avatars + étoiles + note +
 * nombre de clients » (demande de l'éditeur, d'après le composant de
 * référence collé dans la demande) :
 *
 *   [photo][photo][photo] | ★★★★★ 4,9
 *                          12 clients
 *
 * - les AVATARS EMPILES (jusqu'à 5) : les photos de profil des
 *   derniers avis PUBLIÉS — un avis sans photo montre les INITIALES
 *   du client (aucun avatar vide) ;
 * - les CINQ ÉTOILES (jaune #FACC15, comme la référence) se
 *   remplissent AU PRORATA de la note moyenne RÉELLE (« j'ai cinq ou
 *   bien quatre étoiles… en fonction de la réalité de ce qui est
 *   ajouté par le client ») ;
 * - la note (ex. « 4,9 ») suit, puis le nombre de clients (« tel
 *   nombre de clients », singulier/pluriel respectés).
 *
 * Le même bloc sert DEUX ENDROITS (demande de l'éditeur) :
 * au-DESSUS DU TITRE DU HERO (variante compacte, fond #070707) et
 * SOUS LE TITRE DE LA SECTION TÉMOIGNAGES (fond #1c1c1c).
 *
 * Aucun avis publié → le composant ne rend RIEN (l'appelant garde sa
 * note éditoriale de repli).
 */

/** Les initiales d'un nom (« Marie D. » → « MD », « John » → « J ». */
function initiales(nom: string): string {
  const parties = nom
    .trim()
    .split(/\s+/)
    .filter((p) => /[a-zA-ZÀ-ÿ0-9]/.test(p))
    .slice(0, 2);
  if (parties.length === 0) return "?";
  return parties.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

/** Un avatar de la pile : la PHOTO de l'avis, ou les initiales —
 * si la photo ne charge pas (données corrompues), l'avatar
 * retombe PROPREMENT sur les initiales, jamais d'image cassée. */
function AvatarAvis({
  avis,
  taille,
  bordure,
  index,
}: {
  avis: AvisClient;
  /** classes de taille (h-9 w-9…). */
  taille: string;
  /** classe de bordure = couleur du fond de la section. */
  bordure: string;
  /** position dans la pile (z-index croissant). */
  index: number;
}) {
  const [photoOk, setPhotoOk] = useState(true);
  if (avis.photo && photoOk) {
    return (
      <img
        src={avis.photo}
        alt={avis.nom}
        width={96}
        height={96}
        loading="lazy"
        onError={() => setPhotoOk(false)}
        className={`${taille} rounded-full border-2 object-cover transition-transform duration-200 hover:-translate-y-1 ${bordure}`}
        style={{ zIndex: index + 1 }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${taille} flex select-none items-center justify-center rounded-full border-2 bg-[#2f2f2f] font-medium text-[#e4e4e4] transition-transform duration-200 hover:-translate-y-1 ${bordure}`}
      style={{ zIndex: index + 1 }}
    >
      <span className="text-[11px] leading-none">{initiales(avis.nom)}</span>
    </span>
  );
}

export function PreuveSocialeAvis({
  compact = false,
  bordure = "border-[#1c1c1c]",
}: {
  /** HERO : pile plus resserrée (le hero tient dans l'écran sans
   * défilement — chaque pixel compte). */
  compact?: boolean;
  /** couleur de la bordure des avatars = fond de la section
   * (hero : #070707, témoignages : #1c1c1c). */
  bordure?: string;
}) {
  const { t, tf } = useT();
  const { resume } = useResumeAvis();

  /* Aucun avis publié : rien à prouver — l'appelant garde son
   * repli (note éditoriale du hero / section masquée). */
  if (resume.total === 0 || resume.moyenne === null) return null;

  const moyenne = resume.moyenne;
  const noteAffichee = moyenne.toLocaleString("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  /* jusqu'à 5 avatars : les derniers avis publiés (le résumé est
   * déjà trié du plus récent au plus ancien). */
  const derniers = resume.avis.slice(0, 5);
  const tailleAvatar = compact ? "h-9 w-9 sm:h-10 sm:w-10" : "h-11 w-11 sm:h-12 sm:w-12";
  const tailleEtoile = compact ? "h-4 w-4" : "h-[18px] w-[18px]";

  return (
    <div
      className="flex flex-wrap items-center divide-x divide-[#e4e4e4]/25"
      aria-label={tf("Note moyenne de {note} sur 5 — {total} clients", {
        note: noteAffichee,
        total: resume.total,
      })}
    >
      {/* la pile d'avatars (chaque avatar passe au-dessus du précédent) */}
      <div className={`flex -space-x-3 ${compact ? "pr-2.5 sm:pr-3" : "pr-3"}`}>
        {derniers.map((a, i) => (
          <AvatarAvis key={a.id} avis={a} taille={tailleAvatar} bordure={bordure} index={i} />
        ))}
      </div>
      {/* les étoiles réelles + la note, puis le nombre de clients */}
      <div className={`min-w-0 ${compact ? "pl-2.5 sm:pl-3" : "pl-3"}`}>
        <p className="flex items-center gap-1.5">
          <span className="flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => {
              /* la part remplie de cette étoile (0 → 1) : la
               * réalité de la moyenne, au prorata. */
              const part = Math.max(0, Math.min(1, moyenne - (i - 1)));
              if (part >= 1)
                return <Star key={i} fill="#FACC15" strokeWidth={0} className={tailleEtoile} />;
              if (part <= 0)
                return <Star key={i} strokeWidth={1.5} className={`${tailleEtoile} text-[#525252]`} />;
              return (
                <span key={i} className="relative inline-flex items-center justify-center">
                  <Star strokeWidth={1.5} className={`absolute ${tailleEtoile} text-[#525252]`} />
                  <span
                    className="absolute inset-y-0 left-0 overflow-hidden"
                    style={{ width: `${Math.round(part * 100)}%` }}
                  >
                    <Star fill="#FACC15" strokeWidth={0} className={tailleEtoile} />
                  </span>
                </span>
              );
            })}
          </span>
          <span className={`font-medium text-white ${compact ? "text-[13px] sm:text-sm" : "text-sm"}`}>
            {noteAffichee}
          </span>
        </p>
        <p className={`text-[#c8c8c8] ${compact ? "text-xs sm:text-[13px]" : "text-sm"}`}>
          {resume.total > 1
            ? tf("{total} clients", { total: resume.total })
            : t("1 client")}
        </p>
      </div>
    </div>
  );
}
