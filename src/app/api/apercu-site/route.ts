import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, verifierTicketApercu, SESSION_COOKIE } from "@/lib/admin-auth";
import { UA_CHROME } from "@/lib/scraping/qualite-site";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * PROXY D'APERÇU — sert la page d'un site pour les IFRAMES du
 * back-office (mockups live du modal détails, visionneuse de
 * responsivité « à la Responsive Viewer »).
 *
 * Pourquoi un proxy ? Beaucoup de sites refusent d'être affichés
 * dans une iframe (en-têtes X-Frame-Options / CSP frame-ancestors)
 * — c'était la cause des erreurs rouges « le site ne s'ouvre pas »
 * sur des sites pourtant parfaitement accessibles (demande de
 * l'éditeur). Le proxy :
 * - lit la page avec un VRAI agent Chrome (même lecture que le
 *   diagnostic) ;
 * - retire les balises CSP de la page et n'émet AUCUN en-tête
 *   d'interdiction d'encastrement ;
 * - injecte <base href> pour que les ressources (CSS, images…)
 *   se chargent depuis leur serveur d'origine ;
 * - injecte un shim de stockage (localStorage/sessionStorage/
 *   cookie en mémoire) : l'iframe est SANDBOXÉE (origine opaque,
 *   sans accès à notre session) et certains sites plantent sans
 *   ces API ;
 * - injecte le pont postMessage du défilement synchronisé de la
 *   visionneuse de responsivité.
 *
 * Accès : ticket signé pour CETTE URL (délivré par
 * /api/admin/apercu-ticket) OU session administrateur.
 */

/** Blocages SSRF élémentaires : jamais le réseau interne. */
function urlAutorisee(url: URL): boolean {
  const h = url.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h)) return false;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return false;
  if (h === "::1" || h === "[::1]" || h.includes("metadata.google")) return false;
  return true;
}

/** Le script injecté : shim de stockage + pont de défilement. */
const SCRIPT_INJECTE = `<script>(function(){
try{Object.defineProperty(window,'localStorage',{value:{getItem:function(){return null},setItem:function(){},removeItem:function(){},clear:function(){},key:function(){return null},length:0}})}catch(e){}
try{Object.defineProperty(window,'sessionStorage',{value:{getItem:function(){return null},setItem:function(){},removeItem:function(){},clear:function(){},key:function(){return null},length:0}})}catch(e){}
try{Object.defineProperty(document,'cookie',{get:function(){return ''},set:function(){},configurable:true})}catch(e){}
window.addEventListener('message',function(e){if(e&&e.data&&e.data.__rv==='scroll'){try{window.scrollTo(0,e.data.y)}catch(_){}}});
var __rvT=null;window.addEventListener('scroll',function(){if(__rvT)return;__rvT=setTimeout(function(){__rvT=null;try{parent.postMessage({__rv:'y',y:window.scrollY||window.pageYOffset||0},'*')}catch(_){}},90)},{passive:true});
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a'):null;if(a&&!a.target){a.target='_blank';a.rel='noopener noreferrer'}},true);
})();</script>`;

