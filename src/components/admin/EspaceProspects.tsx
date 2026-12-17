"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  AtSign,
  CheckCheck,
  CheckSquare,
  Clock,
  ListFilter,
  Loader2,
  MapPin,
  PenLine,
  Phone,
  Plus,
  RefreshCw,
  Square,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { ToastAction, type ToastActionElement } from "@/components/ui/toast";
import {
  BoutonAction,
  BoutonIcone,
  Carte,
  Champ,
  LigneMenu,
  MenuIcone,
  MenuStatut,
  ModaleConfirmation,
  ModaleContenu,
  Pastille,
  styleInput,
} from "./elements";
import { ComboPaysClient, ComboVillesClient } from "./EspaceClients";
import { ModaleRapportEntreprise, type FicheEntreprise } from "./RapportEntreprise";
import type { LotProspects, ProspectEnregistre, StatutProspect } from "@/lib/prospects/types";
import { STATUTS_PROSPECT, statutCouleur, statutTexte } from "@/lib/prospects/types";
import { VERDICTS_LIBELLES } from "@/lib/scraping/qualite-site";

/**
 * ESPACE « PROSPECTS » DU BACK-OFFICE.
 *
 * - PLUS DE DATE VERTICALE sur le côté des lots : seule reste la
 *   ligne d'en-tête du lot (« IMPORT DU … — N prospects ») ;
 * - la SÉLECTION passe au MENU DÉROULANT : les cases à cocher sont
 *   CACHÉES par défaut, « Tout sélectionner » / « Sélectionner un
 *   par un » les affichent — le bouton de SUPPRESSION n'apparaît
 *   SOUS LE SOUS-TITRE qu'une fois des prospects sélectionnés ;
 * - LE STATUT EN MENU DÉROULANT (demande de l'éditeur, volet 55 :
 *   « les deux dernières colonnes — cocher, contacter ou signaler —
 *   je veux qu'on les transforme en une seule colonne nommée
 *   statut, avec des dropdown au lieu des checkbox ») : UNE SEULE
 *   colonne « Statut » dont le dropdown prend la COULEUR du statut
 *   — « A contacter » (gris, par défaut), « Intéressé » (vert pur),
 *   « Pas intéressé » (rouge), « RDV pris » (jaune), « Signé »
 *   (vert — le prospect est automatiquement TRANSFÉRÉ vers
 *   l'espace Clients 2 secondes plus tard) et « A relancer »
 *   (orange pur) — coins arrondis au MÊME RAYON que le bouton
 *   « Ajouter un prospect » (rounded-full), largeur calée sur la
 *   colonne : il ne déborde jamais ;
 * - le NOM DE L'ENTREPRISE ouvre LE RAPPORT COMPLET (modale partagée
 *   avec l'espace Scraping) : données + analyse du site + vues
 *   bureau/mobile À L'ÉCHELLE RÉELLE + responsivité écran par écran
 *   en direct + NOTE PERSONNELLE + ÉPINGLAGE dans l'entête + «
 *   Marquer comme signé » (transfert client) + suppression avec
 *   confirmation TOUJOURS VISIBLE ;
 * - l'ADRESSE est CLIQUABLE et ouvre Google Maps localisé ;
 * - LE FILTRE (menu) : épinglés, contactés (tout statut autre que
 *   « A contacter »), non contactés, signés, AVEC EMAIL, AVEC
 *   TÉLÉPHONE ;
 * - LE TRI (volet 67, demande de l'éditeur : « je ne veux plus une
 *   organisation selon l'ordre alphabétique. Non. On veut
 *   simplement dans le modal, on veut juste du plus récent d'abord
 *   ou bien plus ancien d'abord. Ce sont les deux options qu'on
 *   veut ») : PLUS RÉCENT D'ABORD / PLUS ANCIEN D'ABORD — les lots
 *   et les prospects de chaque lot suivent la date d'import.
 *
 * Les données restent enregistrées dans le dépôt GitHub privé de
 * stockage du back-office : prospects/prospects.json (source de
 * vérité) et prospects/prospects.xlsx, mis à jour à chaque
 * modification — on ne les perd jamais.
 *
 * AFFICHAGE INSTANTANÉ : pattern « stale-while-revalidate » — les
 * derniers lots lus restent en MÉMOIRE (le panneau se rouvre
 * instantanément tant que le site reste chargé) ; le tableau
 * s'affiche DÈS LA PREMIÈRE IMAGE, les rafraîchissements arrivent
 * en arrière-plan sans jamais le faire disparaître.
 */

/** mémoire des derniers lots lus (partagée entre les
 * montages du panneau tant que la page est chargée). */
let cacheLots: LotProspects[] | null = null;

type TypeToast = (t: {
  title: string;
  description?: string;
  variant?: "default" | "destructive";
  /* LE BOUTON D'ACTION DU TOAST (volet 58) : « Annuler le
   * transfert » du prospect devenu client — porté par le système
   * de toasts du site (ToastAction). */
  action?: ToastActionElement;
}) => { dismiss: () => void } | void;

/** Le prospect passé à l'audit (pour l'email personnalisé). */
export type ProspectAmorce = {
  url: string;
  nom: string;
  dirigeant?: string;
  email?: string;
  nicheProspection?: string;
  niche?: string;
};

/** Les critères du menu FILTRER. */
type CritereProspects =
  | "tous"
  | "epingles"
  | "contactes"
  | "non-contactes"
  | "convertis"
  | "avec-email"
  | "avec-telephone";

/** Les ordres du menu TRIER (volet 67 : plus JAMAIS d'ordre
 * alphabétique — seulement la CHRONOLOGIE des imports). */
type OrdreProspects = "recent" | "ancien";

/** Le formulaire d'ajout manuel d'un prospect. */
type FormulaireProspect = {
  nom: string;
  niche: string;
  dirigeant: string;
  email: string;
  telephone: string;
  adresse: string;
  pays: string;
  ville: string;
  siteWeb: string;
  note: string;
};

const FORMULAIRE_PROSPECT_VIDE: FormulaireProspect = {
  nom: "",
  niche: "",
  dirigeant: "",
  email: "",
  telephone: "",
  adresse: "",
  pays: "France",
  ville: "",
  siteWeb: "",
  note: "",
};

