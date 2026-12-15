"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Monitor, Smartphone, Tablet } from "lucide-react";
import type { CategorieAppareil, EcranResponsivite } from "@/lib/audit/responsivite";

/**
 * VISIONNEUSE D'ÉCRANS — la reproduction de l'extension « Responsive
 * Viewer » demandée par l'éditeur : « il faut respecter exactement
 * l'outil que je t'ai donné de cloner. Il faut que les téléphones
 * soient présentés exactement comme l'interface de l'outil ».
 *
 * - chaque écran est un APPAREIL RÉEL (Galaxy S8+, iPhone SE, iPhone
 *   14, Pixel 7, iPhone 14 Pro Max, iPad mini, iPad Air, écrans
 *   1280 et 1920) : la capture de la page — prise dans un vrai
 *   Chrome pendant l'audit — s'affiche DANS le cadre de l'appareil
 *   (bordure, encoche, îlot dynamique, objectif, bouton home,
 *   barre de navigateur), à la taille réelle de l'appareil ;
 * - le site S'AFFICHE TOUJOURS : c'est une image, plus aucune
 *   iframe refusée ni aperçu « en local » ;
 * - on FAIT DÉFILER À L'INTÉRIEUR de chaque écran (la capture va
 *   jusqu'à 2,6 écrans de haut) ;
 * - les familles d'appareils se filtrent (mobiles, tablettes,
 *   ordinateurs, tous) et le ZOOM ajuste les écrans à la place
 *   disponible — exactement comme l'extension.
 */

/* ------------------------------------------------------------------
 * L'HABILLAGE DE CHAQUE APPAREIL — bordures, encoche, rayons : les
 * proportions des vrais appareils, mises à l'échelle du zoom.
 * ------------------------------------------------------------------ */
type VisuelAppareil = {
  /** Rayon des coins de l'écran (px, échelle 1). */
  rayon: number;
  /** Ce qui coiffe l'écran : rien, encoche (iPhone 13/14), îlot
   * dynamique (iPhone 14 Pro), objectif (Pixel/Galaxy), bouton home
   * (iPhone SE) ou barre de navigateur (ordinateurs). */
  coiffe: "aucune" | "encoche" | "ilot" | "objectif" | "home" | "barre";
  /** Épaisseur de la bordure (px, échelle 1). */
  bezel: number;
  /** Bordure basse élargie (bouton home) — défaut : bezel. */
  bezelBas?: number;
};

const VISUELS: Record<string, VisuelAppareil> = {
  "galaxy-s8": { rayon: 26, coiffe: "aucune", bezel: 13 },
  "iphone-se": { rayon: 38, coiffe: "home", bezel: 18, bezelBas: 60 },
  "iphone-14": { rayon: 46, coiffe: "encoche", bezel: 12 },
  "pixel-7": { rayon: 40, coiffe: "objectif", bezel: 13 },
  "iphone-14-pro-max": { rayon: 55, coiffe: "ilot", bezel: 12 },
  "ipad-mini": { rayon: 24, coiffe: "aucune", bezel: 24 },
  "ipad-air": { rayon: 26, coiffe: "aucune", bezel: 24 },
  "ordinateur-1280": { rayon: 8, coiffe: "barre", bezel: 0 },
  "ecran-1920": { rayon: 8, coiffe: "barre", bezel: 0 },
};

const VISUELS_PAR_CATEGORIE: Record<CategorieAppareil, VisuelAppareil> = {
  mobile: { rayon: 40, coiffe: "aucune", bezel: 13 },
  tablette: { rayon: 26, coiffe: "aucune", bezel: 22 },
  ordinateur: { rayon: 8, coiffe: "barre", bezel: 0 },
};

function visuelDe(ecran: EcranResponsivite): VisuelAppareil {
  return VISUELS[ecran.cle] ?? VISUELS_PAR_CATEGORIE[ecran.categorie];
}

const LIBELLES_CATEGORIES: Record<CategorieAppareil, string> = {
  mobile: "Mobiles",
  tablette: "Tablettes",
  ordinateur: "Ordinateurs",
};

/** L'écart entre deux appareils d'une rangée (px). */
const ECART = 26;
/** Le zoom maximal d'une rangée selon la famille (à l'ajusté). */
const PLAFONDS: Record<CategorieAppareil, number> = { mobile: 0.85, tablette: 0.62, ordinateur: 0.5 };

type Filtre = "tous" | CategorieAppareil;

