"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Gauge,
  Globe,
  History,
  Loader2,
  Mail,
  Save,
  Search,
  SearchCheck,
  Send,
  Smartphone,
  Sparkles,
  XCircle,
} from "lucide-react";
import { BoutonAction, BoutonCopier, Carte, Champ, ModaleContenu, Pastille, TitreSection, styleInput } from "./elements";
import { VisionneuseResponsive } from "./VisionneuseResponsive";
import type { CritereSeo, RelevePerformance, ReleveSeo } from "@/lib/audit/types";
import type { EcranResponsivite, ReleveResponsivite } from "@/lib/audit/responsivite";
import type { AuditComplet, AxeAmelioration, AuditResume, ProspectAudit } from "@/lib/audit/complet";
import { compilerAxes, construireAudit, scorePerformanceComposite } from "@/lib/audit/complet";
import { genererEmailAudit, emailEnTexte } from "@/lib/audit/email";

/**
 * ESPACE « AUDIT » DU BACK-OFFICE.
 * UN SEUL CHAMP, TROIS OUTILS (demande de l'éditeur : « il s'agit de
 * trois outils maintenant. Le premier outil c'est l'outil de
 * performance, deuxième outil l'outil d'analyse SEO. Et troisième
 * outil, analyse de responsivité ») : on colle l'URL, le bouton
 * analyser fait TOUT à la fois et le RAPPORT COMPLET s'affiche à
 * l'écran PAR BLOCS — RAPPORT PERFORMANCE + RAPPORT SEO + RAPPORT
 * RESPONSIVITÉ, avec la VISIONNEUSE D'ÉCRANS (la reproduction de
 * l'extension Responsive Viewer : le site rendu écran par écran
 * dans les cadres des appareils réels).
 *
 * La page principale de l'espace garde le champ d'URL et, juste en
 * dessous, les SITES DÉJÀ AUDITÉS ; dès qu'un rapport se présente,
 * cette liste ne s'affiche PLUS en bas de page (demande de
 * l'éditeur) et le badge d'angle laisse place au BOUTON « RETOUR »
 * — un clic demande de SAUVEGARDER avant de continuer, de continuer
 * sans sauvegarder, ou d'annuler — puis ramène à la page
 * principale, la présentation de départ de l'audit.
 *
 * PRÉCISION DU 28/11 (nuit) — L'EMAIL PROPOSÉ : à côté du rapport et
 * du rapport d'amélioration, un bouton « Proposer l'email » ouvre
 * l'email PERSONNALISÉ RÉDIGÉ À PARTIR DE L'AUDIT (les axes
 * d'amélioration deviennent les puces de l'email, reformulées pour
 * un lecteur non technique) et du prospect (nom de l'entreprise,
 * dirigeant, email, niche) — prérempli sur l'exemple de l'éditeur —
 * il n'attend plus que « copier et envoyer ».
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

/* ------------------------------------------------------------------
 * Affichages partagés
 * ------------------------------------------------------------------ */

function couleurNote(score: number): string {
  if (score >= 90) return "#22c55e";
  if (score >= 70) return "#a3e635";
  if (score >= 50) return "#f5b700";
  if (score >= 40) return "#f97316";
  return "#ea384c";
}

