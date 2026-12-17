"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Briefcase,
  ChevronDown,
  Check,
  Building2,
  FileText,
  Globe,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Plus,
  RefreshCw,
  Sparkles,
  SquarePen,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  AnneauProgression,
  BoutonAction,
  BoutonIcone,
  Carte,
  Champ,
  MenuStatut,
  ModaleConfirmation,
  ModaleContenu,
  Pastille,
  styleInput,
  usePanneauFlottant,
  usePositionMenu,
} from "./elements";
import { MockupsLive } from "./MockupsLive";
import { ApercuDocument } from "./ApercuDocument";
import type { ClientEnregistre, StatutClient } from "@/lib/prospects/types";
import { STATUTS_CLIENT, statutClientLibelle } from "@/lib/prospects/types";
import type { ToutDocument } from "@/lib/documents/github";
import { totalDocument } from "@/lib/documents/format";
import { PAYS_MONDE } from "@/lib/scraping/pays";
import { indicatif } from "@/lib/scraping/drapeaux";

/**
 * ESPACE « CLIENTS » DU BACK-OFFICE.
 *
 * Les prospects SIGNÉS (modale de signature → choix du devis)
 * deviennent CLIENTS : ils quittent l'espace Prospects et vivent
 * ici, suivis jusqu'au travail livré. Des clients peuvent aussi
 * être AJOUTÉS À LA MAIN (nom, entreprise, ville, téléphone,
 * email, activité, où ils ont été trouvés…).
 *
 * Chaque client est CLIQUABLE : sa fiche réunit ses coordonnées,
 * ses DOCUMENTS COMMERCIAUX liés (proposition, devis, factures)
 * et le TRAVAIL LIVRÉ — l'URL du site réalisé est scrapée comme
 * dans le portfolio (captures ordinateur + mobile, titre et
 * description lus sur le site), avec DEUX BOUTONS :
 * « Sauvegarder » (l'espace Clients uniquement) et
 * « Sauvegarder et publier dans le portfolio » (le projet paraît
 * AUSSI sur le site public).
 *
 * Les clients vivent dans clients/clients.json du dépôt GitHub
 * privé de stockage — jamais perdus. AFFICHAGE INSTANTANÉ :
 * même pattern « stale-while-revalidate » que l'espace Prospects.
 */

type TypeToast = (t: { title: string; description?: string; variant?: "default" | "destructive" }) => void;

/** mémoire des derniers clients lus (partagée entre les montages). */
let cacheClients: ClientEnregistre[] | null = null;

/** Les sources possibles d'un client ajouté à la main (l'éditeur
 * : « Google » en premier — plus d'options « scraping », les
 * prospects scrapés signés arrivent d'eux-mêmes ici). */
const SOURCES_CLIENT = [
  "Google",
  "LinkedIn",
  "Facebook",
  "Instagram",
  "Rencontre (vie active)",
  "Recommandation",
  "Autre",
] as const;

/** Le formulaire d'ajout manuel (ET d'édition — volet 58 : la
 * fiche client porte un bouton « Éditer »). */
type FormulaireClient = {
  nom: string;
  entreprise: string;
  adresse: string;
  ville: string;
  pays: string;
  telephone: string;
  email: string;
  activite: string;
  source: string;
  siteWeb: string;
  nouveauSiteWeb: string;
  devisNumero: string;
  notes: string;
};

const FORMULAIRE_VIDE: FormulaireClient = {
  nom: "",
  entreprise: "",
  adresse: "",
  ville: "",
  pays: "France",
  telephone: "",
  email: "",
  activite: "",
  source: SOURCES_CLIENT[0],
  siteWeb: "",
  nouveauSiteWeb: "",
  devisNumero: "",
  notes: "",
};

/** LES TYPES DE LA COLONNE « DOC » (volet 58 : la colonne
 * « Devis » devient « Doc » — un menu déroulant qui ouvre le
 * document en APERÇU, ou propose de le LIER s'il ne l'est pas
 * encore : document commercial, devis, facture). */
type TypeDocLiant = "proposition" | "devis" | "facture";

const TYPES_DOC: { cle: TypeDocLiant; libelle: string }[] = [
  { cle: "proposition", libelle: "Document commercial" },
  { cle: "devis", libelle: "Devis" },
  { cle: "facture", libelle: "Facture" },
];

/** Le travail livré en cours d'édition. */
type FormulaireTravail = {
  url: string;
  titre: string;
  description: string;
  desktop: { data: string; mime: string } | null;
  mobile: { data: string; mime: string } | null;
};

