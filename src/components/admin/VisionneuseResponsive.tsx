"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ExternalLink,
  Loader2,
  Monitor,
  RotateCcw,
  Smartphone,
  Tablet,
  UnfoldVertical,
} from "lucide-react";

/**
 * VISIONNEUSE DE RESPONSIVITÉ — la reproduction de l'extension
 * Chrome « Responsive Viewer » (demande de l'éditeur : « je veux
 * que tu me représentes exactement l'outil extension Responsive
 * Viewer — ça affiche la responsivité avec des écrans, on voit
 * vraiment si c'est responsif, on peut scroller naviguer dedans »).
 *
 * - Le site est chargé dans de VRAIES IFRAMES aux tailles des
 *   appareils choisis, côte à côte, chacune navigable et
 *   défilable indépendamment ;
 * - les APPAREILS se cochent / décochent (mobiles, tablettes,
 *   ordinateurs) ;
 * - l'ORIENTATION bascule portrait / paysage ;
 *   défilement synchronisé entre toutes les vues ;
 * - le ZOOM ajuste les écrans à la place disponible ;
 * - les pages passent par le PROXY /api/apercu-site (ticket
 *   signé) : même les sites qui interdisent l'encastrement
 *   (X-Frame-Options) s'affichent.
 */

type Appareil = {
  cle: string;
  nom: string;
  categorie: "mobile" | "tablette" | "ordinateur";
  largeur: number;
  hauteur: number;
};

const APPAREILS: Appareil[] = [
  { cle: "m360", nom: "Petit mobile", categorie: "mobile", largeur: 360, hauteur: 640 },
  { cle: "m375", nom: "Mobile 375", categorie: "mobile", largeur: 375, hauteur: 667 },
  { cle: "m390", nom: "iPhone 12-15", categorie: "mobile", largeur: 390, hauteur: 844 },
  { cle: "m414", nom: "Android XL", categorie: "mobile", largeur: 414, hauteur: 896 },
  { cle: "t768", nom: "Tablette", categorie: "tablette", largeur: 768, hauteur: 1024 },
  { cle: "t834", nom: "Tablette Pro", categorie: "tablette", largeur: 834, hauteur: 1112 },
  { cle: "o1280", nom: "Ordinateur", categorie: "ordinateur", largeur: 1280, hauteur: 800 },
  { cle: "o1440", nom: "Grand écran", categorie: "ordinateur", largeur: 1440, hauteur: 900 },
];

const ICONES = {
  mobile: <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />,
  tablette: <Tablet className="h-3.5 w-3.5" aria-hidden="true" />,
  ordinateur: <Monitor className="h-3.5 w-3.5" aria-hidden="true" />,
};

