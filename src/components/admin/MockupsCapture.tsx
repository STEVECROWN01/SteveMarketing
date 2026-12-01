"use client";

import React from "react";

/**
 * MOCKUPS DE CAPTURE (bureau + mobile).
 *
 * Présentation alignée sur les MOCKUPS DES PROJETS DU SITE PUBLIC
 * (demande de l'éditeur : « je veux que le mockup ressemble et
 * soit vraiment présentable, comme les mockups de nos projets qui
 * sont sur le site, avec même hauteur, belle présentation. Les
 * bordures épaisses, c'est pas bien, c'est vulgaire ») : bordures
 * FINES (1 px), grands arrondis, ombre profonde et douce — plus de
 * coque épaisse.
 *
 * - le MOCKUP BUREAU : fenêtre de navigateur épurée (trois points
 *   discrets, barre d'adresse) ;
 * - le MOCKUP MOBILE : écran arrondi à fine bordure, sans encoche
 *   ni coque surdimensionnée.
 * Les deux ÉCRANS gardent EXACTEMENT la même hauteur (l'image
 * garde son ratio : 1280 × 800 pour le bureau, 390 × 844 pour le
 * mobile).
 */

export function MockupsCapture({
  bureau,
  mobile,
  hauteur = 260,
  alt,
}: {
  /** Capture vue bureau (data URL ou URL d'image). */
  bureau?: string;
  /** Capture vue mobile (data URL ou URL d'image). */
  mobile?: string;
  /** Hauteur commune des deux écrans, en pixels. */
  hauteur?: number;
  /** Description pour l'accessibilité (nom du site capturé). */
  alt: string;
}) {
  if (!bureau && !mobile) return null;
  return (
    <div
      className="flex flex-wrap items-start justify-center gap-5 sm:gap-7"
      style={{ ["--h-capture" as string]: `${hauteur}px` }}
    >
      {/* ---- MOCKUP BUREAU : fenêtre de navigateur épurée ---- */}
      {bureau ? (
        <figure
          className="rounded-[1.25rem] border border-[#e4e4e4]/18 bg-[#232323] p-1.5 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.65)]"
          style={{ width: `calc(${hauteur} * 1.6 + 12px)` }}
        >
          <div className="mb-1 flex items-center gap-1.5 px-1.5 py-0.5" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff5f57]/70" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#febc2e]/70" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#28c840]/70" />
            <span className="ml-2 h-3 flex-1 rounded-full bg-[#e4e4e4]/8" />
          </div>
          <img
            src={bureau}
            alt={`${alt} — vue bureau`}
            className="block w-full rounded-[0.9rem] border border-[#e4e4e4]/10 object-cover"
            style={{ height: `${hauteur}px`, aspectRatio: "1280 / 800" }}
          />
        </figure>
      ) : null}

      {/* ---- MOCKUP MOBILE : écran à fine bordure ---- */}
      {mobile ? (
        <figure
          className="rounded-[1.6rem] border border-[#e4e4e4]/18 bg-[#232323] p-1.5 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.65)]"
          style={{ width: `calc(${hauteur} * 0.462 + 12px)` }}
        >
          <img
            src={mobile}
            alt={`${alt} — vue mobile`}
            className="block w-full rounded-[1.25rem] border border-[#e4e4e4]/10 object-cover"
            style={{ height: `${hauteur}px`, aspectRatio: "390 / 844" }}
          />
        </figure>
      ) : null}
    </div>
  );
}
