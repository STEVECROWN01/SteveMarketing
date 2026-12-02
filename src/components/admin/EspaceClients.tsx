"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Building2,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Monitor,
  Phone,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  AnneauProgression,
  BoutonAction,
  BoutonActualiser,
  BoutonIcone,
  Carte,
  Champ,
  ModaleConfirmation,
  ModaleContenu,
  Pastille,
  styleInput,
} from "./elements";
import { ComboPays, ComboVilles, DrapeauPays, codeDuPays, useVillesDuPays } from "./pays-villes";
import { indicatif } from "@/lib/scraping/drapeaux";
import { MockupsLive } from "./MockupsLive";
import type { ClientEnregistre, StatutClient } from "@/lib/prospects/types";
import { STATUTS_CLIENT, statutClientLibelle } from "@/lib/prospects/types";
import type { ToutDocument } from "@/lib/documents/github";
import { totalDocument } from "@/lib/documents/format";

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

/** Les sources possibles d'un client ajouté à la main (demande de
 * l'éditeur : « supprime l'option scraping Google Maps, scraping
 * LinkedIn, scraping Instagram — puisqu'on a déjà LinkedIn,
 * Facebook, Instagram » — ordre voulu : Google d'abord, puis
 * LinkedIn, Facebook, Instagram, rencontre, recommandation,
 * autre). */
const SOURCES_CLIENT = [
  "Google",
  "LinkedIn",
  "Facebook",
  "Instagram",
  "Rencontre (vie active)",
  "Recommandation",
  "Autre",
] as const;

/** Le formulaire d'ajout manuel. */
type FormulaireClient = {
  nom: string;
  entreprise: string;
  ville: string;
  pays: string;
  telephone: string;
  email: string;
  activite: string;
  source: string;
  /** le site web ACTUEL du client (s'il en a un). */
  siteWeb: string;
  /** le NOUVEAU SITE CRÉÉ pour lui — laissé vide tant que le site
   * n'est pas livré (demande de l'éditeur : deux champs distincts). */
  nouveauSiteWeb: string;
  devisNumero: string;
  notes: string;
};