export function VisionneuseResponsive({
  ecrans,
  url,
  compact = false,
  defautFiltre = "tous",
}: {
  /** Les écrans mesurés par l'audit responsivité (avec captures). */
  ecrans: EcranResponsivite[];
  /** Le site audité (lien « Ouvrir le site »). */
  url?: string;
  /** Mode compact (modale de détails) : marges réduites. */
  compact?: boolean;
  /** Famille d'écrans affichée au départ. */
  defautFiltre?: Filtre;
}) {
  const [filtre, setFiltre] = useState<Filtre>(defautFiltre);
  const [zoom, setZoom] = useState<"auto" | number>("auto");

  const conteneurRef = useRef<HTMLDivElement>(null);
  const [largeurDispo, setLargeurDispo] = useState(1200);

  /* La largeur disponible (pour le zoom « ajuster »). */
  useEffect(() => {
    const el = conteneurRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entrees) => {
      for (const e of entrees) setLargeurDispo(e.contentRect.width);
    });
    observer.observe(el);
    setLargeurDispo(el.clientWidth);
    return () => observer.disconnect();
  }, []);

  /* Les écrans affichables : ceux qui ONT leur capture. */
  const affichables = useMemo(() => ecrans.filter((e) => e.capture), [ecrans]);
  const groupes = useMemo(
    () => ({
      mobile: affichables.filter((e) => e.categorie === "mobile"),
      tablette: affichables.filter((e) => e.categorie === "tablette"),
      ordinateur: affichables.filter((e) => e.categorie === "ordinateur"),
    }),
    [affichables],
  );

  /* Les rangées affichées selon le filtre — en mode « tous », les
   * trois familles s'empilent (mobiles, puis tablettes, puis
   * ordinateurs), chacune ajustée à la place disponible. */
  const lignes = useMemo(() => {
    if (filtre === "tous") {
      return (["mobile", "tablette", "ordinateur"] as const)
        .filter((c) => groupes[c].length > 0)
        .map((c) => ({ categorie: c, ecrans: groupes[c] }));
    }
    return groupes[filtre].length > 0 ? [{ categorie: filtre, ecrans: groupes[filtre] }] : [];
  }, [filtre, groupes]);

  /** Le zoom d'une rangée : « ajuster » (la rangée ENTIÈRE — cadres
   * ET espaces fixes — entre dans la place disponible, sans dépasser
   * le plafond de sa famille) ou le zoom fixe choisi. */
  const echelleDe = useCallback(
    (categorie: CategorieAppareil, ecransLigne: EcranResponsivite[]): number => {
      if (zoom !== "auto") return zoom;
      /* Les cadres seuls sont mis à l'échelle ; les ESPACES entre
       * appareils restent fixes — on les retire de la place
       * disponible AVANT de diviser, sinon la rangée déborde. */
      const largeurCadres = ecransLigne.reduce((s, e) => s + e.largeur + 2 * visuelDe(e).bezel, 0);
      const disponible = largeurDispo - (ecransLigne.length - 1) * ECART - 16;
      return Math.min(PLAFONDS[categorie], Math.max(0.16, disponible / largeurCadres));
    },
    [zoom, largeurDispo],
  );

  const puces: { cle: Filtre; libelle: string; compte: number; icone: React.ReactNode }[] = [
    { cle: "tous", libelle: "Tous", compte: affichables.length, icone: null },
    { cle: "mobile", libelle: "Mobiles", compte: groupes.mobile.length, icone: <Smartphone className="h-3.5 w-3.5" aria-hidden="true" /> },
    { cle: "tablette", libelle: "Tablettes", compte: groupes.tablette.length, icone: <Tablet className="h-3.5 w-3.5" aria-hidden="true" /> },
    { cle: "ordinateur", libelle: "Ordinateurs", compte: groupes.ordinateur.length, icone: <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  if (affichables.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[#c8c8c8]">
        Les écrans réels de cette analyse n&apos;ont pas été enregistrés — relancez l&apos;analyse du site
        pour les voir.
      </p>
    );
  }

  return (
    <div>
      {/* ---------- Barre d'outils : familles d'écrans + zoom ---------- */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Familles d'écrans">
          {puces
            .filter((p) => p.cle === "tous" || p.compte > 0 || p.cle === filtre)
            .map((p) => {
              const actif = filtre === p.cle;
              return (
                <button
                  key={p.cle}
                  type="button"
                  onClick={() => setFiltre(p.cle)}
                  aria-pressed={actif}
                  className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                    actif
                      ? "border-[#e4e4e4] bg-white font-medium text-[#1c1c1c]"
                      : "border-[#e4e4e4]/25 text-[#c8c8c8] hover:border-[#e4e4e4]/60 hover:text-white"
                  }`}
                >
                  {p.icone}
                  {p.libelle}
                  <span className={actif ? "text-[#1c1c1c]/60" : "text-[#c8c8c8]/50"}>{p.compte}</span>
                </button>
              );
            })}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e4e4e4]/25 px-3 text-[11px] text-[#c8c8c8]">
            Zoom
            <select
              className="cursor-pointer bg-transparent text-[11px] text-white focus:outline-none"
              value={String(zoom)}
              onChange={(e) => setZoom(e.target.value === "auto" ? "auto" : Number(e.target.value))}
              aria-label="Zoom des écrans"
            >
              <option value="auto" className="bg-[#232323]">
                Ajuster
              </option>
              {[1, 0.75, 0.5].map((z) => (
                <option key={z} value={z} className="bg-[#232323]">
                  {Math.round(z * 100)} %
                </option>
              ))}
            </select>
          </label>
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e4e4e4]/25 px-3 text-[11px] text-[#c8c8c8] transition-colors hover:border-[#e4e4e4]/60 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Ouvrir le site
            </a>
          ) : null}
        </div>
      </div>

      {/* ---------- Les écrans, côte à côte, sur la grille de points ---------- */}
      <div
        ref={conteneurRef}
        className={`scroll-slim overflow-x-auto rounded-2xl border border-[#e4e4e4]/10 bg-[#161616] ${compact ? "p-3" : "p-4"}`}
        style={{
          backgroundImage: "radial-gradient(rgba(228,228,228,0.09) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      >
        {lignes.map((ligne, i) => (
          <div key={ligne.categorie} className={i > 0 ? "mt-8" : ""}>
            {filtre === "tous" ? (
              <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]/50">
                {LIBELLES_CATEGORIES[ligne.categorie]} · {ligne.ecrans.length}
              </p>
            ) : null}
            <div className="flex items-start" style={{ gap: `${ECART}px` }}>
              {ligne.ecrans.map((ecran) => (
                <CadreEcran key={ecran.cle} ecran={ecran} echelle={echelleDe(ligne.categorie, ligne.ecrans)} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[#c8c8c8]/60">
        Rendu réel de la page dans Chrome à chaque taille d&apos;écran — faites défiler à
        l&apos;intérieur de chaque écran pour voir la suite de la page.
      </p>
    </div>
  );
}

/** L'étiquette au-dessus d'un appareil : nom, taille réelle et état
 * de débordement mesuré (le badge rouge signale l'écran où le
 * contenu déborde). */
function EtiquetteEcran({ ecran, largeur }: { ecran: EcranResponsivite; largeur: number }) {
  const deborde = ecran.debordementPx > 0;
  return (
    <div style={{ width: largeur }} className="mb-2">
      <p className="flex items-baseline justify-between gap-2">
        <span className="truncate text-xs font-medium text-white">{ecran.nom}</span>
        <span className="shrink-0 font-mono text-[10px] text-[#c8c8c8]/60">
          {ecran.largeur} × {ecran.hauteur}
        </span>
      </p>
      <p className="mt-0.5 text-[10px] font-medium" style={{ color: deborde ? "#ff8080" : "#86efac" }}>
        {deborde ? `+${ecran.debordementPx} px de débordement` : "aucun débordement"}
      </p>
    </div>
  );
}

/** La page capturée, DÉFILABLE dans l'écran de l'appareil : l'image
 * (à l'échelle 1) est mise à l'échelle par transform — le conteneur
 * garde la taille de l'écran et défile sur la hauteur capturée. */
function PageDefilable({
  ecran,
  echelle,
  rayon,
}: {
  ecran: EcranResponsivite;
  echelle: number;
  rayon: number;
}) {
  return (
    <div
      className="scroll-slim bg-white"
      style={{
        width: ecran.largeur * echelle,
        height: ecran.hauteur * echelle,
        borderRadius: rayon,
        overflowY: "auto",
        overflowX: "hidden",
      }}
    >
      <div style={{ width: ecran.largeur * echelle, height: ecran.hauteurCapture * echelle }}>
        <img
          src={ecran.capture}
          alt={`Rendu réel de la page sur ${ecran.nom} (${ecran.largeur} × ${ecran.hauteur})`}
          draggable={false}
          /* VOLET 81 — PERFORMANCE : décodage asynchrone (capture de
             la visionneuse — jamais sur le chemin critique du clic). */
          decoding="async"
          style={{
            display: "block",
            width: ecran.largeur,
            height: ecran.hauteurCapture,
            transform: `scale(${echelle})`,
            transformOrigin: "0 0",
          }}
        />
      </div>
    </div>
  );
}

/** Un appareil : l'étiquette + le cadre (bordure, encoche, îlot,
 * objectif, bouton home ou barre de navigateur) + la page défilable. */
function CadreEcran({ ecran, echelle }: { ecran: EcranResponsivite; echelle: number }) {
  const visuel = visuelDe(ecran);
  const s = echelle;
  const largeurTotale = (ecran.largeur + 2 * visuel.bezel) * s;

  /* ---------- Ordinateur : barre de navigateur + écran ---------- */
  if (visuel.coiffe === "barre") {
    const barre = 34;
    return (
      <div className="shrink-0" style={{ width: ecran.largeur * s }}>
        <EtiquetteEcran ecran={ecran} largeur={ecran.largeur * s} />
        <div
          className="overflow-hidden border border-[#e4e4e4]/15 bg-[#101013] shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
          style={{ borderRadius: Math.max(4, visuel.rayon * s) }}
        >
          <div
            className="flex items-center border-b border-[#e4e4e4]/10 px-2"
            style={{ height: barre * s, gap: `${Math.max(3, 6 * s)}px` }}
          >
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
              <span
                key={c}
                aria-hidden="true"
                style={{
                  width: Math.max(2, 5 * s),
                  height: Math.max(2, 5 * s),
                  borderRadius: "50%",
                  backgroundColor: c,
                  flexShrink: 0,
                }}
              />
            ))}
            {s >= 0.45 && ecran.nom ? (
              <span
                className="ml-2 flex-1 truncate text-center font-mono text-[#c8c8c8]/60"
                style={{ fontSize: Math.max(8, 10 * s), lineHeight: 1 }}
              >
                {ecran.largeur} × {ecran.hauteur}
              </span>
            ) : (
              <span className="flex-1" />
            )}
          </div>
          <PageDefilable ecran={ecran} echelle={s} rayon={0} />
        </div>
      </div>
    );
  }

  /* ---------- Téléphone / tablette : bordure + coiffe ---------- */
  const bezel = visuel.bezel;
  const bezelBas = visuel.bezelBas ?? bezel;
  const rayon = visuel.rayon * s;
  return (
    <div className="shrink-0" style={{ width: largeurTotale }}>
      <EtiquetteEcran ecran={ecran} largeur={largeurTotale} />
      <div
        className="relative bg-[#0b0b0e] shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
        style={{
          width: largeurTotale,
          paddingTop: bezel * s,
          paddingBottom: bezelBas * s,
          paddingLeft: bezel * s,
          paddingRight: bezel * s,
          borderRadius: (visuel.rayon + bezel) * s,
        }}
      >
        <div className="relative" style={{ width: ecran.largeur * s, height: ecran.hauteur * s }}>
          <PageDefilable ecran={ecran} echelle={s} rayon={rayon} />

          {/* L'encoche (iPhone 13/14) */}
          {visuel.coiffe === "encoche" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 bg-black"
              style={{
                width: ecran.largeur * 0.34 * s,
                height: Math.max(4, ecran.largeur * 0.075 * s),
                borderBottomLeftRadius: Math.max(3, 12 * s),
                borderBottomRightRadius: Math.max(3, 12 * s),
              }}
            />
          ) : null}

          {/* L'îlot dynamique (iPhone 14 Pro) */}
          {visuel.coiffe === "ilot" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-black"
              style={{
                width: ecran.largeur * 0.27 * s,
                height: Math.max(4, ecran.largeur * 0.082 * s),
                top: Math.max(2, 9 * s),
              }}
            />
          ) : null}

          {/* L'objectif photo (Pixel, Galaxy) */}
          {visuel.coiffe === "objectif" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-black ring-[1.5px] ring-[#1f1f22]"
              style={{
                width: ecran.largeur * 0.058 * s,
                height: ecran.largeur * 0.058 * s,
                top: Math.max(2, 8 * s),
              }}
            />
          ) : null}

          {/* La barre d'accueil (iPhone à encoche / îlot) */}
          {visuel.coiffe === "encoche" || visuel.coiffe === "ilot" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[6px] left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/85"
              style={{ width: ecran.largeur * 0.34 * s, height: Math.max(2, 4 * s) }}
            />
          ) : null}
        </div>

        {/* Le bouton home (iPhone SE), dans la bordure basse */}
        {visuel.coiffe === "home" ? (
          <div
            aria-hidden="true"
            className="mx-auto rounded-full border border-[#3a3a3e]"
            style={{
              width: ecran.largeur * 0.105 * s,
              height: ecran.largeur * 0.105 * s,
              marginTop: Math.max(3, (bezelBas - ecran.largeur * 0.105) / 2 * s + 3),
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
