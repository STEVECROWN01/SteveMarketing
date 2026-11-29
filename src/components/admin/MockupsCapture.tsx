"use client";

import React from "react";

/**
 * VOLET 35 (30/11/2026) — MOCKUPS DE CAPTURE (bureau + mobile).
 *
 * Demande de l'éditeur : la capture de la page (audit, détails d'un
 * prospect du scraping) doit être présentée « en mockup desktop et
 * mobile, même hauteurs, côte à côte », en taille moyenne (pas trop
 * large pour exploser l'écran).
 *
 * Deux cadres simples et lisibles (pas de perspective 3D : la
 * capture doit rester lisible) :
 *  - le MOCKUP BUREAU : fenêtre de navigateur (barre à trois points) ;
 *  - le MOCKUP MOBILE : coque sombre à bords arrondis avec encoche.
 * Les deux ÉCRANS ont EXACTEMENT la même hauteur (l'image garde son
 * ratio : 1280 × 800 pour le bureau, 390 × 844 pour le mobile).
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
      {/* ---- MOCKUP BUREAU : fenêtre de navigateur ---- */}
      {bureau ? (
        <figure
          className="rounded-xl border border-[#e4e4e4]/25 bg-[#1c1c1c] p-2 pb-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
          style={{ width: `calc(${hauteur} * 1.6 + 16px)` }}
        >
          <div className="mb-1.5 flex items-center gap-1.5 px-1" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-[#ff5f57]/80" />
            <span className="h-2 w-2 rounded-full bg-[#febc2e]/80" />
            <span className="h-2 w-2 rounded-full bg-[#28c840]/80" />
            <span className="ml-2 h-2 flex-1 rounded-full bg-[#e4e4e4]/10" />
          </div>
          <img
            src={bureau}
            alt={`${alt} — vue bureau`}
            className="block w-full rounded-md border border-[#e4e4e4]/12 object-cover"
            style={{ height: `${hauteur}px`, aspectRatio: "1280 / 800" }}
          />
        </figure>
      ) : null}

      {/* ---- MOCKUP MOBILE : coque sombre à encoche ---- */}
      {mobile ? (
        <figure
          className="rounded-[22px] border-[5px] border-[#1a1a1c] bg-[#1a1a1c] p-1 pt-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
          style={{ width: `calc(${hauteur} * 0.462 + 10px)` }}
        >
          <div
            className="mx-auto mb-1 h-[5px] w-9 rounded-full bg-[#3a3a3d]"
            aria-hidden="true"
          />
          <img
            src={mobile}
            alt={`${alt} — vue mobile`}
            className="block w-full rounded-[14px] object-cover"
            style={{ height: `${hauteur}px`, aspectRatio: "390 / 844" }}
          />
        </figure>
      ) : null}
    </div>
  );
}