export function EspaceClients({
  toast,
  sessionExpiree,
  documents,
  onClientsChangent,
}: {
  toast: TypeToast;
  sessionExpiree: () => void;
  /** Les documents du back-office — pour lier un devis et montrer
   * les documents commerciaux du client. */
  documents: ToutDocument[];
  /** Le compteur du panneau vertical se met à jour à l'instant. */
  onClientsChangent?: (total: number) => void;
}) {
  const [clients, setClients] = useState<ClientEnregistre[]>(() => cacheClients ?? []);
  const [chargement, setChargement] = useState(() => cacheClients === null);
  const [erreur, setErreur] = useState<string | null>(null);

  /* AJOUT MANUEL. */
  const [modaleAjout, setModaleAjout] = useState(false);
  const [f, setF] = useState<FormulaireClient>(FORMULAIRE_VIDE);
  const [ajoutEnCours, setAjoutEnCours] = useState(false);

  /* FICHE CLIENT (clic sur un client) + SUPPRESSION. */
  const [fiche, setFiche] = useState<ClientEnregistre | null>(null);
  const [suppression, setSuppression] = useState<ClientEnregistre | null>(null);
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);

  /* L'ÉDITION DU CLIENT (volet 58 : « dans ce modal, il doit y
   * avoir un bouton éditer pour qu'on puisse pouvoir éditer »). */
  const [edition, setEdition] = useState<ClientEnregistre | null>(null);
  const [edit, setEdit] = useState<FormulaireClient>(FORMULAIRE_VIDE);
  const [editionEnCours, setEditionEnCours] = useState(false);

  /* LA COLONNE « DOC » (volet 58) : l'APERÇU du document ouvert,
   * et la LIAISON demandée (le document n'est pas encore lié — on
   * choisit lequel lier parmi les documents disponibles). */
  const [apercuDoc, setApercuDoc] = useState<ToutDocument | null>(null);
  const [liaisonDoc, setLiaisonDoc] = useState<{ client: ClientEnregistre; type: TypeDocLiant } | null>(null);

  /* TRAVAIL LIVRÉ : saisie de l'URL, scraping, double bouton. */
  const [travail, setTravail] = useState<FormulaireTravail | null>(null);
  const [scrapeEnCours, setScrapeEnCours] = useState(false);
  const [progression, setProgression] = useState(0);
  const [sauvegardeTravail, setSauvegardeTravail] = useState<"espace" | "portfolio" | null>(null);

  const charger = useCallback(
    async (silencieux = false): Promise<ClientEnregistre[]> => {
      if (!silencieux) setChargement(true);
      setErreur(null);
      try {
        const res = await fetch("/api/admin/clients", { cache: "no-store" });
        if (res.status === 401) {
          sessionExpiree();
          return [];
        }
        const data = (await res.json().catch(() => null)) as { ok?: boolean; clients?: ClientEnregistre[]; error?: string } | null;
        if (!res.ok || !data?.ok) {
          setErreur(data?.error ?? "Lecture impossible.");
          return [];
        }
        const liste = data.clients ?? [];
        setClients(liste);
        cacheClients = liste;
        onClientsChangent?.(liste.length);
        return liste;
      } catch {
        setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
        return [];
      } finally {
        if (!silencieux) setChargement(false);
      }
    },
    [sessionExpiree, onClientsChangent],
  );

  useEffect(() => {
    void charger();
  }, [charger]);

  const maj = <K extends keyof FormulaireClient>(cle: K, valeur: FormulaireClient[K]) =>
    setF((ancien) => ({ ...ancien, [cle]: valeur }));

  /** Les numéros de devis existants (rattachement). */
  const numerosDevis = useMemo(
    () =>
      documents
        .filter((d) => (d as { docType?: string }).docType === "devis")
        .map((d) => ({ numero: d.numero, client: (d as { client?: { nom?: string } }).client?.nom ?? "" })),
    [documents],
  );

  /** L'ADRESSE CLIQUABLE (volet 58) : Google Maps localise le
   * client — l'adresse géographique (à défaut la ville, le pays). */
  function lienMapsClient(c: ClientEnregistre): string | undefined {
    const ou = [c.adresse, c.ville, c.pays].filter(Boolean).join(" ").trim();
    if (!ou) return undefined;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.entreprise ?? c.nom} ${ou}`.trim())}`;
  }

  /** Le document LIÉ d'un type (colonne « Doc », volet 58) : le
   * document rattaché explicitement (docsLies), à défaut le devis
   * lié PAR NUMÉRO (l'ancien champ). */
  function docLie(c: ClientEnregistre, type: TypeDocLiant): ToutDocument | undefined {
    const id = c.docsLies?.[type];
    if (id) {
      const d = documents.find((x) => x.id === id);
      if (d) return d;
    }
    if (type === "devis" && c.devisNumero) {
      const d = documents.find(
        (x) => (x as { docType?: string }).docType === "devis" && x.numero === c.devisNumero,
      );
      if (d) return d;
    }
    return undefined;
  }

  /** OUVRE LE DOCUMENT D'UN TYPE (colonne « Doc ») : déjà lié →
   * l'APERÇU s'ouvre ; pas encore lié → la MODALE DE LIAISON
   * propose les documents disponibles du type (demande de
   * l'éditeur : « si le document n'est pas encore lié, ça va
   * demander de lier et on va sélectionner le document… et quand
   * on sélectionne, ça va ouvrir le document en aperçu »). */
  function ouvrirDoc(c: ClientEnregistre, type: TypeDocLiant) {
    const existant = docLie(c, type);
    if (existant) {
      setApercuDoc(existant);
      return;
    }
    const candidats = documents.filter((d) => (d as { docType?: string }).docType === type);
    if (candidats.length === 0) {
      const libelle = TYPES_DOC.find((t) => t.cle === type)?.libelle ?? "document";
      toast({
        title: `Aucun ${libelle.toLowerCase()} disponible`,
        description: "Créez-le d'abord depuis l'espace Documents — puis revenez le lier ici.",
      });
      return;
    }
    setLiaisonDoc({ client: c, type });
  }

  /** LA LIAISON CHOISIE : le document se rattache au client, puis
   * l'APERÇU s'ouvre aussitôt. */
  async function lierDoc(client: ClientEnregistre, type: TypeDocLiant, doc: ToutDocument) {
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "maj", id: client.id, client: { docsLies: { [type]: doc.id } } }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Liaison impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      setClients((anciens) =>
        anciens.map((x) => (x.id === client.id ? { ...x, docsLies: { ...x.docsLies, [type]: doc.id } } : x)),
      );
      setFiche((f) => (f && f.id === client.id ? { ...f, docsLies: { ...f.docsLies, [type]: doc.id } } : f));
      setLiaisonDoc(null);
      setApercuDoc(doc);
    } catch {
      toast({ title: "Liaison indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    }
  }

  /** OUVRE L'ÉDITION (bouton « Éditer » de la fiche, volet 58). */
  function ouvrirEdition(c: ClientEnregistre) {
    setEdit({
      nom: c.nom ?? "",
      entreprise: c.entreprise ?? "",
      adresse: c.adresse ?? "",
      ville: c.ville ?? "",
      pays: c.pays ?? "France",
      telephone: c.telephone ?? "",
      email: c.email ?? "",
      activite: c.activite ?? "",
      source: c.source ?? SOURCES_CLIENT[0],
      siteWeb: c.siteWeb ?? "",
      nouveauSiteWeb: c.nouveauSiteWeb ?? "",
      devisNumero: c.devisNumero ?? "",
      notes: c.notes ?? "",
    });
    setEdition(c);
  }

  /** L'ÉDITION CONFIRMÉE : toutes les coordonnées du client se
   * mettent à jour (même formulaire que l'ajout manuel). */
  async function enregistrerEdition() {
    if (!edition || editionEnCours) return;
    if (!edit.nom.trim()) {
      toast({ title: "Le nom du client est indispensable", variant: "destructive" });
      return;
    }
    setEditionEnCours(true);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "maj", id: edition.id, client: { ...edit } }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Édition impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      toast({ title: "Client mis à jour", description: "Ses coordonnées sont enregistrées." });
      const cible = edition;
      setEdition(null);
      const liste = await charger(true);
      setFiche(liste.find((x) => x.id === cible.id) ?? null);
    } catch {
      toast({ title: "Édition indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setEditionEnCours(false);
    }
  }

  /** Les documents commerciaux d'un client (rapprochement par nom). */
  function docsDuClient(c: ClientEnregistre) {
    const cles = [c.entreprise, c.nom]
      .filter(Boolean)
      .map((x) => x!.toLowerCase().slice(0, 14));
    return documents.filter((d) => {
      const nomClient = ((d as { client?: { nom?: string } }).client?.nom ?? "").toLowerCase();
      return nomClient && cles.some((cle) => nomClient.includes(cle) || cle.includes(nomClient.slice(0, 14)));
    });
  }

  /** AJOUT D'UN CLIENT À LA MAIN. */
  async function ajouterClient() {
    if (ajoutEnCours) return;
    if (!f.nom.trim()) {
      toast({ title: "Le nom du client est indispensable", variant: "destructive" });
      return;
    }
    setAjoutEnCours(true);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "creer", client: f }),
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
      toast({ title: "Client ajouté", description: `${f.nom} rejoint l'espace Clients.` });
      setModaleAjout(false);
      setF(FORMULAIRE_VIDE);
      await charger(true);
    } catch {
      toast({ title: "Enregistrement indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setAjoutEnCours(false);
    }
  }

  /** SUPPRESSION d'un client (après confirmation). */
  async function supprimerClient() {
    if (!suppression || suppressionEnCours) return;
    setSuppressionEnCours(true);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "supprimer", id: suppression.id }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Suppression impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      toast({ title: "Client supprimé", description: `${suppression.entreprise ?? suppression.nom} a quitté l'espace Clients.` });
      setSuppression(null);
      setFiche(null);
      await charger(true);
    } catch {
      toast({ title: "Suppression indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setSuppressionEnCours(false);
    }
  }

  /** CHANGE LE STATUT DU CHANTIER (sélecteur du tableau). */
  async function changerStatut(c: ClientEnregistre, statut: StatutClient) {
    setClients((anciens) => anciens.map((x) => (x.id === c.id ? { ...x, statut } : x)));
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "maj", id: c.id, client: { statut } }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !data?.ok) throw new Error();
    } catch {
      setClients((anciens) => anciens.map((x) => (x.id === c.id ? { ...x, statut: c.statut } : x)));
      toast({ title: "Mise à jour impossible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    }
  }

  /** OUVRE LE TRAVAIL LIVRÉ d'un client (pré-rempli si déjà saisi). */
  function ouvrirTravail(c: ClientEnregistre) {
    setTravail({
      url: c.travail?.url ?? "",
      titre: c.travail?.titre ?? "",
      description: c.travail?.description ?? "",
      desktop: c.travail?.desktop ?? null,
      mobile: c.travail?.mobile ?? null,
    });
    setFiche(c);
  }

  /** SCRAPER LE SITE DU TRAVAIL — même flow que le portfolio :
   * titre + description lus sur le site, captures ordinateur et
   * mobile. */
  async function scraperTravail() {
    if (!travail || !travail.url.trim()) {
      toast({ title: "URL requise", description: "Renseignez d'abord l'URL du site livré.", variant: "destructive" });
      return;
    }
    setScrapeEnCours(true);
    setProgression(0);
    const minuteur = window.setInterval(() => {
      setProgression((p) => (p < 95 ? p + Math.max(0.8, (95 - p) / 16) : 95));
    }, 120);
    try {
      const res = await fetch("/api/admin/projects/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: travail.url.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.error ?? "Scraping impossible.");
      setProgression(100);
      await new Promise((r) => setTimeout(r, 350));
      setTravail((t) =>
        t
          ? {
              ...t,
              titre: (data.titre as string) || t.titre,
              description: (data.description as string) || t.description,
              desktop: (data.desktop as { data: string; mime: string }) ?? t.desktop,
              mobile: (data.mobile as { data: string; mime: string }) ?? t.mobile,
            }
          : t,
      );
      toast({ title: "Site scrapé", description: "Titre, description et captures sont pré-remplis." });
    } catch (e) {
      setProgression(100);
      toast({
        title: "Scraping impossible",
        description: e instanceof Error ? e.message : "Vérifiez l'URL du site.",
        variant: "destructive",
      });
    } finally {
      window.clearInterval(minuteur);
      setScrapeEnCours(false);
    }
  }

  /** SAUVEGARDE DU TRAVAIL — dans l'espace Clients uniquement, ou
   * EN PUBLIANT AUSSI le projet dans le portfolio du site public. */
  async function sauvegarderTravail(publier: boolean) {
    if (!fiche || !travail || sauvegardeTravail) return;
    if (!travail.url.trim()) {
      toast({ title: "URL requise", description: "Renseignez l'URL du site livré.", variant: "destructive" });
      return;
    }
    if (publier && !travail.desktop) {
      toast({ title: "Publication impossible", description: "Scrapez d'abord le site : la capture ordinateur est requise.", variant: "destructive" });
      return;
    }
    setSauvegardeTravail(publier ? "portfolio" : "espace");
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "travail",
          id: fiche.id,
          publierPortfolio: publier,
          travail: {
            url: travail.url.trim(),
            titre: travail.titre.trim(),
            description: travail.description.trim(),
            desktop: travail.desktop,
            mobile: travail.mobile,
          },
        }),
      });
      if (res.status === 401) {
        sessionExpiree();
        return;
      }
      const data = (await res.json().catch(() => null)) as { ok?: boolean; publie?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        toast({ title: "Enregistrement impossible", description: data?.error ?? "Réessayez dans un instant.", variant: "destructive" });
        return;
      }
      toast({
        title: publier ? "Travail enregistré et publié" : "Travail enregistré",
        description: publier
          ? "Le projet paraît dans le portfolio du site public."
          : "Le travail livré suit ce client dans l'espace Clients.",
      });
      setTravail(null);
      /* la fiche est rouverte sur le client à jour */
      const liste = await charger(true);
      setFiche(liste.find((x) => x.id === fiche.id) ?? null);
    } catch {
      toast({ title: "Enregistrement indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setSauvegardeTravail(null);
    }
  }

  return (
    <div>
      {/* L'EN-TÊTE — même gabarit que l'espace Prospects (demande de
          l'éditeur) : le titre et les boutons sur la MÊME ligne
          horizontale (boutons dans l'angle supérieur droit), le
          sous-titre en dessous ; l'actualisation a la MÊME HAUTEUR
          que les autres boutons (gabarit 44 px). */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Clients
            <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({clients.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <BoutonAction variant="principal" onClick={() => setModaleAjout(true)}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Ajouter un client
            </BoutonAction>
            {/* L'ACTUALISATION en ICÔNE SEULE (info-bulle) — même
                hauteur que les autres boutons (gabarit 44 px). */}
            <BoutonIcone grand titre="Actualiser" onClick={() => void charger()} disabled={chargement}>
              <RefreshCw className={`h-4 w-4 ${chargement ? "animate-spin" : ""}`} aria-hidden="true" />
            </BoutonIcone>
          </div>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
          Les prospects signés devenus clients, suivis jusqu&apos;au travail livré — et les clients
          ajoutés à la main. Cliquez sur un client pour sa fiche complète (documents, travail livré,
          publication portfolio).
        </p>
      </div>

      {chargement && clients.length === 0 ? (
        <Carte className="flex items-center justify-center gap-3 px-6 py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[#e4e4e4]" aria-hidden="true" />
          <p className="text-sm text-[#c8c8c8]">Lecture des clients enregistrés…</p>
        </Carte>
      ) : erreur && clients.length === 0 ? (
        <Carte className="p-8 text-center">
          <p className="text-sm text-[#ffdede]">{erreur}</p>
          <div className="mt-4">
            <BoutonAction onClick={() => void charger()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Réessayer
            </BoutonAction>
          </div>
        </Carte>
      ) : clients.length === 0 ? (
        <Carte className="p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-[#c8c8c8]/50" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#c8c8c8]">
            Aucun client pour l&apos;heure — cochez « Signé » un prospect de l&apos;espace Prospects
            (après choix de son devis) ou ajoutez un client à la main.
          </p>
        </Carte>
      ) : (
        <>
        {/* VOLET 64 — PLUS JAMAIS DE DÉFILEMENT HORIZONTAL (demande
            de l'éditeur : « en aucun cas, aucun des tableaux du
            back-office ne doit être débordé jusqu'à besoin de
            scroller ») : le tableau ne vit QUE sur grand écran (≥ lg)
            — en dessous, chaque client devient une CARTE complète
            (voir sous le tableau) ; la carte porte overflow-x-clip,
            la table s'arrête sur sa largeur réelle, et les colonnes
            Adresse et Activité se replient sous xl (la donnée vit
            aussi dans la fiche complète). */}
        <Carte className="hidden overflow-x-clip lg:block">
            {/* VOLET 84 — L'ENTÊTE SUIT LES COINS ARRONDIS DE LA CARTE
                (comme le tableau des prospects) : en border-collapse,
                le fond carré de la ligne d'entête peignait PAR-DESSUS
                les coins arrondis de la carte. border-separate
                (écart 0, même rendu) : le fond vit sur CHAQUE
                cellule d'entête, les DEUX cellules d'angle suivent le
                rayon INTÉRIEUR de la carte (15 px) ; les bordures des
                lignes vivent sur les cellules (la dernière n'en
                porte pas — le cadre de la carte ferme la table). */}
            <table className="w-full border-separate border-spacing-0 text-left">
              <thead>
                <tr className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]">
                  <th className="rounded-tl-[15px] border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-4 py-3">Client</th>
                  {/* L'ADRESSE CLIQUABLE (volet 58 : « au niveau de la
                      colonne ville, ça doit être la colonne adresse —
                      l'adresse client sera l'adresse géographique et
                      ce sera cliquable… Google Maps pour localiser le
                      client ») — repliée sous xl (volet 64). */}
                  <th className="hidden border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-3 py-3 xl:table-cell">Adresse</th>
                  <th className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-3 py-3">Téléphone</th>
                  <th className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-3 py-3">Email</th>
                  <th className="hidden border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-3 py-3 xl:table-cell">Activité</th>
                  {/* LA COLONNE « DOC » (volet 58) : le menu déroulant
                      qui ouvre le document lié en aperçu — ou propose
                      de le lier (document commercial, devis,
                      facture). */}
                  <th className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-3 py-3">Doc</th>
                  <th className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-3 py-3 text-right">Actions</th>
                  {/* LE STATUT EN DERNIÈRE COLONNE (volet 58),
                      renommé simplement « Statut ». */}
                  <th className="rounded-tr-[15px] border-b border-[#e4e4e4]/15 bg-[#1c1c1c] px-3 py-3">Statut</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c, iClient) => {
                  /* la bordure du bas vit sur les cellules
                   * (border-separate) ; la dernière ligne
                   * s'appuie sur le cadre de la carte. */
                  const bordBas = iClient < clients.length - 1 ? " border-b border-[#e4e4e4]/8" : "";
                  const maps = lienMapsClient(c);
                  return (
                    <tr key={c.id} className="group align-top hover:bg-[#e4e4e4]/4">
                      {/* Client — cliquable : la fiche complète */}
                      <td className={`max-w-[220px] px-4 py-3${bordBas}`}>
                        <button
                          type="button"
                          onClick={() => setFiche(c)}
                          className="cursor-pointer text-left"
                          title={`Ouvrir la fiche de ${c.entreprise ?? c.nom}`}
                        >
                          <p className="text-sm font-medium leading-snug text-white underline decoration-[#e4e4e4]/30 underline-offset-4 transition-colors hover:decoration-[#e4e4e4]">
                            {c.entreprise ?? c.nom}
                          </p>
                          {c.entreprise ? <p className="mt-0.5 text-[11px] text-[#c8c8c8]/70">{c.nom}</p> : null}
                          {c.origine === "prospect" ? (
                            <span className="mt-1 inline-block text-[10px] font-medium text-[#86efac]">prospect signé</span>
                          ) : (
                            <span className="mt-1 inline-block text-[10px] font-medium text-[#c8c8c8]/60">ajouté à la main</span>
                          )}
                        </button>
                      </td>
                      {/* L'ADRESSE GÉOGRAPHIQUE — CLIQUABLE : Google
                          Maps localise le client (volet 58) ; repliée
                          sous xl (volet 64 : la table tient sans
                          défilement). */}
                      <td className={`hidden max-w-[180px] px-3 py-3 text-xs leading-snug xl:table-cell${bordBas}`}>
                        {maps ? (
                          <a
                            href={maps}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Localiser le client dans Google Maps"
                            className="inline-flex items-start gap-1 text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                          >
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="break-words">{[c.adresse, c.ville].filter(Boolean).join(", ") || "—"}</span>
                          </a>
                        ) : (
                          <span className="italic text-[#c8c8c8]/50">—</span>
                        )}
                      </td>
                      <td className={`whitespace-nowrap px-3 py-3 text-xs${bordBas}`}>
                        {c.telephone ? (
                          <a href={`tel:${c.telephone.replace(/\s+/g, "")}`} className="text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]">
                            {c.telephone}
                          </a>
                        ) : (
                          <span className="text-[#c8c8c8]/50">—</span>
                        )}
                      </td>
                      <td className={`max-w-[180px] px-3 py-3 text-xs${bordBas}`}>
                        {c.email ? (
                          <a href={`mailto:${c.email}`} className="break-words text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]">
                            {c.email}
                          </a>
                        ) : (
                          <span className="text-[#c8c8c8]/50">—</span>
                        )}
                      </td>
                      <td className={`hidden max-w-[170px] px-3 py-3 text-xs leading-snug text-[#c8c8c8] xl:table-cell${bordBas}`}>{c.activite || "—"}</td>
                      {/* LA COLONNE « DOC » — le menu déroulant du
                          document (volet 58) : ouvre le document lié
                          en APERÇU, ou propose de le LIER. */}
                      <td className={`px-3 py-3${bordBas}`}>
                        <MenuDocClient client={c} onChoisir={(type) => ouvrirDoc(c, type)} />
                      </td>
                      <td className={`whitespace-nowrap px-3 py-3 text-right${bordBas}`}>
                        <div className="inline-flex items-center gap-1.5">
                          {c.travail ? (
                            <BoutonIcone titre="Modifier le travail livré" onClick={() => ouvrirTravail(c)}>
                              <Monitor className="h-4 w-4" aria-hidden="true" />
                            </BoutonIcone>
                          ) : null}
                          {/* L'ICÔNE DE LA FICHE (volet 58 : « l'icône
                              n'est pas une icône appropriée qui
                              correspond à sa fonction ») : la CARTE
                              D'IDENTITÉ du client — plus de flèche
                              « lien externe ». */}
                          <BoutonIcone titre="Ouvrir la fiche client" onClick={() => setFiche(c)}>
                            <IdCard className="h-4 w-4" aria-hidden="true" />
                          </BoutonIcone>
                          <BoutonIcone titre="Supprimer ce client" ton="danger" onClick={() => setSuppression(c)}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </BoutonIcone>
                        </div>
                      </td>
                      {/* LE STATUT DU PROJET — EN DERNIÈRE COLONNE
                          (volet 58), organisé comme l'espace
                          Prospects : le menu déroulant COLORÉ (fond
                          du statut, texte lisible). */}
                      <td className={`px-3 py-3${bordBas}`}>
                        <MenuStatut
                          valeur={c.statut}
                          options={STATUTS_CLIENT}
                          onChoisir={(cle) => void changerStatut(c, cle as StatutClient)}
                          ariaLabel={`Statut du projet de ${c.entreprise ?? c.nom}`}
                          largeur="min-w-[112px]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
        </Carte>

        {/* ---------- CARTES MOBILE / TABLETTE (< lg) — volet 64 ----------
            Chaque client devient une CARTE complète : fiche cliquable,
            contacts, menu Doc, actions et menu de statut — AUCUN
            défilement horizontal, mêmes fonctionnalités que la table. */}
        <div className="space-y-3 lg:hidden">
          {clients.map((c) => {
            const maps = lienMapsClient(c);
            return (
              <Carte key={c.id} data-client-carte={c.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setFiche(c)}
                    className="cursor-pointer min-w-0 flex-1 text-left"
                    title={`Ouvrir la fiche de ${c.entreprise ?? c.nom}`}
                  >
                    <p className="text-sm font-medium leading-snug text-white underline decoration-[#e4e4e4]/30 underline-offset-4 transition-colors hover:decoration-[#e4e4e4]">
                      {c.entreprise ?? c.nom}
                    </p>
                    {c.entreprise ? <p className="mt-0.5 text-[11px] text-[#c8c8c8]/70">{c.nom}</p> : null}
                    {c.origine === "prospect" ? (
                      <span className="mt-1 inline-block text-[10px] font-medium text-[#86efac]">prospect signé</span>
                    ) : (
                      <span className="mt-1 inline-block text-[10px] font-medium text-[#c8c8c8]/60">ajouté à la main</span>
                    )}
                  </button>
                  <div className="shrink-0">
                    <MenuStatut
                      valeur={c.statut}
                      options={STATUTS_CLIENT}
                      onChoisir={(cle) => void changerStatut(c, cle as StatutClient)}
                      ariaLabel={`Statut du projet de ${c.entreprise ?? c.nom}`}
                      largeur="min-w-[112px]"
                    />
                  </div>
                </div>
                {/* Les coordonnées — les mêmes liens cliquables que
                    la table. */}
                <div className="mt-3 space-y-1.5 border-t border-[#e4e4e4]/10 pt-3 text-xs">
                  {maps ? (
                    <a
                      href={maps}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Localiser le client dans Google Maps"
                      className="flex items-start gap-1 text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                    >
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="break-words">{[c.adresse, c.ville].filter(Boolean).join(", ") || "—"}</span>
                    </a>
                  ) : null}
                  {c.telephone ? (
                    <a
                      href={`tel:${c.telephone.replace(/\s+/g, "")}`}
                      className="block text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                    >
                      {c.telephone}
                    </a>
                  ) : null}
                  {c.email ? (
                    <a
                      href={`mailto:${c.email}`}
                      className="block break-words text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
                    >
                      {c.email}
                    </a>
                  ) : null}
                  {c.activite ? <p className="leading-snug text-[#c8c8c8]">{c.activite}</p> : null}
                </div>
                {/* Doc + actions — la même rangée que la table. */}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#e4e4e4]/10 pt-3">
                  <MenuDocClient client={c} onChoisir={(type) => ouvrirDoc(c, type)} />
                  {c.travail ? (
                    <BoutonIcone titre="Modifier le travail livré" onClick={() => ouvrirTravail(c)}>
                      <Monitor className="h-4 w-4" aria-hidden="true" />
                    </BoutonIcone>
                  ) : null}
                  <BoutonIcone titre="Ouvrir la fiche client" onClick={() => setFiche(c)}>
                    <IdCard className="h-4 w-4" aria-hidden="true" />
                  </BoutonIcone>
                  <BoutonIcone titre="Supprimer ce client" ton="danger" onClick={() => setSuppression(c)}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </BoutonIcone>
                </div>
              </Carte>
            );
          })}
        </div>
        </>
      )}

      {/* ---------- MODALE : AJOUTER UN CLIENT À LA MAIN ---------- */}
      <ModaleContenu
        ouvert={modaleAjout}
        titre="Ajouter un client"
        sousTitre="Un client gagné hors prospection scraping — tout suivra comme un prospect signé."
        onClose={() => setModaleAjout(false)}
        large="max-w-2xl"
        pied={
          <>
            <BoutonAction onClick={() => setModaleAjout(false)} disabled={ajoutEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void ajouterClient()} disabled={ajoutEnCours}>
              {ajoutEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              Ajouter le client
            </BoutonAction>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Nom du client *" indicatif="obligatoire">
            <input className={styleInput} value={f.nom} onChange={(e) => maj("nom", e.target.value)} placeholder="Marie Dupont" />
          </Champ>
          <Champ label="Entreprise" indicatif="si client professionnel">
            <input className={styleInput} value={f.entreprise} onChange={(e) => maj("entreprise", e.target.value)} placeholder="Le Gourmet Paris" />
          </Champ>
          {/* LE PAYS AVANT LA VILLE (demande de l'éditeur) — dropdown
              avec DRAPEAU, comme l'espace Scanning. */}
          <Champ label="Pays" indicatif="drapeau et indicatif affichés" blocLibre>
            <ComboPaysClient valeur={f.pays} onChange={(p) => maj("pays", p)} />
          </Champ>
          <Champ label="Adresse" className="sm:col-span-2" indicatif="l'adresse géographique — cliquable dans le tableau">
            <input className={styleInput} value={f.adresse} onChange={(e) => maj("adresse", e.target.value)} placeholder="12 rue des Lilas, 83510 Lorgues" />
          </Champ>
          <Champ label="Ville" indicatif={f.pays ? `villes de ${f.pays}` : "s'active après le pays"} blocLibre>
            <ComboVillesClient pays={f.pays} valeur={f.ville} onChange={(v) => maj("ville", v)} />
          </Champ>
          {/* L'EMAIL AVANT LE TÉLÉPHONE (demande de l'éditeur) — le
              téléphone porte sa CASE DRAPEAU + INDICATIF qui suit le
              pays (France = +33, Bénin = +229…). */}
          <Champ label="Email">
            <input className={styleInput} type="email" value={f.email} onChange={(e) => maj("email", e.target.value)} placeholder="marie@legourmet.fr" />
          </Champ>
          <Champ label="Téléphone" blocLibre>
            <div className="flex overflow-hidden rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] focus-within:border-[#e4e4e4]">
              <span className="flex shrink-0 items-center gap-1.5 border-r border-[#e4e4e4]/15 bg-[#232323] px-3 text-xs text-[#c8c8c8]">
                <DrapeauClient code={codePays(f.pays)} />
                <span className="font-medium">{indicatif(codePays(f.pays)) || ""}</span>
              </span>
              <input
                className="min-h-[46px] w-full bg-transparent px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:outline-none"
                value={f.telephone}
                onChange={(e) => maj("telephone", e.target.value)}
                placeholder="6 12 34 56 78"
              />
            </div>
          </Champ>
          <Champ label="Domaine d'activité" className="sm:col-span-2">
            <input className={styleInput} value={f.activite} onChange={(e) => maj("activite", e.target.value)} placeholder="Restaurant gastronomique" />
          </Champ>
          <Champ label="Où avez-vous trouvé ce client ?">
            <select className={`${styleInput} cursor-pointer`} value={f.source} onChange={(e) => maj("source", e.target.value)}>
              {SOURCES_CLIENT.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Champ>
          <Champ label="Devis lié" indicatif="optionnel">
            <select className={`${styleInput} cursor-pointer`} value={f.devisNumero} onChange={(e) => maj("devisNumero", e.target.value)}>
              <option value="">Aucun</option>
              {numerosDevis.map((d) => (
                <option key={d.numero} value={d.numero}>
                  {d.numero} — {d.client || "sans nom"}
                </option>
              ))}
            </select>
          </Champ>
          {/* LES DEUX SITES (demande de l'éditeur) : le site ACTUEL
              du client et le NOUVEAU site créé. */}
          <Champ label="Site web actuel du client" indicatif="celui qu'il avait avant">
            <input className={styleInput} value={f.siteWeb} onChange={(e) => maj("siteWeb", e.target.value)} placeholder="https://…" />
          </Champ>
          <Champ label="Nouveau site web créé" indicatif="le site que vous lui avez livré">
            <input className={styleInput} value={f.nouveauSiteWeb} onChange={(e) => maj("nouveauSiteWeb", e.target.value)} placeholder="https://…" />
          </Champ>
          <Champ label="Notes" className="sm:col-span-2" blocLibre>
            <textarea className={`${styleInput} min-h-[90px]`} value={f.notes} onChange={(e) => maj("notes", e.target.value)} placeholder="Contexte, attentes, suivis…" />
          </Champ>
        </div>
      </ModaleContenu>

      {/* ---------- MODALE : LA FICHE CLIENT ---------- */}
      <ModaleContenu
        ouvert={fiche !== null && travail === null}
        titre={fiche ? fiche.entreprise ?? fiche.nom : ""}
        sousTitre={fiche ? statutClientLibelle(fiche.statut) : undefined}
        onClose={() => setFiche(null)}
        large="max-w-3xl"
        pied={
          fiche ? (
            <>
              <BoutonAction variant="danger" onClick={() => setSuppression(fiche)}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Supprimer ce client
              </BoutonAction>
              {/* LE BOUTON ÉDITER (volet 58 : « dans ce modal, il doit
                  y avoir un bouton éditer pour qu'on puisse pouvoir
                  éditer ») : toutes les coordonnées du client. */}
              <BoutonAction onClick={() => fiche && ouvrirEdition(fiche)}>
                <SquarePen className="h-4 w-4" aria-hidden="true" />
                Éditer
              </BoutonAction>
              <BoutonAction variant="principal" onClick={() => fiche && ouvrirTravail(fiche)}>
                <Monitor className="h-4 w-4" aria-hidden="true" />
                {fiche.travail ? "Modifier le travail livré" : "Ajouter le travail livré"}
              </BoutonAction>
            </>
          ) : undefined
        }
      >
        {fiche ? (
          <>
            {/* Coordonnées */}
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              <MiniDonnee icone={<Building2 className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Nom" valeur={fiche.nom} />
              <MiniDonnee icone={<Building2 className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Entreprise" valeur={fiche.entreprise} />
              <MiniDonnee icone={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Adresse" valeur={[fiche.adresse, fiche.ville, fiche.pays].filter(Boolean).join(", ")} lien={lienMapsClient(fiche)} />
              <MiniDonnee icone={<Phone className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Téléphone" valeur={fiche.telephone} lien={fiche.telephone ? `tel:${fiche.telephone.replace(/\s+/g, "")}` : undefined} />
              <MiniDonnee icone={<Mail className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Email" valeur={fiche.email} lien={fiche.email ? `mailto:${fiche.email}` : undefined} />
              <MiniDonnee icone={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Activité" valeur={fiche.activite} />
              <MiniDonnee icone={<Users className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Trouvé via" valeur={fiche.source} />
              <MiniDonnee icone={<Globe className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Site web" valeur={fiche.siteWeb?.replace(/^https?:\/\//, "")} lien={fiche.siteWeb} />
              <MiniDonnee icone={<FileText className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Devis lié" valeur={fiche.devisNumero} />
            </div>

            {/* Les documents commerciaux du client */}
            {(() => {
              const docs = docsDuClient(fiche);
              if (docs.length === 0) return null;
              return (
                <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
                  <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Ses documents commerciaux
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {docs.map((d) => (
                      <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e4e4e4]/8 bg-[#232323] px-3 py-2 text-xs">
                        <span className="font-medium text-white">
                          {(d as { docType?: string }).docType === "facture" ? "Facture" : (d as { docType?: string }).docType === "devis" ? "Devis" : "Proposition"} {d.numero}
                        </span>
                        <span className="text-[#c8c8c8]">
                          {formatTotal(d)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            {/* Le travail livré */}
            {fiche.travail ? (
              <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
                    <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                    Le travail livré
                  </p>
                  {fiche.travail.publiePortfolio ? <Pastille ton="valide">publié dans le portfolio</Pastille> : null}
                </div>
                <a href={fiche.travail.url} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]">
                  {fiche.travail.url}
                </a>
                {fiche.travail.titre ? <p className="mt-1 text-xs font-medium text-white">{fiche.travail.titre}</p> : null}
                {fiche.travail.description ? <p className="mt-0.5 text-[11px] leading-relaxed text-[#c8c8c8]">{fiche.travail.description}</p> : null}
                {fiche.travail.desktop ? (
                  <div className="mt-3">
                    <MockupsLive url={fiche.travail.url} alt={`Site livré — ${fiche.entreprise ?? fiche.nom}`} hauteur={170} sessionExpiree={sessionExpiree} />
                  </div>
                ) : null}
              </div>
            ) : null}

            {fiche.notes ? (
              <p className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5 text-xs leading-relaxed text-[#c8c8c8]">
                <span className="font-semibold text-white">Notes : </span>
                {fiche.notes}
              </p>
            ) : null}
          </>
        ) : null}
      </ModaleContenu>

      {/* ---------- MODALE : LE TRAVAIL LIVRÉ (URL + captures + double bouton) ---------- */}
      <ModaleContenu
        ouvert={travail !== null}
        titre="Le travail livré"
        sousTitre={fiche ? `Site réalisé pour ${fiche.entreprise ?? fiche.nom}` : undefined}
        onClose={() => setTravail(null)}
        large="max-w-2xl"
        pied={
          <>
            <BoutonAction onClick={() => setTravail(null)} disabled={sauvegardeTravail !== null}>
              Annuler
            </BoutonAction>
            <BoutonAction onClick={() => void sauvegarderTravail(false)} disabled={sauvegardeTravail !== null}>
              {sauvegardeTravail === "espace" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Sauvegarder
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void sauvegarderTravail(true)} disabled={sauvegardeTravail !== null}>
              {sauvegardeTravail === "portfolio" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Briefcase className="h-4 w-4" aria-hidden="true" />}
              Sauvegarder et publier dans le portfolio
            </BoutonAction>
          </>
        }
      >
        <Champ label="URL du site livré" indicatif="elle sera capturée comme dans le portfolio">
          <div className="flex gap-2">
            <input
              className={styleInput}
              value={travail?.url ?? ""}
              onChange={(e) => setTravail((t) => (t ? { ...t, url: e.target.value } : t))}
              placeholder="https://site-livre.fr"
            />
            <BoutonAction onClick={() => void scraperTravail()} disabled={scrapeEnCours} className="shrink-0">
              {scrapeEnCours ? null : <Sparkles className="h-4 w-4" aria-hidden="true" />}
              Scraper
            </BoutonAction>
          </div>
        </Champ>
        {scrapeEnCours ? (
          <div className="my-4 flex justify-center">
            <AnneauProgression pourcentage={progression} />
          </div>
        ) : null}
        <div className="mt-4 grid gap-4">
          <Champ label="Titre du projet" indicatif="lu sur le site lors du scraping">
            <input className={styleInput} value={travail?.titre ?? ""} onChange={(e) => setTravail((t) => (t ? { ...t, titre: e.target.value } : t))} placeholder="Le Gourmet Paris — restaurant" />
          </Champ>
          <Champ label="Description du projet">
            <textarea className={`${styleInput} min-h-[80px]`} value={travail?.description ?? ""} onChange={(e) => setTravail((t) => (t ? { ...t, description: e.target.value } : t))} placeholder="Ce que le site apporte au client…" />
          </Champ>
          {travail?.desktop ? (
            <div className="rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
              <p className="text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">Aperçus capturés (ordinateur + mobile)</p>
              <div className="mt-3">
                <MockupsLive url={travail.url} alt="Aperçu du travail livré" hauteur={170} sessionExpiree={sessionExpiree} />
              </div>
            </div>
          ) : null}
        </div>
      </ModaleContenu>

      {/* ---------- VOLET 58 : MODALE D'ÉDITION DU CLIENT (bouton
          « Éditer » de la fiche) — le même formulaire que l'ajout
          manuel, PRÉ-REMPLI. ---------- */}
      <ModaleContenu
        ouvert={edition !== null}
        titre="Éditer ce client"
        sousTitre={edition ? edition.entreprise ?? edition.nom : undefined}
        onClose={() => setEdition(null)}
        large="max-w-2xl"
        pied={
          <>
            <BoutonAction onClick={() => setEdition(null)} disabled={editionEnCours}>
              Annuler
            </BoutonAction>
            <BoutonAction variant="principal" onClick={() => void enregistrerEdition()} disabled={editionEnCours}>
              {editionEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <SquarePen className="h-4 w-4" aria-hidden="true" />}
              Enregistrer les modifications
            </BoutonAction>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Nom du client *">
            <input className={styleInput} value={edit.nom} onChange={(e) => setEdit((a) => ({ ...a, nom: e.target.value }))} />
          </Champ>
          <Champ label="Entreprise">
            <input className={styleInput} value={edit.entreprise} onChange={(e) => setEdit((a) => ({ ...a, entreprise: e.target.value }))} />
          </Champ>
          <Champ label="Adresse" className="sm:col-span-2" indicatif="l'adresse géographique — cliquable dans le tableau">
            <input className={styleInput} value={edit.adresse} onChange={(e) => setEdit((a) => ({ ...a, adresse: e.target.value }))} placeholder="12 rue des Lilas, 83510 Lorgues" />
          </Champ>
          <Champ label="Pays" blocLibre>
            <ComboPaysClient valeur={edit.pays} onChange={(p) => setEdit((a) => ({ ...a, pays: p }))} />
          </Champ>
          <Champ label="Ville" blocLibre>
            <ComboVillesClient pays={edit.pays} valeur={edit.ville} onChange={(v) => setEdit((a) => ({ ...a, ville: v }))} />
          </Champ>
          <Champ label="Email">
            <input className={styleInput} type="email" value={edit.email} onChange={(e) => setEdit((a) => ({ ...a, email: e.target.value }))} />
          </Champ>
          <Champ label="Téléphone" blocLibre>
            <div className="flex overflow-hidden rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] focus-within:border-[#e4e4e4]">
              <span className="flex shrink-0 items-center gap-1.5 border-r border-[#e4e4e4]/15 bg-[#232323] px-3 text-xs text-[#c8c8c8]">
                <DrapeauClient code={codePays(edit.pays)} />
                <span className="font-medium">{indicatif(codePays(edit.pays)) || ""}</span>
              </span>
              <input
                className="min-h-[46px] w-full bg-transparent px-3.5 py-2.5 text-sm text-white focus:outline-none"
                value={edit.telephone}
                onChange={(e) => setEdit((a) => ({ ...a, telephone: e.target.value }))}
              />
            </div>
          </Champ>
          <Champ label="Domaine d'activité" className="sm:col-span-2">
            <input className={styleInput} value={edit.activite} onChange={(e) => setEdit((a) => ({ ...a, activite: e.target.value }))} />
          </Champ>
          <Champ label="Où avez-vous trouvé ce client ?">
            <select className={`${styleInput} cursor-pointer`} value={edit.source} onChange={(e) => setEdit((a) => ({ ...a, source: e.target.value }))}>
              {SOURCES_CLIENT.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Champ>
          <Champ label="Devis lié" indicatif="optionnel">
            <select className={`${styleInput} cursor-pointer`} value={edit.devisNumero} onChange={(e) => setEdit((a) => ({ ...a, devisNumero: e.target.value }))}>
              <option value="">Aucun</option>
              {numerosDevis.map((d) => (
                <option key={d.numero} value={d.numero}>
                  {d.numero} — {d.client || "sans nom"}
                </option>
              ))}
            </select>
          </Champ>
          <Champ label="Site web actuel du client">
            <input className={styleInput} value={edit.siteWeb} onChange={(e) => setEdit((a) => ({ ...a, siteWeb: e.target.value }))} placeholder="https://…" />
          </Champ>
          <Champ label="Nouveau site web créé">
            <input className={styleInput} value={edit.nouveauSiteWeb} onChange={(e) => setEdit((a) => ({ ...a, nouveauSiteWeb: e.target.value }))} placeholder="https://…" />
          </Champ>
          <Champ label="Notes" className="sm:col-span-2" blocLibre>
            <textarea className={`${styleInput} min-h-[90px]`} value={edit.notes} onChange={(e) => setEdit((a) => ({ ...a, notes: e.target.value }))} />
          </Champ>
        </div>
      </ModaleContenu>

      {/* ---------- VOLET 58 : MODALE DE LIAISON D'UN DOCUMENT (la
          colonne « Doc ») — le document du type choisi n'est pas
          encore lié : on sélectionne lequel lier parmi les documents
          disponibles, et l'APERÇU s'ouvre aussitôt. ---------- */}
      <ModaleContenu
        ouvert={liaisonDoc !== null}
        titre={`Lier un ${liaisonDoc ? (TYPES_DOC.find((t) => t.cle === liaisonDoc.type)?.libelle ?? "document").toLowerCase() : "document"}`}
        sousTitre={liaisonDoc ? `${liaisonDoc.client.entreprise ?? liaisonDoc.client.nom} — choisissez le document à rattacher` : undefined}
        onClose={() => setLiaisonDoc(null)}
        large="max-w-xl"
        pied={
          <BoutonAction onClick={() => setLiaisonDoc(null)}>Annuler</BoutonAction>
        }
      >
        {liaisonDoc ? (
          <div className="space-y-2">
            {documents
              .filter((d) => (d as { docType?: string }).docType === liaisonDoc.type)
              .map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => void lierDoc(liaisonDoc.client, liaisonDoc.type, d)}
                  data-doc-lien={d.numero}
                  className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4e4e4]/12 bg-[#232323] px-4 py-3 text-left transition-colors hover:border-[#e4e4e4]/40"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-white">
                      {d.numero}
                      <span className="ml-2 text-xs font-normal text-[#c8c8c8]">
                        {(d as { client?: { nom?: string } }).client?.nom || "sans nom"}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-[#c8c8c8]/70">
                      {(d as { objet?: string }).objet || "—"}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-[#e4e4e4]">{formatTotal(d)}</span>
                </button>
              ))}
          </div>
        ) : null}
      </ModaleContenu>

      {/* ---------- VOLET 58 : L'APERÇU DU DOCUMENT (colonne
          « Doc ») — le même panneau plein écran que l'espace
          Documents. ---------- */}
      {apercuDoc ? (
        <ApercuDocument document={apercuDoc} initialPleinEcran onFermer={() => setApercuDoc(null)} />
      ) : null}

      {/* ---------- CONFIRMATION DE SUPPRESSION — AU-DESSUS DE LA
          FICHE OUVERTE (jamais cachée derrière une autre modale). ---------- */}
      <ModaleConfirmation
        ouvert={suppression !== null}
        auDessus
        titre="Supprimer ce client ?"
        message={
          suppression ? (
            <p className="leading-relaxed">
              <strong className="text-white">{suppression.entreprise ?? suppression.nom}</strong> sera
              définitivement retiré de l&apos;espace Clients. Cette action est définitive.
            </p>
          ) : null
        }
        libelleConfirmer="Supprimer définitivement"
        enCours={suppressionEnCours}
        onAnnuler={() => setSuppression(null)}
        onConfirmer={() => void supprimerClient()}
      />
    </div>
  );
}

/** LE MENU DÉROULANT DE LA COLONNE « DOC » (volet 58) — même
 * gabarit que le menu de statut de l'espace Prospects : un bouton
 * arrondi (rounded-full) et un panneau au LÉGER BORDER RADIUS. Le
 * bouton dit « Doc » ; le panneau propose les TROIS types —
 * document commercial, devis, facture — chaque type déjà LIÉ porte
 * sa coche ; choisir un type ouvre le document en APERÇU, ou
 * propose de le LIER (modale) s'il ne l'est pas encore. */
function MenuDocClient({
  client,
  onChoisir,
}: {
  client: ClientEnregistre;
  onChoisir: (type: TypeDocLiant) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const panneau = useRef<HTMLDivElement>(null);
  /* VOLET 64 — le calage horizontal : le panneau w-max reste dans
   * la carte du tableau (voir usePositionMenu). */
  const { versLeHaut, hauteurMax, decalageX } = usePositionMenu(ouvert, racine, panneau);

  useEffect(() => {
    if (!ouvert) return;
    const auClic = (e: MouseEvent) => {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    };
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("mousedown", auClic);
    document.addEventListener("keydown", auClavier);
    return () => {
      document.removeEventListener("mousedown", auClic);
      document.removeEventListener("keydown", auClavier);
    };
  }, [ouvert]);

  /* les types déjà liés : proposition (docsLies ou rapprochement
   * de nom), devis (docsLies ou l'ancien numéro), facture. */
  const lies = {
    proposition: Boolean(client.docsLies?.proposition),
    devis: Boolean(client.docsLies?.devis || client.devisNumero),
    facture: Boolean(client.docsLies?.facture),
  };

  return (
    <div ref={racine} className="relative inline-block text-left">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label={`Documents de ${client.entreprise ?? client.nom}`}
        title="Ouvrir un document en aperçu"
        onClick={() => setOuvert((o) => !o)}
        data-doc-bouton="doc"
        className="flex w-[64px] cursor-pointer items-center justify-between gap-1 rounded-full border border-[#e4e4e4]/25 bg-[#1c1c1c] py-1.5 pl-3 pr-2 text-xs font-medium text-[#e4e4e4] transition-colors hover:border-[#e4e4e4]/60 focus:outline-none"
      >
        <span className="truncate">Doc</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {ouvert ? (
        <div
          ref={panneau}
          role="listbox"
          data-doc-menu="ouvert"
          aria-label="Type de document"
          style={{ maxHeight: hauteurMax, left: decalageX }}
          className={`absolute z-40 ${versLeHaut ? "bottom-full mb-1.5" : "top-full mt-1.5"} w-max min-w-full overflow-y-auto rounded-lg border border-[#e4e4e4]/15 bg-[#1c1c1c] py-1 shadow-[0_16px_50px_-12px_rgba(0,0,0,0.85)]`}
        >
          {TYPES_DOC.map((t) => (
            <button
              key={t.cle}
              type="button"
              role="option"
              aria-selected={false}
              data-doc-option={t.cle}
              onClick={() => {
                setOuvert(false);
                onChoisir(t.cle);
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-xs text-[#e4e4e4] transition-colors hover:bg-[#e4e4e4]/8"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-[#c8c8c8]" aria-hidden="true" />
              <span className="whitespace-nowrap font-medium">{t.libelle}</span>
              {lies[t.cle] ? (
                <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#86efac]">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  lié
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Une mini donnée de la fiche client. */
function MiniDonnee({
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
  const absent = !valeur || !valeur.trim();
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] px-3.5 py-2.5">
      <span className="mt-0.5 shrink-0 text-[#c8c8c8]">{icone}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#c8c8c8]/70">{libelle}</p>
        {absent ? (
          <p className="text-xs italic text-[#c8c8c8]/50">—</p>
        ) : lien ? (
          <a href={lien} target="_blank" rel="noopener noreferrer" className="break-words text-xs text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]">
            {valeur}
          </a>
        ) : (
          <p className="break-words text-xs leading-relaxed text-white">{valeur}</p>
        )}
      </div>
    </div>
  );
}

/** Le total lisible d'un document (devis / facture / proposition). */
function formatTotal(d: ToutDocument): string {
  try {
    const total = totalDocument((d as { items?: unknown[] }).items as never);
    const devise = (d as { devise?: string }).devise ?? "XOF";
    return `${total.toLocaleString("fr-FR")} ${devise}`;
  } catch {
    return "";
  }
}


/* ------------------------------------------------------------------
 * LES COMBOS PAYS / VILLE DU FORMULAIRE CLIENT — dropdowns avec
 * DRAPEAU et recherche, comme l'espace Scraping (jamais de
 * débordement d'écran).
 * ------------------------------------------------------------------ */

/** Le code ISO du pays nommé ("" si inconnu). */
function codePays(nom: string): string {
  return PAYS_MONDE.find((p) => p.nom === nom)?.code ?? "";
}

/** Le drapeau d'un pays en image (flagcdn — les emojis drapeaux ne
 * s'affichent pas sous Windows). */
function DrapeauClient({ code }: { code: string }) {
  if (!/^[A-Za-z]{2}$/.test(code)) return null;
  return (
    <img
      src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
      alt=""
      width={20}
      height={15}
      loading="lazy"
      className="h-[15px] w-[20px] shrink-0 rounded-[2px] object-cover"
      aria-hidden="true"
    />
  );
}

/* Cache du fichier des villes du monde (partagé avec l'espace Scraping). */
let cacheVillesClients: Record<string, [string, number][]> | null = null;
let promesseVillesClients: Promise<Record<string, [string, number][]> | null> | null = null;

async function chargerVillesClients(): Promise<Record<string, [string, number][]> | null> {
  if (cacheVillesClients) return cacheVillesClients;
  if (!promesseVillesClients) {
    promesseVillesClients = fetch("/villes-monde.json")
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, [string, number][]>>) : null))
      .catch(() => null);
  }
  cacheVillesClients = await promesseVillesClients;
  return cacheVillesClients;
}

/** Le dropdown du PAYS du client (drapeau + recherche).
 *
 * VOLET 84 — LE PANNEAU VIT EN PORTAL FIXE (usePanneauFlottant,
 * demande de l'éditeur : « le dropdown de sélection de ville DÉBORDE
 * le modal et une partie est cachée — le dropdown ne doit jamais
 * déborder ») : dans les modales d'ajout / d'édition, l'ancien
 * panneau absolu était ROGNÉ par le bord de la modale (contenu en
 * overflow-y-auto). Rendu dans document.body en position fixe, il
 * ne peut plus être rogné par qui que ce soit : il reste calé sur
 * son bouton (même largeur, même bord gauche), s'ouvre vers le bas
 * ou VERS LE HAUT selon la place réelle, recalcule sa position au
 * moindre défilement (y compris celui du contenu de la modale) et
 * se referme à Échap. Le clic DANS le panneau n'est pas un clic
 * « dehors ». */
export function ComboPaysClient({ valeur, onChange }: { valeur: string; onChange: (pays: string) => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const racine = useRef<HTMLDivElement>(null);
  const { panneau, hauteurMax, style } = usePanneauFlottant(ouvert, racine);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      const cible = e.target as Node;
      if (racine.current?.contains(cible) || panneau.current?.contains(cible)) return;
      setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  /* ÉCHAP referme le panneau, comme les menus du back-office. */
  useEffect(() => {
    if (!ouvert) return;
    function surTouche(e: KeyboardEvent) {
      if (e.key === "Escape") setOuvert(false);
    }
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [ouvert]);

  const correspondances = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return PAYS_MONDE.slice(0, 60);
    return PAYS_MONDE.filter((p) => p.nom.toLowerCase().includes(q)).slice(0, 60);
  }, [recherche]);

  return (
    <div className="relative" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        className={`${styleInput} flex cursor-pointer items-center gap-2 text-left`}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label="Pays du client"
      >
        <DrapeauClient code={codePays(valeur)} />
        <span className="flex-1 truncate">{valeur || "Choisir un pays…"}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#c8c8c8] transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {ouvert ? (
        createPortal(
          <div
            ref={panneau}
            data-combo-panneau="pays"
            className="z-[110] rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
            style={style}
          >
            <div className="border-b border-[#e4e4e4]/10 p-2">
              <input
                className="w-full rounded-lg border border-[#e4e4e4]/18 bg-[#232323] px-3 py-2 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Rechercher un pays…"
                autoFocus
              />
            </div>
            <ul role="listbox" className="scroll-slim overflow-y-auto py-1" style={{ maxHeight: hauteurMax }}>
              {correspondances.map((p) => (
                <li key={p.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={valeur === p.nom}
                    className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-sm text-white hover:bg-[#e4e4e4]/8"
                    onClick={() => {
                      onChange(p.nom);
                      setOuvert(false);
                      setRecherche("");
                    }}
                  >
                    <DrapeauClient code={p.code} />
                    <span>{p.nom}</span>
                    <span className="ml-auto shrink-0 text-[10px] text-[#c8c8c8]/60">{indicatif(p.code)}</span>
                  </button>
                </li>
              ))}
              {correspondances.length === 0 ? (
                <li className="px-3.5 py-3 text-sm text-[#c8c8c8]/70">Aucun pays de ce nom.</li>
              ) : null}
            </ul>
          </div>,
          document.body,
        )
      ) : null}
    </div>
  );
}

/** Le dropdown de la VILLE du client (les villes du pays choisi). */
export function ComboVillesClient({
  pays,
  valeur,
  onChange,
}: {
  pays: string;
  valeur: string;
  onChange: (ville: string) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [villes, setVilles] = useState<[string, number][]>([]);
  const racine = useRef<HTMLDivElement>(null);
  /* VOLET 84 — le panneau vit EN PORTAL FIXE : jamais rogné par la
   * modale (voir ComboPaysClient). */
  const { panneau, hauteurMax, style } = usePanneauFlottant(ouvert, racine);

  useEffect(() => {
    function clicDehors(e: MouseEvent) {
      const cible = e.target as Node;
      if (racine.current?.contains(cible) || panneau.current?.contains(cible)) return;
      setOuvert(false);
    }
    document.addEventListener("mousedown", clicDehors);
    return () => document.removeEventListener("mousedown", clicDehors);
  }, []);

  /* ÉCHAP referme le panneau, comme les menus du back-office. */
  useEffect(() => {
    if (!ouvert) return;
    function surTouche(e: KeyboardEvent) {
      if (e.key === "Escape") setOuvert(false);
    }
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [ouvert]);

  /* Les villes du pays choisi.
   * VOLET 82 — RÈGLES REACT : plus AUCUN setState SYNCHRONE dans le
   * corps de l'effet (react-hooks/set-state-in-effect) — la décision
   * (liste du pays, ou liste vide sans pays) part dans la promesse,
   * avec garde d'annulation. */
  useEffect(() => {
    let annule = false;
    const code = pays ? codePays(pays) : null;
    void chargerVillesClients().then((data) => {
      if (annule) return;
      setVilles(code ? (data?.[code] ?? []) : []);
    });
    return () => {
      annule = true;
    };
  }, [pays]);

  const correspondances = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return villes.slice(0, 80);
    return villes.filter((v) => v[0].toLowerCase().includes(q)).slice(0, 80);
  }, [recherche, villes]);

  return (
    <div className="relative" ref={racine}>
      <button
        type="button"
        onClick={() => setOuvert((v) => !v)}
        className={`${styleInput} flex cursor-pointer items-center justify-between gap-2 text-left`}
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-label="Ville du client"
      >
        <span className="truncate">{valeur ? valeur : "Choisir une ville…"}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#c8c8c8] transition-transform ${ouvert ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {ouvert ? (
        createPortal(
          <div
            ref={panneau}
            data-combo-panneau="ville"
            className="z-[110] rounded-xl border border-[#e4e4e4]/15 bg-[#1c1c1c] shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
            style={style}
          >
            <div className="border-b border-[#e4e4e4]/10 p-2">
              <input
                className="w-full rounded-lg border border-[#e4e4e4]/18 bg-[#232323] px-3 py-2 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Rechercher une ville…"
                autoFocus
              />
            </div>
            <ul role="listbox" className="scroll-slim overflow-y-auto py-1" style={{ maxHeight: hauteurMax }}>
              {correspondances.map(([nom, population]) => (
                <li key={nom}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={valeur === nom}
                    className="flex w-full cursor-pointer items-baseline justify-between gap-2 px-3.5 py-2 text-left text-sm text-white hover:bg-[#e4e4e4]/8"
                    onClick={() => {
                      onChange(nom);
                      setOuvert(false);
                      setRecherche("");
                    }}
                  >
                    <span>{nom}</span>
                    <span className="shrink-0 text-[10px] text-[#c8c8c8]/60">
                      {population.toLocaleString("fr-FR")} hab.
                    </span>
                  </button>
                </li>
              ))}
              {correspondances.length === 0 ? (
                <li className="px-3.5 py-3 text-sm text-[#c8c8c8]/70">Aucune ville de ce nom.</li>
              ) : null}
            </ul>
          </div>,
          document.body,
        )
      ) : null}
    </div>
  );
}
