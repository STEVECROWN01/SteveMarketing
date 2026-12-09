"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ListFilter,
  Loader2,
  Mail,
  MessageSquareQuote,
  Pencil,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import {
  BoutonAction,
  BoutonIcone,
  Carte,
  LigneMenu,
  MenuIcone,
  ModaleConfirmation,
  ModaleContenu,
  Pastille,
  styleInput,
} from "./elements";
import type { AvisClient, StatutAvis } from "@/lib/avis/types";

/**
 * L'ESPACE « AVIS CLIENTS » DU BACK-OFFICE.
 *
 * LE CYCLE DES AVIS (demande de l'éditeur) : chaque avis déposé
 * depuis la page « Laisser un avis » du site naît EN ATTENTE. Tout
 * avis peut être :
 * - APPROUVÉ → il paraît sur le site (preuve sociale du hero et
 *   section témoignages), badge « En ligne » ;
 * - RETIRÉ → il quitte le site mais RESTE ICI (section
 *   « Retirés »), remis en ligne à tout moment ;
 * - SUPPRIMÉ → suppression DÉFINITIVE ET IRRÉVERSIBLE : l'avis
 *   disparaît du site ET du back-office (plus de corbeille). La
 *   confirmation par modale est obligatoire, et même un avis retiré
 *   peut être supprimé.
 *
 * TERMINOLOGIE (demande de l'éditeur, volet 55) : le terme
 * « désapprouvé » a disparu au profit de « RETIRÉ » — le libellé de
 * la section, le badge des avis et le tooltip du bouton disent
 * simplement « Retirer » ; le bouton des avis retirés dit
 * « Remettre en ligne » (plus jamais « réapprouver »).
 *
 * LES TÉMOIGNAGES PAR DÉFAUT (demande de l'éditeur, volet 55 : « tout
 * ce qui est avis clients qui s'affiche sur le site doit être dans
 * le back office, je dois être manipulable ») vivent DANS LE
 * CLASSEUR : ils apparaissent ici comme n'importe quel avis — la
 * bannière porte donc la VRAIE note du site (celle des avis
 * RÉELLEMENT publiés, étoiles comprises), et chaque retrait ou
 * approbation se voit sur le site en temps réel.
 *
 * L'E-MAIL DE CONTACT du client (obligatoire au dépôt, jamais
 * publié) apparaît ici — c'est le moyen de le recontacter.
 *
 * LE FILTRE (bouton icône à côté d'Actualiser) : Tous les avis /
 * En attente / Publiés / Retirés.
 *
 * Le premier bloc affiche le NOMBRE TOTAL D'AVIS de l'espace (« N
 * avis ») avec la moyenne réelle des publiés à gauche.
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

/** Les critères du filtre. */
type CritereAvis = "tous" | StatutAvis;

/** Le badge et le libellé court de chaque statut. */
const STATUTS_AFFICHAGE: Record<StatutAvis, { libelle: string; badge: string; ton: "neutre" | "valide" | "alerte" }> = {
  "en-attente": { libelle: "En attente", badge: "En attente", ton: "alerte" },
  publie: { libelle: "Publiés", badge: "En ligne", ton: "valide" },
  desapprouve: { libelle: "Retirés", badge: "Retiré", ton: "neutre" },
};

