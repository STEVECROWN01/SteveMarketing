"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  CheckCircle2,
  FileSignature,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Share2,
  Smartphone,
  Sparkles,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { BoutonAction, BoutonCopier, ModaleContenu, Pastille } from "./elements";
import { MockupsLive } from "./MockupsLive";
import { VisionneuseResponsive } from "./VisionneuseResponsive";
import type { EcranResponsivite } from "@/lib/audit/responsivite";
import type { QualiteSite } from "@/lib/scraping/qualite-site";
import { VERDICTS_LIBELLES, VERDICTS_TONS, detailsScoreProspect } from "@/lib/scraping/qualite-site";
import type { EntrepriseScraped } from "@/lib/scraping/types";

/**
 * RAPPORT D'ENTREPRISE PARTAGÉ — la modale « Voir détails » de
 * l'espace Scraping ET le rapport ouvert par le NOM DE L'ENTREPRISE
 * dans l'espace Prospects : UNE SEULE présentation.
 *
 * Avec site web : toutes les données + l'analyse « vue comme un
 * client » (performance, SEO, confiance, clarté, localisation,
 * responsivité) + le site en mockups LIVE (bureau + mobile) + la
 * responsivité écran par écran.
 *
 * SANS site web : la présentation de l'entreprise (ce qu'elle fait,
 * ses clients, sa localisation, sa réputation Google) et LES SITES
 * QU'ON PEUT LUI PROPOSER — de quoi préparer un contact
 * professionnel (argumentaire sur mesure).
 */

/** La fiche commune : tout ce qu'une entreprise scrapée et un
 * prospect enregistré transportent (champs identiques). */
export type FicheEntreprise = {
  nom: string;
  niche: string;
  nicheProspection?: string;
  bio?: string;
  dirigeant?: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  localisation?: string;
  pays?: string;
  siteWeb?: string;
  horaires?: string;
  anciennete?: string;
  employes?: string;
  noteGoogle?: number;
  avisGoogle?: number;
  lienLocalisation?: string;
  urlSource?: string;
  qualiteSite?: QualiteSite;
  siteMuet?: boolean;
  siteProtege?: boolean;
  reseauxSociaux?: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    x?: string;
    tiktok?: string;
    youtube?: string;
  };
  scoreProspect?: number;
};

