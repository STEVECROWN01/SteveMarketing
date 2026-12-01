"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * MOCKUPS LIVE DU SITE D'UN PROSPECT — la vue bureau et la vue
 * mobile présentées comme les MOCKUPS DES PROJETS DU SITE PUBLIC :
 * cadres à bordures fines, même hauteur, belle présentation.
 *
 * Pourquoi du LIVE plutôt que des captures ? Les captures
 * demandaient un navigateur serveur complet par prospect (très
 * lent, souvent en erreur rouge alors que le site s'ouvrait très
 * bien — demande de l'éditeur : « ça ne se charge pas, très très
 * lent, parfois ça n'arrive pas à s'afficher… pourtant moi je
 * vais, le site web est accessible »). Ici le site est affiché en
 * VRAI, via le proxy /api/apercu-site (ticket signé) : rapide,
 * et même les sites qui interdisent l'encastrement s'affichent.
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

  /* Ratio : bureau 1280/800 (1,6) — mobile 390/844 (0,462). */
  const largeurBureau = hauteur * 1.6;
  const largeurMobile = hauteur * 0.462;

  return (
    <div className="flex flex-wrap items-start justify-center gap-5 sm:gap-7">
      {/* ---- VUE BUREAU : fenêtre de navigateur épurée ---- */}
      <figure
        className="rounded-[1.25rem] border border-[#e4e4e4]/18 bg-[#232323] p-1.5 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.65)]"
        style={{ width: `${largeurBureau + 12}px` }}
      >
        <div className="mb-1 flex items-center gap-1.5 px-1.5 py-0.5" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-[#ff5f57]/70" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#febc2e]/70" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#28c840]/70" />
          <span className="ml-2 h-3 flex-1 truncate rounded-full bg-[#e4e4e4]/8 px-2 text-[7px] leading-3 text-[#c8c8c8]/50">
            {url.replace(/^https?:\/\//, "").slice(0, 40)}
          </span>
        </div>
        <div
          className="relative overflow-hidden rounded-[0.9rem] border border-[#e4e4e4]/10 bg-white"
          style={{ height: `${hauteur}px` }}
        >
          {!bureauCharge ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#1c1c1c]">
              <Loader2 className="h-4 w-4 animate-spin text-[#e4e4e4]" aria-hidden="true" />
            </div>
          ) : null}
          {src ? (
            <iframe
              src={src}
              title={`${alt} — vue bureau`}
              onLoad={() => setBureauCharge(true)}
              sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer"
              className="h-full w-full border-0 bg-white"
              style={{ border: 0 }}
            />
          ) : null}
        </div>
      </figure>

      {/* ---- VUE MOBILE : écran à fine bordure ---- */}
      <figure
        className="rounded-[1.6rem] border border-[#e4e4e4]/18 bg-[#232323] p-1.5 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.65)]"
        style={{ width: `${largeurMobile + 12}px` }}
      >
        <div
          className="relative overflow-hidden rounded-[1.25rem] border border-[#e4e4e4]/10 bg-white"
          style={{ height: `${hauteur}px` }}
        >
          {!mobileCharge ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#1c1c1c]">
              <Loader2 className="h-4 w-4 animate-spin text-[#e4e4e4]" aria-hidden="true" />
            </div>
          ) : null}
          {src ? (
            <iframe
              src={src}
              title={`${alt} — vue mobile`}
              onLoad={() => setMobileCharge(true)}
              sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer"
              className="h-full w-full border-0 bg-white"
              style={{ border: 0 }}
            />
          ) : null}
        </div>
      </figure>
    </div>
  );
}
