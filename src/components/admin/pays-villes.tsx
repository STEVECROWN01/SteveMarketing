"use client";

/**
 * COMBOS PAYS / VILLES PARTAGÉS DU BACK-OFFICE.
 *
 * Nés dans l'espace Scraping (drop-down de ciblage), ils sont
 * désormais utilisés partout où un PAYS doit être choisi avec son
 * DRAPEAU (image flagcdn) et son INDICATIF téléphonique (+229,
 * +33…) — demande de l'éditeur : « concernant le champ pays, ça doit
 * être un dropdown exactement comme le dropdown pays de l'espace de
 * scraping, avec les pays listés ainsi que le drapeau à gauche et le
 * code de pays à droite » (modale d'ajout de CLIENT, ajout manuel
 * d'un PROSPECT…).
 *
 * Le menu des VILLES s'active dès qu'un pays est choisi : il liste
 * toutes les villes du pays (villes-monde.json, chargé une seule
 * fois en mémoire du module).
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { PAYS_MONDE } from "@/lib/scraping/pays";
import { indicatif } from "@/lib/scraping/drapeaux";
import { styleInput, usePositionMenu } from "./elements";

/* DRAPEAU DU PAYS EN IMAGE (flagcdn) : les emojis drapeaux ne
 * s'affichent pas sous Windows. */
export function DrapeauPays({ code }: { code: string }) {
  if (!/^[A-Za-z]{2}$/.test(code)) return null;
  return (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt=""
      width={20}
      height={15}
      loading="lazy"
      className="h-[15px] w-[20px] shrink-0 rounded-[2px] object-cover"
      aria-hidden="true"
    />
  );
}

/** Le code ISO d'un pays français (nom → « BJ »), vide si inconnu. */
export function codeDuPays(nom: string): string {
  return PAYS_MONDE.find((p) => p.nom === nom)?.code ?? "";
}

/* Cache du fichier des villes du monde (chargé une seule fois). */
let cacheVilles: Record<string, [string, number][]> | null = null;
let promesseVilles: Promise<Record<string, [string, number][]> | null> | null = null;

async function chargerVilles(): Promise<Record<string, [string, number][]> | null> {
  if (cacheVilles) return cacheVilles;
  if (!promesseVilles) {
    promesseVilles = fetch("/villes-monde.json")
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, [string, number][]>>) : null))
      .catch(() => null);
  }
  cacheVilles = await promesseVilles;
  return cacheVilles;
}

/** Charge (et mémoïse) le fichier des villes du monde — usage direct
 * hors hook (l'espace Scraping précharge les villes dès l'outil
 * Google Maps actif). */
export function chargerVillesMonde(): Promise<Record<string, [string, number][]> | null> {
  return chargerVilles();
}

/** Charge les villes d'un pays (code ISO) — mémoïsé. */
export function useVillesDuPays(code: string): [string, number][] {
  const [villes, setVilles] = useState<[string, number][]>([]);
  useEffect(() => {
    let annule = false;
    if (!code) {
      setVilles([]);
      return;
    }
    void chargerVilles().then((data) => {
      if (!annule) setVilles(data?.[code] ?? []);
    });
    return () => {
      annule = true;
    };
  }, [code]);
  return villes;
}

/* ------------------------------------------------------------------
 * COMBO DES VILLES — la ville du pays choisi (recherche instantanée).
 * ------------------------------------------------------------------ */