/** Les cinq étoiles jaunes d'une note (remplies au prorata). */
function EtoilesAvis({ note }: { note: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const part = Math.max(0, Math.min(1, note - (i - 1)));
        if (part >= 1)
          return <Star key={i} fill="#FACC15" strokeWidth={0} className="h-4 w-4" />;
        if (part <= 0) return <Star key={i} className="h-4 w-4 text-[#525252]" strokeWidth={1.5} />;
        return (
          <span key={i} className="relative inline-flex h-4 w-4 items-center justify-center">
            <Star className="absolute h-4 w-4 text-[#525252]" strokeWidth={1.5} />
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.round(part * 100)}%` }}>
              <Star fill="#FACC15" strokeWidth={0} className="h-4 w-4" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Les mini-étoiles d'un critère de l'évaluation détaillée — 0
 * signifie « non évalué » (les étoiles du formulaire partent
 * vides : un critère non touché n'est jamais inventé). */
function MiniEtoiles({ note }: { note: number }) {
  if (note <= 0) {
    return <span className="text-[11px] text-[#c8c8c8]/60">non évalué</span>;
  }
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          fill={i <= note ? "#FACC15" : "none"}
          stroke={i <= note ? "#FACC15" : "#525252"}
          strokeWidth={1.4}
          className="h-3 w-3"
        />
      ))}
    </span>
  );
}

/** LE CORPS D'UN AVIS — LE TÉMOIGNAGE EN DEUX LIGNES
 * EXCLUSIVEMENT (demande de l'éditeur, volet 58 : « les témoignages
 * seront tous en deux lignes exclusivement. Et les témoignages qui
 * dépassent deux lignes, ça va finir par point de suspension et on
 * va appuyer sur un texte lien "Voir détail". Et quand on clique
 * "Voir détail", ça va se déplier et on va voir TOUT LE CONTENU »)
 * : le texte rogné à deux lignes avec points de suspension, le
 * LIEN TEXTE qui déplie — et replie.
 * VOLET 67 — LA PLACE DU LIEN « REPLIER » (demande de l'éditeur) :
 * replié, « Voir détail » vit SOUS le texte rogné comme toujours ;
 * déplié, « Replier » se colle À LA FIN DU TÉMOIGNAGE LUI-MÊME —
 * dans le paragraphe, juste après le dernier mot — et non plus sous
 * le texte, où il restait coincé sur la même ligne que le lien du
 * site web de l'entreprise, sans même un espace. */
function CorpsAvis({ avis, dateFr }: { avis: AvisClient; dateFr: (iso: string) => string }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLParagraphElement>(null);

  return (
    <div className="mt-3">
      <p
        ref={zone}
        style={
          ouvert
            ? undefined
            : {
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }
        }
        className="text-sm leading-relaxed text-[#d9d9d9]"
      >
        {avis.commentaire}
        {/* VOLET 67 — LE LIEN « REPLIER » À LA FIN DU TÉMOIGNAGE
            (demande de l'éditeur) : DÉPLIÉ, le lien se colle au
            DERNIER MOT du témoignage, dans le paragraphe même — il
            ne descend plus SOUS le texte, où il restait coincé sur
            la MÊME LIGNE que le lien du site web sans même un
            espace les séparant. Le site (et le reste du contenu)
            prend sa propre ligne en dessous. */}
        {ouvert ? (
          <>
            {" "}
            <button
              type="button"
              onClick={() => setOuvert(false)}
              data-avis-replier={avis.id}
              className="cursor-pointer align-baseline text-xs font-medium text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-4 hover:text-white hover:decoration-white"
            >
              Replier
            </button>
          </>
        ) : null}
      </p>
      {/* LE LIEN D'OUVERTURE (replié) — sous le texte rogné, comme
          depuis l'origine (demande de l'éditeur, volet 58 : TOUT avis
          doit pouvoir se déplier pour livrer TOUTES ses
          informations — même un témoignage court : seuls les textes
          qui DÉPASSENT deux lignes sont rognés avec points de
          suspension). */}
      {!ouvert ? (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          data-avis-depliage={avis.id}
          className="mt-1.5 cursor-pointer text-xs font-medium text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-4 hover:text-white hover:decoration-white"
        >
          Voir détail
        </button>
      ) : null}

      {/* TOUT LE CONTENU DÉPLIÉ (volet 58) — la présentation complète
          des témoignages ajoutés manuellement : le site réalisé,
          LA NOTE DES ÉVALUATIONS (les quatre critères) et l'e-mail
          du client. */}
      {ouvert ? (
        <>
          {avis.site ? (
            <a
              href={avis.site}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block w-fit break-all text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
            >
              {avis.site.replace(/^https?:\/\//, "")}
            </a>
          ) : null}
          {/* LA NOTE DES ÉVALUATIONS — les quatre critères notés par
              le client (« note des évaluations », pas
              « évaluation »). */}
          {avis.criteres ? (
            <div className="mt-2.5 rounded-lg border border-[#e4e4e4]/10 bg-[#1c1c1c]/60 px-3.5 py-2.5">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]/70">
                Note des évaluations
              </p>
              <div className="grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
                {(
                  [
                    ["Communication", avis.criteres.communication],
                    ["Professionnalisme", avis.criteres.professionnalisme],
                    ["Qualité du travail", avis.criteres.qualite],
                    ["Respect des délais", avis.criteres.delais],
                  ] as [string, number][]
                ).map(([libelle, note]) => (
                  <p key={libelle} className="flex items-center justify-between gap-3 text-xs text-[#c8c8c8]">
                    {libelle}
                    <MiniEtoiles note={note} />
                  </p>
                ))}
              </div>
            </div>
          ) : null}
          {/* L'E-MAIL DE CONTACT — jamais publié, réservé au
              back-office. */}
          {avis.email ? (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-[#c8c8c8]">
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#c8c8c8]/60" aria-hidden="true" />
              <a
                href={`mailto:${avis.email}`}
                className="underline decoration-[#e4e4e4]/30 underline-offset-2 hover:text-white"
                title="Moyen de recontacter le client — jamais publié sur le site"
              >
                {avis.email}
              </a>
              <span className="text-[11px] text-[#c8c8c8]/50">— jamais publié</span>
            </p>
          ) : null}
          <p className="mt-2 text-[11px] text-[#c8c8c8]/60">{dateFr(avis.date)}</p>
        </>
      ) : null}
    </div>
  );
}

/** La photo de profil d'un avis — retombe sur les INITIALES du
 * client si l'avis n'a pas de photo (ou qu'elle ne charge pas). */
function PhotoAvis({ avis, taille = 40 }: { avis: AvisClient; taille?: number }) {
  const [cassee, setCassee] = useState(false);
  const style = { width: `${taille}px`, height: `${taille}px` };
  if (avis.photo && !cassee) {
    return (
      <img
        src={avis.photo}
        alt={`Photo de profil de ${avis.nom}`}
        width={taille}
        height={taille}
        loading="lazy"
        onError={() => setCassee(true)}
        className="shrink-0 rounded-full border border-[#e4e4e4]/25 object-cover"
        style={style}
      />
    );
  }
  const initiales = avis.nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m.charAt(0).toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-[#e4e4e4]/12 font-medium text-[#e4e4e4]"
      style={{ ...style, fontSize: `${Math.round(taille * 0.38)}px` }}
    >
      {initiales || "—"}
    </span>
  );
}

export function EspaceAvis({
  toast,
  sessionExpiree,
  onAvisChangent,
}: {
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Le compteur « Avis clients » du panneau vertical se met à jour
   * à l'instant (et le badge suit les dépôts publics). */
  onAvisChangent?: (total: number) => void;
}) {
  const [avis, setAvis] = useState<AvisClient[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [critere, setCritere] = useState<CritereAvis>("tous");
  const [actionEnCours, setActionEnCours] = useState<string | null>(null);
  /* La suppression DÉFINITIVE : confirmation obligatoire. */
  const [suppression, setSuppression] = useState<AvisClient | null>(null);
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);

  /* LA MODIFICATION DU TÉMOIGNAGE (volet 59, demande de l'éditeur :
   * « tous les témoignages qui sont dans l'espace d'avis clients
   * dans le back office doivent être modifiables avec un icône […]
   * si un client a envoyé un avis mais le témoignage est rempli de
   * fautes, on pourra corriger et sauvegarder. Et lorsqu'on
   * sauvegarde, ça va sauvegarder et ensuite on pourra publier,
   * etc. ») : TOUT avis — en attente, publié ou retiré — porte un
   * BOUTON ICÔNE CRAYON qui ouvre le modal de correction (texte du
   * témoignage, boutons Sauvegarder / Annuler, croix de fermeture
   * dans l'angle supérieur droit). */
  const [edition, setEdition] = useState<AvisClient | null>(null);
  const [editionTexte, setEditionTexte] = useState("");
  const [editionEnCours, setEditionEnCours] = useState(false);

  const charger = useCallback(
    async (silencieux = false) => {
      if (!silencieux) setChargement(true);
      setErreur(null);
      try {
        const res = await fetch("/api/admin/avis", { cache: "no-store" });
        if (res.status === 401) {
          sessionExpiree();
          return;
        }
        const data = (await res.json().catch(() => null)) as { ok?: boolean; avis?: AvisClient[]; error?: string } | null;
        if (!res.ok || !data?.ok) {
          setErreur(data?.error ?? "Lecture impossible.");
          return;
        }
        const liste = data.avis ?? [];
        setAvis(liste);
        /* le compteur du panneau : le TOTAL de TOUS les avis (en
         * attente + publiés + désapprouvés — la suppression est
         * définitive, il n'y a plus de corbeille). */
        onAvisChangent?.(liste.length);
      } catch {
        setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
      } finally {
        if (!silencieux) setChargement(false);
      }
    },
    [sessionExpiree, onAvisChangent],
  );

  useEffect(() => {
    void charger();
  }, [charger]);

  /** approuver / retirer / supprimer un avis. */
  async function agir(avisCible: AvisClient, action: "publier" | "desapprouver" | "supprimer") {
    if (actionEnCours) return;
    setActionEnCours(avisCible.id);
    try {
      const res = await fetch("/api/admin/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id: avisCible.id }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; statut?: string; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Action impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      if (action === "supprimer") {
        toast({
          title: "Avis supprimé définitivement",
          description: "Il a quitté le site public ET le back-office — la suppression est irréversible.",
        });
      } else if (action === "publier") {
        toast({ title: "Avis approuvé — en ligne", description: "La preuve sociale du hero et la section témoignages suivent." });
      } else {
        toast({ title: "Avis retiré", description: "Il a quitté le site — il reste ici, remis en ligne à tout moment." });
      }
      await charger(true);
    } catch {
      toast({ title: "Action indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setActionEnCours(null);
    }
  }

  /** La suppression confirmée — DÉFINITIVE. */
  async function confirmerSuppression() {
    if (!suppression || suppressionEnCours) return;
    setSuppressionEnCours(true);
    try {
      await agir(suppression, "supprimer");
      setSuppression(null);
    } finally {
      setSuppressionEnCours(false);
    }
  }

  /** OUVRE L'ÉDITION (bouton crayon d'une carte) — le texte actuel
   * du témoignage se charge dans le champ, prêt à être corrigé. */
  function ouvrirEdition(a: AvisClient) {
    setEditionTexte(a.commentaire);
    setEdition(a);
  }

  /** LA CORRECTION SAUVEGARDÉE (volet 59) : le texte du témoignage
   * s'enregistre — l'avis garde son statut (publié, en attente ou
   * retiré), puis on peut continuer à le publier, le retirer, etc.
   * normalement. */
  async function sauvegarderEdition() {
    if (!edition || editionEnCours) return;
    const texte = editionTexte.trim();
    if (texte.length < 3) {
      toast({ title: "Le témoignage ne peut pas être vide", variant: "destructive" });
      return;
    }
    setEditionEnCours(true);
    try {
      const res = await fetch("/api/admin/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "modifier", id: edition.id, commentaire: texte }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Modification impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      toast({
        title: "Témoignage modifié",
        description: "La correction est enregistrée — elle se voit sur le site si l'avis est publié.",
      });
      setEdition(null);
      await charger(true);
    } catch {
      toast({ title: "Modification indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setEditionEnCours(false);
    }
  }

  const groupes = useMemo(
    () => ({
      "en-attente": avis.filter((a) => a.statut === "en-attente"),
      publie: avis.filter((a) => a.statut === "publie"),
      desapprouve: avis.filter((a) => a.statut === "desapprouve"),
    }),
    [avis],
  );

  /* la moyenne réelle des avis PUBLIÉS. */
  const moyennePublies = useMemo(() => {
    const publies = groupes.publie;
    if (publies.length === 0) return null;
    return Math.round((publies.reduce((s, a) => s + a.note, 0) / publies.length) * 10) / 10;
  }, [groupes.publie]);

  /** Les avis affichés selon le filtre. */
  const sections: { cle: StatutAvis; liste: AvisClient[] }[] = useMemo(() => {
    if (critere === "tous") {
      return (["en-attente", "publie", "desapprouve"] as StatutAvis[])
        .map((cle) => ({ cle, liste: groupes[cle] }))
        .filter((s) => s.liste.length > 0);
    }
    return [{ cle: critere, liste: groupes[critere] }];
  }, [critere, groupes]);

  const dateFr = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div>
      {/* L'EN-TÊTE : le titre et les boutons sur la MÊME ligne
          horizontale (demande de l'éditeur — les boutons restent dans
          l'angle supérieur droit), le sous-titre en dessous. */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Avis clients
            <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({avis.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {/* LE FILTRE — bouton icône à côté d'Actualiser. */}
            <MenuIcone
              titre="Filtrer les avis"
              icone={<ListFilter className="h-5 w-5" aria-hidden="true" />}
              compte={critere === "tous" ? 0 : 1}
            >
              {(fermer) => (
                <>
                  {(
                    [
                      { cle: "tous", libelle: "Tous les avis", compte: avis.length },
                      { cle: "en-attente", libelle: "En attente", compte: groupes["en-attente"].length },
                      { cle: "publie", libelle: "Publiés", compte: groupes.publie.length },
                      { cle: "desapprouve", libelle: "Retirés", compte: groupes.desapprouve.length },
                    ] as { cle: CritereAvis; libelle: string; compte: number }[]
                  ).map((option) => (
                    <LigneMenu
                      key={option.cle}
                      icone={
                        option.cle === critere ? (
                          <CheckCircle2 className="h-4 w-4 text-[#e4e4e4]" aria-hidden="true" />
                        ) : option.cle === "publie" ? (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        ) : option.cle === "desapprouve" ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
                        )
                      }
                      libelle={`${option.libelle} — ${option.compte}`}
                      onClick={() => {
                        setCritere(option.cle);
                        fermer();
                      }}
                    />
                  ))}
                </>
              )}
            </MenuIcone>
            {/* L'ACTUALISATION — même hauteur que les autres boutons
                (gabarit 44 px). */}
            <BoutonIcone grand titre="Actualiser" onClick={() => void charger()} disabled={chargement}>
              <RefreshCw className={`h-4 w-4 ${chargement ? "animate-spin" : ""}`} aria-hidden="true" />
            </BoutonIcone>
          </div>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
          Les témoignages déposés depuis la page « Laisser un avis » du site — approuvés, ils font vivre la
          preuve sociale du hero et la section témoignages ; retirés, ils restent ici, hors du site, remis
          en ligne à tout moment. Tout ce qui s'affiche sur le site vit ici, témoignages par défaut
          compris — chaque action se voit sur le site en temps réel.
        </p>
      </div>

      {chargement && avis.length === 0 ? (
        <Carte className="flex items-center justify-center gap-3 px-6 py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">Lecture des témoignages déposés…</p>
        </Carte>
      ) : erreur && avis.length === 0 ? (
        <Carte className="p-8 text-center">
          <p className="text-sm text-[#ffdede]">{erreur}</p>
          <div className="mt-4">
            <BoutonAction onClick={() => void charger()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Réessayer
            </BoutonAction>
          </div>
        </Carte>
      ) : avis.length === 0 ? (
        <Carte className="p-10 text-center">
          <MessageSquareQuote className="mx-auto h-8 w-8 text-[#c8c8c8]/50" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#c8c8c8]">
            Aucun avis pour l&apos;heure — les témoignages déposés depuis la page « Laisser un avis »
            du site paraîtront ici, en attente d&apos;approbation.
          </p>
        </Carte>
      ) : (
        <>
          {/* LE PREMIER BLOC — la moyenne réelle des PUBLIÉS à
              gauche, le NOMBRE TOTAL D'AVIS à droite (« N avis »). */}
          <Carte className="mb-5 flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="flex items-center gap-3">
              {moyennePublies !== null ? (
                <>
                  <EtoilesAvis note={moyennePublies} />
                  <span className="font-display text-2xl font-semibold text-white">
                    {moyennePublies.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5
                  </span>
                </>
              ) : (
                <span className="text-sm text-[#c8c8c8]">Aucun avis publié pour l&apos;heure</span>
              )}
            </p>
            <p className="text-sm text-[#c8c8c8]">
              <strong className="font-display text-lg font-semibold text-white">{avis.length}</strong> avis
              {groupes["en-attente"].length > 0 ? ` · ${groupes["en-attente"].length} en attente` : ""}
            </p>
          </Carte>

          {/* LES SECTIONS PAR STATUT. */}
          {sections.map((section) => (
            <div key={section.cle} className="mb-6">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]/70">
                {STATUTS_AFFICHAGE[section.cle].libelle} ({section.liste.length})
              </p>
              {section.liste.length === 0 ? (
                <Carte className="px-5 py-6 text-center text-sm text-[#c8c8c8]/70">
                  {section.cle === "en-attente"
                    ? "Aucun avis en attente."
                    : section.cle === "publie"
                      ? "Aucun avis publié."
                      : "Aucun avis retiré."}
                </Carte>
              ) : (
                <div className="space-y-3">
                  {section.liste.map((a) => {
                    const affichage = STATUTS_AFFICHAGE[a.statut];
                    return (
                      /* LA CARTE COMPLÈTE, UNIFORME POUR TOUS LES AVIS
                       * (volet 58 : « je veux que tout avis du site
                       * soit présenté ainsi dans le back-office.
                       * Forcé ») : l'IDENTITÉ — le nom, le site de
                       * l'agence (entreprise · site réalisé) — EN HAUT
                       * DE LA NOTE, le LOGO en dessous, puis la date ;
                       * ensuite la note, le témoignage en deux lignes
                       * et le lien « Voir détail » qui déplie TOUT le
                       * contenu (site, note des évaluations, e-mail). */
                      <Carte key={a.id} data-avis-carte={a.id} className="p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          {/* L'IDENTITÉ — le nom, l'entreprise et le
                              site réalisé, AU-DESSUS DE LA NOTE. */}
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <span className="text-sm font-semibold text-white">{a.nom}</span>
                              {a.entreprise ? (
                                <span className="text-xs text-[#c8c8c8]">— {a.entreprise}</span>
                              ) : null}
                              {a.site ? (
                                <a
                                  href={a.site}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="break-all text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                                >
                                  {a.site.replace(/^https?:\/\//, "")}
                                </a>
                              ) : null}
                            </p>
                            {/* LE LOGO, EN DESSOUS — puis LA DATE qui
                                suit. */}
                            <div className="mt-2 flex items-center gap-3">
                              <PhotoAvis avis={a} taille={36} />
                              <p className="text-[11px] text-[#c8c8c8]/70">{dateFr(a.date)}</p>
                            </div>
                          </div>
                          {/* LE BADGE ET LES ACTIONS — chaque avis peut
                              être MODIFIÉ (volet 59), retiré ou
                              supprimé ; un avis non publié peut être
                              remis en ligne. */}
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <Pastille ton={affichage.ton}>{affichage.badge}</Pastille>
                            {/* LE BOUTON ICÔNE DE MODIFICATION (volet
                                59) — présent sur TOUS les témoignages,
                                en attente, publiés ou retirés : il
                                ouvre le modal de correction du
                                témoignage. */}
                            <BoutonIcone titre="Modifier le témoignage" onClick={() => ouvrirEdition(a)} disabled={actionEnCours === a.id}>
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </BoutonIcone>
                            {a.statut !== "publie" ? (
                              <BoutonIcone
                                titre={a.statut === "desapprouve" ? "Remettre en ligne" : "Approuver (publier sur le site)"}
                                ton="valide"
                                onClick={() => void agir(a, "publier")}
                                disabled={actionEnCours === a.id}
                              >
                                {actionEnCours === a.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Eye className="h-4 w-4" aria-hidden="true" />
                                )}
                              </BoutonIcone>
                            ) : null}
                            {/* VOLET 67 — LE BOUTON « RETIRER » N'EXISTE
                                QUE SUR LES AVIS DÉJÀ PUBLIÉS (demande
                                de l'éditeur) : un avis EN ATTENTE
                                n'est pas encore sur le site — il n'y a
                                RIEN à en retirer, et l'on ne « retire »
                                pas ce qui n'a jamais paru. Chaque avis
                                ne porte donc plus qu'UN SEUL bouton de
                                changement de statut : Publier (en
                                attente / retiré) OU Retirer (publié) —
                                plus jamais DEUX boutons qui se chargent
                                en même temps au clic. */}
                            {a.statut === "publie" ? (
                              <BoutonIcone
                                titre="Retirer"
                                onClick={() => void agir(a, "desapprouver")}
                                disabled={actionEnCours === a.id}
                              >
                                {actionEnCours === a.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                                )}
                              </BoutonIcone>
                            ) : null}
                            <BoutonIcone
                              titre="Supprimer définitivement"
                              ton="danger"
                              onClick={() => setSuppression(a)}
                              disabled={actionEnCours === a.id}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </BoutonIcone>
                          </div>
                        </div>
                        {/* LA NOTE DES AVIS CLIENTS — les cinq étoiles
                            et la note sur cinq. */}
                        <div className="mt-3 flex flex-wrap items-center gap-2.5">
                          <EtoilesAvis note={a.note} />
                          <span className="text-sm font-semibold text-white">
                            {a.note.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 1 })}/5
                          </span>
                        </div>
                        {/* LE TÉMOIGNAGE — deux lignes exclusivement,
                            « Voir détail » déplie tout le contenu. */}
                        <CorpsAvis avis={a} dateFr={dateFr} />
                      </Carte>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </>
      )}

      {/* LE MODAL DE MODIFICATION DU TÉMOIGNAGE (volet 59, demande
          de l'éditeur : « le modal qui va s'ouvrir quand on clique
          sur le bouton de modification du témoignage, et dans ce
          modal on va pouvoir corriger et on va pouvoir modifier le
          témoignage et cliquer sur le bouton sauvegarder ou sur le
          bouton annuler, c'est tout. Avec bien sûr une croix de
          fermeture dans l'angle supérieur droit du modal ») — SEUL le
          TEXTE du témoignage s'y corrige (corriger les fautes) ; le
          reste de la présentation (nom, note, e-mail, critères)
          reste celui du dépôt. */}
      <ModaleContenu
        ouvert={edition !== null}
        titre="Modifier le témoignage"
        sousTitre={edition ? `${edition.nom}${edition.entreprise ? ` — ${edition.entreprise}` : ""}` : undefined}
        onClose={() => setEdition(null)}
        large="max-w-xl"
        pied={
          <>
            <BoutonAction variant="secondaire" onClick={() => setEdition(null)} disabled={editionEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction
              variant="principal"
              onClick={() => void sauvegarderEdition()}
              disabled={editionEnCours || editionTexte.trim().length < 3}
            >
              {editionEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Sauvegarder
            </BoutonAction>
          </>
        }
      >
        {edition ? (
          <div>
            <p className="mb-2 text-[13px] leading-relaxed text-[#c8c8c8]">
              Corrigez le texte du témoignage — les fautes d&apos;orthographe, la ponctuation, les
              tournures. Le reste de l&apos;avis (nom, note, e-mail, évaluations) reste celui du dépôt,
              et l&apos;avis conserve son statut : il pourra ensuite être publié, retiré, etc.
              normalement.
            </p>
            <textarea
              value={editionTexte}
              onChange={(e) => setEditionTexte(e.target.value)}
              data-avis-edition={edition.id}
              aria-label="Texte du témoignage"
              className={`${styleInput} min-h-[180px] resize-y leading-relaxed`}
              maxLength={2000}
              placeholder="Le témoignage corrigé…"
            />
            <p className="mt-1.5 text-right text-[11px] text-[#c8c8c8]/60">{editionTexte.trim().length}/2000</p>
          </div>
        ) : null}
      </ModaleContenu>

      {/* LA SUPPRESSION DÉFINITIVE — MODALE DE CONFIRMATION qui
          prévient : DÉFINITIVE et IRRÉVERSIBLE, du site ET du
          back-office. */}
      <ModaleConfirmation
        ouvert={suppression !== null}
        titre="Supprimer cet avis ?"
        message={
          suppression ? (
            <>
              <p>
                L&apos;avis de <strong className="text-white">{suppression.nom}</strong> sera supprimé{" "}
                <strong className="text-white">définitivement</strong> : il quittera le site public (preuve
                sociale du hero et section témoignages) <strong className="text-white">et le back-office</strong>.
              </p>
              <p className="mt-3 rounded-lg border border-[#ea384c]/30 bg-[#ea384c]/10 px-3.5 py-2.5 text-[13px] text-[#ffdede]">
                Cette suppression est <strong>irréversible</strong> : l&apos;avis disparaît entièrement et ne
                peut plus être retrouvé ni republié. Pour simplement le retirer du site tout en le
                conservant, utilisez plutôt <strong>« Retirer »</strong>.
              </p>
            </>
          ) : null
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={suppressionEnCours}
        onAnnuler={() => setSuppression(null)}
        onConfirmer={() => void confirmerSuppression()}
      />
    </div>
  );
}
