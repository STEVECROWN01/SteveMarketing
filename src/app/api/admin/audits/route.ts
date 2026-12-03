import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/admin-auth";
import { enregistrerFichier, lireFichier, listerDossier, isStorageConfigured } from "@/lib/documents/github";
import type { AuditComplet } from "@/lib/audit/complet";
import { resumerAudit, type AuditResume } from "@/lib/audit/complet";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * HISTORIQUE DES AUDITS COMPLETS.
 *
 * Demande de l'éditeur : les audits sont SAUVEGARDÉS dans le dépôt
 * GitHub privé de stockage du back-office et l'espace Audit garde la
 * liste des AUDITS PRÉCÉDENTS — on peut revenir les voir à tout
 * moment (« une autre fois quand on revient dans le dashboard, on
 * pourra toujours voir ces trucs-là »).
 *
 * GET → { ok, audits } — les audits, du plus récent au
 * plus ancien (aperçus allégés).
 * GET ?id=… → { ok, audit } — l'audit complet enregistré.
 * GET ?id=…&partie=ecrans → { ok, ecrans } — les CAPTURES des
 * écrans de responsivité (fichier séparé « -ecrans.json » : le
 * fichier principal reste léger, la liste des audits reste
 * instantanée).
 * POST { audit } → enregistre l'audit complet (audits/<id>.json)
 * et, s'il y a des écrans capturés, leurs captures dans
 * audits/<id>-ecrans.json.
 */

const DOSSIER = "audits";

/** Le suffixe du fichier des captures d'écrans d'un audit. */
const SUFFIXE_ECRANS = "-ecrans.json";

function nonAutorise() {
  return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
}

export async function GET(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return nonAutorise();
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Stockage des audits non configuré (voir DEPLOIEMENT.md)." },
      { status: 503 },
    );
  }
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (id) {
      /* Les CAPTURES des écrans de responsivité : fichier séparé,
       * demandé explicitement (l'audit complet lui-même est lu sans
       * elles — il reste léger). */
      if (req.nextUrl.searchParams.get("partie") === "ecrans") {
        const nomEcrans = `${id.endsWith(".json") ? id.slice(0, -5) : id}${SUFFIXE_ECRANS}`;
        const tamponEcrans = await lireFichier(`${DOSSIER}/${nomEcrans}`);
        if (!tamponEcrans) {
          return NextResponse.json({ ok: false, error: "Écrans introuvables." }, { status: 404 });
        }
        const ecrans = JSON.parse(tamponEcrans.toString("utf8")) as { cle: string; capture: string }[];
        return NextResponse.json({ ok: true, ecrans });
      }
      const tampon = await lireFichier(`${DOSSIER}/${id.endsWith(".json") ? id : `${id}.json`}`);
      if (!tampon) {
        return NextResponse.json({ ok: false, error: "Audit introuvable." }, { status: 404 });
      }
      const audit = JSON.parse(tampon.toString("utf8")) as AuditComplet;
      return NextResponse.json({ ok: true, audit });
    }
    const entrees = await listerDossier(DOSSIER);
    /* les fichiers de captures d'écrans (-ecrans.json) ne font pas
     * partie de la liste : ils ne se lisent qu'à l'ouverture d'un
     * audit, et la liste reste instantanée. */
    const fichiers = entrees.filter(
      (e) => e.type === "file" && e.name.endsWith(".json") && !e.name.endsWith(SUFFIXE_ECRANS),
    );
    const audits: AuditResume[] = [];
    for (const f of fichiers) {
      const tampon = await lireFichier(`${DOSSIER}/${f.name}`);
      if (!tampon) continue;
      try {
        audits.push(resumerAudit(JSON.parse(tampon.toString("utf8")) as AuditComplet));
      } catch {
        /* fichier illisible : ignoré */
      }
    }
    audits.sort((a, b) => b.date.localeCompare(a.date));
    return NextResponse.json({ ok: true, audits });
  } catch (e) {
    console.error("[admin/audits] Liste impossible :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Lecture impossible." },
      { status: 502 },
    );
  }
}

export async function POST(req: NextRequest) {
  if (!verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return nonAutorise();
  if (!isStorageConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Stockage des audits non configuré (voir DEPLOIEMENT.md)." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => null);
  const auditRecu = body?.audit as AuditComplet | undefined;
  /* le bloc design n'existe plus : performance, SEO et responsivité
   * suffisent (les écrans capturés sont optionnels). */
  if (!auditRecu || typeof auditRecu.url !== "string" || !auditRecu.performance || !auditRecu.seo) {
    return NextResponse.json({ ok: false, error: "Audit incomplet." }, { status: 422 });
  }
  try {
    const nomFichier = auditRecu.id.endsWith(".json") ? auditRecu.id : `${auditRecu.id}.json`;
    /* Les CAPTURES des écrans de responsivité quittent le fichier
     * principal : elles partent dans le fichier séparé
     * « <id>-ecrans.json » — l'audit (et la LISTE des audits) reste
     * léger, les écrans se réattachent à l'ouverture du rapport. */
    const ecransCaptures = auditRecu.responsivite?.ecrans?.filter((e) => e.capture) ?? [];
    if (ecransCaptures.length > 0) {
      try {
        await enregistrerFichier(
          `${DOSSIER}/${auditRecu.id}${SUFFIXE_ECRANS}`,
          Buffer.from(
            JSON.stringify(ecransCaptures.map((e) => ({ cle: e.cle, capture: e.capture }))),
            "utf8",
          ).toString("base64"),
          `audits : écrans de responsivité de ${auditRecu.hote} (${ecransCaptures.length} écrans)`,
        );
      } catch (e) {
        console.error("[admin/audits] Enregistrement des écrans impossible :", e);
        /* non bloquant : l'audit s'enregistre, sans visionneuse */
      }
    }
    const audit: AuditComplet =
      ecransCaptures.length > 0 && auditRecu.responsivite?.ecrans
        ? {
            ...auditRecu,
            responsivite: {
              ...auditRecu.responsivite,
              ecrans: auditRecu.responsivite.ecrans.map(({ capture, ...ecran }) => ecran),
            },
          }
        : auditRecu;
    await enregistrerFichier(
      `${DOSSIER}/${nomFichier}`,
      Buffer.from(JSON.stringify(audit), "utf8").toString("base64"),
      `audits : audit complet de ${audit.hote} (note ${audit.note}, ${audit.scoreGlobal}/100)`,
    );
    return NextResponse.json({ ok: true, id: audit.id });
  } catch (e) {
    console.error("[admin/audits] Enregistrement impossible :", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "Enregistrement impossible." },
      { status: 502 },
    );
  }
}