export function ComboVilles({
  villes,
  valeur,
  onChange,
  desactive,
  libelleVide = "Toutes les villes (pays entier)",
  libelleDesactive = "Choisissez d'abord le pays",
  ariaLabel = "Ville du pays choisi",
}: {
  villes: [string, number][];
  valeur: string;
  onChange: (ville: string) => void;
  desactive: boolean;
  /** Libellé de l'option « aucune ville » (« Toutes les villes… » côté
   * scraping, « Choisir une ville… » côté client). */
  libelleVide?: string;
  libelleDesactive?: string;
  ariaLabel?: string;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const racine = useRef<HTMLDivElement>(null);
  const { versLeHaut, hauteurMax } = usePositionMenu(ouvert, racine);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  const correspondances = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return villes.slice(0, 80);
    return villes.filter((v) => v[0].toLowerCase().includes(q)).slice(0, 80);
  }, [recherche, villes]);

  if (desactive) {
    return (
      <select className={`${styleInput} opacity-50`} disabled value="">
        <option value="">{libelleDesactive}</option>
      </select>
    );
  }
  return (
    <div className="relative" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        className={`${styleInput} flex cursor-pointer items-center justify-between gap-2 text-left`}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label={ariaLabel}
      >
        <span className="truncate">{valeur ? valeur : libelleVide}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#c8c8c8] transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {ouvert ? (
        <div
          className={`absolute z-40 w-full rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_18px_50px_rgba(0,0,0,0.55)] ${versLeHaut ? "bottom-full mb-2" : "mt-2"}`}
        >
          <div className="border-b border-[#e4e4e4]/10 p-2">
            <input
              className="w-full rounded-lg border border-[#e4e4e4]/18 bg-[#232323] px-3 py-2 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher une ville…"
              autoFocus
            />
          </div>
          <ul role="listbox" className="scroll-slim overflow-y-auto py-1" style={{ maxHeight: hauteurMax }}>
            <li>
              <button
                type="button"
                className="w-full cursor-pointer px-3.5 py-2 text-left text-sm text-[#c8c8c8] hover:bg-[#e4e4e4]/8 hover:text-white"
                onClick={() => {
                  onChange("");
                  setOuvert(false);
                }}
              >
                {libelleVide}
              </button>
            </li>
            {correspondances.map(([nom, population]) => (
              <li key={nom}>
                <button
                  type="button"
                  role="option"
                  aria-selected={valeur === nom}
                  className="flex w-full cursor-pointer items-baseline justify-between gap-2 px-3.5 py-2 text-left text-sm text-white hover:bg-[#e4e4e4]/8"
                  onClick={() => {
                    onChange(nom);
                    setOuvert(false);
                    setRecherche("");
                  }}
                >
                  <span>{nom}</span>
                  <span className="shrink-0 text-[10px] text-[#c8c8c8]/60">
                    {population.toLocaleString("fr-FR")} hab.
                  </span>
                </button>
              </li>
            ))}
            {correspondances.length === 0 ? (
              <li className="px-3.5 py-3 text-sm text-[#c8c8c8]/70">Aucune ville de ce nom.</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------
 * COMBO DES PAYS — dropdown RECHERCHABLE (drapeau + indicatif).
 * ------------------------------------------------------------------ */
export function ComboPays({
  valeur,
  onChange,
  ariaLabel = "Pays des entreprises",
  libelleVide = "Choisir un pays…",
}: {
  valeur: string;
  onChange: (pays: string) => void;
  ariaLabel?: string;
  libelleVide?: string;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const racine = useRef<HTMLDivElement>(null);
  const { versLeHaut, hauteurMax } = usePositionMenu(ouvert, racine);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  const correspondances = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return PAYS_MONDE.slice(0, 80);
    return PAYS_MONDE.filter((p) => p.nom.toLowerCase().includes(q)).slice(0, 80);
  }, [recherche]);

  return (
    <div className="relative" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        className={`${styleInput} flex cursor-pointer items-center justify-between gap-2 text-left`}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label={ariaLabel}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {valeur ? (
            <>
              <DrapeauPays code={codeDuPays(valeur)} />
              <span className="truncate">{valeur}</span>
              <span className="shrink-0 text-[11px] text-[#c8c8c8]/70">({indicatif(codeDuPays(valeur))})</span>
            </>
          ) : (
            libelleVide
          )}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#c8c8c8] transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {ouvert ? (
        <div
          className={`absolute z-40 w-full rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_18px_50px_rgba(0,0,0,0.55)] ${versLeHaut ? "bottom-full mb-2" : "mt-2"}`}
        >
          <div className="border-b border-[#e4e4e4]/10 p-2">
            <input
              className="w-full rounded-lg border border-[#e4e4e4]/18 bg-[#232323] px-3 py-2 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher un pays…"
              autoFocus
            />
          </div>
          <ul role="listbox" className="scroll-slim overflow-y-auto py-1" style={{ maxHeight: hauteurMax }}>
            <li>
              <button
                type="button"
                className="w-full cursor-pointer px-3.5 py-2 text-left text-sm text-[#c8c8c8] hover:bg-[#e4e4e4]/8 hover:text-white"
                onClick={() => {
                  onChange("");
                  setOuvert(false);
                  setRecherche("");
                }}
              >
                {libelleVide} (effacer)
              </button>
            </li>
            {correspondances.map((p) => (
              <li key={p.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={valeur === p.nom}
                  className="flex w-full cursor-pointer items-baseline justify-between gap-2 px-3.5 py-2 text-left text-sm text-white hover:bg-[#e4e4e4]/8"
                  onClick={() => {
                    onChange(p.nom);
                    setOuvert(false);
                    setRecherche("");
                  }}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <DrapeauPays code={p.code} />
                    <span className="truncate">{p.nom}</span>
                  </span>
                  <span className="shrink-0 text-[10px] text-[#c8c8c8]/60">({indicatif(p.code)})</span>
                </button>
              </li>
            ))}
            {correspondances.length === 0 ? (
              <li className="px-3.5 py-3 text-sm text-[#c8c8c8]/70">Aucun pays de ce nom.</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
