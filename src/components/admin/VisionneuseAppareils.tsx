"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Loader2, Monitor, Smartphone, Tablet } from "lucide-react";

/**
 * LA VISIONNEUSE D'ÉCRANS « RESPONSIVE VIEWER » — EN DIRECT.
 *
 * Reproduction de l'extension Responsive Viewer (demande de
 * l'éditeur : « comment est-ce que ça affiche la responsivité et
 * autres des différents appareils ? ») : le site s'affiche dans une
 * RANGÉE D'APPAREILS RÉELS côte à côte — téléphones, tablettes,
 * ordinateurs — chaque cadre portant son nom et sa taille réelle.
 *
 * POURQUOI C'EST RAPIDE (l'ancienne analyse servait un navigateur
 * Chrome complet PAR taille d'écran : 30 secondes à une minute,
 * parfois jamais) : ici chaque écran est une IFRAME à la LARGEUR
 * RÉELLE de l'appareil (la page se met en page comme sur l'appareil
 * — media queries réelles), mise à l'échelle par transform. Toutes
 * les iframes partagent la MÊME URL PROXISÉE (/api/apercu-site,
 * cache navigateur) : UNE SEULE lecture du site pour les NEUF
 * écrans — l'affichage est quasi immédiat.
 *
 * LE DÉFILEMENT SYNCHRONISÉ : comme dans l'extension, faire
 * défiler UN écran fait défiler TOUS les autres (pont postMessage
 * injecté par le proxy).
 */

/** Un appareil réel de la visionneuse. */
type Appareil = {
  cle: string;
  nom: string;
  largeur: number;
  hauteur: number;
  categorie: "mobile" | "tablette" | "ordinateur";
  /** L'habillage du cadre : rayon des coins, coiffe (encoche, îlot
   * dynamique, objectif, bouton home, barre de navigateur), bordure. */
  rayon: number;
  coiffe: "aucune" | "encoche" | "ilot" | "objectif" | "home" | "barre";
  bezel: number;
  bezelBas?: number;
};

/** Les NEUF écrans réels — mêmes appareils que l'extension de
 * référence. */
const APPAREILS: Appareil[] = [
  { cle: "galaxy-s8", nom: "Galaxy S8+", largeur: 360, hauteur: 740, categorie: "mobile", rayon: 26, coiffe: "aucune", bezel: 13 },
  { cle: "iphone-se", nom: "iPhone SE", largeur: 375, hauteur: 667, categorie: "mobile", rayon: 38, coiffe: "home", bezel: 18, bezelBas: 60 },
  { cle: "iphone-14", nom: "iPhone 14", largeur: 390, hauteur: 844, categorie: "mobile", rayon: 46, coiffe: "encoche", bezel: 12 },
  { cle: "pixel-7", nom: "Pixel 7", largeur: 412, hauteur: 915, categorie: "mobile", rayon: 40, coiffe: "objectif", bezel: 13 },
  { cle: "iphone-14-pro-max", nom: "iPhone 14 Pro Max", largeur: 430, hauteur: 932, categorie: "mobile", rayon: 55, coiffe: "ilot", bezel: 12 },
  { cle: "ipad-mini", nom: "iPad Mini", largeur: 768, hauteur: 1024, categorie: "tablette", rayon: 24, coiffe: "aucune", bezel: 24 },
  { cle: "ipad-air", nom: "iPad Air", largeur: 820, hauteur: 1180, categorie: "tablette", rayon: 26, coiffe: "aucune", bezel: 24 },
  { cle: "ordinateur-1280", nom: "Écran 1280", largeur: 1280, hauteur: 800, categorie: "ordinateur", rayon: 8, coiffe: "barre", bezel: 0 },
  { cle: "ecran-1920", nom: "Écran 1920", largeur: 1920, hauteur: 1080, categorie: "ordinateur", rayon: 8, coiffe: "barre", bezel: 0 },
];

const LIBELLES_CATEGORIES: Record<Appareil["categorie"], string> = {
  mobile: "Mobiles",
  tablette: "Tablettes",
  ordinateur: "Ordinateurs",
};