/** Une ligne de données du bloc de détails (« Non trouvé » si absente). */
export function Donnee({
  icone,
  libelle,
  valeur,
  lien,
}: {
  icone: React.ReactNode;
  libelle: string;
  valeur?: string | number | null;
  lien?: string;
}) {
  const texte = valeur == null ? "" : String(valeur);
  const absent = !texte.trim();
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-3.5 py-2.5">
      <span className="mt-0.5 shrink-0 text-[#c8c8c8]">{icone}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c8c8c8]/70">{libelle}</p>
        {absent ? (
          <p className="text-xs italic text-[#c8c8c8]/50">Non trouvé</p>
        ) : lien ? (
          <a
            href={lien}
            target="_blank"
            rel="noopener noreferrer"
            className="break-words text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
          >
            {texte}
          </a>
        ) : (
          <p className="break-words text-xs leading-relaxed text-white">{texte}</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
 * L'ANALYSE DU SITE « VUE COMME UN CLIENT » — chaque ligne montre
 * ce qui a été MESURÉ (la preuve), pas une opinion.
 * ------------------------------------------------------------------ */
type LigneAnalyse = { libelle: string; etat: "ok" | "moyen" | "ko"; preuve: string };

function lignesAnalyse(q: QualiteSite): LigneAnalyse[] {
  const lignes: LigneAnalyse[] = [];
  lignes.push({
    libelle: "Bouton de contact visible sans scroller",
    etat: q.ctaContact?.present ? "ok" : "ko",
    preuve:
      q.ctaContact?.preuve ??
      "Aucun bouton de contact (devis, appel, email, WhatsApp) dans l'en-tête ni le haut de page",
  });
  const nbConf = q.confiance?.length ?? 0;
  lignes.push({
    libelle: "Éléments de confiance (avis, expérience, clients)",
    etat: nbConf >= 2 ? "ok" : nbConf === 1 ? "moyen" : "ko",
    preuve: nbConf
      ? (q.confiance ?? []).map((c) => `${c.libelle} — ${c.preuve}`).join(" · ")
      : "Aucun avis client, témoignage, année d'expérience ou nombre de clients affiché",
  });
  const clair = q.clarte?.clair ?? false;
  const h1Present = Boolean(q.clarte?.h1);
  lignes.push({
    libelle: "Clarté : qui ils sont, ce qu'ils font",
    etat: clair ? "ok" : h1Present ? "moyen" : "ko",
    preuve: [
      q.clarte?.titre ? `Titre : « ${q.clarte.titre} »` : "Titre absent",
      q.clarte?.h1 ? `H1 : « ${q.clarte.h1} »` : "H1 absent",
      q.clarte?.description ? `Description : « ${q.clarte.description.slice(0, 120)} »` : "Description absente",
    ].join(" · "),
  });
  lignes.push({
    libelle: "Localisation visible (où ils sont)",
    etat: q.localisationSite?.presente ? "ok" : "ko",
    preuve: q.localisationSite?.preuve ?? "Aucune adresse ni ville visible sur la page d'accueil",
  });
  const resp = q.responsive;
  lignes.push({
    libelle: "Responsive (mobile, tablette, ordinateur)",
    etat: resp?.verdict === "oui" ? "ok" : resp?.verdict === "partiel" ? "moyen" : "ko",
    preuve: resp
      ? `Viewport ${resp.viewport ? "déclaré" : "absent"} · ${resp.mediaQueries} règle(s) @media dans les CSS${resp.largeurFixe ? " · largeur fixe détectée" : ""}`
      : "Non mesuré",
  });
  const perf: string[] = [];
  if (typeof q.ttfbMs === "number") perf.push(`réponse du serveur : ${q.ttfbMs} ms`);
  perf.push(`${q.poidsKo} Ko de HTML`);
  if (typeof q.nbScripts === "number") perf.push(`${q.nbScripts} scripts`);
  lignes.push({
    libelle: "Performance mesurée",
    etat:
      (q.ttfbMs ?? 0) < 800 && q.poidsKo <= 250
        ? "ok"
        : (q.ttfbMs ?? 9999) < 2000 && q.poidsKo <= 800
          ? "moyen"
          : "ko",
    preuve: perf.join(" · "),
  });
  const seoFaits = [q.titre, q.metaDescription, q.h1, q.https];
  lignes.push({
    libelle: "SEO de base (titre, description, H1, HTTPS)",
    etat: seoFaits.every(Boolean) ? "ok" : seoFaits.filter(Boolean).length >= 2 ? "moyen" : "ko",
    preuve: `${seoFaits.filter(Boolean).length}/4 présents`,
  });
  return lignes;
}

function IcôneEtat({ etat }: { etat: "ok" | "moyen" | "ko" }) {
  if (etat === "ok") return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22c55e]" aria-hidden="true" />;
  if (etat === "moyen") return <span className="text-sm leading-none text-[#ffe9a3]" aria-hidden="true">~</span>;
  return <XCircle className="h-4 w-4 shrink-0 text-[#ff8080]" aria-hidden="true" />;
}

/** La responsivité du site, écran par écran (dépliable) : à
 * l'ouverture, l'analyse des NEUF ÉCRANS RÉELS (mobiles, tablettes,
 * ordinateurs) se lance — la page se charge dans un vrai Chrome à
 * chaque taille et le site s'affiche ensuite dans les cadres des
 * appareils, comme l'extension Responsive Viewer. */
export function ResponsiviteExpander({ url, sessionExpiree }: { url: string; sessionExpiree: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [ecrans, setEcrans] = useState<EcranResponsivite[] | null>(null);
  const [analyseEnCours, setAnalyseEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  /* Le compteur de tentatives : le bouton « Réessayer » l'incrémente
   * et relance l'analyse des écrans. */
  const [tentative, setTentative] = useState(0);

  /* L'analyse des neuf écrans : lancée UNE FOIS à la première
   * ouverture, relancée par le bouton « Réessayer ». */
  useEffect(() => {
    if (!ouvert || ecrans !== null || analyseEnCours) return;
    let annule = false;
    setAnalyseEnCours(true);
    setErreur(null);
    (async () => {
      try {
        const res = await fetch("/api/admin/audit/responsivite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        if (res.status === 401) {
          sessionExpiree();
          return;
        }
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
          ecrans?: EcranResponsivite[];
        } | null;
        if (annule) return;
        if (!res.ok || !data?.ok || !data.ecrans) {
          setErreur(data?.error ?? "L'analyse des écrans a échoué.");
          return;
        }
        setEcrans(data.ecrans);
      } catch {
        if (!annule) setErreur("Le serveur n'a pas répondu — réessayez.");
      } finally {
        if (!annule) setAnalyseEnCours(false);
      }
    })();
    return () => {
      annule = true;
    };
  }, [ouvert, ecrans, analyseEnCours, tentative, url, sessionExpiree]);

  return (
    <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        aria-expanded={ouvert}
      >
        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          Tester la responsivité — écran par écran
        </p>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#c8c8c8] transition-transform ${ouvert ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {ouvert ? (
        <div className="mt-3">
          {analyseEnCours ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
              <p className="max-w-md text-sm leading-relaxed text-[#c8c8c8]">
                Analyse des neuf écrans réels (mobiles, tablettes, ordinateurs) — la page se charge
                dans un vrai navigateur à chaque taille, patientez de 30 secondes à une minute.
              </p>
            </div>
          ) : erreur ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="max-w-md text-sm text-[#ff8080]">{erreur}</p>
              <BoutonAction onClick={() => setTentative((t) => t + 1)}>Réessayer</BoutonAction>
            </div>
          ) : ecrans ? (
            <VisionneuseResponsive ecrans={ecrans} url={url} compact defautFiltre="mobile" />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------
 * LES SITES À PROPOSER (prospects SANS site web) — l'argumentaire
 * de contact : le type de site adapté à l'activité, avec le
 * bénéfice concret à mettre en avant.
 * ------------------------------------------------------------------ */
const SITES_A_PROPOSER: { titre: string; pour: string; argument: string }[] = [
  {
    titre: "Site vitrine professionnel",
    pour: "L'essentiel pour exister en ligne : activités, zone couverte, contact.",
    argument:
      "Ses clients le cherchent sur Google et ne le trouvent pas — chaque recherche est un client perdu pour un concurrent qui, lui, apparaît.",
  },
  {
    titre: "Site avec prise de rendez-vous",
    pour: "Artisans, coachs, praticiens : laisser le client réserver en ligne, 24 h/24.",
    argument:
      "Le téléphone décroché seulement aux heures d'ouverture : un bouton de réservation en ligne capte les demandes même la nuit.",
  },
  {
    titre: "Site e-commerce / boutique",
    pour: "Vendre ses produits en ligne, encaisser, gérer les commandes.",
    argument:
      "Une vitrine locale devient un magasin ouvert à toute la France — les commandes arrivent pendant qu'il se consacre à son métier.",
  },
  {
    titre: "Landing page de campagne",
    pour: "Une page unique, ultra-ciblée, pour une offre ou une publicité.",
    argument:
      "Une publicité sans page dédiée perd ses visiteurs ; une page qui va droit au but transforme beaucoup plus.",
  },
  {
    titre: "Refonte complète du site",
    pour: "Un site vieillissant qui fait fuir les clients (lent, non mobile, dépassé).",
    argument:
      "Un site ancien donne une image ancienne : la refonte redonne confiance dès la première seconde et convertit les visiteurs en appels.",
  },
];

/** La modale du rapport d'entreprise — ouverte par « Voir détails »
 * (scraping) ou par le NOM de l'entreprise (espace Prospects). */
export function ModaleRapportEntreprise({
  entreprise,
  onClose,
  sessionExpiree,
  /** Un prospect SANS site : la modale devient la préparation du
   * contact (ce qu'ils font + les sites à proposer). */
  preparationContact = false,
  /** Lien pied de modale : ouvrir l'audit complet de ce site dans
   * l'espace Audit (utilisé depuis l'espace Prospects). */
  surOuvrirAudit,
  /** Lien pied de modale (espace Prospects) : MARQUER LE PROSPECT
   * SIGNÉ — il devient client (confirmation + choix du devis).
   * Demande de l'éditeur : « concernant de marquer signé, ce sera
   * désormais dans le modal qui s'ouvre lorsqu'on clique sur le nom
   * du prospect » — la colonne Signé du tableau a disparu. */
  surMarquerSigne,
}: {
  entreprise: FicheEntreprise | null;
  onClose: () => void;
  sessionExpiree: () => void;
  preparationContact?: boolean;
  surOuvrirAudit?: (prospect: FicheEntreprise) => void;
  surMarquerSigne?: () => void;
}) {
  /* L'analyse différée : si le lot de scraping n'avait pas eu le
   * temps d'analyser ce site, elle se lance à l'ouverture (la
   * modale est REMONTÉE à chaque entreprise — aucun état hérité). */
  const [analyseDifferee, setAnalyseDifferee] = useState<QualiteSite | null>(null);
  const [etatDiffere, setEtatDiffere] = useState<"muet" | "protege" | null>(null);

  useEffect(() => {
    if (!entreprise?.siteWeb || entreprise.qualiteSite || entreprise.siteMuet || entreprise.siteProtege) return;
    let annule = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/scraping/analyser", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: entreprise.siteWeb }),
        });
        if (res.status === 401) {
          sessionExpiree();
          return;
        }
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          etat?: "lue" | "muet" | "protege";
          qualiteSite?: QualiteSite;
        } | null;
        if (annule || !res.ok || !data?.ok) return;
        if (data.etat === "muet") setEtatDiffere("muet");
        else if (data.etat === "protege") setEtatDiffere("protege");
        else if (data.qualiteSite) setAnalyseDifferee(data.qualiteSite);
      } catch {
        /* l'analyse différée est un complément, jamais bloquante */
      }
    })();
    return () => {
      annule = true;
    };
  }, [entreprise, sessionExpiree]);

  if (!entreprise) return null;

  /* Sous-titre sans doublon : le pays ne se répète pas quand la
   * localisation le contient déjà (« Lyon, France · France »). */
  const sousTitreParts = [
    entreprise.niche,
    entreprise.localisation,
    entreprise.pays && !(entreprise.localisation ?? "").includes(entreprise.pays) ? entreprise.pays : undefined,
  ].filter(Boolean);

  const qualite = entreprise.qualiteSite ?? analyseDifferee ?? undefined;
  const siteMuet = entreprise.siteMuet || etatDiffere === "muet";
  const siteProtege = entreprise.siteProtege || etatDiffere === "protege";
  const lignes = qualite ? lignesAnalyse(qualite) : [];
  const axes = qualite?.axes ?? [];
  const texteAxes = [
    `AXES D'AMÉLIORATION — ${entreprise.nom} (${(entreprise.siteWeb ?? "").replace(/^https?:\/\//, "")})`,
    "",
    ...axes.map((a, i) => `${i + 1}. ${a}`),
    "",
    "Généré par l'analyse automatique du site — back-office Stevens Akpovi.",
  ].join("\n");

  return (
    <ModaleContenu
      ouvert={Boolean(entreprise)}
      titre={entreprise.nom}
      sousTitre={sousTitreParts.join(" · ")}
      onClose={onClose}
      large="max-w-4xl"
      pied={
        <>
          {surOuvrirAudit && entreprise.siteWeb ? (
            <BoutonAction onClick={() => surOuvrirAudit(entreprise)}>
              <Globe className="h-4 w-4" aria-hidden="true" />
              Ouvrir l&apos;audit complet de ce site
            </BoutonAction>
          ) : null}
          {surMarquerSigne ? (
            <BoutonAction variant="principal" onClick={surMarquerSigne}>
              <FileSignature className="h-4 w-4" aria-hidden="true" />
              Marquer comme signé
            </BoutonAction>
          ) : null}
        </>
      }
    >
      {/* ---------- Les données de l'entreprise ---------- */}
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        <Donnee
          icone={<Building2 className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Dirigeant / propriétaire"
          valeur={entreprise.dirigeant}
        />
        <Donnee
          icone={<Mail className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Email"
          valeur={entreprise.email}
          lien={entreprise.email ? `mailto:${entreprise.email}` : undefined}
        />
        <Donnee
          icone={<Phone className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Téléphone"
          valeur={entreprise.telephone}
          lien={entreprise.telephone ? `tel:${entreprise.telephone.replace(/\s+/g, "")}` : undefined}
        />
        <Donnee
          icone={<Star className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Note Google"
          valeur={
            typeof entreprise.noteGoogle === "number"
              ? `${entreprise.noteGoogle.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5${
                  typeof entreprise.avisGoogle === "number" ? ` (${entreprise.avisGoogle.toLocaleString("fr-FR")} avis)` : ""
                }`
              : null
          }
        />
        <Donnee
          icone={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Adresse de localisation"
          valeur={entreprise.adresse ?? entreprise.localisation}
          lien={
            entreprise.lienLocalisation ??
            (entreprise.adresse || entreprise.localisation
              ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${entreprise.nom} ${entreprise.adresse ?? entreprise.localisation ?? ""}`.trim(),
                )}`
              : undefined)
          }
        />
        <Donnee
          icone={<CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Depuis quand l'entreprise existe"
          valeur={entreprise.anciennete ? `Depuis ${entreprise.anciennete}` : null}
        />
        <Donnee
          icone={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Nombre d'employés"
          valeur={entreprise.employes}
        />
        <Donnee
          icone={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Site web"
          valeur={entreprise.siteWeb?.replace(/^https?:\/\//, "")}
          lien={entreprise.siteWeb}
        />
        <Donnee
          icone={<Share2 className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Réseaux sociaux"
          valeur={
            entreprise.reseauxSociaux
              ? Object.entries(entreprise.reseauxSociaux)
                  .map(([reseau]) => reseau.charAt(0).toUpperCase() + reseau.slice(1))
                  .join(" · ")
              : null
          }
          lien={entreprise.reseauxSociaux?.facebook ?? entreprise.reseauxSociaux?.instagram ?? entreprise.reseauxSociaux?.linkedin ?? entreprise.reseauxSociaux?.x ?? entreprise.reseauxSociaux?.tiktok ?? entreprise.reseauxSociaux?.youtube}
        />
        <Donnee
          icone={<CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Heures de travail"
          valeur={entreprise.horaires}
        />
        <Donnee
          icone={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Technologie du site"
          valeur={qualite?.plateforme ?? (siteMuet ? null : siteProtege ? null : entreprise.qualiteSite?.plateforme)}
        />
        <Donnee
          icone={<CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Dernière mise à jour du site"
          valeur={qualite?.anneeMiseAJour ? String(qualite.anneeMiseAJour) : null}
        />
        <Donnee
          icone={<Building2 className="h-3.5 w-3.5" aria-hidden="true" />}
          libelle="Ce qu'ils font"
          valeur={entreprise.bio ?? entreprise.niche}
        />
      </div>

      {/* ---------- La priorité de prospection, EXPLIQUÉE ---------- */}
      {typeof entreprise.scoreProspect === "number" ? (
        <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Priorité de prospection : {entreprise.scoreProspect}/100 — comment elle est calculée
          </p>
          <ul className="mt-2 space-y-1">
            {detailsScoreProspect({
              ...(entreprise as unknown as EntrepriseScraped),
              siteWebPresent: Boolean(entreprise.siteWeb),
            }).map((ligne) => (
              <li key={ligne} className="flex items-start gap-2 text-xs leading-relaxed text-[#d9d9d9]">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#e4e4e4]/60" aria-hidden="true" />
                {ligne}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* ---------- Le site vu comme un client ---------- */}
      {entreprise.siteWeb ? (
        <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Le site, vu comme un client — analyse automatique
            </p>
            {qualite ? (
              <Pastille ton={VERDICTS_TONS[qualite.verdict]}>
                {VERDICTS_LIBELLES[qualite.verdict]} · {qualite.score}/100
              </Pastille>
            ) : siteMuet ? (
              <Pastille ton="alerte">Site muet — il ne répond pas</Pastille>
            ) : siteProtege ? (
              <Pastille ton="neutre">Site protégé</Pastille>
            ) : (
              <span className="inline-flex items-center gap-2 text-xs text-[#c8c8c8]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Analyse du site en cours…
              </span>
            )}
          </div>

          {siteProtege ? (
            <p className="mt-2 text-xs leading-relaxed text-[#c8c8c8]">
              Ce site est vivant mais protégé contre la lecture automatique (pare-feu anti-robots). Il
              s&apos;ouvre normalement dans un navigateur — son contenu n&apos;a pas pu être analysé
              automatiquement. Ouvrez-le ci-dessous pour le juger vous-même.
            </p>
          ) : null}

          {qualite ? (
            <>
              <div className="mt-3 space-y-2">
                {lignes.map((l) => (
                  <div
                    key={l.libelle}
                    className="flex items-start gap-2.5 rounded-lg border border-[#e4e4e4]/8 bg-[#232323] px-3 py-2"
                  >
                    <span className="mt-0.5">
                      <IcôneEtat etat={l.etat} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white">{l.libelle}</p>
                      <p className="mt-0.5 break-words text-[11px] leading-relaxed text-[#c8c8c8]">{l.preuve}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Ce qui ne va pas */}
              {qualite.problemes.length > 0 ? (
                <div className="mt-3">
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
                    Ce qui ne va pas
                  </p>
                  <ul className="mt-1.5 space-y-1.5">
                    {qualite.problemes.map((p) => (
                      <li key={p} className="flex items-start gap-2 text-xs leading-relaxed text-[#d9d9d9]">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff8080]" aria-hidden="true" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-[#86efac]">
                  Aucun problème détecté sur la page d&apos;accueil — un site déjà bien tenu.
                </p>
              )}

              {/* Axes d'amélioration — copiables pour un développeur */}
              {axes.length > 0 ? (
                <div className="mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
                      Axes d&apos;amélioration
                    </p>
                    <BoutonCopier texte={texteAxes} titre="Copier tous les axes d'amélioration" />
                  </div>
                  <ul className="mt-1.5 space-y-1.5">
                    {axes.map((a, i) => (
                      <li key={a} className="flex items-start gap-2 text-xs leading-relaxed text-[#d9d9d9]">
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#e4e4e4]/25 text-[9px] font-semibold text-[#c8c8c8]">
                          {i + 1}
                        </span>
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <p className="mt-2.5 text-[10px] leading-relaxed text-[#c8c8c8]/50">
                Analyse de la page d&apos;accueil : {qualite.poidsKo} Ko de HTML
                {typeof qualite.ttfbMs === "number" ? ` · réponse du serveur ${qualite.ttfbMs} ms` : ""}
                {qualite.plateforme ? ` · technologie : ${qualite.plateforme}` : ""}.
              </p>
            </>
          ) : null}
        </div>
      ) : null}

      {/* ---------- Le site en mockups LIVE (bureau + mobile) ---------- */}
      {entreprise.siteWeb ? (
        <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            Le site — vue bureau et vue mobile (en direct)
          </p>
          <div className="mt-3">
            <MockupsLive
              key={entreprise.siteWeb}
              url={entreprise.siteWeb}
              alt={`Site de ${entreprise.nom}`}
              hauteur={210}
              sessionExpiree={sessionExpiree}
            />
          </div>
        </div>
      ) : null}

      {/* ---------- La responsivité, écran par écran ---------- */}
      {entreprise.siteWeb ? (
        <ResponsiviteExpander url={entreprise.siteWeb} sessionExpiree={sessionExpiree} />
      ) : null}

      {/* ---------- SANS SITE WEB : la préparation du contact ---------- */}
      {!entreprise.siteWeb ? (
        <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            {preparationContact
              ? "Cette entreprise n'a pas de site web — ce qu'on peut lui proposer"
              : "Entreprise sans site web"}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#c8c8c8]">
            {entreprise.bio ?? entreprise.niche}{" "}
            {entreprise.localisation ? `— ${entreprise.localisation}.` : ""}
            {typeof entreprise.noteGoogle === "number"
              ? ` Réputation Google : ${entreprise.noteGoogle.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5${
                  typeof entreprise.avisGoogle === "number" ? ` (${entreprise.avisGoogle} avis)` : ""
                }.`
              : ""}
            {" "}Une entreprise établie, visible sur Google, mais INVISIBLE en ligne : le premier
            argument du contact.
          </p>
          <div className="mt-3 space-y-2">
            {SITES_A_PROPOSER.map((s, i) => (
              <div key={s.titre} className="rounded-lg border border-[#e4e4e4]/8 bg-[#232323] px-3 py-2.5">
                <p className="flex items-center gap-2 text-xs font-semibold text-white">
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#e4e4e4]/25 text-[9px] font-semibold text-[#c8c8c8]">
                    {i + 1}
                  </span>
                  {s.titre}
                </p>
                <p className="mt-1 pl-6 text-[11px] leading-relaxed text-[#c8c8c8]">{s.pour}</p>
                <p className="mt-1 pl-6 text-[11px] leading-relaxed italic text-[#d9d9d9]">{s.argument}</p>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[10px] leading-relaxed text-[#c8c8c8]/50">
            Argumentaire de préparation du contact — à adapter au premier échange.
          </p>
        </div>
      ) : null}

      {entreprise.urlSource ? (
        <p className="mt-3 text-[11px] text-[#c8c8c8]/60">
          Source :{" "}
          <a
            href={entreprise.urlSource}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#c8c8c8]/40 underline-offset-2 hover:decoration-[#c8c8c8]"
          >
            {entreprise.urlSource.replace(/^https?:\/\//, "").slice(0, 60)}
          </a>
        </p>
      ) : null}
    </ModaleContenu>
  );
}
