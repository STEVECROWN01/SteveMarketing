"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Gauge,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  PenLine,
  Phone,
  Share2,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { BoutonAction, BoutonCopier, BoutonIcone, Champ, ModaleConfirmation, ModaleContenu, Pastille, styleInput } from "./elements";
import { MockupsLive } from "./MockupsLive";
import { VisionneuseAppareils } from "./VisionneuseAppareils";
import type { QualiteSite } from "@/lib/scraping/qualite-site";
import { VERDICTS_LIBELLES } from "@/lib/scraping/qualite-site";

/**
 * LE RAPPORT D'ENTREPRISE — la modale partagée par l'espace
 * Scraping (résultats) et l'espace Prospects : TOUTES les données,
 * le diagnostic réel du site avec ses PREUVES, les mockups LIVE à
 * l'échelle réelle des appareils, la responsivité écran par écran
 * (visionneuse Responsive Viewer en direct), la NOTE PERSONNELLE de
 * l'éditeur, l'ÉPINGLAGE et — depuis l'espace Prospects — la
 * signature (transfert client) et la suppression.
 *
 * LA NOTE PERSONNELLE (demande de l'éditeur : « je vérifie
 * manuellement le site, je vais voir les lagunes, les failles, les
 * défauts… je veux un champ pour laisser une note et enregistrer —
 * quand je voudrai contacter le prospect, je relirai mes notes pour
 * savoir quoi dire ») : champ libre + bouton Enregistrer.
 *
 * L'ÉPINGLAGE DANS L'ENTÊTE (demande de l'éditeur : « dans l'entête
 * du modal, il doit avoir l'épinglage afin qu'on puisse cliquer là
 * et épingler depuis le modal aussi ») : l'étoile vit à côté du
 * titre ; fermée la modale, le prospect apparaît épinglé dans la
 * liste.
 */

/** Une fiche d'entreprise, présentée par le rapport (champs
 * disponibles selon la source — scraping ou espace Prospects). */
export type FicheEntreprise = {
  /** Identifiant du prospect ENREGISTRÉ (espace Prospects) — absent
   * pour un simple résultat de scraping. */
  id?: string;
  nom: string;
  niche?: string;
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
  reseauxSociaux?: Record<string, string | undefined>;
  scoreProspect?: number;
  /** Étoile « épinglé ». */
  epingle?: boolean;
  /** Note personnelle de l'éditeur. */
  note?: string;
};

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

/* ------------------------------------------------------------------
 * L'ANALYSE EN LIGNES LISIBLES : chaque ligne dit ce qui a été
 * MESURÉ (la preuve), pas une opinion.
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

const VERDICTS_TONS: Record<string, "valide" | "alerte" | "neutre"> = {
  correct: "valide",
  moyen: "alerte",
  "a-refaire": "alerte",
};

function IcôneEtat({ etat }: { etat: "ok" | "moyen" | "ko" }) {
  if (etat === "ok") return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22c55e]" aria-hidden="true" />;
  if (etat === "moyen") return <AlertTriangle className="h-4 w-4 shrink-0 text-[#f5b700]" aria-hidden="true" />;
  return <XCircle className="h-4 w-4 shrink-0 text-[#ea384c]" aria-hidden="true" />;
}

/** Une donnée du rapport (icône, libellé, valeur, lien). */
function Donnee({
  icone,
  libelle,
  valeur,
  lien,
}: {
  icone: React.ReactNode;
  libelle: string;
  valeur?: string | null;
  lien?: string;
}) {
  const texte = valeur && valeur.trim() ? valeur : null;
  return (
    <div className="rounded-xl border border-[#e4e4e4]/8 bg-[#232323] px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#c8c8c8]/70">
        {icone}
        {libelle}
      </p>
      {texte ? (
        lien ? (
          <a
            href={lien}
            target={lien.startsWith("http") ? "_blank" : undefined}
            rel="noopener noreferrer"
            className="mt-1 block break-words text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
          >
            {texte}
          </a>
        ) : (
          <p className="mt-1 break-words text-xs leading-relaxed text-[#e4e4e4]">{texte}</p>
        )
      ) : (
        <p className="mt-1 text-xs italic text-[#c8c8c8]/50">Non trouvé</p>
      )}
    </div>
  );
}