/** La date du lot, en écriture lisible. */
function dateLotFr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${date} ${heure}`;
}

/** Le lien Google Maps qui localise une entreprise. */
export function lienGoogleMaps(p: { nom: string; adresse?: string; localisation?: string; lienLocalisation?: string }): string | undefined {
  if (p.lienLocalisation) return p.lienLocalisation;
  const ou = p.adresse ?? p.localisation;
  if (!ou || !ou.trim()) return undefined;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.nom} ${ou}`.trim())}`;
}

/** LE MENU DÉROULANT DU STATUT — la colonne unique qui remplace les
 * deux colonnes à cocher « Contacté » / « Converti » (demande de
 * l'éditeur, volet 55). Depuis le volet 58, c'est le VRAI MENU fait
 * main (MenuStatut partagé avec l'espace Clients) : le bouton prend
 * la COULEUR du statut choisi (fond coloré, texte lisible), ses
 * coins sont arrondis AU MÊME RAYON que le bouton « Ajouter un
 * prospect » (rounded-full), sa LARGEUR reste COMPACTE (demande de
 * l'éditeur, volet 58 : « les boutons de ces statuts sont trop
 * larges — réduis la largeur horizontalement légèrement ») et le
 * PANNEAU OUVERT porte un LÉGER BORDER RADIUS. Le libellé est
 * TOUJOURS ENTIÈREMENT VISIBLE : largeur minimale compacte, le
 * bouton s'élargit si le statut est plus long (fin du volet 58 :
 * « le texte des options doit être entièrement visible sur ce
 * bouton statut » — plus jamais de « Pas intéressé » rogné). */
function MenuStatutProspect({
  prospect,
  onChoisir,
}: {
  prospect: ProspectEnregistre;
  onChoisir: (statut: StatutProspect) => void;
}) {
  return (
    <MenuStatut
      valeur={prospect.statut}
      options={STATUTS_PROSPECT}
      onChoisir={(cle) => onChoisir(cle as StatutProspect)}
      ariaLabel={`Statut de ${prospect.nom}`}
      largeur="min-w-[104px]"
    />
  );
}

/** Le prospect enregistré → la fiche du rapport. */
function versFiche(p: ProspectEnregistre): FicheEntreprise {
  return {
    id: p.id,
    nom: p.nom,
    niche: p.niche,
    nicheProspection: p.nicheProspection,
    bio: p.bio,
    dirigeant: p.dirigeant,
    email: p.email,
    telephone: p.telephone,
    adresse: p.adresse,
    localisation: p.localisation,
    pays: p.pays,
    siteWeb: p.siteWeb,
    horaires: p.horaires,
    anciennete: p.anciennete,
    employes: p.employes,
    noteGoogle: p.noteGoogle,
    avisGoogle: p.avisGoogle,
    lienLocalisation: p.lienLocalisation,
    urlSource: p.urlSource,
    qualiteSite: p.qualiteSite,
    siteMuet: p.siteMuet,
    siteProtege: p.siteProtege,
    reseauxSociaux: p.reseauxSociaux,
    scoreProspect: p.scoreProspect,
    epingle: p.epingle,
    note: p.note,
  };
}

export function EspaceProspects({
  toast,
  sessionExpiree,
  onAnalyser,
  rafraichir,
  onProspectsChangent,
}: {
  stockageConfigure: boolean;
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Ouvre l'audit du site du prospect (depuis le pied du rapport). */
  onAnalyser: (prospect: ProspectAmorce) => void;
  /** Clé changée par l'appelant pour forcer le rechargement. */
  rafraichir: number;
  /** Le compteur du panneau vertical se met à jour à l'instant. */
  onProspectsChangent?: (total: number) => void;
}) {
  /* amorcée depuis la mémoire au remontage : le tableau
   * est rendu DÈS LA PREMIÈRE IMAGE ; « chargement » ne vaut vrai
   * que si rien n'est encore connu (première ouverture). */
  const [lots, setLots] = useState<LotProspects[]>(() => cacheLots ?? []);
  const [chargement, setChargement] = useState(() => cacheLots === null);
  const [erreur, setErreur] = useState<string | null>(null);

  /* SÉLECTION façon espace Scraping : les cases à cocher n'apparaissent
   * QU'EN MODE SÉLECTION (menu déroulant) ; le bouton de suppression
   * n'existe qu'une fois des prospects sélectionnés. */
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [modeSelection, setModeSelection] = useState(false);
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);
  const [modaleSelection, setModaleSelection] = useState(false);

  /* LE FILTRE et LE TRI (menus à côté du badge de compte). */
  const [critere, setCritere] = useState<CritereProspects>("tous");
  const [ordre, setOrdre] = useState<OrdreProspects>("recent");

  /* le RAPPORT d'entreprise (clic sur le nom). */
  const [rapport, setRapport] = useState<FicheEntreprise | null>(null);
  /* AJOUT MANUEL d'un prospect (modale). */
  const [modaleAjout, setModaleAjout] = useState(false);
  const [f, setF] = useState<FormulaireProspect>(FORMULAIRE_PROSPECT_VIDE);
  const [ajoutEnCours, setAjoutEnCours] = useState(false);
  /* la signature confirmée depuis le rapport : en cours d'envoi. */
  const [signatureEnCours, setSignatureEnCours] = useState(false);
  /* la suppression confirmée depuis le rapport : en cours d'envoi. */
  const [suppressionRapportEnCours, setSuppressionRapportEnCours] = useState(false);

  /* LES TRANSFERTS vers l'espace Clients (volet 58) : le choix de
   * « Signé » dans le menu déroulant programme — 2 secondes plus
   * tard — l'ouverture de la MODALE DE CONFIRMATION (« si on veut
   * vraiment transférer ») ; la CONFIRMATION transfère le prospect
   * (et un toast permet d'ANNULER le transfert) — un autre statut
   * choisi avant le délai l'annule ; le démontage de l'espace les
   * arrête tous. */
  const transferts = React.useRef(new Map<string, number>());
  /* le prospect dont le TRANSFERT attend la CONFIRMATION (modale). */
  const [transfertEnAttente, setTransfertEnAttente] = useState<ProspectEnregistre | null>(null);
  const [transfertEnCours, setTransfertEnCours] = useState(false);
  useEffect(
    () => () => {
      for (const minuteur of transferts.current.values()) window.clearTimeout(minuteur);
    },
    [],
  );

  const charger = useCallback(
    async (silencieux = false) => {
      if (!silencieux) setChargement(true);
      setErreur(null);
      try {
        const res = await fetch("/api/admin/prospects", { cache: "no-store" });
        if (res.status === 401) {
          sessionExpiree();
          return;
        }
        const data = (await res.json().catch(() => null)) as { ok?: boolean; lots?: LotProspects[]; error?: string } | null;
        if (!res.ok || !data?.ok) {
          setErreur(data?.error ?? "Lecture impossible.");
          return;
        }
        const nouveaux = data.lots ?? [];
        setLots(nouveaux);
        cacheLots = nouveaux; /* mémoire à jour */
        onProspectsChangent?.(nouveaux.reduce((s, l) => s + l.prospects.length, 0));
        /* la sélection est conservée : seuls les prospects
         * disparus de la source en sortent ; les toujours-présents
         * restent cochés. */
        setSelection((precedente) => {
          if (precedente.size === 0) return precedente;
          const presents = new Set(nouveaux.flatMap((l) => l.prospects.map((p) => p.id)));
          return new Set([...precedente].filter((id) => presents.has(id)));
        });
      } catch {
        setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
      } finally {
        if (!silencieux) setChargement(false);
      }
    },
    [sessionExpiree, onProspectsChangent],
  );

  useEffect(() => {
    void charger();
  }, [charger, rafraichir]);

  const tous = useMemo(() => lots.flatMap((l) => l.prospects), [lots]);

  /** Le FILTRE appliqué. */
  function passeFiltre(p: ProspectEnregistre): boolean {
    switch (critere) {
      case "epingles":
        return Boolean(p.epingle);
      case "contactes":
        /* tout statut autre que « A contacter » : le prospect a été
         * travaillé (intéressé, pas intéressé, RDV, signé, à
         * relancer). */
        return p.statut !== "a-contacter";
      case "non-contactes":
        return p.statut === "a-contacter";
      case "convertis":
        return p.statut === "signe";
      case "avec-email":
        return Boolean(p.email);
      case "avec-telephone":
        return Boolean(p.telephone);
      default:
        return true;
    }
  }

  /** Les lots FILTRÉS et TRIÉS (les lots vides disparaissent).
   * VOLET 67 — LE TRI EST CHRONOLOGIQUE (plus jamais alphabétique) :
   * « plus récent d'abord » ordonne les lots du dernier import au
   * premier, « plus ancien d'abord » du premier au dernier — et
   * dans chaque lot, les prospects suivent leur date d'import
   * (tri stable : les ex æquo gardent l'ordre d'import). */
  const lotsAffiches = useMemo(() => {
    const parDate = (a: string | Date, b: string | Date): number => {
      const ta = new Date(a).getTime() || 0;
      const tb = new Date(b).getTime() || 0;
      return ta - tb;
    };
    const sensLot: (a: LotProspects, b: LotProspects) => number =
      ordre === "ancien" ? (a, b) => parDate(a.importeLe, b.importeLe) : (a, b) => parDate(b.importeLe, a.importeLe);
    const sensProspect: (a: ProspectEnregistre, b: ProspectEnregistre) => number =
      ordre === "ancien" ? (a, b) => parDate(a.importeLe, b.importeLe) : (a, b) => parDate(b.importeLe, a.importeLe);
    return [...lots]
      .sort(sensLot)
      .map((lot) => ({
        ...lot,
        prospects: [...lot.prospects].sort(sensProspect).filter(passeFiltre),
      }))
      .filter((lot) => lot.prospects.length > 0);
  }, [lots, critere, ordre]);

  /** Met à jour UN prospect dans les lots affichés (et la mémoire). */
  function majProspect(id: string, maj: Partial<ProspectEnregistre>) {
    setLots((anciens) => {
      const nouveaux = anciens.map((lot) => ({
        ...lot,
        prospects: lot.prospects.map((p) => (p.id === id ? { ...p, ...maj } : p)),
      }));
      cacheLots = nouveaux;
      return nouveaux;
    });
  }

  /** LE CHOIX DANS LE MENU DÉROULANT DU STATUT (volet 55) : le
   * statut s'enregistre à l'instant (affichage optimiste + classeur
   * GitHub) ; « Signé » programme — 2 secondes plus tard — la
   * MODALE DE CONFIRMATION du transfert (volet 58 : plus JAMAIS de
   * transfert automatique sans confirmation) — changer de statut
   * avant le délai l'annule. */
  async function choisirStatut(p: ProspectEnregistre, statut: StatutProspect) {
    const ancien = p.statut;
    if (statut === ancien) return;
    /* un transfert programmé est ANNULÉ si le statut change avant
     * (et la modale de confirmation se referme aussi). */
    const minuteur = transferts.current.get(p.id);
    if (minuteur) {
      window.clearTimeout(minuteur);
      transferts.current.delete(p.id);
    }
    setTransfertEnAttente((attente) => (attente?.id === p.id ? null : attente));
    majProspect(p.id, { statut });
    /* LE MINUTEUR DE LA MODALE part À L'OPTIMISTE (comme l'affichage
     * du statut) : la modale arrive EXACTEMENT ~2 secondes après le
     * CHOIX (demande de l'éditeur : « après deux secondes, ça doit
     * ouvrir un modal de confirmation ») — l'écriture GitHub, elle,
     * suit en arrière-plan ; si elle ÉCHOUE, le minuteur est ANNULÉ
     * et la modale se referme (jamais de confirmation pour un statut
     * non enregistré). */
    let minuteurModal: number | undefined;
    if (statut === "signe") {
      minuteurModal = window.setTimeout(() => {
        transferts.current.delete(p.id);
        setTransfertEnAttente(p);
      }, 2000);
      transferts.current.set(p.id, minuteurModal);
    }
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "statut", id: p.id, statut }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        if (minuteurModal) {
          window.clearTimeout(minuteurModal);
          transferts.current.delete(p.id);
          setTransfertEnAttente(null);
        }
        majProspect(p.id, { statut: ancien });
        toast({
          title: "Statut impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
    } catch {
      if (minuteurModal) {
        window.clearTimeout(minuteurModal);
        transferts.current.delete(p.id);
        setTransfertEnAttente(null);
      }
      majProspect(p.id, { statut: ancien });
      toast({
        title: "Statut indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    }
  }

  /** LE TRANSFERT CONFIRMÉ (volet 58) — « Signé » choisi puis
   * CONFIRMÉ dans la modale : le prospect devient CLIENT et quitte
   * l'espace — et un TOAST À BOUTON « Annuler le transfert » permet
   * de le ramener (il reste affiché AU MOINS TROIS SECONDES avant
   * de partir). */
  async function transfererVersClients(p: ProspectEnregistre) {
    setTransfertEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "signer", id: p.id, devisNumero: "" }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        client?: { id?: string };
      } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Transfert impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      setTransfertEnAttente(null);
      const idClient = data.client?.id ?? "";
      /* LE TOAST AVEC BOUTON D'ANNULATION (demande de l'éditeur,
       * volet 58 : « même quand ça transfère, il doit y avoir une
       * toast notification qui doit s'afficher pour dire d'annuler
       * le transfert — et ce toast doit durer AU MOINS TROIS
       * SECONDES avant de partir »). */
      const retour = toast({
        title: "Le prospect est devenu client",
        description: `« ${p.nom} » a rejoint l'espace Clients — le devis se rattache depuis sa fiche.`,
        action: (
          <ToastAction
            altText="Annuler le transfert"
            onClick={() => {
              retour?.dismiss();
              void annulerTransfert(idClient, p.nom);
            }}
          >
            Annuler le transfert
          </ToastAction>
        ),
      });
      /* le toast part de lui-même après 10 secondes — bien au-delà
       * des trois secondes demandées. */
      if (retour && typeof retour.dismiss === "function") {
        window.setTimeout(() => retour.dismiss(), 10_000);
      }
      await charger(true);
    } catch {
      toast({
        title: "Transfert indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setTransfertEnCours(false);
    }
  }

  /** L'ANNULATION DU TRANSFERT (volet 58) — le bouton du toast : le
   * client RETOURNE dans l'espace Prospects, comme avant la
   * signature. */
  async function annulerTransfert(idClient: string, nom: string) {
    if (!idClient) return;
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "annuler-transfert", id: idClient }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Annulation impossible",
          description: data?.error ?? `Retrouvez « ${nom} » dans l'espace Clients.`,
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Transfert annulé",
        description: `« ${nom} » est de retour dans l'espace Prospects — son statut redevient « A contacter ».`,
      });
      await charger(true);
    } catch {
      toast({ title: "Annulation indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    }
  }

  /** L'ÉTOILE « ÉPINGLÉ » d'une ligne du tableau. */
  async function basculerEpingle(p: ProspectEnregistre) {
    const valeur = !p.epingle;
    majProspect(p.id, { epingle: valeur || undefined });
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "epingle", id: p.id, valeur }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        majProspect(p.id, { epingle: !valeur || undefined });
        toast({ title: "Étoile impossible", description: data?.error ?? "Réessayez.", variant: "destructive" });
      }
    } catch {
      majProspect(p.id, { epingle: !valeur || undefined });
      toast({ title: "Étoile indisponible", variant: "destructive" });
    }
  }

  /** LA NOTE PERSONNELLE (résultats de scraping, avant l'import)
   * vit dans l'espace Scraping ; dans l'espace Prospects, elle se
   * modifie via LE MODE ÉDITION du rapport (action « maj »). */

  /** SIGNATURE confirmée depuis le rapport : le prospect devient
   * CLIENT — il quitte l'espace Prospects. */
  async function confirmerSignature(fiche: FicheEntreprise) {
    if (!fiche.id || signatureEnCours) return;
    setSignatureEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "signer", id: fiche.id, devisNumero: "" }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; restants?: number; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Signature impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Le prospect est devenu client",
        description: "Retrouvez-le dans l'espace Clients — le devis se rattache depuis sa fiche.",
      });
      setRapport(null);
      await charger(true);
    } catch {
      toast({
        title: "Signature indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setSignatureEnCours(false);
    }
  }

  /** SUPPRESSION confirmée depuis le rapport : le prospect quitte
   * définitivement l'espace (et le classeur). */
  async function confirmerSuppression(fiche: FicheEntreprise) {
    if (!fiche.id || suppressionRapportEnCours) return;
    setSuppressionRapportEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "supprimer", ids: [fiche.id] }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; restants?: number; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Suppression impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Prospect supprimé", description: `${data.restants ?? 0} prospects restent dans l'espace.` });
      setRapport(null);
      await charger(true);
    } catch {
      toast({
        title: "Suppression indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setSuppressionRapportEnCours(false);
    }
  }

  /** SUPPRIME les prospects sélectionnés (après
   * confirmation) : la sélection disparaît des lots (les lots vidés
   * disparaissent), le classeur GitHub est mis à jour. */
  async function supprimerSelection() {
    if (suppressionEnCours || selection.size === 0) return;
    setSuppressionEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "supprimer", ids: [...selection] }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; supprimes?: number; restants?: number; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Suppression impossible",
          description: data?.error ?? "Réessayez dans un instant.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: `${data.supprimes ?? 0} prospect${(data.supprimes ?? 0) > 1 ? "s" : ""} supprimé${(data.supprimes ?? 0) > 1 ? "s" : ""}`,
        description: `${data.restants ?? 0} prospect${(data.restants ?? 0) > 1 ? "s" : ""} restant${(data.restants ?? 0) > 1 ? "s" : ""} dans l'espace.`,
      });
      setModaleSelection(false);
      await charger(true);
    } catch {
      toast({
        title: "Suppression indisponible",
        description: "Le serveur n'a pas répondu — réessayez dans un instant.",
        variant: "destructive",
      });
    } finally {
      setSuppressionEnCours(false);
    }
  }

  /** AJOUT MANUEL d'un prospect : le lot « Ajout manuel » (créé
   * s'il n'existe pas encore), horodaté — la note personnelle
   * éventuelle suit le prospect. */
  async function ajouterProspect() {
    if (ajoutEnCours) return;
    if (!f.nom.trim()) {
      toast({ title: "Le nom de l'entreprise est indispensable", variant: "destructive" });
      return;
    }
    setAjoutEnCours(true);
    try {
      const res = await fetch("/api/admin/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ajouter",
          prospect: {
            nom: f.nom,
            niche: f.niche,
            dirigeant: f.dirigeant,
            email: f.email,
            telephone: f.telephone,
            adresse: f.adresse,
            localisation: f.ville,
            pays: f.pays,
            siteWeb: f.siteWeb,
            note: f.note,
          },
        }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Enregistrement impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      toast({ title: "Prospect ajouté", description: `« ${f.nom.trim()} » rejoint le lot « Ajout manuel ».` });
      setModaleAjout(false);
      setF(FORMULAIRE_PROSPECT_VIDE);
      await charger(true);
    } catch {
      toast({ title: "Enregistrement indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setAjoutEnCours(false);
    }
  }

  function basculerSelection(id: string) {
    setSelection((s) => {
      const copie = new Set(s);
      if (copie.has(id)) copie.delete(id);
      else copie.add(id);
      return copie;
    });
  }

  const tousSelectionnes = tous.length > 0 && tous.every((p) => selection.has(p.id));

  function toutSelectionner() {
    setSelection(tousSelectionnes ? new Set() : new Set(tous.map((p) => p.id)));
    setModeSelection(true);
  }

  const nbEpingles = tous.filter((p) => p.epingle).length;
  const nbContactes = tous.filter((p) => p.statut !== "a-contacter").length;
  const nbNonContactes = tous.filter((p) => p.statut === "a-contacter").length;
  const nbConvertis = tous.filter((p) => p.statut === "signe").length;
  const nbAvecEmail = tous.filter((p) => p.email).length;
  const nbAvecTel = tous.filter((p) => p.telephone).length;

  const LIBELLE_CRITERE: Record<CritereProspects, string> = {
    tous: "Tous les prospects",
    epingles: "Prospects épinglés",
    contactes: "Prospects contactés",
    "non-contactes": "Prospects non contactés",
    convertis: "Prospects convertis",
    "avec-email": "Avec email",
    "avec-telephone": "Avec téléphone",
  };

  return (
    <div>
      {/* L'EN-TÊTE — VOLET 67, DEUX LIGNES DANS L'ANGLE SUPÉRIEUR
          DROIT (demande de l'éditeur) : « les deux boutons Ajouter un
          prospect et le bouton d'actualisation doivent être sur la
          même ligne, la ligne actuelle, mais ensemble. Et les trois
          autres boutons qui sont au milieu doivent être en dessous
          de ces deux boutons » — la 1re ligne porte « Ajouter un
          prospect » + « Actualiser » ; la 2e ligne, EN DESSOUS,
          porte la sélection, le filtre et la réorganisation. Le
          sous-titre suit ; plus aucun bouton ne descend sous lui. */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Prospects
            <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({tous.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {/* L'AJOUT MANUEL d'un prospect — modale avec le PAYS AVANT
                LA VILLE (même ordre que la fiche client). */}
            <BoutonAction variant="principal" onClick={() => setModaleAjout(true)}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Ajouter un prospect
            </BoutonAction>
            {/* L'ACTUALISATION en ICÔNE SEULE (info-bulle) — même
                hauteur que les autres boutons (gabarit 44 px, demande
                de l'éditeur). VOLET 67 : elle vit SUR LA MÊME LIGNE
                que « Ajouter un prospect », ensemble, comme l'a
                demandé l'éditeur. */}
            <BoutonIcone grand titre="Actualiser" onClick={() => void charger()} disabled={chargement}>
              <RefreshCw className={`h-4 w-4 ${chargement ? "animate-spin" : ""}`} aria-hidden="true" />
            </BoutonIcone>
          </div>
        </div>
        {/* VOLET 67 — LES TROIS BOUTONS DU MILIEU DESCENDENT (demande
            de l'éditeur) : la sélection, le filtre et la
            réorganisation ne partagent PLUS la ligne de « Ajouter un
            prospect » et « Actualiser » — ils vivent EN DESSOUS de
            ces deux boutons, alignés dans le même angle supérieur
            droit. */}
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {/* LA SÉLECTION vit dans le MENU DÉROULANT, comme dans
              l'espace Scraping : les cases n'apparaissent qu'en mode
              sélection. */}
          <MenuIcone
            titre="Sélection des prospects"
            icone={<CheckSquare className="h-5 w-5" aria-hidden="true" />}
            compte={selection.size}
            aligne="gauche"
          >
            {(fermer) => (
              <>
                <LigneMenu
                  icone={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
                  libelle={tousSelectionnes ? "Tout désélectionner" : "Tout sélectionner"}
                  note="tous les prospects de l'espace"
                  onClick={() => {
                    toutSelectionner();
                    fermer();
                  }}
                />
                <LigneMenu
                  icone={<Square className="h-4 w-4" aria-hidden="true" />}
                  libelle="Sélectionner un par un"
                  note="affiche les cases à cocher"
                  onClick={() => {
                    setModeSelection(true);
                    fermer();
                  }}
                />
                {modeSelection ? (
                  <LigneMenu
                    icone={<X className="h-4 w-4" aria-hidden="true" />}
                    libelle="Terminer la sélection"
                    note="masque les cases (la sélection est conservée)"
                    onClick={() => {
                      setModeSelection(false);
                      fermer();
                    }}
                  />
                ) : null}
              </>
            )}
          </MenuIcone>
          {/* LE FILTRE — épinglés, contactés, convertis, AVEC EMAIL,
              AVEC TÉLÉPHONE (demande de l'éditeur). */}
          <MenuIcone
            titre="Filtrer les prospects"
            icone={<ListFilter className="h-5 w-5" aria-hidden="true" />}
            compte={critere === "tous" ? 0 : 1}
          >
            {(fermer) => (
              <>
                {(
                  [
                    { cle: "tous", libelle: "Tous les prospects", compte: tous.length },
                    { cle: "epingles", libelle: "Prospects épinglés", compte: nbEpingles },
                    { cle: "contactes", libelle: "Prospects contactés", compte: nbContactes },
                    { cle: "non-contactes", libelle: "Prospects non contactés", compte: nbNonContactes },
                    { cle: "convertis", libelle: "Prospects convertis", compte: nbConvertis },
                    { cle: "avec-email", libelle: "Avec email", compte: nbAvecEmail },
                    { cle: "avec-telephone", libelle: "Avec téléphone", compte: nbAvecTel },
                  ] as { cle: CritereProspects; libelle: string; compte: number }[]
                ).map((option) => (
                  <LigneMenu
                    key={option.cle}
                    icone={
                      option.cle === critere ? (
                        <CheckCheck className="h-4 w-4 text-[#e4e4e4]" aria-hidden="true" />
                      ) : option.cle === "epingles" ? (
                        <Star className="h-4 w-4" aria-hidden="true" />
                      ) : option.cle === "avec-email" ? (
                        <AtSign className="h-4 w-4" aria-hidden="true" />
                      ) : option.cle === "avec-telephone" ? (
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      ) : option.cle === "contactes" || option.cle === "convertis" ? (
                        <CheckCheck className="h-4 w-4" aria-hidden="true" />
                      ) : option.cle === "non-contactes" ? (
                        <Clock className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Users className="h-4 w-4" aria-hidden="true" />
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
          {/* LE TRI — VOLET 67 : PLUS RÉCENT / PLUS ANCIEN, plus
              jamais d'ordre alphabétique (demande de l'éditeur :
              « je ne veux plus une organisation selon l'ordre
              alphabétique… on veut juste du plus récent d'abord ou
              bien plus ancien d'abord. Ce sont les deux options
              qu'on veut »). */}
          <MenuIcone
            titre="Trier les prospects"
            icone={<ArrowUpDown className="h-5 w-5" aria-hidden="true" />}
            aligne="gauche"
          >
            {(fermer) => (
              <>
                <LigneMenu
                  icone={<ArrowDown className="h-4 w-4" aria-hidden="true" />}
                  libelle="Plus récent d'abord"
                  note="les lots d'import, du dernier au premier"
                  onClick={() => {
                    setOrdre("recent");
                    fermer();
                  }}
                />
                <LigneMenu
                  icone={<ArrowUp className="h-4 w-4" aria-hidden="true" />}
                  libelle="Plus ancien d'abord"
                  note="les lots d'import, du premier au dernier"
                  onClick={() => {
                    setOrdre("ancien");
                    fermer();
                  }}
                />
              </>
            )}
          </MenuIcone>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
          Tous les prospects importés depuis le scraping, par lots d&apos;import — enregistrés en
          toute sécurité, jamais perdus. Cliquez sur le{" "}
          <strong className="text-white">nom d&apos;une entreprise</strong> pour ouvrir son
          rapport complet.
        </p>
      </div>

      {/* La SUPPRESSION n'apparaît SOUS LE SOUS-TITRE qu'une fois
          des prospects sélectionnés. */}
      {selection.size > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <BoutonAction variant="danger" onClick={() => setModaleSelection(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Supprimer la sélection ({selection.size})
          </BoutonAction>
          <BoutonAction
            onClick={() => {
              setSelection(new Set());
              setModeSelection(false);
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Vider la sélection
          </BoutonAction>
        </div>
      ) : null}

      {/* le grand spinner ne s'affiche plus qu'au TOUT
       * PREMIER chargement (aucune donnée en mémoire) ; ensuite,
       * le tableau reste TOUJOURS à l'écran. */}
      {chargement && lots.length === 0 ? (
        <Carte className="flex items-center justify-center gap-3 px-6 py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">Lecture des prospects enregistrés…</p>
        </Carte>
      ) : erreur && lots.length === 0 ? (
        <Carte className="p-8 text-center">
          <p className="text-sm text-[#ffdede]">{erreur}</p>
          <div className="mt-4">
            <BoutonAction onClick={() => void charger()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Réessayer
            </BoutonAction>
          </div>
        </Carte>
      ) : lots.length === 0 ? (
        <Carte className="p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-[#c8c8c8]/50" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#c8c8c8]">
            Aucun prospect pour l&apos;heure — scrapez des entreprises dans l&apos;espace Scraping,
            sélectionnez-les puis importez-les ici.
          </p>
        </Carte>
      ) : (
        <>
          {/* rafraîchissement arrière-plan échoué : le
           * tableau reste affiché, un bandeau non bloquant explique
           * que ce sont les dernières données connues. */}
          {erreur ? (
            <Carte className="mb-4 flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <p className="text-sm text-[#ffdede]">
                {erreur} Les dernières données connues restent affichées.
              </p>
              <BoutonAction onClick={() => void charger()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Réessayer
              </BoutonAction>
            </Carte>
          ) : null}
          {/* Compteur */}
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#c8c8c8]">
            <Pastille ton="neutre">{tous.length} prospects</Pastille>
            {critere !== "tous" ? (
              <Pastille ton="neutre">
                filtre : {LIBELLE_CRITERE[critere]} — {lotsAffiches.reduce((s, l) => s + l.prospects.length, 0)} affiché
                {lotsAffiches.reduce((s, l) => s + l.prospects.length, 0) > 1 ? "s" : ""}
              </Pastille>
            ) : null}
            {modeSelection ? (
              <Pastille ton="neutre">sélection : {selection.size}</Pastille>
            ) : null}
          </div>

          {/* Le tableau des prospects — chaque lot d'import commence
              par sa ligne d'en-tête ; les cases à cocher n'apparaissent
              QU'EN MODE SÉLECTION ; le nom de l'entreprise ouvre son
              rapport.

              VOLET 64 — PLUS JAMAIS DE DÉFILEMENT HORIZONTAL (demande
              de l'éditeur : « en aucun cas, aucun des tableaux du
              back-office ne doit être débordé jusqu'à besoin de
              scroller ») : le tableau ne vit QUE sur grand écran
              (≥ lg) ; en dessous, chaque prospect devient une CARTE
              complète (voir sous le tableau). La carte porte
              overflow-x-clip — le tableau s'arrête sur la largeur
              réelle de la carte, AUCUNE barre de défilement, et le
              menu de statut se cale dedans (hook usePositionMenu).
              Entre lg et xl, les colonnes Dirigeant et Adresse se
              replient (elles reviennent au rapport complet) pour que
              les colonnes restantes respirent sans jamais déborder. */}
          <Carte className="hidden overflow-x-clip lg:block">
            {/* VOLET 84 — L'ENTÊTE DU TABLEAU SUIT LES COINS ARRONDIS
                DE LA CARTE (demande de l'éditeur : « dans le top
                right corner et top left corner, on constate que le
                tableau a des border radius en arrière mais le fond
                du header du tableau ne suit pas ce border radius —
                corrige ça ») : en border-collapse, le fond carré de
                la ligne d'entête peignait PAR-DESSUS les coins
                arrondis de la carte. Le tableau passe en
                border-separate (écart 0 — même rendu) : le fond
                vit sur CHAQUE cellule d'entête et les DEUX
                cellules d'angle suivent le rayon de la carte
                (15 px = le rayon intérieur de la carte arrondie à
                16 px moins sa bordure de 1 px). Les bordures des
                lignes vivent désormais sur les cellules (en
                separate, une bordure posée sur <tr> n'est pas
                peinte) ; la DERNIÈRE ligne d'un lot n'en porte
                pas — la bordure de 3 px de l'entête de lot
                suivant, puis le cadre de la carte en bas de
                table, assurent déjà la séparation, sans jamais
                sortir des coins arrondis. */}
            <table className="w-full border-separate border-spacing-0 text-left">
              <thead>
                <tr className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]">
                  {modeSelection ? (
                    <th
                      className="w-10 rounded-tl-[15px] border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-2 py-3"
                      aria-label="Sélection"
                    />
                  ) : null}
                  <th
                    className={`${modeSelection ? "" : "rounded-tl-[15px] "}border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-3 py-3`}
                  >
                    Entreprise
                  </th>
                  <th className="hidden border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-2.5 py-3 xl:table-cell">Dirigeant</th>
                  <th className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-2.5 py-3">Email</th>
                  <th className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-2.5 py-3">Téléphone</th>
                  <th className="hidden border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-2.5 py-3 xl:table-cell">Adresse</th>
                  <th className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-2.5 py-3">Site web</th>
                  {/* LA COLONNE UNIQUE « STATUT » (volet 55) — le menu
                      déroulant coloré qui remplace les deux colonnes à
                      cocher « Contacté » / « Converti ». */}
                  <th className="rounded-tr-[15px] border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-2.5 py-3">Statut</th>
                </tr>
              </thead>
                {lotsAffiches.map((lot) => (
                  <tbody key={lot.id}>
                    {/* L'en-tête du lot : plus claire et en gras. */}
                    <tr>
                      <td
                        colSpan={modeSelection ? 8 : 7}
                        className="border-t-[3px] border-t-[#e4e4e4] px-4 py-[5px] text-[11px] font-semibold tracking-[0.08em] text-[#e4e4e4]"
                        style={{ background: "rgba(228,228,228,0.07)" }}
                      >
                        IMPORT DU {dateLotFr(lot.importeLe)}
                        {lot.intitule ? ` · ${lot.intitule}` : ""} · {lot.prospects.length} prospect
                        {lot.prospects.length > 1 ? "s" : ""}
                      </td>
                    </tr>
                    {lot.prospects.map((p, iLigne) => {
                      const maps = lienGoogleMaps(p);
                      /* la bordure du bas vit sur les cellules
                       * (border-separate) et disparaît sur la
                       * dernière ligne du lot : l'entête du lot
                       * suivant (3 px) ou le cadre de la carte
                       * (bas de table) suffisent. */
                      const bordBas = iLigne < lot.prospects.length - 1 ? " border-b border-[#e4e4e4]/8" : "";
                      return (
                        <tr key={p.id} className="group align-top hover:bg-[#e4e4e4]/4">
                          {/* Sélection (mode sélection uniquement) */}
                          {modeSelection ? (
                            <td className={`px-2 py-3${bordBas}`}>
                              <input
                                type="checkbox"
                                checked={selection.has(p.id)}
                                onChange={() => basculerSelection(p.id)}
                                aria-label={`Sélectionner ${p.nom}`}
                                className="h-4 w-4 cursor-pointer accent-[#e4e4e4]"
                              />
                            </td>
                          ) : null}
                          {/* Entreprise — L'ÉTOILE puis LE RAPPORT COMPLET */}
                          <td className={`max-w-[190px] px-3 py-3${bordBas}`}>
                            <div className="flex items-start gap-1.5">
                              <button
                                type="button"
                                onClick={() => void basculerEpingle(p)}
                                aria-label={p.epingle ? `Retirer l'étoile de ${p.nom}` : `Épingler ${p.nom}`}
                                title={p.epingle ? "Retirer l'étoile (désépingler)" : "Épingler ce prospect (étoile)"}
                                className={`mt-0.5 shrink-0 cursor-pointer rounded transition-transform hover:scale-110 ${
                                  p.epingle ? "text-[#f5b700]" : "text-[#c8c8c8]/35 hover:text-[#c8c8c8]"
                                }`}
                              >
                                <Star
                                  className="h-4 w-4"
                                  fill={p.epingle ? "currentColor" : "none"}
                                  strokeWidth={1.8}
                                  aria-hidden="true"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => setRapport(versFiche(p))}
                                className="cursor-pointer text-left"
                                title={`Ouvrir le rapport de ${p.nom}`}
                              >
                                <p className="text-sm font-medium leading-snug text-white underline decoration-[#e4e4e4]/30 underline-offset-4 transition-colors hover:decoration-[#e4e4e4]">
                                  {p.nom}
                                </p>
                              </button>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#c8c8c8]/70">{p.niche}</p>
                            {p.note ? (
                              <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#ffe9a3]" title={p.note}>
                                <PenLine className="h-3 w-3" aria-hidden="true" />
                                note perso
                              </p>
                            ) : null}
                          </td>
                          {/* Dirigeant — replié sous xl (volet 64 : la
                              table tient sans défilement) ; la donnée
                              vit aussi dans le rapport complet. */}
                          <td className={`hidden max-w-[120px] px-2.5 py-3 text-xs xl:table-cell${bordBas}`}>
                            {p.dirigeant ? (
                              <span className="leading-snug text-white">{p.dirigeant}</span>
                            ) : (
                              <span className="italic text-[#c8c8c8]/50">Non trouvé</span>
                            )}
                          </td>
                          {/* Email */}
                          <td className={`max-w-[150px] px-2.5 py-3 text-xs${bordBas}`}>
                            {p.email ? (
                              <a
                                href={`mailto:${p.email}`}
                                className="break-words text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                              >
                                {p.email}
                              </a>
                            ) : (
                              <span className="italic text-[#c8c8c8]/50">Non trouvé</span>
                            )}
                          </td>
                          {/* Téléphone */}
                          <td className={`whitespace-nowrap px-3 py-3 text-xs${bordBas}`}>
                            {p.telephone ? (
                              <a
                                href={`tel:${p.telephone.replace(/\s+/g, "")}`}
                                className="text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                              >
                                {p.telephone}
                              </a>
                            ) : (
                              <span className="italic text-[#c8c8c8]/50">Non trouvé</span>
                            )}
                          </td>
                          {/* Adresse — CLIQUABLE : Google Maps localisé
                              (repliée sous xl, volet 64 : la table
                              tient sans défilement). */}
                          <td className={`hidden max-w-[160px] px-2.5 py-3 text-xs leading-snug xl:table-cell${bordBas}`}>
                            {maps ? (
                              <a
                                href={maps}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Ouvrir dans Google Maps"
                                className="inline-flex items-start gap-1 text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                              >
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span className="break-words">{p.adresse ?? p.localisation}</span>
                              </a>
                            ) : (
                              <span className="text-[#c8c8c8]/50">—</span>
                            )}
                          </td>
                          {/* Site web — le diagnostic suit le prospect. */}
                          <td className={`max-w-[180px] px-2.5 py-3 text-xs${bordBas}`}>
                            {p.siteWeb ? (
                              <>
                                <a
                                  href={p.siteWeb}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 break-all text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                                >
                                  {p.siteWeb.replace(/^https?:\/\//, "").replace(/\/$/, "").slice(0, 30)}
                                </a>
                                {p.qualiteSite ? (
                                  <span
                                    className="mt-1 block text-[10px] font-medium"
                                    style={{
                                      color:
                                        p.qualiteSite.verdict === "a-refaire"
                                          ? "#ff8080"
                                          : p.qualiteSite.verdict === "moyen"
                                            ? "#ffe9a3"
                                            : "#86efac",
                                    }}
                                    title={p.qualiteSite.problemes.join(" · ")}
                                  >
                                    {p.qualiteSite.score}/100 — {VERDICTS_LIBELLES[p.qualiteSite.verdict].replace(/^Site /, "")}
                                    {p.qualiteSite.plateforme ? ` · ${p.qualiteSite.plateforme}` : ""}
                                  </span>
                                ) : p.siteMuet ? (
                                  <span className="mt-1 block text-[10px] font-medium text-[#ff8080]">
                                    Site muet — il ne répond pas
                                  </span>
                                ) : null}
                              </>
                            ) : (
                              <span className="text-[#c8c8c8]/50">Sans site web</span>
                            )}
                          </td>
                          {/* Statut — LE MENU DÉROULANT COLORÉ (volet
                              55) : la colonne unique qui remplace les
                              deux coches. « Signé » transfère le
                              prospect vers l'espace Clients 2 secondes
                              plus tard. */}
                          <td className={`whitespace-nowrap px-2.5 py-3${bordBas}`}>
                            <MenuStatutProspect
                              prospect={p}
                              onChoisir={(statut) => void choisirStatut(p, statut)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              ))}
            </table>
          </Carte>

          {/* ---------- CARTES MOBILE / TABLETTE (< lg) — volet 64 ----------
              Chaque prospect devient une CARTE complète : étoile, nom
              (rapport), métier, contacts cliquables, menu de statut —
              AUCUN défilement horizontal, mêmes fonctionnalités que la
              table. Les lots gardent leur en-tête « IMPORT DU … ». */}
          <div className="space-y-6 lg:hidden">
            {lotsAffiches.map((lot) => (
              <div key={lot.id}>
                <p className="mb-2.5 rounded-lg border-l-[3px] border-[#e4e4e4] bg-[#e4e4e4]/7 px-3 py-1.5 text-[11px] font-semibold tracking-[0.08em] text-[#e4e4e4]">
                  IMPORT DU {dateLotFr(lot.importeLe)}
                  {lot.intitule ? ` · ${lot.intitule}` : ""} · {lot.prospects.length} prospect
                  {lot.prospects.length > 1 ? "s" : ""}
                </p>
                <div className="space-y-3">
                  {lot.prospects.map((p) => {
                    const maps = lienGoogleMaps(p);
                    return (
                      <Carte key={p.id} data-prospect-carte={p.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-1.5">
                              {modeSelection ? (
                                <input
                                  type="checkbox"
                                  checked={selection.has(p.id)}
                                  onChange={() => basculerSelection(p.id)}
                                  aria-label={`Sélectionner ${p.nom}`}
                                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#e4e4e4]"
                                />
                              ) : null}
                              <button
                                type="button"
                                onClick={() => void basculerEpingle(p)}
                                aria-label={p.epingle ? `Retirer l'étoile de ${p.nom}` : `Épingler ${p.nom}`}
                                title={p.epingle ? "Retirer l'étoile (désépingler)" : "Épingler ce prospect (étoile)"}
                                className={`mt-0.5 shrink-0 cursor-pointer rounded transition-transform hover:scale-110 ${
                                  p.epingle ? "text-[#f5b700]" : "text-[#c8c8c8]/35 hover:text-[#c8c8c8]"
                                }`}
                              >
                                <Star
                                  className="h-4 w-4"
                                  fill={p.epingle ? "currentColor" : "none"}
                                  strokeWidth={1.8}
                                  aria-hidden="true"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => setRapport(versFiche(p))}
                                className="cursor-pointer text-left"
                                title={`Ouvrir le rapport de ${p.nom}`}
                              >
                                <p className="text-sm font-medium leading-snug text-white underline decoration-[#e4e4e4]/30 underline-offset-4 transition-colors hover:decoration-[#e4e4e4]">
                                  {p.nom}
                                </p>
                              </button>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#c8c8c8]/70">{p.niche}</p>
                            {p.note ? (
                              <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#ffe9a3]" title={p.note}>
                                <PenLine className="h-3 w-3" aria-hidden="true" />
                                note perso
                              </p>
                            ) : null}
                          </div>
                          <div className="shrink-0">
                            <MenuStatutProspect prospect={p} onChoisir={(statut) => void choisirStatut(p, statut)} />
                          </div>
                        </div>
                        {/* Les contacts de la carte — les mêmes liens
                            cliquables que la table. */}
                        <div className="mt-3 space-y-1.5 border-t border-[#e4e4e4]/10 pt-3 text-xs">
                          {p.dirigeant ? <p className="text-white">{p.dirigeant}</p> : null}
                          {p.telephone ? (
                            <a
                              href={`tel:${p.telephone.replace(/\s+/g, "")}`}
                              className="block text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                            >
                              {p.telephone}
                            </a>
                          ) : null}
                          {p.email ? (
                            <a
                              href={`mailto:${p.email}`}
                              className="block break-words text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                            >
                              {p.email}
                            </a>
                          ) : null}
                          {maps ? (
                            <a
                              href={maps}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Ouvrir dans Google Maps"
                              className="flex items-start gap-1 text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                            >
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="break-words">{p.adresse ?? p.localisation}</span>
                            </a>
                          ) : null}
                          {p.siteWeb ? (
                            <div>
                              <a
                                href={p.siteWeb}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 break-all text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                              >
                                {p.siteWeb.replace(/^https?:\/\//, "").replace(/\/$/, "").slice(0, 34)}
                              </a>
                              {p.qualiteSite ? (
                                <span
                                  className="mt-0.5 block text-[10px] font-medium"
                                  style={{
                                    color:
                                      p.qualiteSite.verdict === "a-refaire"
                                        ? "#ff8080"
                                        : p.qualiteSite.verdict === "moyen"
                                          ? "#ffe9a3"
                                          : "#86efac",
                                  }}
                                  title={p.qualiteSite.problemes.join(" · ")}
                                >
                                  {p.qualiteSite.score}/100 — {VERDICTS_LIBELLES[p.qualiteSite.verdict].replace(/^Site /, "")}
                                  {p.qualiteSite.plateforme ? ` · ${p.qualiteSite.plateforme}` : ""}
                                </span>
                              ) : p.siteMuet ? (
                                <span className="mt-0.5 block text-[10px] font-medium text-[#ff8080]">
                                  Site muet — il ne répond pas
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </Carte>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* LE RAPPORT DE L'ENTREPRISE — clic sur le nom : données
          complètes + analyse du site + vues bureau/mobile à l'échelle
          réelle + responsivité en direct + NOTE PERSONNELLE (enregistrée
          avec le prospect) + ÉPINGLAGE dans l'entête + « Marquer comme
          signé » (transfert client) + suppression avec confirmation
          TOUJOURS VISIBLE. */}
      <ModaleRapportEntreprise
        key={rapport?.id ?? rapport?.nom ?? "fermee"}
        entreprise={rapport}
        onClose={() => setRapport(null)}
        sessionExpiree={sessionExpiree}
        toast={toast}
        preparationContact={!rapport?.siteWeb}
        surOuvrirAudit={
          rapport?.siteWeb
            ? (e) =>
                onAnalyser({
                  url: e.siteWeb as string,
                  nom: e.nom,
                  dirigeant: e.dirigeant,
                  email: e.email,
                  nicheProspection: e.nicheProspection,
                  niche: e.niche,
                })
            : undefined
        }
        surSigner={rapport?.id ? (fiche) => void confirmerSignature(fiche) : undefined}
        surSupprimer={rapport?.id ? (fiche) => void confirmerSuppression(fiche) : undefined}
        surEpingle={(fiche, valeur) => {
          majProspect(fiche.id ?? "", { epingle: valeur || undefined });
          setRapport((r) => (r ? { ...r, epingle: valeur || undefined } : r));
          if (fiche.id) {
            void fetch("/api/admin/prospects", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "epingle", id: fiche.id, valeur }),
            }).catch(() => undefined);
          }
        }}
        /* LE MODE ÉDITION du rapport : TOUTES les zones (et la note)
         * deviennent modifiables — « Enregistrer » sauvegarde et
         * GARDE LA MODALE OUVERTE (demande de l'éditeur). */
        surEnregistrer={
          rapport?.id
            ? async (fiche, modifications) => {
                try {
                  const res = await fetch("/api/admin/prospects", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "maj", id: fiche.id, prospect: modifications }),
                  });
                  if (res.status === 401) {
                    sessionExpiree();
                    return;
                  }
                  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
                  if (!res.ok || !data?.ok) {
                    toast({ title: "Enregistrement impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
                    return;
                  }
                  /* la ligne du tableau et le rapport suivent À
                   * L'INSTANT — la modale reste ouverte, ses zones
                   * affichent les nouvelles valeurs. */
                  majProspect(fiche.id!, modifications as Partial<ProspectEnregistre>);
                  setRapport((r) => (r ? { ...r, ...modifications } : r));
                  toast({
                    title: "Modifications enregistrées",
                    description: "Le rapport reste ouvert — les zones modifiées sont à jour.",
                  });
                } catch {
                  toast({ title: "Enregistrement indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
                }
              }
            : undefined
        }
      />

      {/* ---------- MODALE : AJOUTER UN PROSPECT À LA MAIN ---------- */}
      <ModaleContenu
        ouvert={modaleAjout}
        titre="Ajouter un prospect"
        sousTitre="Une entreprise rencontrée hors scraping — elle rejoint le lot « Ajout manuel », horodatée."
        onClose={() => setModaleAjout(false)}
        large="max-w-2xl"
        pied={
          <>
            <BoutonAction onClick={() => setModaleAjout(false)} disabled={ajoutEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void ajouterProspect()} disabled={ajoutEnCours}>
              {ajoutEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              Ajouter le prospect
            </BoutonAction>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Entreprise *" indicatif="obligatoire">
            <input className={styleInput} value={f.nom} onChange={(e) => setF((a) => ({ ...a, nom: e.target.value }))} placeholder="Le Gourmet Paris" />
          </Champ>
          <Champ label="Domaine d'activité">
            <input className={styleInput} value={f.niche} onChange={(e) => setF((a) => ({ ...a, niche: e.target.value }))} placeholder="Restaurant gastronomique" />
          </Champ>
          <Champ label="Dirigeant / propriétaire">
            <input className={styleInput} value={f.dirigeant} onChange={(e) => setF((a) => ({ ...a, dirigeant: e.target.value }))} placeholder="Marie Dupont" />
          </Champ>
          <Champ label="Email">
            <input className={styleInput} type="email" value={f.email} onChange={(e) => setF((a) => ({ ...a, email: e.target.value }))} placeholder="marie@legourmet.fr" />
          </Champ>
          <Champ label="Téléphone">
            <input className={styleInput} value={f.telephone} onChange={(e) => setF((a) => ({ ...a, telephone: e.target.value }))} placeholder="+33 6 12 34 56 78" />
          </Champ>
          <Champ label="Adresse">
            <input className={styleInput} value={f.adresse} onChange={(e) => setF((a) => ({ ...a, adresse: e.target.value }))} placeholder="12 rue de la Paix" />
          </Champ>
          {/* LE PAYS AVANT LA VILLE (même ordre que la fiche client) —
              dropdowns avec drapeau et recherche. */}
          <Champ label="Pays" indicatif="drapeau et indicatif affichés" blocLibre>
            <ComboPaysClient valeur={f.pays} onChange={(p) => setF((a) => ({ ...a, pays: p }))} />
          </Champ>
          <Champ label="Ville" indicatif={f.pays ? `villes de ${f.pays}` : "s'active après le pays"} blocLibre>
            <ComboVillesClient pays={f.pays} valeur={f.ville} onChange={(v) => setF((a) => ({ ...a, ville: v }))} />
          </Champ>
          <Champ label="Site web" className="sm:col-span-2">
            <input className={styleInput} value={f.siteWeb} onChange={(e) => setF((a) => ({ ...a, siteWeb: e.target.value }))} placeholder="https://…" />
          </Champ>
          <Champ label="Ma note sur ce prospect" className="sm:col-span-2" blocLibre>
            <textarea
              className={`${styleInput} min-h-[80px]`}
              value={f.note}
              onChange={(e) => setF((a) => ({ ...a, note: e.target.value }))}
              placeholder="Défauts constatés en visitant le site, contexte, suivi…"
            />
          </Champ>
        </div>
      </ModaleContenu>

      {/* MODALE DE CONFIRMATION — SUPPRESSION DE LA SÉLECTION. */}
      <ModaleConfirmation
        ouvert={modaleSelection}
        titre="Supprimer les prospects sélectionnés ?"
        message={
          <p className="leading-relaxed">
            <strong className="text-white">
              {selection.size} prospect{selection.size > 1 ? "s" : ""}
            </strong>{" "}
            {selection.size > 1 ? "vont être supprimés" : "va être supprimé"} définitivement de
            l&apos;espace Prospects et du classeur enregistré. Cette action est définitive.
          </p>
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={suppressionEnCours}
        onAnnuler={() => setModaleSelection(false)}
        onConfirmer={() => void supprimerSelection()}
      />

      {/* VOLET 58 — LA MODALE DE CONFIRMATION DU TRANSFERT (demande de
          l'éditeur : « lorsqu'on mentionne signé, après les deux
          secondes, ça doit ouvrir un modal de confirmation si on veut
          vraiment transférer ce prospect dans l'espace clients. Et on
          va confirmer avant que ça ne soit transféré ») : ANNULER
          garde le prospect ici (statut « Signé » conservé), CONFIRMER
          le transfère vers l'espace Clients — et un toast permet
          d'annuler le transfert dans la foulée. */}
      <ModaleConfirmation
        ouvert={transfertEnAttente !== null}
        titre="Transférer ce prospect vers l'espace Clients ?"
        message={
          transfertEnAttente ? (
            <p className="leading-relaxed">
              <strong className="text-white">{transfertEnAttente.nom}</strong> a été marqué{" "}
              « Signé ». Confirmez le transfert : il quittera l&apos;espace Prospects pour rejoindre
              l&apos;espace Clients — vous pourrez encore annuler le transfert depuis la
              notification qui s&apos;affichera.
            </p>
          ) : null
        }
        libelleAnnuler="Garder ici"
        libelleConfirmer="Transférer vers Clients"
        ton="jaune"
        enCours={transfertEnCours}
        onAnnuler={() => setTransfertEnAttente(null)}
        onConfirmer={() => transfertEnAttente && void transfererVersClients(transfertEnAttente)}
      />

      {/* Le bouton éphémère « ouvrir l'espace Clients » après une
          signature : petit rappel discret (le toast l'annonce déjà). */}
    </div>
  );
}