/** Page d'erreur lisible, affichée DANS l'iframe. */
function pageErreur(message: string): NextResponse {
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body{margin:0;font-family:system-ui,sans-serif;background:#1c1c1c;color:#c8c8c8;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;box-sizing:border-box}
p{margin:0;text-align:center;font-size:14px;line-height:1.6}
strong{color:#fff}
</style></head><body><p>${message}</p></body></html>`;
  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function GET(req: NextRequest) {
  const urlBrute = req.nextUrl.searchParams.get("url") ?? "";
  const ticket = req.nextUrl.searchParams.get("t");

  /* Accès : ticket valide pour CETTE url, ou session admin. */
  const parTicket = ticket ? verifierTicketApercu(urlBrute, ticket) : false;
  const parSession = verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!parTicket && !parSession) {
    /* VOLET 76 — règle absolue de l'éditeur : plus jamais le mot
     * back-office devant un visiteur, NULLE PART — cette page
     * d'erreur est servie sans authentification, elle doit donc
     * rester muette sur l'outil qui la demande : le lien d'aperçu
     * a simplement expiré ou n'est pas valide. */
    return pageErreur("<strong>Aperçu non autorisé.</strong><br>Ce lien d'aperçu a expiré ou n'est pas valide.");
  }

  let cible: URL;
  try {
    cible = new URL(urlBrute);
  } catch {
    return pageErreur("Adresse de site invalide.");
  }
  if (!/^https?:$/.test(cible.protocol) || !urlAutorisee(cible)) {
    return pageErreur("Cette adresse ne peut pas être affichée en aperçu.");
  }

  /* Lecture avec l'agent Chrome réel — 2 tentatives. */
  const lire = async (timeoutMs: number) => {
    try {
      return await fetch(cible.toString(), {
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "User-Agent": UA_CHROME,
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "fr,fr-FR;q=0.9,en;q=0.6",
          "Sec-Fetch-Dest": "document",
          "Sec-Fetch-Mode": "navigate",
          "Sec-Fetch-Site": "none",
          "Upgrade-Insecure-Requests": "1",
        },
      });
    } catch {
      return null;
    }
  };
  let res = await lire(9000);
  if (!res || !res.ok) res = await lire(12000);
  if (!res) {
    return pageErreur("<strong>Le site n'a pas répondu à temps.</strong><br>Ouvrez-le directement dans un onglet pour le vérifier.");
  }
  if (!res.ok) {
    if ([401, 403, 429].includes(res.status)) {
      return pageErreur(
        "<strong>Site protégé contre la lecture automatique.</strong><br>Il s'ouvre normalement dans un navigateur — ouvrez-le dans un onglet.",
      );
    }
    return pageErreur(`<strong>Le site a répondu ${res.status}.</strong><br>Ouvrez-le dans un onglet pour vérifier.`);
  }

  /* Charset : on resert toujours en UTF-8 — si la page est dans un
   * autre encodage, on la décode avec le bon avant. */
  const contentType = res.headers.get("content-type") ?? "";
  let charset = /charset=([\w-]+)/i.exec(contentType)?.[1]?.toLowerCase() ?? "";
  const buffer = await res.arrayBuffer().catch(() => null);
  if (!buffer) return pageErreur("Le site n'a rien renvoyé.");
  let html: string;
  if (charset && charset !== "utf-8") {
    try {
      html = new TextDecoder(charset).decode(buffer);
    } catch {
      html = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
    }
  } else {
    html = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
    if (!charset) {
      const meta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(html.slice(0, 3000))?.[1]?.toLowerCase();
      if (meta && meta !== "utf-8" && meta !== "utf8") {
        try {
          html = new TextDecoder(meta).decode(buffer);
        } catch {
          /* conservé en utf-8 */
        }
      }
    }
  }
  if (html.length < 200) {
    return pageErreur("La page renvoyée est vide.");
  }
  const urlFinale = res.url || cible.toString();

  /* Transformations :
   * 1. balises CSP retirées (elles interdisent l'encastrement et
   *    le chargement des ressources) ;
   * 2. <base href> vers l'URL finale (ressources absolues) ;
   * 3. script injecté juste après <head>. */
  html = html
    .replace(/<meta[^>]+http-equiv=["'](?:content-security-policy|x-frame-options)["'][^>]*>/gi, "")
    .replace(/<base\b[^>]*>/gi, "");
  const injection = `<base href="${urlFinale.replace(/"/g, "&quot;")}">${SCRIPT_INJECTE}`;
  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, `<head$1>${injection}`);
  } else if (/<html[^>]*>/i.test(html)) {
    html = html.replace(/<html([^>]*)>/i, `<html$1>${injection}`);
  } else {
    html = injection + html;
  }

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      /* Les vues d'appareils partagent la même URL : le navigateur
       * ne télécharge la page qu'une fois. */
      "Cache-Control": "private, max-age=300",
      "Referrer-Policy": "no-referrer",
    },
  });
}