export function ModaleRapportEntreprise({
  entreprise,
  onClose,
  sessionExpiree,
  toast,
  preparationContact = false,
  surOuvrirAudit,
  surSigner,
  surSupprimer,
  surEpingle,
  surNote,
  surEnregistrer,
}: {
  entreprise: FicheEntreprise | null;
  onClose: () => void;
  sessionExpiree: () => void;
  toast?: TypeToast;
  /** Sans site web : la modale devient la PRÉPARATION DU CONTACT. */
  preparationContact?: boolean;
  /** Ouvre l'audit complet du site (depuis le pied). */
  surOuvrirAudit?: (e: FicheEntreprise) => void;
  /** Espace Prospects : « Marquer comme signé » (transfert client). */
  surSigner?: (e: FicheEntreprise) => void;
  /** Espace Prospects : suppression du prospect (confirmation
   * AU-DESSUS de cette modale). */
  surSupprimer?: (e: FicheEntreprise) => void;
  /** Épinglage (ligne du tableau comme entête de la modale). */
  surEpingle?: (e: FicheEntreprise, valeur: boolean) => void;
  /** Enregistre la note personnelle (résultats de scraping, avant
   * l'import — la note survit à l'import). */
  surNote?: (e: FicheEntreprise, note: string) => void;
  /** LE MODE ÉDITION (espace Prospects) : le bouton « Éditer » rend
   * TOUTES les zones modifiables (dirigeant, email, téléphone,
   * adresse, ville, pays, site web… et la note personnelle) ;
   * « Enregistrer » sauvegarde et GARDE LA MODALE OUVERTE. */
  surEnregistrer?: (e: FicheEntreprise, modifications: Partial<FicheEntreprise>) => Promise<void>;
}) {
  /* L'analyse différée : si le lot de scraping n'avait pas eu le
   * temps d'analyser ce site, elle se lance à l'ouverture (la modale
   * est REMONTÉE à chaque prospect — aucun état hérité). */
  const [analyseDifferee, setAnalyseDifferee] = useState<QualiteSite | null>(null);
  const [etatDiffere, setEtatDiffere] = useState<"muet" | "protege" | null>(null);

  /* La NOTE PERSONNELLE (brouillon local + enregistrement). */
  const [noteBrouillon, setNoteBrouillon] = useState("");
  const [noteEnCours, setNoteEnCours] = useState(false);
  const [noteEnregistree, setNoteEnregistree] = useState(false);

  /* LE MODE ÉDITION (demande de l'éditeur : « ajouter un bouton
   * éditer sur le modal… si on clique le bouton éditer, le modal
   * va être éditable… toutes les zones seront modifiables ainsi
   * que la zone de notes… si on finit, on clique enregistrer, ça
   * va s'enregistrer mais le modal sera toujours ouvert ») : le
   * brouillon porte TOUTES les zones modifiables ;
   * « Enregistrer » sauvegarde puis REVIENT EN LECTURE — la modale
   * reste OUVERTE, les zones affichent leurs nouvelles valeurs. */
  const [modeEdition, setModeEdition] = useState(false);
  const [brouillon, setBrouillon] = useState<Partial<FicheEntreprise>>({});
  const [enregistrementEdition, setEnregistrementEdition] = useState(false);

  /** Entre en édition : le brouillon part des valeurs actuelles. */
  function entrerEnEdition() {
    if (!entreprise) return;
    setBrouillon({
      nom: entreprise.nom,
      niche: entreprise.niche ?? "",
      dirigeant: entreprise.dirigeant ?? "",
      email: entreprise.email ?? "",
      telephone: entreprise.telephone ?? "",
      adresse: entreprise.adresse ?? "",
      localisation: entreprise.localisation ?? "",
      pays: entreprise.pays ?? "",
      siteWeb: entreprise.siteWeb ?? "",
      horaires: entreprise.horaires ?? "",
      anciennete: entreprise.anciennete ?? "",
      employes: entreprise.employes ?? "",
      bio: entreprise.bio ?? "",
      noteGoogle: entreprise.noteGoogle,
      avisGoogle: entreprise.avisGoogle,
      note: entreprise.note ?? "",
    });
    setModeEdition(true);
  }

  /** ENREGISTRE LES MODIFICATIONS : sauvegarde (note comprise)
   * puis RETOUR EN LECTURE — LA MODALE RESTE OUVERTE, les zones
   * affichent leurs nouvelles valeurs. */
  async function enregistrerModifications() {
    if (!entreprise || !surEnregistrer || enregistrementEdition) return;
    setEnregistrementEdition(true);
    try {
      await surEnregistrer(entreprise, brouillon);
      setModeEdition(false);
    } finally {
      setEnregistrementEdition(false);
    }
  }

  /* Les confirmations : signature et suppression — AU-DESSUS de la
   * modale (toujours visibles). */
  const [confirmerSignature, setConfirmerSignature] = useState(false);
  const [confirmerSuppression, setConfirmerSuppression] = useState(false);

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

  /* Le brouillon de la note suit le prospect ouvert (et quitte le
   * mode édition au changement de prospect). */
  useEffect(() => {
    setNoteBrouillon(entreprise?.note ?? "");
    setNoteEnregistree(false);
    setModeEdition(false);
  }, [entreprise?.id, entreprise?.nom, entreprise?.siteWeb]);

  /** Enregistre la note personnelle. */
  async function enregistrerNote() {
    if (!entreprise || !surNote || noteEnCours) return;
    setNoteEnCours(true);
    try {
      await surNote(entreprise, noteBrouillon.trim());
      setNoteEnregistree(true);
      setTimeout(() => setNoteEnregistree(false), 2200);
    } finally {
      setNoteEnCours(false);
    }
  }

  if (!entreprise) return null;

  /* Sous-titre sans doublon : le pays ne se répète pas quand la
   * localisation le contient déjà. */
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
      /* L'ÉPINGLAGE DANS L'ENTÊTE (demande de l'éditeur) : l'étoile
       * vit à côté du bouton Fermer — cliquée, elle épingle le
       * prospect ; fermée la modale, le prospect apparaît épinglé
       * dans la liste. */
      enteteSupplement={
        surEpingle ? (
          <BoutonIcone
            titre={entreprise.epingle ? "Retirer l'étoile (désépingler)" : "Épingler ce prospect (étoile)"}
            ton={entreprise.epingle ? "valide" : "neutre"}
            onClick={() => surEpingle(entreprise, !entreprise.epingle)}
          >
            <Star
              className="h-4 w-4"
              fill={entreprise.epingle ? "currentColor" : "none"}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </BoutonIcone>
        ) : null
      }
      pied={
        modeEdition ? (
          <>
            {/* EN MODE ÉDITION : Annuler / Enregistrer —
                l'enregistrement GARDE LA MODALE OUVERTE. */}
            <BoutonAction onClick={() => setModeEdition(false)} disabled={enregistrementEdition}>
              Annuler
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void enregistrerModifications()} disabled={enregistrementEdition}>
              {enregistrementEdition ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              Enregistrer
            </BoutonAction>
          </>
        ) : (
          <>
            {surSupprimer ? (
              <BoutonAction variant="danger" onClick={() => setConfirmerSuppression(true)}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Supprimer ce prospect
              </BoutonAction>
            ) : null}
            {/* LE BOUTON « ÉDITER » (demande de l'éditeur : « ajouter
                un bouton éditer sur le modal… le modal va être
                éditable, toutes les zones seront modifiables ainsi
                que la zone de notes »). */}
            {surEnregistrer && entreprise.id ? (
              <BoutonAction onClick={entrerEnEdition}>
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Éditer
              </BoutonAction>
            ) : null}
            {surSigner ? (
              <BoutonAction onClick={() => setConfirmerSignature(true)}>
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Marquer comme signé
              </BoutonAction>
            ) : null}
            {surOuvrirAudit && entreprise.siteWeb ? (
              <BoutonAction variant="principal" onClick={() => surOuvrirAudit(entreprise)}>
                <Gauge className="h-4 w-4" aria-hidden="true" />
                Ouvrir l&apos;audit complet
              </BoutonAction>
            ) : null}
          </>
        )
      }
    >
      {/* ---------- La note personnelle de l'éditeur ---------- */}
      <div className="rounded-xl border border-[#f5b700]/25 bg-[#f5b700]/6 p-3.5">
        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#ffe9a3]/90 uppercase">
          <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
          Ma note sur ce prospect
        </p>
        {modeEdition ? (
          /* EN MODE ÉDITION : la note fait partie des zones
           * modifiables — le bouton « Enregistrer » du pied
           * l'enregistre avec toutes les autres. */
          <>
            <p className="mt-1 text-[11px] leading-relaxed text-[#c8c8c8]/70">
              Les défauts constatés en visitant le site (lagunes, failles, détails à corriger) — relue au moment de
              contacter le prospect, pour savoir quoi dire.
            </p>
            <textarea
              value={brouillon.note ?? ""}
              onChange={(e) => setBrouillon((b) => ({ ...b, note: e.target.value }))}
              placeholder="Ex. : menu cassé sur mobile, page d'accueil vide, aucun bouton de contact, logo pixellisé…"
              aria-label="Ma note sur ce prospect"
              className="scroll-slim mt-2 min-h-[76px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
            />
            <p className="mt-2 text-[11px] text-[#c8c8c8]/60">
              Enregistrée avec toutes les zones modifiées — via le bouton « Enregistrer » en bas du rapport.
            </p>
          </>
        ) : surNote && !entreprise.id ? (
          /* Résultats de scraping (avant l'import) : la note vit en
           * attente ici et SURVIT À L'IMPORT. */
          <>
            <p className="mt-1 text-[11px] leading-relaxed text-[#c8c8c8]/70">
              Les défauts constatés en visitant le site (lagunes, failles, détails à corriger) — relue au moment de
              contacter le prospect, pour savoir quoi dire.
            </p>
            <textarea
              value={noteBrouillon}
              onChange={(e) => setNoteBrouillon(e.target.value)}
              placeholder="Ex. : menu cassé sur mobile, page d'accueil vide, aucun bouton de contact, logo pixellisé…"
              aria-label="Ma note sur ce prospect"
              className="scroll-slim mt-2 min-h-[76px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-[#c8c8c8]/60">
                {noteEnregistree ? "Note enregistrée — elle suivra le prospect à l’import." : "Enregistrée avec le prospect à l’import."}
              </p>
              <BoutonAction onClick={() => void enregistrerNote()} disabled={noteEnCours} className="min-h-[38px] px-4 py-1.5 text-xs">
                {noteEnCours ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : noteEnregistree ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#86efac]" aria-hidden="true" />
                ) : null}
                {noteEnregistree ? "Enregistrée" : "Enregistrer la note"}
              </BoutonAction>
            </div>
          </>
        ) : surEnregistrer ? (
          /* Espace Prospects (lecture) : la note affichée — le
           * bouton « Éditer » la rend modifiable avec tout le
           * reste. */
          <>
            {entreprise.note ? (
              <p className="mt-2 whitespace-pre-wrap rounded-lg border border-[#e4e4e4]/10 bg-[#1c1c1c] px-3.5 py-2.5 text-sm leading-relaxed text-white">
                {entreprise.note}
              </p>
            ) : (
              <p className="mt-2 text-sm italic text-[#c8c8c8]/60">Aucune note pour l’instant.</p>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-[#c8c8c8]/70">
              Cliquez sur <strong className="text-[#ffe9a3]">Éditer</strong> (en bas du rapport) pour modifier la
              note et toutes les coordonnées.
            </p>
          </>
        ) : (
          <p className="mt-1 text-[11px] leading-relaxed text-[#c8c8c8]/70">
            Importez ce prospect dans l&apos;espace Prospects pour enregistrer la note avec lui.
          </p>
        )}
      </div>

      {/* ---------- Les données du prospect : LE FORMULAIRE EN MODE
          ÉDITION (toutes les zones modifiables — demande de
          l'éditeur), la grille de lecture sinon ---------- */}
      {modeEdition ? (
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Champ label="Entreprise" indicatif="le nom de l’entreprise">
            <input className={styleInput} value={brouillon.nom ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, nom: e.target.value }))} />
          </Champ>
          <Champ label="Domaine d’activité">
            <input className={styleInput} value={brouillon.niche ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, niche: e.target.value }))} />
          </Champ>
          <Champ label="Dirigeant / propriétaire">
            <input className={styleInput} value={brouillon.dirigeant ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, dirigeant: e.target.value }))} />
          </Champ>
          <Champ label="Email">
            <input className={styleInput} type="email" value={brouillon.email ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, email: e.target.value }))} />
          </Champ>
          <Champ label="Téléphone">
            <input className={styleInput} value={brouillon.telephone ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, telephone: e.target.value }))} />
          </Champ>
          <Champ label="Adresse">
            <input className={styleInput} value={brouillon.adresse ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, adresse: e.target.value }))} />
          </Champ>
          <Champ label="Ville">
            <input className={styleInput} value={brouillon.localisation ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, localisation: e.target.value }))} />
          </Champ>
          <Champ label="Pays">
            <input className={styleInput} value={brouillon.pays ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, pays: e.target.value }))} />
          </Champ>
          <Champ label="Site web">
            <input className={styleInput} value={brouillon.siteWeb ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, siteWeb: e.target.value }))} placeholder="https://…" />
          </Champ>
          <Champ label="Note Google (sur 5)" indicatif="optionnel">
            <input className={styleInput} type="number" min={0} max={5} step={0.1} value={brouillon.noteGoogle ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, noteGoogle: e.target.value === "" ? undefined : Number(e.target.value) }))} />
          </Champ>
          <Champ label="Nombre d’avis Google" indicatif="optionnel">
            <input className={styleInput} type="number" min={0} value={brouillon.avisGoogle ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, avisGoogle: e.target.value === "" ? undefined : Number(e.target.value) }))} />
          </Champ>
          <Champ label="Depuis quand l’entreprise existe">
            <input className={styleInput} value={brouillon.anciennete ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, anciennete: e.target.value }))} placeholder="ex. 2015" />
          </Champ>
          <Champ label="Nombre d’employés">
            <input className={styleInput} value={brouillon.employes ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, employes: e.target.value }))} />
          </Champ>
          <Champ label="Heures de travail">
            <input className={styleInput} value={brouillon.horaires ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, horaires: e.target.value }))} />
          </Champ>
          <Champ label="Ce qu’ils font" className="sm:col-span-2">
            <textarea className={`${styleInput} min-h-[80px]`} value={brouillon.bio ?? ""} onChange={(e) => setBrouillon((b) => ({ ...b, bio: e.target.value }))} />
          </Champ>
        </div>
      ) : (
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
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
          lien={entreprise.lienLocalisation}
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
      )}

      {/* ---------- Sans site web : la PRÉPARATION DU CONTACT ---------- */}
      {preparationContact && !entreprise.siteWeb ? (
        <div className="mt-3 rounded-xl border border-[#22c55e]/25 bg-[#22c55e]/6 p-3.5">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#86efac] uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Préparer le contact — ce qu&apos;ils font, ce qu&apos;on peut leur proposer
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#d9d9d9]">
            {entreprise.bio ?? entreprise.niche ?? "Cette entreprise"} n&apos;a pas de site web : elle est
            invisible sur Google là où ses clients la cherchent. Le premier contact peut proposer la
            création d&apos;un site vitrine complet (présentation, preuves, contact) — l&apos;offre qui
            change tout pour une entreprise sans présence en ligne.
          </p>
        </div>
      ) : null}

      {/* ---------- La priorité de prospection, EXPLIQUÉE ---------- */}
      {typeof entreprise.scoreProspect === "number" ? (
        <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Priorité de prospection : {entreprise.scoreProspect}/100
          </p>
        </div>
      ) : null}

      {/* ---------- Le site vu comme un client ---------- */}
      {entreprise.siteWeb ? (
        <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              Le site, vu comme un client — analyse automatique
            </p>
            {qualite ? (
              <Pastille ton={VERDICTS_TONS[qualite.verdict] ?? "neutre"}>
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
            Le site du prospect — vue bureau et vue mobile (en direct)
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

      {/* ---------- La responsivité, écran par écran (EN DIRECT) ---------- */}
      {entreprise.siteWeb ? (
        <ResponsiviteLive url={entreprise.siteWeb} sessionExpiree={sessionExpiree} />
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

      {/* ---------- CONFIRMATION : MARQUER SIGNÉ (transfert client) ---------- */}
      <ModaleConfirmation
        ouvert={confirmerSignature}
        titre="Marquer ce prospect comme signé ?"
        message={
          <p className="leading-relaxed">
            <strong className="text-white">{entreprise.nom}</strong> quitte l&apos;espace Prospects et rejoint
            l&apos;espace <strong className="text-white">Clients</strong> — ses coordonnées, son diagnostic et son
            historique le suivent. Le devis pourra être rattaché depuis sa fiche client.
          </p>
        }
        libelleConfirmer="Oui, marquer signé et transférer"
        enCours={false}
        onAnnuler={() => setConfirmerSignature(false)}
        onConfirmer={() => {
          setConfirmerSignature(false);
          surSigner?.(entreprise);
        }}
      />

      {/* ---------- CONFIRMATION : SUPPRIMER (AU-DESSUS, visible) ---------- */}
      <ModaleConfirmation
        ouvert={confirmerSuppression}
        auDessus
        titre="Supprimer ce prospect ?"
        message={
          <p className="leading-relaxed">
            <strong className="text-white">{entreprise.nom}</strong> sera définitivement supprimé de
            l&apos;espace Prospects et du classeur enregistré. Cette action est irréversible.
          </p>
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={false}
        onAnnuler={() => setConfirmerSuppression(false)}
        onConfirmer={() => {
          setConfirmerSuppression(false);
          surSupprimer?.(entreprise);
        }}
      />
    </ModaleContenu>
  );
}

/** La responsivité du site, écran par écran — EN DIRECT (demande de
 * l'éditeur : « ça prend trop de temps à charger, parfois ça ne
 * vient jamais… et ce n'est pas correct comme la présentation de
 * l'outil Responsive Viewer ») : plus AUCUNE analyse serveur de 30
 * à 60 secondes — la visionneuse affiche le site dans les NEUF
 * APPAREILS RÉELS (mobiles, tablettes, ordinateurs) dès
 * l'ouverture, chaque écran étant une iframe à la largeur réelle
 * de l'appareil (UNE SEULE lecture du site pour les neuf, cachée
 * par le proxy — l'affichage est quasi immédiat). */
function ResponsiviteLive({ url, sessionExpiree }: { url: string; sessionExpiree: () => void }) {
  const [ouvert, setOuvert] = useState(false);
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
        <span className="text-[10px] font-medium text-[#86efac]">en direct</span>
      </button>
      {ouvert ? (
        <div className="mt-3">
          <VisionneuseAppareils url={url} sessionExpiree={sessionExpiree} compact defautFiltre="mobile" />
        </div>
      ) : null}
    </div>
  );
}