/** L'écart entre deux appareils d'une rangée (px). */
const ECART = 26;
/** Le zoom maximal d'une rangée selon la famille. */
const PLAFONDS: Record<Appareil["categorie"], number> = { mobile: 0.85, tablette: 0.62, ordinateur: 0.5 };

type Filtre = "tous" | Appareil["categorie"];

export function VisionneuseAppareils({
  url,
  sessionExpiree,
  compact = false,
  defautFiltre = "mobile",
}: {
  /** Le site à afficher dans les appareils. */
  url: string;
  sessionExpiree?: () => void;
  /** Mode compact (modale de détails) : marges réduites. */
  compact?: boolean;
  /** Famille d'appareils affichée au départ. */
  defautFiltre?: Filtre;
}) {
  const [filtre, setFiltre] = useState<Filtre>(defautFiltre);
  const [zoom, setZoom] = useState<"auto" | number>("auto");
  const [ticket, setTicket] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  /* Les iframes, pour le défilement synchronisé. */
  const iframesRef = useRef<Set<HTMLIFrameElement>>(new Set());

  const conteneurRef = useRef<HTMLDivElement>(null);
  const [largeurDispo, setLargeurDispo] = useState(1200);

  /* Le ticket d'aperçu du proxy : UNE demande pour tous les écrans. */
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

  /* LE DÉFILEMENT SYNCHRONISÉ : chaque iframe annonce son défilement
   * (pont postMessage du proxy) ; la visionneuse le diffuse à TOUTES
   * les autres — faire défiler un écran fait défiler la rangée. */
  useEffect(() => {
    function surMessage(e: MessageEvent) {
      const donnees = e.data as { __rv?: string; y?: number } | null;
      if (!donnees || donnees.__rv !== "y" || typeof donnees.y !== "number") return;
      for (const iframe of iframesRef.current) {
        if (iframe.contentWindow && iframe.contentWindow !== e.source) {
          iframe.contentWindow.postMessage({ __rv: "scroll", y: donnees.y }, "*");
        }
      }
    }
    window.addEventListener("message", surMessage);
    return () => window.removeEventListener("message", surMessage);
  }, []);

  const groupes = useMemo(
    () => ({
      mobile: APPAREILS.filter((a) => a.categorie === "mobile"),
      tablette: APPAREILS.filter((a) => a.categorie === "tablette"),
      ordinateur: APPAREILS.filter((a) => a.categorie === "ordinateur"),
    }),
    [],
  );

  /* Les rangées affichées selon le filtre — en mode « tous », les
   * trois familles s'empilent (mobiles, puis tablettes, puis
   * ordinateurs), chacune ajustée à la place disponible. */
  const lignes = useMemo(() => {
    if (filtre === "tous") {
      return (["mobile", "tablette", "ordinateur"] as const).map((c) => ({
        categorie: c,
        appareils: groupes[c],
      }));
    }
    return [{ categorie: filtre, appareils: groupes[filtre] }];
  }, [filtre, groupes]);

  /** Le zoom d'une rangée : « ajuster » (la rangée ENTIÈRE entre
   * dans la place disponible) ou le zoom fixe choisi. */
  const echelleDe = useCallback(
    (categorie: Appareil["categorie"], appareilsLigne: Appareil[]): number => {
      if (zoom !== "auto") return zoom;
      const largeurCadres = appareilsLigne.reduce((s, a) => s + a.largeur + 2 * a.bezel, 0);
      const disponible = largeurDispo - (appareilsLigne.length - 1) * ECART - 16;
      return Math.min(PLAFONDS[categorie], Math.max(0.16, disponible / largeurCadres));
    },
    [zoom, largeurDispo],
  );

  const puces: { cle: Filtre; libelle: string; compte: number; icone: React.ReactNode }[] = [
    { cle: "tous", libelle: "Tous", compte: APPAREILS.length, icone: null },
    { cle: "mobile", libelle: "Mobiles", compte: groupes.mobile.length, icone: <Smartphone className="h-3.5 w-3.5" aria-hidden="true" /> },
    { cle: "tablette", libelle: "Tablettes", compte: groupes.tablette.length, icone: <Tablet className="h-3.5 w-3.5" aria-hidden="true" /> },
    { cle: "ordinateur", libelle: "Ordinateurs", compte: groupes.ordinateur.length, icone: <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  if (erreur) {
    return (
      <p className="py-8 text-center text-sm text-[#c8c8c8]">
        {erreur}{" "}
        <a href={url} target="_blank" rel="noopener noreferrer" className="underline decoration-[#c8c8c8]/40 underline-offset-2 hover:text-white">
          Ouvrir le site dans un onglet
        </a>
        .
      </p>
    );
  }

  return (
    <div>
      {/* ---------- Barre d'outils : familles d'écrans + zoom ---------- */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Familles d'écrans">
          {puces.map((p) => {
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
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e4e4e4]/25 px-3 text-[11px] text-[#c8c8c8] transition-colors hover:border-[#e4e4e4]/60 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Ouvrir le site
          </a>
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
                {LIBELLES_CATEGORIES[ligne.categorie]} · {ligne.appareils.length}
              </p>
            ) : null}
            <div className="flex items-start" style={{ gap: `${ECART}px` }}>
              {ligne.appareils.map((appareil) => (
                <CadreAppareil
                  key={appareil.cle}
                  appareil={appareil}
                  echelle={echelleDe(ligne.categorie, ligne.appareils)}
                  src={src}
                  onIframe={(iframe) => {
                    if (iframe) iframesRef.current.add(iframe);
                    else iframesRef.current.clear();
                  }}
                />
              ))}
            </div>
          </div>
        ))}
        {!src ? (
          <div className="flex items-center justify-center gap-3 py-10">
            <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
            <p className="text-sm text-[#c8c8c8]">Ouverture du site dans les appareils réels…</p>
          </div>
        ) : null}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[#c8c8c8]/60">
        Le site s&apos;affiche EN DIRECT à la largeur réelle de chaque appareil — faites défiler un écran :
        toute la rangée suit (défilement synchronisé, comme l&apos;extension Responsive Viewer).
      </p>
    </div>
  );
}

/** L'étiquette au-dessus d'un appareil : nom et taille réelle. */
function EtiquetteAppareil({ appareil, largeur }: { appareil: Appareil; largeur: number }) {
  return (
    <div style={{ width: largeur }} className="mb-2">
      <p className="flex items-baseline justify-between gap-2">
        <span className="truncate text-xs font-medium text-white">{appareil.nom}</span>
        <span className="shrink-0 font-mono text-[10px] text-[#c8c8c8]/60">
          {appareil.largeur} × {appareil.hauteur}
        </span>
      </p>
    </div>
  );
}

/** Le site, EN DIRECT dans l'écran de l'appareil : l'iframe garde
 * la LARGEUR ET LA HAUTEUR RÉELLES de l'appareil (la page se met en
 * page comme sur l'appareil) et l'ensemble est réduit par
 * transform — une vraie vue d'appareil, jamais zoomée. */
function EcranLive({
  appareil,
  echelle,
  rayon,
  src,
  onIframe,
}: {
  appareil: Appareil;
  echelle: number;
  rayon: number;
  src: string | null;
  onIframe: (iframe: HTMLIFrameElement | null) => void;
}) {
  return (
    <div
      className="scroll-slim bg-white"
      style={{
        width: appareil.largeur * echelle,
        height: appareil.hauteur * echelle,
        borderRadius: rayon,
        overflow: "hidden",
      }}
    >
      {src ? (
        <iframe
          ref={onIframe}
          src={src}
          title={`${appareil.nom} — ${appareil.largeur} × ${appareil.hauteur}`}
          sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          className="border-0 bg-white"
          style={{
            width: appareil.largeur,
            height: appareil.hauteur,
            transform: `scale(${echelle})`,
            transformOrigin: "0 0",
            border: 0,
          }}
        />
      ) : null}
    </div>
  );
}

/** Un appareil : l'étiquette + le cadre (bordure, encoche, îlot,
 * objectif, bouton home ou barre de navigateur) + l'écran live. */
function CadreAppareil({
  appareil,
  echelle,
  src,
  onIframe,
}: {
  appareil: Appareil;
  echelle: number;
  src: string | null;
  onIframe: (iframe: HTMLIFrameElement | null) => void;
}) {
  const s = echelle;
  const largeurTotale = (appareil.largeur + 2 * appareil.bezel) * s;

  /* ---------- Ordinateur : barre de navigateur + écran ---------- */
  if (appareil.coiffe === "barre") {
    const barre = 34;
    return (
      <div className="shrink-0" style={{ width: appareil.largeur * s }}>
        <EtiquetteAppareil appareil={appareil} largeur={appareil.largeur * s} />
        <div
          className="overflow-hidden border border-[#e4e4e4]/15 bg-[#101013] shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
          style={{ borderRadius: Math.max(4, appareil.rayon * s) }}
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
            {s >= 0.45 ? (
              <span
                className="ml-2 flex-1 truncate text-center font-mono text-[#c8c8c8]/60"
                style={{ fontSize: Math.max(8, 10 * s), lineHeight: 1 }}
              >
                {appareil.largeur} × {appareil.hauteur}
              </span>
            ) : (
              <span className="flex-1" />
            )}
          </div>
          <EcranLive appareil={appareil} echelle={s} rayon={0} src={src} onIframe={onIframe} />
        </div>
      </div>
    );
  }

  /* ---------- Téléphone / tablette : bordure + coiffe ---------- */
  const bezel = appareil.bezel;
  const bezelBas = appareil.bezelBas ?? bezel;
  const rayon = appareil.rayon * s;
  return (
    <div className="shrink-0" style={{ width: largeurTotale }}>
      <EtiquetteAppareil appareil={appareil} largeur={largeurTotale} />
      <div
        className="relative bg-[#0b0b0e] shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
        style={{
          width: largeurTotale,
          paddingTop: bezel * s,
          paddingBottom: bezelBas * s,
          paddingLeft: bezel * s,
          paddingRight: bezel * s,
          borderRadius: (appareil.rayon + bezel) * s,
        }}
      >
        <div className="relative" style={{ width: appareil.largeur * s, height: appareil.hauteur * s }}>
          <EcranLive appareil={appareil} echelle={s} rayon={rayon} src={src} onIframe={onIframe} />

          {/* L'encoche (iPhone 13/14) */}
          {appareil.coiffe === "encoche" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 bg-black"
              style={{
                width: appareil.largeur * 0.34 * s,
                height: Math.max(4, appareil.largeur * 0.075 * s),
                borderBottomLeftRadius: Math.max(3, 12 * s),
                borderBottomRightRadius: Math.max(3, 12 * s),
              }}
            />
          ) : null}

          {/* L'îlot dynamique (iPhone 14 Pro) */}
          {appareil.coiffe === "ilot" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-black"
              style={{
                width: appareil.largeur * 0.27 * s,
                height: Math.max(4, appareil.largeur * 0.082 * s),
                top: Math.max(2, 9 * s),
              }}
            />
          ) : null}

          {/* L'objectif photo (Pixel, Galaxy) */}
          {appareil.coiffe === "objectif" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 rounded-full bg-black ring-[1.5px] ring-[#1f1f22]"
              style={{
                width: appareil.largeur * 0.058 * s,
                height: appareil.largeur * 0.058 * s,
                top: Math.max(2, 8 * s),
              }}
            />
          ) : null}

          {/* La barre d'accueil (iPhone à encoche / îlot) */}
          {appareil.coiffe === "encoche" || appareil.coiffe === "ilot" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[6px] left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/85"
              style={{ width: appareil.largeur * 0.34 * s, height: Math.max(2, 4 * s) }}
            />
          ) : null}
        </div>

        {/* Le bouton home (iPhone SE), dans la bordure basse */}
        {appareil.coiffe === "home" ? (
          <div
            aria-hidden="true"
            className="mx-auto rounded-full border border-[#3a3a3e]"
            style={{
              width: appareil.largeur * 0.105 * s,
              height: appareil.largeur * 0.105 * s,
              marginTop: Math.max(3, ((bezelBas - appareil.largeur * 0.105) / 2) * s + 3),
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
