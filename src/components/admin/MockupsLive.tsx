"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * MOCKUPS LIVE DU SITE D'UN PROSPECT — la vue bureau et la vue
 * mobile présentées comme si c'était SUR LES APPAREILS RÉELS
 * (demande de l'éditeur : « ça ne donne pas une vue réelle du site.
 * Les éléments sont gros, zoomés, zoomés… ça doit donner une vue
 * réelle comme si c'était directement sur un appareil desktop. Au
 * niveau du mobile aussi, ça doit donner une vue mobile réelle »).
 *
 * COMMENT : chaque écran est une iframe rendue À LA LARGEUR RÉELLE
 * de son appareil (ordinateur 1280 px, mobile 390 px), PUIS mise à
 * l'échelle par transform: scale() pour tenir dans le mockup — le
 * site se met en page EXACTEMENT comme sur l'appareil (media
 * queries réelles, tailles réelles), puis l'ensemble est réduit
 * d'un bloc : plus d'éléments « zoomés », une vraie vue d'appareil.
 *
 * MÊME HAUTEUR pour les deux écrans (demande de l'éditeur : « le
 * mockup mobile doit avoir la même hauteur que le mockup desktop »)
 * et BORDURE SIMPLE ET FINE (plus de bordures épaisses ni doublées
 * — « il faut un truc simple »).
 *
 * Le site s'affiche en VRAI via le proxy /api/apercu-site (ticket
 * signé) : rapide, et même les sites qui interdisent l'encastrement
 * s'affichent. Le proxy sert la page avec un cache navigateur : les
 * DEUX vues (et la visionneuse de responsivité) ne la téléchargent
 * qu'UNE fois.
 */
export function MockupsLive({
  url,
  hauteur = 240,
  alt,
  sessionExpiree,
}: {
  url: string;
  /** Hauteur commune des deux écrans, en pixels. */
  hauteur?: number;
  /** Description pour l'accessibilité (nom du site). */
  alt: string;
  sessionExpiree?: () => void;
}) {
  const [ticket, setTicket] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [bureauCharge, setBureauCharge] = useState(false);
  const [mobileCharge, setMobileCharge] = useState(false);

  /* Le ticket d'aperçu : demandé une fois par montage (le composant
   * est REMONTÉ via key={url} quand l'URL change — les états de
   * chargement repartent propres, sans réinitialisation synchrone). */
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/apercu-ticket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        if (res.status === 401) {
          sessionExpiree?.();
          return;
        }
        const data = (await res.json().catch(() => null)) as { ok?: boolean; ticket?: string; error?: string } | null;
        if (annule) return;
        if (!res.ok || !data?.ok || !data.ticket) {
          setErreur(data?.error ?? "Aperçu indisponible.");
          return;
        }
        setTicket(data.ticket);
      } catch {
        if (!annule) setErreur("Aperçu indisponible — le serveur n'a pas répondu.");
      }
    })();
    return () => {
      annule = true;
    };
  }, [url, sessionExpiree]);

  const src = useMemo(
    () => (ticket ? `/api/apercu-site?url=${encodeURIComponent(url)}&t=${encodeURIComponent(ticket)}` : null),
    [url, ticket],
  );

  if (erreur) {
    return (
      <p className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-4 py-5 text-center text-xs text-[#c8c8c8]">
        {erreur}
      </p>
    );
  }

  /* Les VRAIES tailles des appareils : l'ordinateur rend la page à
   * 1280 px de large (un vrai écran de bureau), le mobile à 390 px
   * (un vrai écran de smartphone). Chaque iframe garde SA largeur
   * réelle et reçoit une hauteur proportionnelle ; transform: scale
   * réduit l'ensemble à la hauteur d'affichage commune. */
  const bureauReel = { largeur: 1280, hauteur: 800 };
  const mobileReel = { largeur: 390, hauteur: 844 };
  const echelleBureau = hauteur / bureauReel.hauteur;
  const echelleMobile = hauteur / mobileReel.hauteur;
  const largeurBureau = Math.round(bureauReel.largeur * echelleBureau);
  const largeurMobile = Math.round(mobileReel.largeur * echelleMobile);

  return (
    <div className="flex flex-wrap items-end justify-center gap-5 sm:gap-7">
      {/* ---- VUE BUREAU : une SEULE fine bordure, fenêtre navigateur ---- */}
      <figure
        className="overflow-hidden rounded-lg border border-[#e4e4e4]/18 bg-[#232323] shadow-[0_30px_70px_-24px_rgba(0,0,0,0.65)]"
        style={{ width: `${largeurBureau}px` }}
      >
        <div className="flex items-center gap-1.5 border-b border-[#e4e4e4]/10 px-2 py-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-[#ff5f57]/70" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#febc2e]/70" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#28c840]/70" />
          <span className="ml-2 h-3.5 flex-1 truncate rounded-full bg-[#e4e4e4]/8 px-2 text-[7px] leading-[14px] text-[#c8c8c8]/50">
            {url.replace(/^https?:\/\//, "").slice(0, 44)}
          </span>
        </div>
        <div className="relative bg-white" style={{ height: `${hauteur}px` }}>
          {!bureauCharge ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#1c1c1c]">
              <Loader2 className="h-4 w-4 animate-spin text-[#e4e4e4]" aria-hidden="true" />
            </div>
          ) : null}
          {src ? (
            <iframe
              src={src}
              title={`${alt} — vue bureau (1280 px, comme un vrai écran)`}
              onLoad={() => setBureauCharge(true)}
              sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer"
              className="border-0 bg-white"
              style={{
                width: `${bureauReel.largeur}px`,
                height: `${bureauReel.hauteur}px`,
                transform: `scale(${echelleBureau})`,
                transformOrigin: "0 0",
                border: 0,
              }}
            />
          ) : null}
        </div>
      </figure>

      {/* ---- VUE MOBILE : une SEULE fine bordure, écran de téléphone ---- */}
      <figure
        className="overflow-hidden rounded-[14px] border border-[#e4e4e4]/18 bg-[#232323] p-[2.5px] shadow-[0_30px_70px_-24px_rgba(0,0,0,0.65)]"
        style={{ width: `${largeurMobile + 5}px` }}
      >
        <div className="relative overflow-hidden rounded-[11px] bg-white" style={{ height: `${hauteur}px` }}>
          {!mobileCharge ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#1c1c1c]">
              <Loader2 className="h-4 w-4 animate-spin text-[#e4e4e4]" aria-hidden="true" />
            </div>
          ) : null}
          {src ? (
            <iframe
              src={src}
              title={`${alt} — vue mobile (390 px, comme un vrai smartphone)`}
              onLoad={() => setMobileCharge(true)}
              sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer"
              className="border-0 bg-white"
              style={{
                width: `${mobileReel.largeur}px`,
                height: `${mobileReel.hauteur}px`,
                transform: `scale(${echelleMobile})`,
                transformOrigin: "0 0",
                border: 0,
              }}
            />
          ) : null}
        </div>
      </figure>
    </div>
  );
}
