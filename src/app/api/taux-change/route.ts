import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * API PUBLIQUE DU TAUX DE CHANGE (volet 67, demande de l'éditeur :
 * « rassure-toi que la conversion d'euros en francs CFA soit
 * vraiment en temps réel parce que le taux de change change à des
 * moments donnés… ça doit être en temps réel avec le web. Et je ne
 * veux pas que ce soit seulement l'euro et le franc CFA mais ça
 * puisse être aussi le dollar. Donc on aura euro, dollar, franc
 * CFA »).
 *
 * GET → { ok, eurVersXof, eurVersUsd, majLe, source } — le taux
 * EUR → FCFA et EUR → USD, relevés sur le WEB et suivis en direct.
 * Les taux officiels de SECOURS (parité fixe du franc CFA arrimé à
 * l'euro — 655,957 — et 1,09 pour le dollar) ne servent que si le
 * web ne répond pas : la réponse dit toujours d'où vient le taux
 * affiché.
 *
 * LE CACHE SERVEUR : 10 minutes — chaque visiteur reçoit le même
 * relevé, le premier appel après expiration relance la lecture du
 * web (au maximum une lecture toutes les 10 minutes par instance).
 */

/** Les taux de secours — la parité FIXE du franc CFA (arrimé à
 * l'euro par la convention monétaire : 1 € = 655,957 FCFA, ce que
 * les cours du web confirment chaque jour) et une valeur usuelle
 * du dollar. */
const SECOURS = { eurVersXof: 655.957, eurVersUsd: 1.09 };

type Releve = {
  eurVersXof: number;
  eurVersUsd: number;
  /** Horodatage du relevé par la source (ISO), si connu. */
  majLe: string | null;
  /** D'où vient le taux (« open.er-api.com », « jsDelivr » ou
   * « secours »). */
  source: string;
};

let cache: { releve: Releve; expire: number } | null = null;
const TTL_MS = 10 * 60 * 1000;

/** Un taux plausible (garde-fou : jamais un 0 ni un ordre de
 * grandeur aberrant, sinon la source est rejetée). */
function plausible(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

async function lireJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as Record<string, unknown> | null;
  } catch {
    return null;
  }
}

/** SOURCE 1 — open.er-api.com (gratuit, sans clé, mise à jour
 * quotidienne, CORS ouvert) : rates.XOF / rates.USD. */
async function sourceErApi(): Promise<Releve | null> {
  const data = await lireJson("https://open.er-api.com/v6/latest/EUR");
  if (!data) return null;
  const rates = data.rates as Record<string, unknown> | undefined;
  if (!rates) return null;
  if (!plausible(rates.XOF, 300, 2000) || !plausible(rates.USD, 0.5, 3.5)) return null;
  const majUnix = Number(data.time_last_update_unix);
  return {
    eurVersXof: rates.XOF,
    eurVersUsd: rates.USD,
    majLe: Number.isFinite(majUnix) && majUnix > 0 ? new Date(majUnix * 1000).toISOString() : null,
    source: "open.er-api.com",
  };
}

/** SOURCE 2 — currency-api de Fawaz Ahmed, servie par le CDN
 * jsDelivr (gratuit, sans clé, quotidienne) : eur.xof / eur.usd. */
async function sourceJsDelivr(): Promise<Releve | null> {
  const data = await lireJson("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json");
  if (!data) return null;
  const eur = data.eur as Record<string, unknown> | undefined;
  if (!eur) return null;
  if (!plausible(eur.xof, 300, 2000) || !plausible(eur.usd, 0.5, 3.5)) return null;
  const date = typeof data.date === "string" ? data.date : null;
  return {
    eurVersXof: eur.xof,
    eurVersUsd: eur.usd,
    majLe: date ? new Date(`${date}T00:00:00Z`).toISOString() : null,
    source: "jsDelivr",
  };
}

export async function GET() {
  const maintenant = Date.now();
  if (cache && maintenant < cache.expire) {
    return NextResponse.json({ ok: true, ...cache.releve }, { headers: { "Cache-Control": "no-store" } });
  }
  /* Les sources, dans l'ordre — la première qui parle gagne. */
  const releve =
    (await sourceErApi()) ?? (await sourceJsDelivr()) ?? cache?.releve ?? {
      eurVersXof: SECOURS.eurVersXof,
      eurVersUsd: SECOURS.eurVersUsd,
      majLe: null,
      source: "secours",
    };
  /* On ne cache que les relevés du web ; le secours est servi sans
   * cache (le prochain appel retentera le web aussitôt). */
  if (releve.source !== "secours") {
    cache = { releve, expire: maintenant + TTL_MS };
  }
  return NextResponse.json({ ok: true, ...releve }, { headers: { "Cache-Control": "no-store" } });
}