export function VisionneuseResponsive({
  url,
  defaut = ["m360", "m375", "m390", "m414", "t768", "o1280"],
  compact = false,
  sessionExpiree,
}: {
  url: string;
  /** Clés des appareils affichés au départ. */
  defaut?: string[];
  /** Mode compact (modal de détails) : hauteur réduite. */
  compact?: boolean;
  sessionExpiree?: () => void;
}) {
  const [selection, setSelection] = useState<Set<string>>(new Set(defaut));
  const [paysage, setPaysage] = useState(false);
  const [synchro, setSynchro] = useState(true);
  const [zoom, setZoom] = useState<"auto" | number>("auto");
  const [ticket, setTicket] = useState<string | null>(null);
  const [erreurTicket, setErreurTicket] = useState<string | null>(null);

  const conteneurRef = useRef<HTMLDivElement>(null);
  const [largeurDispo, setLargeurDispo] = useState(1200);
  const dernierY = useRef<number>(-1);

  /* Le ticket d'aperçu : demandé une seule fois par URL (le
   * composant est REMONTÉ via key={url} quand l'URL change —
   * aucun état périmé à réinitialiser). */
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
          setErreurTicket(data?.error ?? "Aperçu indisponible.");
          return;
        }
        setTicket(data.ticket);
      } catch {
        if (!annule) setErreurTicket("Aperçu indisponible — le serveur n'a pas répondu.");
      }
    })();
    return () => {
      annule = true;
    };
  }, [url, sessionExpiree]);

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

  const appareils = useMemo(
    () =>
      APPAREILS.filter((a) => selection.has(a.cle)).map((a) =>
        paysage ? { ...a, largeur: a.hauteur, hauteur: a.largeur } : a,
      ),
    [selection, paysage],
  );

  /* Le zoom « ajuster » : les écrans choisis rentrent dans la
   * place disponible (jamais agrandis au-delà de 100 %). */
  const zoomActif = useMemo(() => {
    if (zoom !== "auto") return zoom;
    const total = appareils.reduce((s, a) => s + a.largeur, 0) + Math.max(0, appareils.length - 1) * 24 + 16;
    return Math.min(1, Math.max(0.18, largeurDispo / Math.max(1, total)));
  }, [zoom, appareils, largeurDispo]);

  /* Défilement synchronisé : chaque vue signale sa position, la
   * visionneuse la retransmet aux autres (pont postMessage du
   * proxy — aucune accès inter-iframe nécessaire). */
  useEffect(() => {
    function surMessage(e: MessageEvent) {
      const d = e.data as { __rv?: string; y?: number } | null;
      if (!d || d.__rv !== "y" || typeof d.y !== "number" || !synchro) return;
      if (Math.abs(d.y - dernierY.current) < 6) return;
      dernierY.current = d.y;
      const vues = document.querySelectorAll<HTMLIFrameElement>("iframe[data-rv-vue]");
      for (const vue of vues) {
        if (vue.contentWindow === e.source) continue;
        vue.contentWindow?.postMessage({ __rv: "scroll", y: d.y }, "*");
      }
    }
    window.addEventListener("message", surMessage);
    return () => window.removeEventListener("message", surMessage);
  }, [synchro]);

  const srcApercu = useMemo(
    () => (ticket ? `/api/apercu-site?url=${encodeURIComponent(url)}&t=${encodeURIComponent(ticket)}` : null),
    [url, ticket],
  );

  function basculer(cle: string) {
    setSelection((s) => {
      const copie = new Set(s);
      if (copie.has(cle)) copie.delete(cle);
      else copie.add(cle);
      return copie;
    });
  }

  return (
    <div>
      {/* ---------- Barre d'outils (appareils, orientation, zoom) ---------- */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {APPAREILS.map((a) => {
            const actif = selection.has(a.cle);
            return (
              <button
                key={a.cle}
                type="button"
                onClick={() => basculer(a.cle)}
                aria-pressed={actif}
                title={`${a.nom} — ${a.largeur} × ${a.hauteur}`}
                className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                  actif
                    ? "border-[#e4e4e4] bg-white font-medium text-[#1c1c1c]"
                    : "border-[#e4e4e4]/25 text-[#c8c8c8] hover:border-[#e4e4e4]/60 hover:text-white"
                }`}
              >
                {ICONES[a.categorie]}
                {a.nom.split(" ")[0]}
                <span className={actif ? "text-[#1c1c1c]/60" : "text-[#c8c8c8]/50"}>{a.largeur}</span>
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPaysage((v) => !v)}
            aria-pressed={paysage}
            title={paysage ? "Repasser en portrait" : "Passer en paysage"}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] transition-colors ${
              paysage ? "border-[#e4e4e4] bg-white font-medium text-[#1c1c1c]" : "border-[#e4e4e4]/25 text-[#c8c8c8] hover:border-[#e4e4e4]/60 hover:text-white"
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {paysage ? "Paysage" : "Portrait"}
          </button>
          <button
            type="button"
            onClick={() => setSynchro((v) => !v)}
            aria-pressed={synchro}
            title="Faire défiler toutes les vues en même temps"
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] transition-colors ${
              synchro ? "border-[#e4e4e4] bg-white font-medium text-[#1c1c1c]" : "border-[#e4e4e4]/25 text-[#c8c8c8] hover:border-[#e4e4e4]/60 hover:text-white"
            }`}
          >
            <UnfoldVertical className="h-3.5 w-3.5" aria-hidden="true" />
            Défilement synchro
          </button>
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
              {[0.25, 0.33, 0.5, 0.75, 1].map((z) => (
                <option key={z} value={z} className="bg-[#232323]">
                  {Math.round(z * 100)} %
                </option>
              ))}
            </select>
          </label>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e4e4e4]/25 px-3 text-[11px] text-[#c8c8c8] transition-colors hover:border-[#e4e4e4]/60 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Ouvrir
          </a>
        </div>
      </div>

      {/* ---------- Les écrans, côte à côte ---------- */}
      <div
        ref={conteneurRef}
        className="scroll-slim overflow-x-auto rounded-2xl border border-[#e4e4e4]/10 bg-[#161616] p-3"
      >
        {erreurTicket ? (
          <p className="py-10 text-center text-sm text-[#ff8080]">{erreurTicket}</p>
        ) : !srcApercu ? (
          <div className="flex items-center justify-center gap-3 py-12">
            <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
            <p className="text-sm text-[#c8c8c8]">Préparation des écrans…</p>
          </div>
        ) : appareils.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#c8c8c8]">Cochez au moins un appareil à afficher.</p>
        ) : (
          <div className="flex items-start gap-6">
            {appareils.map((a) => (
              <CadreAppareil
                key={`${a.cle}-${paysage ? "paysage" : "portrait"}`}
                appareil={a}
                src={srcApercu}
                zoom={zoomActif}
                compact={compact}
              />
            ))}
          </div>
        )}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[#c8c8c8]/60">
        Chaque écran affiche le site réel à la largeur indiquée — défilez dedans, cliquez, naviguez comme un
        visiteur. {synchro ? "Le défilement est synchronisé entre les vues." : "Chaque vue défile indépendamment."}
      </p>
    </div>
  );
}

/** Un écran d'appareil : cadre élégant + iframe live. */
function CadreAppareil({
  appareil,
  src,
  zoom,
  compact,
}: {
  appareil: Appareil;
  src: string;
  zoom: number;
  compact: boolean;
}) {
  const [chargee, setChargee] = useState(false);
  const hauteur = compact ? 460 : 600;
  return (
    <div style={{ width: appareil.largeur * zoom }} className="shrink-0">
      {/* Étiquette : nom + taille réelle */}
      <p className="mb-1.5 flex items-baseline justify-between gap-2 text-[10px] font-medium tracking-wide text-[#c8c8c8]">
        <span className="truncate">{appareil.nom}</span>
        <span className="shrink-0 font-mono text-[#c8c8c8]/60">
          {appareil.largeur} × {appareil.hauteur}
        </span>
      </p>
      <div
        className="relative overflow-hidden rounded-[14px] border border-[#e4e4e4]/18 bg-white shadow-[0_18px_50px_rgba(0,0,0,0.5)]"
        style={{ height: hauteur }}
      >
        {!chargee ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#1c1c1c]">
            <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          </div>
        ) : null}
        <iframe
          data-rv-vue
          src={src}
          title={`${appareil.nom} — ${appareil.largeur} × ${appareil.hauteur}`}
          onLoad={() => setChargee(true)}
          /* SANDBOX sans same-origin : le site visité tourne dans une
           * origine opaque — il ne peut toucher NI la session admin NI
           * les autres vues. Le shim du proxy remplace localStorage. */
          sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          className="h-full w-full border-0 bg-white"
          style={{
            width: appareil.largeur,
            height: hauteur / zoom,
            transform: `scale(${zoom})`,
            transformOrigin: "0 0",
            border: 0,
          }}
        />
      </div>
    </div>
  );
}