const FORMULAIRE_VIDE: FormulaireClient = {
  nom: "",
  entreprise: "",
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

  /* NOUVEAU SITE WEB CRÉÉ : édition directe dans la fiche (demande
   * de l'éditeur : « si on n'a pas encore réalisé le site, on laisse
   * le champ vide — après on viendra le faire toujours dans l'espace
   * client »). */
  const [nouveauSite, setNouveauSite] = useState("");
  const [nouveauSiteEnCours, setNouveauSiteEnCours] = useState(false);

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

  /* la fiche ouverte synchronise le champ d'édition du nouveau site
   * web créé (vide tant qu'il n'est pas renseigné). */
  useEffect(() => {
    setNouveauSite(fiche?.nouveauSiteWeb ?? "");
  }, [fiche]);

  const maj = <K extends keyof FormulaireClient>(cle: K, valeur: FormulaireClient[K]) =>
    setF((ancien) => ({ ...ancien, [cle]: valeur }));

  /* Les VILLES du pays choisi du formulaire (demande de l'éditeur :
   * « lorsqu'on sélectionne le pays, le dropdown des villes s'active
   * et toutes les villes du pays sélectionné s'affichent »). */
  const villesDuPays = useVillesDuPays(codeDuPays(f.pays));

  /** Les numéros de devis existants (rattachement). */
  const numerosDevis = useMemo(
    () =>
      documents
        .filter((d) => (d as { docType?: string }).docType === "devis")
        .map((d) => ({ numero: d.numero, client: (d as { client?: { nom?: string } }).client?.nom ?? "" })),
    [documents],
  );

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
    /* le NUMÉRO est saisi SANS l'indicatif (la petite case du champ
     * le porte, following le pays choisi) : l'indicatif est
     * recomposé à l'enregistrement — "+33 6 12 34 56 78". */
    const code = f.pays ? indicatif(codeDuPays(f.pays)) : "";
    const telephoneComplet =
      f.telephone.trim() && code ? `${code} ${f.telephone.trim()}` : f.telephone.trim();
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "creer",
          client: {
            ...f,
            telephone: telephoneComplet,
            ville: f.ville,
            pays: f.pays,
            nouveauSiteWeb: f.nouveauSiteWeb,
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

  /** ENREGISTRE LE NOUVEAU SITE WEB CRÉÉ d'un client (champ
   * distinct du site actuel — rempli depuis la fiche quand le site
   * livré est prêt). */
  async function sauvegarderNouveauSite() {
    if (!fiche || nouveauSiteEnCours) return;
    setNouveauSiteEnCours(true);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "maj", id: fiche.id, client: { nouveauSiteWeb: nouveauSite } }),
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
      toast({ title: "Nouveau site enregistré", description: `Le site créé pour ${fiche.entreprise ?? fiche.nom} suit ce client.` });
      const liste = await charger(true);
      setFiche(liste.find((x) => x.id === fiche.id) ?? null);
    } catch {
      toast({ title: "Enregistrement indisponible", description: "Le serveur n'a pas répondu.", variant: "destructive" });
    } finally {
      setNouveauSiteEnCours(false);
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
        title: publier ? "Projet enregistré et publié" : "Projet enregistré",
        description: publier
          ? "Le projet paraît dans le portfolio du site public."
          : "Le projet livré suit ce client dans l'espace Clients.",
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
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Clients
            <span className="ml-2 align-middle text-sm font-normal text-[#c8c8c8]">({clients.length})</span>
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#c8c8c8]">
            Les prospects signés devenus clients, suivis jusqu&apos;au projet livré — et les clients
            ajoutés à la main. Cliquez sur un client pour sa fiche complète (documents, projet livré,
            publication portfolio).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BoutonAction variant="principal" onClick={() => setModaleAjout(true)}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Ajouter un client
          </BoutonAction>
          <BoutonActualiser onClick={() => void charger()} enCours={chargement} />
        </div>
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
            Aucun client pour l&apos;heure — marquez « signé » un prospect de l&apos;espace
            Prospects (son rapport → « Marquer comme signé ») ou ajoutez un client à la main.
          </p>
        </Carte>
      ) : (
        <Carte className="overflow-hidden">
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e4e4e4]/15 bg-[#1c1c1c] text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]">
                  <th className="px-4 py-3">Client</th>
                  <th className="px-3 py-3">Ville</th>
                  <th className="px-3 py-3">Téléphone</th>
                  <th className="px-3 py-3">Email</th>
                  <th className="px-3 py-3">Activité</th>
                  <th className="px-3 py-3">Devis</th>
                  <th className="px-3 py-3">Statut du projet</th>
                  <th className="px-3 py-3">Projet livré</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => {
                  const couleur = STATUTS_CLIENT.find((s) => s.cle === c.statut)?.couleur ?? "#c8c8c8";
                  return (
                    <tr key={c.id} className="border-b border-[#e4e4e4]/8 align-top hover:bg-[#e4e4e4]/4">
                      {/* Client — cliquable : la fiche complète */}
                      <td className="max-w-[220px] px-4 py-3">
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
                      <td className="max-w-[130px] px-3 py-3 text-xs text-[#e4e4e4]">{c.ville || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs">
                        {c.telephone ? (
                          <a href={`tel:${c.telephone.replace(/\s+/g, "")}`} className="text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]">
                            {c.telephone}
                          </a>
                        ) : (
                          <span className="text-[#c8c8c8]/50">—</span>
                        )}
                      </td>
                      <td className="max-w-[180px] px-3 py-3 text-xs">
                        {c.email ? (
                          <a href={`mailto:${c.email}`} className="break-words text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]">
                            {c.email}
                          </a>
                        ) : (
                          <span className="text-[#c8c8c8]/50">—</span>
                        )}
                      </td>
                      <td className="max-w-[170px] px-3 py-3 text-xs leading-snug text-[#c8c8c8]">{c.activite || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs">
                        {c.devisNumero ? <span className="font-medium text-white">{c.devisNumero}</span> : <span className="text-[#c8c8c8]/50">—</span>}
                      </td>
                      {/* Statut du chantier : sélecteur direct */}
                      <td className="px-3 py-3">
                        <select
                          value={c.statut}
                          onChange={(e) => void changerStatut(c, e.target.value as StatutClient)}
                          aria-label={`Statut du projet de ${c.entreprise ?? c.nom}`}
                          className="cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium focus:outline-none [color-scheme:dark]"
                          style={{ borderColor: `${couleur}55`, color: couleur, backgroundColor: `${couleur}12` }}
                        >
                          {STATUTS_CLIENT.map((s) => (
                            <option key={s.cle} value={s.cle} className="bg-[#1c1c1c] text-white">
                              {s.libelle}
                            </option>
                          ))}
                        </select>
                      </td>
                      {/* Travail livré */}
                      <td className="max-w-[190px] px-3 py-3 text-xs">
                        {c.travail ? (
                          <span className="leading-snug">
                            <a href={c.travail.url} target="_blank" rel="noopener noreferrer" className="block break-all text-[#e4e4e4] underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]">
                              {c.travail.url.replace(/^https?:\/\//, "").replace(/\/$/, "").slice(0, 28)}
                            </a>
                            {c.travail.publiePortfolio ? (
                              <span className="mt-0.5 block text-[10px] font-medium text-[#86efac]">publié dans le portfolio</span>
                            ) : null}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => ouvrirTravail(c)}
                            className="cursor-pointer text-xs text-[#c8c8c8] underline decoration-[#c8c8c8]/40 underline-offset-2 hover:text-white hover:decoration-white"
                          >
                            ajouter le projet livré
                          </button>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {c.travail ? (
                            <BoutonIcone titre="Modifier le projet livré" onClick={() => ouvrirTravail(c)}>
                              <Monitor className="h-4 w-4" aria-hidden="true" />
                            </BoutonIcone>
                          ) : null}
                          <BoutonIcone titre="Ouvrir la fiche" onClick={() => setFiche(c)}>
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </BoutonIcone>
                          <BoutonIcone titre="Supprimer ce client" ton="danger" onClick={() => setSuppression(c)}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </BoutonIcone>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Carte>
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
        {/* L'ORDRE DES CHAMPS suit la demande de l'éditeur : le PAYS
            avant la VILLE (le dropdown des villes s'active au choix du
            pays), l'EMAIL avant le TÉLÉPHONE — et le téléphone porte
            son INDICATIF dans une petite case attachée à droite
            (drapeau + code du pays choisi) : on saisit le numéro SANS
            le code du pays. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ label="Nom du client *" indicatif="obligatoire">
            <input className={styleInput} value={f.nom} onChange={(e) => maj("nom", e.target.value)} placeholder="Marie Dupont" />
          </Champ>
          <Champ label="Entreprise" indicatif="si client professionnel">
            <input className={styleInput} value={f.entreprise} onChange={(e) => maj("entreprise", e.target.value)} placeholder="Le Gourmet Paris" />
          </Champ>
          <Champ label="Pays">
            <ComboPays
              valeur={f.pays}
              onChange={(v) => {
                maj("pays", v);
                /* changer de pays réinitialise la ville. */
                maj("ville", "");
              }}
              ariaLabel="Pays du client"
            />
          </Champ>
          <Champ label="Ville">
            <ComboVilles
              villes={villesDuPays}
              valeur={f.ville}
              onChange={(v) => maj("ville", v)}
              desactive={!f.pays}
              libelleVide="Choisir une ville…"
              libelleDesactive="Choisissez d'abord le pays"
              ariaLabel="Ville du client"
            />
          </Champ>
          <Champ label="Email">
            <input className={styleInput} type="email" value={f.email} onChange={(e) => maj("email", e.target.value)} placeholder="marie@legourmet.fr" />
          </Champ>
          <Champ label="Téléphone" indicatif="sans le code du pays — il suit le pays choisi">
            <div className="flex">
              <input
                className={`${styleInput} min-w-0 flex-1 rounded-r-none border-r-0`}
                value={f.telephone}
                onChange={(e) => maj("telephone", e.target.value)}
                placeholder="6 12 34 56 78"
                inputMode="tel"
              />
              <span
                className="flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-r-lg border border-[#e4e4e4]/18 bg-[#232323] px-3 text-sm"
                title={`Indicatif de ${f.pays || "votre pays"}`}
              >
                <DrapeauPays code={codeDuPays(f.pays)} />
                <span className="font-medium text-white">{f.pays ? indicatif(codeDuPays(f.pays)) : "+…"}</span>
              </span>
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
          {/* DEUX champs site web (demande de l'éditeur) : le site
              ACTUEL du client s'il en a un, et le NOUVEAU SITE CRÉÉ
              pour lui — laissé vide tant que le site n'est pas
              réalisé (on viendra le remplir plus tard, dans l'espace
              Clients). */}
          <Champ label="Site web actuel du client" indicatif="s'il en a déjà un">
            <input className={styleInput} value={f.siteWeb} onChange={(e) => maj("siteWeb", e.target.value)} placeholder="https://son-site-actuel.fr" />
          </Champ>
          <Champ label="Nouveau site web créé" indicatif="le site que vous lui avez réalisé">
            <input className={styleInput} value={f.nouveauSiteWeb} onChange={(e) => maj("nouveauSiteWeb", e.target.value)} placeholder="https://le-nouveau-site.fr" />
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
              <BoutonAction variant="principal" onClick={() => fiche && ouvrirTravail(fiche)}>
                <Monitor className="h-4 w-4" aria-hidden="true" />
                {fiche.travail ? "Modifier le projet livré" : "Ajouter le projet livré"}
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
              <MiniDonnee icone={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Ville" valeur={[fiche.ville, fiche.pays].filter(Boolean).join(", ")} />
              <MiniDonnee icone={<Phone className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Téléphone" valeur={fiche.telephone} lien={fiche.telephone ? `tel:${fiche.telephone.replace(/\s+/g, "")}` : undefined} />
              <MiniDonnee icone={<Mail className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Email" valeur={fiche.email} lien={fiche.email ? `mailto:${fiche.email}` : undefined} />
              <MiniDonnee icone={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Activité" valeur={fiche.activite} />
              <MiniDonnee icone={<Users className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Trouvé via" valeur={fiche.source} />
              <MiniDonnee icone={<Globe className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Site web actuel" valeur={fiche.siteWeb?.replace(/^https?:\/\//, "")} lien={fiche.siteWeb} />
              <MiniDonnee icone={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Nouveau site créé" valeur={fiche.nouveauSiteWeb?.replace(/^https?:\/\//, "")} lien={fiche.nouveauSiteWeb} />
              <MiniDonnee icone={<FileText className="h-3.5 w-3.5" aria-hidden="true" />} libelle="Devis lié" valeur={fiche.devisNumero} />
            </div>

            {/* NOUVEAU SITE WEB CRÉÉ — édité ICI (demande de
                l'éditeur) : le champ reste vide tant que le site
                n'est pas réalisé, on revient le remplir dans la
                fiche du client. */}
            <div className="mt-3 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-3.5">
              <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-[#c8c8c8]/70 uppercase">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Nouveau site web créé
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  className={`${styleInput} min-w-0 flex-1`}
                  value={nouveauSite}
                  onChange={(e) => setNouveauSite(e.target.value)}
                  placeholder="https://le-site-que-vous-avez-cree.fr — laisser vide tant qu'il n'est pas livré"
                />
                <BoutonAction onClick={() => void sauvegarderNouveauSite()} disabled={nouveauSiteEnCours} className="shrink-0">
                  {nouveauSiteEnCours ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  Enregistrer
                </BoutonAction>
              </div>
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
                    Le projet livré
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
        titre="Le projet livré"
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

      {/* ---------- CONFIRMATION DE SUPPRESSION ---------- */}
      <ModaleConfirmation
        ouvert={suppression !== null}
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