/** Pastille ronde de note (lettre) ou de score (nombre). */
function NoteRonde({ note, score, taille = 92 }: { note: string; score: number; taille?: number }) {
  const couleur = couleurNote(score);
  return (
    <div
      className="relative flex shrink-0 items-center justify-center rounded-full"
      style={{ width: `${taille}px`, height: `${taille}px` }}
      role="img"
      aria-label={`Note ${note} (${score} sur 100)`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="50" cy="50" r="42" fill="none" stroke="#2f2f2f" strokeWidth="8" />
        <circle
          cx="50" cy="50" r="42" fill="none" stroke={couleur} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${(Math.max(0, Math.min(100, score)) / 100) * (2 * Math.PI * 42)} ${2 * Math.PI * 42}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="font-display text-3xl font-semibold" style={{ color: couleur }}>
          {note}
        </span>
      </span>
    </div>
  );
}

/** Barre de progression notée. */
function BarreScore({ libelle, score, detail }: { libelle: string; score: number; detail?: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <p className="text-xs font-medium text-white">{libelle}</p>
        <p className="font-mono text-xs" style={{ color: couleurNote(score) }}>
          {score}
          {detail ? <span className="text-[#c8c8c8]"> · {detail}</span> : null}
        </p>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#2f2f2f]">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${Math.max(2, Math.min(100, score))}%`, backgroundColor: couleurNote(score) }}
        />
      </div>
    </div>
  );
}

function octets(octets: number): string {
  if (octets >= 1024 * 1024) return `${(octets / (1024 * 1024)).toFixed(1)} Mo`;
  if (octets >= 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${octets} o`;
}

/** Met en forme des recommandations en TEXTE prêt à envoyer à un
 * développeur (demande de l'éditeur : « un bouton copier pour
 * copier la recommandation qu'on peut directement envoyer à son
 * développeur »). */
function recommandationsEnTexte(
  titreRapport: string,
  hote: string,
  items: { titre: string; detail: string; conseil: string }[],
): string {
  const lignes = [`RECOMMANDATIONS ${titreRapport.toUpperCase()} — ${hote}`, `(${new Date().toLocaleDateString("fr-FR")})`, ""];
  items.forEach((item, i) => {
    lignes.push(`${i + 1}. ${item.titre}`);
    if (item.detail) lignes.push(`   Mesuré : ${item.detail}`);
    if (item.conseil) lignes.push(`   À faire : ${item.conseil}`);
    lignes.push("");
  });
  lignes.push("— Généré par l'outil d'audit Stevens Akpovi");
  return lignes.join("\n");
}

/** Toutes les recommandations d'un audit en texte — le format
 * « Copier toutes les recommandations » de la modale des axes. */
function axesEnTexte(
  axes: { bloc: string; titre: string; priorite: string; detail: string; conseil: string }[],
  hote: string,
): string {
  const lignes = [`AXES D'AMÉLIORATION — ${hote}`, `(${new Date().toLocaleDateString("fr-FR")})`, ""];
  for (const a of axes) {
    lignes.push(`[${a.bloc} · priorité ${a.priorite}] ${a.titre}`);
    if (a.detail) lignes.push(`   Mesuré : ${a.detail}`);
    if (a.conseil) lignes.push(`   À faire : ${a.conseil}`);
    lignes.push("");
  }
  lignes.push("— Généré par l'outil d'audit Stevens Akpovi");
  return lignes.join("\n");
}

/** Un bloc « recommandation » avec son bouton copier. */
function RecommandationCopiable({
  titre,
  detail,
  conseil,
  pastille,
  hote,
  rapport,
}: {
  titre: string;
  detail: string;
  conseil: string;
  pastille?: React.ReactNode;
  hote: string;
  rapport: string;
}) {
  const texte = recommandationsEnTexte(rapport, hote, [{ titre, detail, conseil }]);
  return (
    <div className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 text-sm font-medium text-white">{titre}</p>
        <div className="flex shrink-0 items-center gap-2">
          {pastille}
          <BoutonCopier texte={texte} titre="Copier cette recommandation" />
        </div>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[#c8c8c8]">{detail}</p>
      {conseil ? <p className="mt-1 text-xs leading-relaxed text-[#e4e4e4]">→ {conseil}</p> : null}
    </div>
  );
}

function secondes(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`;
}

/** Le titre d'un bloc du rapport complet. */
function TitreBloc({ libelle, note }: { libelle: string; note: string }) {
  return (
    <div className="mb-4 mt-10 flex items-center gap-3 border-t border-[#e4e4e4]/12 pt-6 first:mt-0">
      <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e4]" aria-hidden="true" />
      <h3 className="font-display text-lg font-semibold text-white sm:text-xl">{libelle}</h3>
      <span className="ml-1 rounded-full border border-[#e4e4e4]/25 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#c8c8c8]">
        {note}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------
 * RAPPORT PERFORMANCE
 * ------------------------------------------------------------------ */

function ResultatPerformance({ r }: { r: RelevePerformance }) {
  const [cascadeOuverte, setCascadeOuverte] = useState(false);
  return (
    <div className="space-y-6">
      <Carte className="flex flex-wrap items-center gap-6 p-5 sm:p-6">
        <div className="flex items-center gap-5">
          <NoteRonde note={r.note} score={Math.round(0.6 * r.scorePerformance + 0.4 * r.scoreStructure)} />
          <div>
            <p className="text-eyebrow">Note globale</p>
            <p className="mt-1 text-sm text-[#c8c8c8]">
              Performance {r.scorePerformance} × 60 % + Structure {r.scoreStructure} × 40 %
            </p>
            <p className="mt-2 max-w-[260px] truncate text-xs text-[#c8c8c8]/70">{r.url}</p>
          </div>
        </div>
        <div className="min-w-[220px] flex-1 space-y-4">
          <BarreScore libelle="Score Performance" score={r.scorePerformance} />
          <BarreScore libelle="Score Structure" score={r.scoreStructure} />
        </div>
      </Carte>

      {/* Web Vitals */}
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {r.vitals.map((v) => (
          <Carte key={v.code} className="p-4">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#c8c8c8] uppercase">{v.libelle}</p>
            <p className="mt-2 font-display text-2xl font-semibold" style={{ color: couleurNote(v.score) }}>
              {v.valeur.toFixed(v.code === "cls" ? 3 : v.valeur >= 10 ? 1 : 2)}
              {v.unite === "s" ? " s" : ""}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#2f2f2f]">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.max(3, v.score)}%`, backgroundColor: couleurNote(v.score) }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#c8c8c8]/70">
              {v.score}/100{v.code === "si" ? " (estimation)" : ""}
            </p>
          </Carte>
        ))}
      </div>

      {/* Détails de la page */}
      <Carte className="p-5 sm:p-6">
        <TitreSection>Détails de la page</TitreSection>
        <div className="grid gap-4 sm:grid-cols-4">
          {[
            { libelle: "Chargement complet", valeur: secondes(r.chargeComplete) },
            { libelle: "Poids total", valeur: octets(r.poidsTotal) },
            { libelle: "Requêtes", valeur: String(r.nbRequetes) },
            { libelle: "Domaines", valeur: String(r.domaines) },
          ].map((d) => (
            <div key={d.libelle} className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-[#c8c8c8] uppercase">{d.libelle}</p>
              <p className="mt-2 font-display text-xl font-semibold text-white">{d.valeur}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-2.5">
          {r.detailsTypes.map((d) => (
            <div key={d.type}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                <p className="text-white">
                  {d.type} <span className="text-[#c8c8c8]/70">({d.nb})</span>
                </p>
                <p className="text-[#c8c8c8]">{octets(d.octets)}</p>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#2f2f2f]">
                <div
                  className="h-full rounded-full bg-[#e4e4e4]"
                  style={{ width: `${Math.max(2, (d.octets / Math.max(1, r.poidsTotal)) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Carte>

      {/* Recommandations — chaque bloc est COPIABLE pour l'envoyer
          au développeur (demande de l'éditeur), et le bouton à
          droite du titre copie TOUTES les recommandations du
          rapport d'un coup. */}
      <Carte className="p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <TitreSection note={`${r.audits.length} recommandation${r.audits.length > 1 ? "s" : ""}`}>
            Recommandations
          </TitreSection>
          {r.audits.length > 0 ? (
            <BoutonCopier
              texte={recommandationsEnTexte(
                "performance",
                r.url.replace(/^https?:\/\//, "").split("/")[0],
                r.audits.map((a) => ({ titre: a.titre, detail: a.detail, conseil: a.conseil })),
              )}
              titre="Copier toutes les recommandations performance"
              reussite="Recommandations copiées"
            />
          ) : null}
        </div>
        {r.audits.length === 0 ? (
          <p className="text-sm text-[#c8c8c8]">
            Aucun problème de structure détecté — la page suit les bonnes pratiques de performance.
          </p>
        ) : (
          <div className="space-y-3">
            {r.audits.map((a) => (
              <RecommandationCopiable
                key={a.titre}
                titre={a.titre}
                detail={a.detail}
                conseil={a.conseil}
                pastille={
                  <Pastille ton={a.impact === "élevé" ? "alerte" : "neutre"}>
                    Impact {a.impact} · −{a.points} pts
                  </Pastille>
                }
                hote={r.url.replace(/^https?:\/\//, "").split("/")[0]}
                rapport="performance"
              />
            ))}
          </div>
        )}
      </Carte>

      {/* Cascade (waterfall) */}
      <Carte className="p-5 sm:p-6">
        <button
          type="button"
          onClick={() => setCascadeOuverte((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <TitreSection note={`${r.cascade.length} requêtes`}>Cascade des requêtes</TitreSection>
          <ChevronRight
            className={`h-5 w-5 shrink-0 text-[#c8c8c8] transition-transform ${cascadeOuverte ? "rotate-90" : ""}`}
            aria-hidden="true"
          />
        </button>
        {cascadeOuverte ? (
          <div className="max-h-[460px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#232323]">
                <tr className="border-b border-[#e4e4e4]/10 text-[10px] tracking-widest text-[#c8c8c8] uppercase">
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Requête</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Statut</th>
                  <th className="px-3 py-2">Début</th>
                  <th className="px-3 py-2">Durée</th>
                  <th className="px-3 py-2">Poids</th>
                </tr>
              </thead>
              <tbody>
                {r.cascade.map((l) => (
                  <tr key={l.ordre} className="border-b border-[#e4e4e4]/6">
                    <td className="px-3 py-2 text-[#c8c8c8]">{l.ordre}</td>
                    <td className="max-w-[320px] truncate px-3 py-2 text-white">
                      {l.url.replace(/^https?:\/\//, "")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-[#c8c8c8]">{l.type}</td>
                    <td className="px-3 py-2">
                      <span
                        className={
                          l.statut >= 400
                            ? "text-[#ff8080]"
                            : l.statut >= 300
                              ? "text-[#ffe9a3]"
                              : "text-[#86efac]"
                        }
                      >
                        {l.statut || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-[#c8c8c8]">{secondes(l.debut)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-[#c8c8c8]">{secondes(l.duree)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-white">{octets(l.octets)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Carte>
    </div>
  );
}

/* ------------------------------------------------------------------
 * RAPPORT SEO
 * ------------------------------------------------------------------ */

function IcôneCritère({ etat }: { etat: CritereSeo["etat"] }) {
  if (etat === "ok") return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22c55e]" aria-hidden="true" />;
  if (etat === "moyen") return <AlertTriangle className="h-4 w-4 shrink-0 text-[#f5b700]" aria-hidden="true" />;
  return <XCircle className="h-4 w-4 shrink-0 text-[#ea384c]" aria-hidden="true" />;
}

function ResultatSeo({ r }: { r: ReleveSeo }) {
  return (
    <div className="space-y-6">
      <Carte className="flex flex-wrap items-center gap-6 p-5 sm:p-6">
        <div className="flex items-center gap-5">
          <NoteRonde note={r.note} score={r.score} />
          <div>
            <p className="font-display text-lg font-semibold text-white">
              {r.score}/100 — {r.verdict}
            </p>
            <p className="mt-1 text-sm text-[#c8c8c8]">Audit SEO on-page de la page</p>
            <p className="mt-2 max-w-[260px] truncate text-xs text-[#c8c8c8]/70">{r.url}</p>
          </div>
        </div>
        {/* Aperçu façon résultat Google */}
        <div className="min-w-[260px] flex-1">
          <p className="mb-2 text-[10px] font-semibold tracking-[0.14em] text-[#c8c8c8] uppercase">
            Aperçu dans les résultats
          </p>
          <div className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
            <p className="truncate text-xs text-[#86efac]/80">{r.apercu.url.replace(/^https?:\/\//, "")}</p>
            <p className="mt-0.5 line-clamp-1 text-sm font-medium text-[#a3c4ff]">{r.apercu.titre}</p>
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#c8c8c8]">{r.apercu.description}</p>
          </div>
        </div>
      </Carte>

      {/* Plan d'action — chaque critère est COPIABLE, et le bouton
          à droite du titre copie TOUT le plan d'un coup. */}
      {r.plan.length > 0 ? (
        <Carte className="p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <TitreSection note="par points gagnables">Plan d&apos;action</TitreSection>
            <BoutonCopier
              texte={recommandationsEnTexte(
                "SEO",
                r.url.replace(/^https?:\/\//, "").split("/")[0],
                r.plan.map((c) => ({ titre: `${c.libelle} (${c.obtenu}/${c.points})`, detail: c.detail, conseil: c.conseil })),
              )}
              titre="Copier tout le plan d'action SEO"
              reussite="Plan d'action copié"
            />
          </div>
          <div className="space-y-2.5">
            {r.plan.map((c) => (
              <div key={c.libelle} className="flex items-start gap-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
                <IcôneCritère etat={c.etat} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white">
                    {c.libelle} <span className="text-[#c8c8c8]/70">({c.obtenu}/{c.points})</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#c8c8c8]">{c.detail}</p>
                  {c.conseil ? <p className="mt-1 text-xs leading-relaxed text-[#e4e4e4]">→ {c.conseil}</p> : null}
                </div>
                <BoutonCopier
                  texte={recommandationsEnTexte(
                    "SEO",
                    r.url.replace(/^https?:\/\//, "").split("/")[0],
                    [{ titre: `${c.libelle} (${c.obtenu}/${c.points})`, detail: c.detail, conseil: c.conseil }],
                  )}
                  titre="Copier cette recommandation"
                />
              </div>
            ))}
          </div>
        </Carte>
      ) : null}

      {/* Familles de critères */}
      <div className="grid gap-4 lg:grid-cols-2">
        {r.familles.map((f) => {
          const points = f.criteres.reduce((s, c) => s + c.obtenu, 0);
          const max = f.criteres.reduce((s, c) => s + c.points, 0);
          return (
            <Carte key={f.nom} className="p-5">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h4 className="font-display text-sm font-semibold text-white">{f.nom}</h4>
                <p className="text-xs" style={{ color: couleurNote((points / Math.max(1, max)) * 100) }}>
                  {points}/{max}
                </p>
              </div>
              <div className="space-y-2">
                {f.criteres.map((c) => (
                  <div key={c.libelle} className="flex items-start gap-2.5">
                    <IcôneCritère etat={c.etat} />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white">{c.libelle}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#c8c8c8]">{c.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Carte>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
 * RAPPORT RESPONSIVITÉ — les mesures réelles sur les NEUF ÉCRANS
 * d'appareils réels (mobiles, tablettes, ordinateurs) + LA
 * VISIONNEUSE D'ÉCRANS : la reproduction de l'extension Responsive
 * Viewer — le site s'affiche en vrai, dans le cadre de chaque
 * appareil, et se défile écran par écran.
 * ------------------------------------------------------------------ */
function ResultatResponsivite({ r }: { r: ReleveResponsivite }) {
  const itemsCopiables = r.criteres
    .filter((c) => c.etat !== "ok" && c.conseil)
    .map((c) => ({ titre: `${c.libelle} (${c.obtenu}/${c.points})`, detail: c.detail, conseil: c.conseil }));
  /* Les écrans mesurés : le format actuel (neuf écrans réels avec
   * capture) ou l'ancien (quatre largeurs) pour les audits
   * enregistrés avant la visionneuse. */
  const ecrans: EcranResponsivite[] = r.ecrans ?? [];
  const mesuresAffichees: { nom: string; largeur: number; debordementPx: number }[] =
    ecrans.length > 0
      ? ecrans
      : (r.mesures ?? []).map((m) => ({
          nom: m.appareil.split(" · ")[0],
          largeur: m.largeur,
          debordementPx: m.debordementPx,
        }));
  return (
    <div className="space-y-6">
      <Carte className="flex flex-wrap items-center gap-6 p-5 sm:p-6">
        <div className="flex items-center gap-5">
          <NoteRonde note={r.note} score={r.score} />
          <div>
            <p className="font-display text-lg font-semibold text-white">
              {r.score}/100 — {r.verdict}
            </p>
            <p className="mt-1 text-sm text-[#c8c8c8]">
              {ecrans.length > 0
                ? `Adaptation réelle mesurée dans Chrome sur ${ecrans.length} écrans — du Galaxy S8+ (360 px) à l'écran large (1920 px)`
                : "Adaptation réelle mesurée dans Chrome à 360, 375, 768 et 1280 px"}
            </p>
            <p className="mt-2 max-w-[260px] truncate text-xs text-[#c8c8c8]/70">{r.url}</p>
          </div>
        </div>
        {/* Les mesures, écran par écran */}
        <div className="grid min-w-[280px] flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
          {mesuresAffichees.map((m) => (
            <div key={`${m.nom}-${m.largeur}`} className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3 text-center">
              <p className="text-[10px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
                {m.nom}
              </p>
              <p className="mt-1 font-mono text-sm text-white">{m.largeur} px</p>
              <p
                className="mt-1 text-[11px] font-medium"
                style={{ color: m.debordementPx === 0 ? "#86efac" : m.debordementPx <= 25 ? "#f5b700" : "#ff8080" }}
              >
                {m.debordementPx === 0 ? "aucun débordement" : `+${m.debordementPx} px de débordement`}
              </p>
            </div>
          ))}
        </div>
      </Carte>

      {/* Critères mesurés — copiables */}
      <Carte className="p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <TitreSection note={`${r.criteres.filter((c) => c.etat !== "ok").length} à corriger`}>
            Critères mesurés
          </TitreSection>
          {itemsCopiables.length > 0 ? (
            <BoutonCopier
              texte={recommandationsEnTexte(
                "responsivité",
                r.url.replace(/^https?:\/\//, "").split("/")[0],
                itemsCopiables,
              )}
              titre="Copier toutes les recommandations responsivité"
              reussite="Recommandations copiées"
            />
          ) : null}
        </div>
        <div className="space-y-2.5">
          {r.criteres.map((c) => (
            <div key={c.libelle} className="flex items-start gap-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
              <IcôneCritère etat={c.etat} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">
                  {c.libelle} <span className="text-[#c8c8c8]/70">({c.obtenu}/{c.points})</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#c8c8c8]">{c.detail}</p>
                {c.conseil ? <p className="mt-1 text-xs leading-relaxed text-[#e4e4e4]">→ {c.conseil}</p> : null}
              </div>
              {c.etat !== "ok" && c.conseil ? (
                <BoutonCopier
                  texte={recommandationsEnTexte(
                    "responsivité",
                    r.url.replace(/^https?:\/\//, "").split("/")[0],
                    [{ titre: `${c.libelle} (${c.obtenu}/${c.points})`, detail: c.detail, conseil: c.conseil }],
                  )}
                  titre="Copier cette recommandation"
                />
              ) : null}
            </div>
          ))}
        </div>
        {r.avertissement ? (
          <p className="mt-3 text-xs leading-relaxed text-[#f5b700]">{r.avertissement}</p>
        ) : null}
      </Carte>

      {/* LA VISIONNEUSE D'ÉCRANS — le site en vrai, dans le cadre de
          chaque appareil réel (la reproduction de l'extension
          Responsive Viewer demandée par l'éditeur). */}
      <Carte className="p-5 sm:p-6">
        <TitreSection note="le site en vrai, écran par écran">La responsivité, écran par écran</TitreSection>
        <VisionneuseResponsive ecrans={ecrans} url={r.url} />
      </Carte>
    </div>
  );
}

/* ------------------------------------------------------------------
 * L'ESPACE AUDIT — un champ, trois outils
 * ------------------------------------------------------------------ */

export function EspaceAudit({
  toast,
  sessionExpiree,
  amorce,
}: {
  toast: TypeToast;
  sessionExpiree: () => void;
  /** L'amorce transmise par l'espace Prospects (bouton « Analyser ») :
   * l'URL est PRÉREMPLIE, l'audit démarre directement, et le
   * PROSPECT (entreprise, dirigeant, email, niche) personnalise
   * l'email proposé à partir du rapport. */
  amorce?: { url: string; prospect?: ProspectAudit };
}) {
  const [url, setUrl] = useState("");
  const [audit, setAudit] = useState<AuditComplet | null>(null);
  const [chargement, setChargement] = useState(false);
  const [etape, setEtape] = useState<string | null>(null);
  const [historique, setHistorique] = useState<AuditResume[]>([]);
  const [sauvegardeEnCours, setSauvegardeEnCours] = useState(false);
  const [dejaSauvegarde, setDejaSauvegarde] = useState(false);
  const [axesOuverts, setAxesOuverts] = useState(false);
  const [pdfEnCours, setPdfEnCours] = useState(false);
  /* La confirmation du bouton « Retour » : l'audit affiché n'est pas
   * sauvegardé — sauvegarder avant de continuer, continuer sans
   * sauvegarder, ou annuler. */
  const [retourOuvert, setRetourOuvert] = useState(false);

  /* L'EMAIL DE L'ENTREPRISE cherché SUR LE SITE analysé (demande de
   * l'éditeur : « le champ email de l'entreprise doit être
   * auto-pré-rempli — ça doit chercher l'email de l'entreprise
   * dans le site ») : il préremplit le champ « À » du modal
   * « Email proposé » quand le prospect n'en avait pas. */
  const [emailSite, setEmailSite] = useState<string | undefined>(undefined);
  const [emailSiteRecherche, setEmailSiteRecherche] = useState(false);

  /* L'EMAIL proposé : prérempli à partir du rapport et du prospect,
     modifiable au besoin — puis « copier et envoyer ». */
  const [emailOuvert, setEmailOuvert] = useState(false);
  const [emailA, setEmailA] = useState("");
  const [emailObjet, setEmailObjet] = useState("");
  const [emailCorps, setEmailCorps] = useState("");
  const EMAIL_DE = "Stevens Akpovi – stevensakpovi@gmail.com";

  const chargerHistorique = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/audits", { cache: "no-store" });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; audits?: AuditResume[] } | null;
      if (res.ok && data?.ok) setHistorique(data.audits ?? []);
    } catch {
      /* l'historique n'est pas bloquant */
    }
  }, [sessionExpiree]);

  useEffect(() => {
    void chargerHistorique();
  }, [chargerHistorique]);

  /* L'audit complet — les TROIS OUTILS en parallèle : performance,
   * SEO et responsivité (les neuf écrans réels). */
  const analyser = useCallback(
    async (urlAnalysee?: string, prospectAnalyse?: ProspectAudit) => {
      const cible = (urlAnalysee ?? url).trim();
      if (chargement) return;
      if (!/^https?:\/\/.+\..+/.test(cible)) {
        toast({
          title: "URL incomplète",
          description: "Collez l'adresse complète de la page à analyser (https://…).",
          variant: "destructive",
        });
        return;
      }
      setChargement(true);
      setAudit(null);
      setDejaSauvegarde(false);
      setEmailSite(undefined);
      setEtape("Analyse de la performance, du SEO et de la responsivité…");
      try {
        const appeler = async (outil: "performance" | "seo" | "responsivite") => {
          const res = await fetch(`/api/admin/audit/${outil}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: cible }),
          });
          if (res.status === 401) throw new Error("session");
          const data = await res.json();
          if (!res.ok || !data?.ok) throw new Error(data?.error ?? `Analyse ${outil} impossible.`);
          return data;
        };
        /* Les trois analyses en parallèle. La responsivité (les neuf
         * écrans réels) peut échouer sur un site capricieux : elle
         * est NON BLOQUANTE (l'audit est livré sans elle). */
        const promessePerformance = appeler("performance").finally(() =>
          setEtape((e) => (e ? "Assemblage du rapport complet…" : e)),
        );
        setEtape("Analyse du SEO on-page et de la responsivité (neuf écrans réels)…");
        const [performance, seo, responsiviteBrut] = await Promise.all([
          promessePerformance,
          appeler("seo").finally(() => setEtape((e) => (e ? "Assemblage du rapport complet…" : e))),
          appeler("responsivite").catch(() => null),
        ]);
        const responsivite = (responsiviteBrut as ReleveResponsivite | null) ?? undefined;
        const complet = construireAudit(
          cible,
          performance as RelevePerformance,
          seo as ReleveSeo,
          prospectAnalyse,
          responsivite,
        );
        setAudit(complet);
        toast({
          title: `Audit complet terminé — note ${complet.note} (${complet.scoreGlobal}/100)`,
          description: cible.replace(/^https?:\/\//, ""),
        });
        /* L'EMAIL DE L'ENTREPRISE cherché sur le site analysé — pour
         * préremplir le champ « À » du modal « Email proposé ». */
        if (!prospectAnalyse?.email) {
          setEmailSiteRecherche(true);
          try {
            const res = await fetch("/api/admin/audit/email-site", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ url: cible }),
            });
            if (res.status === 401) throw new Error("session");
            const data = (await res.json().catch(() => null)) as { ok?: boolean; email?: string } | null;
            if (res.ok && data?.ok) setEmailSite(data.email);
          } catch (e) {
            if (e instanceof Error && e.message === "session") {
              sessionExpiree();
              return;
            }
            /* recherche non bloquante */
          } finally {
            setEmailSiteRecherche(false);
          }
        }
      } catch (e) {
        if (e instanceof Error && e.message === "session") {
          sessionExpiree();
          return;
        }
        toast({
          title: "Analyse impossible",
          description: e instanceof Error ? e.message : "Réessayez dans un instant.",
          variant: "destructive",
        });
      } finally {
        setEtape(null);
        setChargement(false);
      }
    },
    [chargement, sessionExpiree, toast, url],
  );

  /* L'amorce de l'espace Prospects (bouton « Analyser » d'un
   * prospect) : le champ est rempli, l'audit démarre directement,
   * et le PROSPECT est retenu pour personnaliser l'email proposé
   * à partir du rapport. */
  useEffect(() => {
    if (amorce?.url) {
      setUrl(amorce.url);
      void analyser(amorce.url, amorce.prospect);
    }
  }, [amorce?.url, amorce?.prospect?.nom]);

  /** Télécharge le PDF de l'audit complet ou des axes d'amélioration. */
  async function telechargerPdf(kind: "complet" | "axes") {
    if (!audit || pdfEnCours) return;
    setPdfEnCours(true);
    try {
      const res = await fetch("/api/admin/audit/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audit, kind }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        toast({
          title: "PDF impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      const blob = await res.blob();
      const lien = document.createElement("a");
      lien.href = URL.createObjectURL(blob);
      lien.download = kind === "axes" ? `axes-amelioration-${audit.hote}.pdf` : `audit-complet-${audit.hote}.pdf`;
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      URL.revokeObjectURL(lien.href);
      toast({
        title: kind === "axes" ? "Axes d'amélioration téléchargés" : "Audit complet téléchargé",
        description: kind === "axes" ? `Priorités de ${audit.hote} en PDF.` : `Audit complet de ${audit.hote} en PDF.`,
      });
    } catch {
      toast({
        title: "PDF indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setPdfEnCours(false);
    }
  }

  /** Sauvegarde l'audit dans le dépôt GitHub de stockage — renvoie
   * true quand l'audit est sauvegardé (le bouton « Retour » attend
   * ce résultat avant de quitter le rapport). */
  async function sauvegarder(): Promise<boolean> {
    if (!audit) return false;
    if (dejaSauvegarde) return true;
    if (sauvegardeEnCours) return false;
    setSauvegardeEnCours(true);
    try {
      const res = await fetch("/api/admin/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audit }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return false;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Sauvegarde impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return false;
      }
      setDejaSauvegarde(true);
      toast({ title: "Audit sauvegardé", description: "Retrouvé à tout moment dans les audits précédents." });
      void chargerHistorique();
      return true;
    } catch {
      toast({
        title: "Sauvegarde indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
      return false;
    } finally {
      setSauvegardeEnCours(false);
    }
  }

  /** Recharge un audit précédent dans la vue du rapport complet.
   * Les CAPTURES des écrans vivent dans le fichier séparé
   * « -ecrans.json » du stockage : elles sont RÉATTACHÉES au rapport
   * pour que la visionneuse d'écrans s'affiche elle aussi. */
  async function voirAuditPrecedent(id: string) {
    try {
      const res = await fetch(`/api/admin/audits?id=${encodeURIComponent(id)}`, { cache: "no-store" });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; audit?: AuditComplet } | null;
      if (!res.ok || !data?.ok || !data.audit) {
        toast({ title: "Audit introuvable", variant: "destructive" });
        return;
      }
      setAudit(data.audit);
      setUrl(data.audit.url);
      setDejaSauvegarde(true);
      setAxesOuverts(false);
      if (data.audit.responsivite?.ecrans?.length) {
        try {
          const resEcrans = await fetch(
            `/api/admin/audits?id=${encodeURIComponent(id)}&partie=ecrans`,
            { cache: "no-store" },
          );
          if (resEcrans.status === 401) {
            sessionExpiree();
            return;
          }
          const dataEcrans = (await resEcrans.json().catch(() => null)) as {
            ok?: boolean;
            ecrans?: { cle: string; capture: string }[];
          } | null;
          if (resEcrans.ok && dataEcrans?.ok && dataEcrans.ecrans?.length) {
            setAudit((a) => {
              if (!a?.responsivite?.ecrans) return a;
              return {
                ...a,
                responsivite: {
                  ...a.responsivite,
                  ecrans: a.responsivite.ecrans.map((e) => {
                    const capture = dataEcrans.ecrans?.find((x) => x.cle === e.cle)?.capture;
                    return capture ? { ...e, capture } : e;
                  }),
                },
              };
            });
          }
        } catch {
          /* écrans non bloquants : le rapport s'affiche sans visionneuse */
        }
      }
    } catch {
      toast({ title: "Lecture impossible", variant: "destructive" });
    }
  }

  /** Ramène à la PAGE PRINCIPALE de l'audit — la présentation de
   * départ (le champ d'URL, et juste en dessous les sites déjà
   * audités) ; le rapport en cours disparaît. */
  function retournerPagePrincipale() {
    setRetourOuvert(false);
    setAudit(null);
    setDejaSauvegarde(false);
    setAxesOuverts(false);
  }

  /** Le bouton « RETOUR » (demande de l'éditeur) : un audit PAS
   * ENCORE SAUVEGARDÉ demande confirmation — sauvegarder avant de
   * continuer, continuer sans sauvegarder, ou annuler ; un audit
   * déjà sauvegardé revient directement. */
  function demanderRetour() {
    if (!audit) return;
    if (dejaSauvegarde) retournerPagePrincipale();
    else setRetourOuvert(true);
  }

  const axes = audit ? compilerAxes(audit) : [];

  /** Ouvre la proposition d'EMAIL : le message est PRÉREMPLI à
   * partir du rapport d'audit (les axes d'amélioration deviennent
   * les puces) et du prospect (entreprise, dirigeant, email,
   * niche) — le champ « À » est aussi prérempli par l'email
   * TROUVÉ SUR LE SITE analysé (demande de l'éditeur). */
  function ouvrirEmail() {
    if (!audit) return;
    const message = genererEmailAudit(audit);
    setEmailA(message.a || emailSite || "");
    setEmailObjet(message.objet);
    setEmailCorps(message.corps);
    setEmailOuvert(true);
  }

  /** Copie l'email complet (en-têtes compris) dans le presse-papiers. */
  async function copierEmail() {
    const texte = emailEnTexte({ a: emailA, objet: emailObjet, de: EMAIL_DE, corps: emailCorps });
    try {
      await navigator.clipboard.writeText(texte);
      toast({ title: "Email copié", description: "Collez-le dans votre messagerie." });
    } catch {
      toast({ title: "Copie impossible", description: "Sélectionnez le texte dans la modale.", variant: "destructive" });
    }
  }

  /** ENVOIE l'email — par le SERVEUR (Resend). L'ancien bouton ne
   * faisait qu'ouvrir un mailto: silencieux : ça « ne marchait
   * pas » (demande de l'éditeur). En cas d'échec serveur, l'email
   * est COPIÉ dans le presse-papiers ET la messagerie s'ouvre en
   * repli — avec un message clair dans tous les cas. */
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  async function envoyerEmail() {
    if (envoiEnCours) return;
    if (!emailA.trim()) {
      toast({
        title: "Destinataire manquant",
        description: "L'email de l'entreprise n'a pas été trouvé — renseignez-le, puis envoyez.",
        variant: "destructive",
      });
      return;
    }
    if (!emailObjet.trim() || !emailCorps.trim()) {
      toast({
        title: "Message incomplet",
        description: "L'objet et le message doivent être remplis avant l'envoi.",
        variant: "destructive",
      });
      return;
    }
    setEnvoiEnCours(true);
    let reussi = false;
    let erreur: string | null = null;
    try {
      const res = await fetch("/api/admin/audit/envoyer-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ a: emailA.trim(), objet: emailObjet.trim(), corps: emailCorps }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      reussi = res.ok && Boolean(data?.ok);
      erreur = data?.error ?? null;
    } catch {
      erreur = "Le serveur n'a pas répondu.";
    } finally {
      setEnvoiEnCours(false);
    }
    if (reussi) {
      setEmailOuvert(false);
      toast({
        title: "Email envoyé",
        description: `Le message est parti vers ${emailA.trim()}.`,
      });
      return;
    }
    /* Échec : on COPIE l'email complet et on ouvre la messagerie
     * en repli — l'éditeur n'a rien à perdre. */
    const texte = emailEnTexte({ a: emailA, objet: emailObjet, de: EMAIL_DE, corps: emailCorps });
    try {
      await navigator.clipboard.writeText(texte);
    } catch {
      /* presse-papiers indisponible */
    }
    toast({
      title: "Envoi direct impossible",
      description: `${erreur ?? ""} Votre messagerie s'ouvre avec le message — l'email copié est aussi dans le presse-papiers.`.trim(),
      variant: "destructive",
    });
    window.location.href = `mailto:${emailA.trim()}?subject=${encodeURIComponent(emailObjet)}&body=${encodeURIComponent(emailCorps)}`;
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">Audit</h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Analysez n&apos;importe quel site web : entrez l&apos;URL, tout le travail se fait — performance
            de chargement, SEO on-page et responsivité.
          </p>
        </div>
        {/* Dès qu'un rapport se présente, le badge laisse place au
            bouton « RETOUR » vers la page principale de l'audit
            (demande de l'éditeur) — avec confirmation de sauvegarde
            tant que l'audit n'est pas sauvegardé. */}
        {audit ? (
          <BoutonAction onClick={demanderRetour} titre="Revenir à la page principale de l'audit">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Retour
          </BoutonAction>
        ) : (
          <Pastille ton="valide">Analyse</Pastille>
        )}
      </div>

      {/* L'outil unique : URL + Analyser */}
      <Carte className="mb-6 p-5 sm:p-6">
        <TitreSection note="performance · SEO · responsivité">Audit complet</TitreSection>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[260px] flex-1">
            <Champ label="URL de la page" indicatif="https://…">
              <input
                className={styleInput}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void analyser();
                }}
                placeholder="Ex. https://stevensakpovi.vercel.app"
                inputMode="url"
                type="url"
              />
            </Champ>
          </div>
          <BoutonAction variant="principal" onClick={() => void analyser()} disabled={chargement}>
            {chargement ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Analyse…
              </>
            ) : (
              <>
                <Globe className="h-4 w-4" aria-hidden="true" />
                Analyser
              </>
            )}
          </BoutonAction>
        </div>
      </Carte>

      {/* Le rapport complet, présenté par blocs */}
      {audit ? (
        <div className="mb-4 flex flex-wrap items-center gap-6 rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-5 sm:p-6">
          <div className="flex items-center gap-5">
            <NoteRonde note={audit.note} score={audit.scoreGlobal} />
            <div>
              <p className="text-eyebrow">Note globale de l&apos;audit complet</p>
              <p className="mt-1 font-display text-lg font-semibold text-white">{audit.scoreGlobal}/100</p>
              {/* LE LIEN DU SITE AUDITÉ — cliquable, il ouvre le site
                   dans un onglet. */}
              <a
                href={audit.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex max-w-[260px] items-center gap-1.5 text-xs text-[#c8c8c8]/70 underline decoration-[#c8c8c8]/30 underline-offset-2 transition-colors hover:text-white hover:decoration-[#c8c8c8]"
              >
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{audit.url.replace(/^https?:\/\//, "")}</span>
              </a>
              <p className="mt-0.5 text-[11px] text-[#c8c8c8]/60">
                {new Date(audit.date).toLocaleString("fr-FR")}
              </p>
            </div>
          </div>
          <div className="min-w-[230px] flex-1 space-y-3">
            <BarreScore libelle="Performance" score={scorePerformanceComposite(audit.performance)} />
            <BarreScore libelle="SEO" score={audit.seo.score} />
            {audit.responsivite ? (
              <BarreScore libelle="Responsivité" score={audit.responsivite.score} />
            ) : null}
          </div>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto sm:flex-col">
            <BoutonAction variant="principal" onClick={() => void telechargerPdf("complet")} disabled={pdfEnCours}>
              {pdfEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
              Audit complet en PDF
            </BoutonAction>
            <BoutonAction onClick={() => setAxesOuverts(true)}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Voir les axes d&apos;amélioration
            </BoutonAction>
            {/* L'EMAIL PROPOSÉ : rédigé à partir du rapport et de ses
                axes d'amélioration, personnalisé pour le prospect. */}
            <BoutonAction variant="principal" onClick={ouvrirEmail}>
              <Mail className="h-4 w-4" aria-hidden="true" />
              Proposer l&apos;email
            </BoutonAction>
            <BoutonAction onClick={() => void sauvegarder()} disabled={sauvegardeEnCours || dejaSauvegarde}>
              {sauvegardeEnCours ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {dejaSauvegarde ? "Sauvegardé" : "Sauvegarder"}
            </BoutonAction>
          </div>
        </div>
      ) : null}

      {chargement ? (
        <Carte className="flex flex-col items-center justify-center gap-4 px-6 py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <div className="flex flex-col items-center gap-1.5 text-center">
            <p className="text-sm font-medium text-white">Audit complet en cours</p>
            <p className="text-sm text-[#c8c8c8]">{etape}</p>
            <p className="text-xs text-[#c8c8c8]/60">La page se charge dans un vrai navigateur sur neuf écrans réels — patientez un instant.</p>
          </div>
        </Carte>
      ) : audit ? (
        <div>
          <TitreBloc libelle="Rapport performance" note={`${scorePerformanceComposite(audit.performance)}/100`} />
          <ResultatPerformance r={audit.performance} />
          <TitreBloc libelle="Rapport SEO" note={`${audit.seo.score}/100`} />
          <ResultatSeo r={audit.seo} />
          {audit.responsivite ? (
            <>
              <TitreBloc libelle="Rapport responsivité" note={`${audit.responsivite.score}/100`} />
              <ResultatResponsivite r={audit.responsivite} />
            </>
          ) : null}
        </div>
      ) : null}

      {/* LES AUDITS PRÉCÉDENTS — l'historique enregistré, sur la page
          principale de l'espace uniquement : dès qu'un rapport se
          présente, la liste ne s'affiche PLUS en bas de page (demande
          de l'éditeur). */}
      {!audit && historique.length > 0 ? (
        <div className="mt-10">
          <div className="mb-4 flex items-center gap-2">
            <History className="h-4 w-4 text-[#c8c8c8]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-white sm:text-lg">Audits précédents</h3>
            <span className="text-sm text-[#c8c8c8]">({historique.length})</span>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {historique.map((h) => (
              <Carte key={h.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-[190px] flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-white">{h.hote}</p>
                    <span
                      className="font-mono text-sm font-semibold"
                      style={{ color: couleurNote(h.scoreGlobal) }}
                    >
                      {h.note} · {h.scoreGlobal}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#c8c8c8]">
                    {new Date(h.date).toLocaleString("fr-FR")} · {h.nbAxes} axe{h.nbAxes > 1 ? "s" : ""} d&apos;amélioration
                  </p>
                  <p className="mt-1 text-[11px] text-[#c8c8c8]/70">
                    Perf {h.scores.performance} · SEO {h.scores.seo}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <BoutonAction onClick={() => void voirAuditPrecedent(h.id)}>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Voir l&apos;audit
                  </BoutonAction>
                  <BoutonAction
                    onClick={() => {
                      void voirAuditPrecedent(h.id).then(() => {
                        /* ouvre ensuite les axes du rapport chargé */
                        setAxesOuverts(true);
                      });
                    }}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Axes d&apos;amélioration
                  </BoutonAction>
                </div>
              </Carte>
            ))}
          </div>
        </div>
      ) : null}

      {/* LA CONFIRMATION DU RETOUR (demande de l'éditeur) : l'audit
          affiché n'est pas sauvegardé — sauvegarder avant de
          continuer, continuer sans sauvegarder, ou annuler ; la
          confirmation ramène à la page principale de l'audit. */}
      <ModaleContenu
        ouvert={retourOuvert && audit !== null}
        titre="Audit non sauvegardé"
        sousTitre={audit ? `Rapport de ${audit.hote} — note ${audit.note} (${audit.scoreGlobal}/100)` : ""}
        onClose={() => setRetourOuvert(false)}
        large="max-w-lg"
        pied={
          <>
            <BoutonAction onClick={() => setRetourOuvert(false)} disabled={sauvegardeEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction variant="attention" onClick={retournerPagePrincipale} disabled={sauvegardeEnCours}>
              Continuer sans sauvegarder
            </BoutonAction>
            <BoutonAction
              variant="principal"
              onClick={() => {
                void sauvegarder().then((reussi) => {
                  if (reussi) retournerPagePrincipale();
                });
              }}
              disabled={sauvegardeEnCours}
            >
              {sauvegardeEnCours ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              Sauvegarder et revenir
            </BoutonAction>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#c8c8c8]">
          Le rapport d&apos;audit de <span className="font-medium text-white">{audit?.hote}</span> n&apos;est
          pas encore sauvegardé. En revenant maintenant à la page principale de l&apos;audit, ce rapport
          sera perdu — les audits sauvegardés restent consultables à tout moment dans « Audits
          précédents ».
        </p>
      </ModaleContenu>

      {/* LA MODALE DES AXES D'AMÉLIORATION — tout ce qu'il faut
          corriger, par bloc et par priorité, téléchargeable en PDF. */}
      <ModaleContenu
        ouvert={axesOuverts && audit !== null}
        titre="Axes d'amélioration"
        sousTitre={audit ? `${audit.hote} — ${axes.length} axe${axes.length > 1 ? "s" : ""} priorisé${axes.length > 1 ? "s" : ""} pour amener le site à 100 %` : ""}
        onClose={() => setAxesOuverts(false)}
        large="max-w-3xl"
        pied={
          <>
            <BoutonAction
              onClick={() => {
                void navigator.clipboard
                  .writeText(axesEnTexte(axes, audit?.hote ?? ""))
                  .then(() =>
                    toast({
                      title: "Toutes les recommandations copiées",
                      description: "Collez-les dans un message à votre développeur.",
                    }),
                  )
                  .catch(() =>
                    toast({ title: "Copie impossible", description: "Sélectionnez le texte à la main.", variant: "destructive" }),
                  );
              }}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copier toutes les recommandations
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void telechargerPdf("axes")} disabled={pdfEnCours || !audit}>
              {pdfEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
              Télécharger les axes (PDF)
            </BoutonAction>
          </>
        }
      >
        {audit && axes.length === 0 ? (
          <p className="text-sm text-[#c8c8c8]">Aucun axe d&apos;amélioration : le site est déjà en très bonne forme.</p>
        ) : null}
        {(["Performance", "SEO", "Responsivité"] as const).map((bloc) => {
          const axesBloc = axes.filter((a) => a.bloc === bloc);
          if (axesBloc.length === 0) return null;
          return (
            <div key={bloc} className="mb-6">
              <div className="mb-3 flex items-center gap-2">
                {bloc === "Performance" ? (
                  <Gauge className="h-4 w-4 text-[#c8c8c8]" aria-hidden="true" />
                ) : bloc === "SEO" ? (
                  <SearchCheck className="h-4 w-4 text-[#c8c8c8]" aria-hidden="true" />
                ) : (
                  <Smartphone className="h-4 w-4 text-[#c8c8c8]" aria-hidden="true" />
                )}
                <h4 className="font-display text-sm font-semibold text-white">{bloc}</h4>
              </div>
              <div className="space-y-2.5">
                {axesBloc.map((a: AxeAmelioration, i) => (
                  <div key={`${a.titre}-${i}`} className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 flex-1 text-sm font-medium text-white">{a.titre}</p>
                      <div className="flex shrink-0 items-center gap-2">
                        <Pastille ton={a.priorite === "élevée" ? "alerte" : a.priorite === "faible" ? "valide" : "neutre"}>
                          Priorité {a.priorite}
                        </Pastille>
                        <BoutonCopier
                          texte={recommandationsEnTexte(
                            a.bloc.toLowerCase(),
                            audit?.hote ?? "",
                            [{ titre: a.titre, detail: a.detail, conseil: a.conseil }],
                          )}
                          titre="Copier cette recommandation"
                        />
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#c8c8c8]">{a.detail}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#e4e4e4]">→ {a.conseil}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </ModaleContenu>

      {/* L'EMAIL PROPOSÉ — le message PRÉREMPLI, rédigé à partir rapport d'audit (les axes d'amélioration en puces) et du
          prospect : il n'y a plus qu'à COPIER et ENVOYER. */}
      <ModaleContenu
        ouvert={emailOuvert}
        titre="Email proposé"
        sousTitre={
          audit
            ? `Personnalisé à partir de l'audit de ${audit.hote} — ${axes.length} axe${axes.length > 1 ? "s" : ""} d'amélioration mis en avant`
            : ""
        }
        onClose={() => setEmailOuvert(false)}
        large="max-w-2xl"
        pied={
          <>
            <BoutonAction onClick={() => void copierEmail()}>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copier l&apos;email
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void envoyerEmail()} disabled={envoiEnCours}>
              {envoiEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
              {envoiEnCours ? "Envoi…" : "Envoyer"}
            </BoutonAction>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Champ
              label="À"
              indicatif={
                emailSiteRecherche
                  ? "recherche de l'email sur le site en cours…"
                  : emailSite
                    ? "trouvé sur le site analysé"
                    : "email de l'entreprise"
              }
            >
              <input
                className={styleInput}
                value={emailA}
                onChange={(e) => setEmailA(e.target.value)}
                placeholder={emailSiteRecherche ? "recherche sur le site…" : "email de l'entreprise (non trouvé)"}
                type="email"
              />
            </Champ>
            <Champ label="Objet">
              <input
                className={styleInput}
                value={emailObjet}
                onChange={(e) => setEmailObjet(e.target.value)}
              />
            </Champ>
          </div>
          <Champ label="De" indicatif="expéditeur">
            <input className={`${styleInput} opacity-70`} value={EMAIL_DE} readOnly aria-readonly />
          </Champ>
          <Champ label="Message" indicatif="prérempli à partir de l'audit — ajustable">
            <textarea
              className={`${styleInput} min-h-[340px] resize-y leading-relaxed`}
              value={emailCorps}
              onChange={(e) => setEmailCorps(e.target.value)}
            />
          </Champ>
          <p className="text-[11px] text-[#c8c8c8]/60">
            Les puces du message reprennent les axes d'amélioration identifiés par l&apos;audit du
            site — relisez et ajustez librement avant l&apos;envoi.
          </p>
        </div>
      </ModaleContenu>
    </div>
  );
}