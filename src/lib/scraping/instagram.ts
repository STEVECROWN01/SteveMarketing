/**
 * OUTIL « INSTAGRAM » : pages d'entreprises Instagram
 * (bio, catégorie, email, téléphone, site web, localisation,
 * abonnés) des pages d'entreprises Instagram.
 *
 * Deux modes d'entrée :
 * - mots-clés / niche : découverte des comptes d'entreprises ;
 * - usernames directs : @comptes ou liens instagram.com/… collés.
 *
 * L'enrichissement essaie D'ABORD le point d'entrée public
 * d'Instagram (web_profile_info) ; si le serveur d'Instagram
 * refuse (réseau du serveur), les données des extraits de
 * recherche sont utilisées — et le PIVOT GOOGLE MAPS (fiches
 * d'entreprises du lieu demandé, dont beaucoup publient leur lien
 * Instagram) complète la découverte : l'outil ne demande JAMAIS de
 * coller des URL à la main.
 */
import { telechargerTexte, nettoyerTexte } from "./http";
import { chercherViaMoteurs, type ResultatMoteur } from "./moteurs";
import { extraireEmail, extraireTelephone, extraireSiteWeb, normaliserSiteWeb } from "./extraction";
import { entreprisesViaGoogleMaps, usernameInstagram, cleEntreprise } from "./pivot-maps";
import { diagnostiquerEntreprise } from "./qualite-site";
import type { EntrepriseScraped } from "./types";

/** Extrait les usernames d'un texte libre (@comptes, liens, liste). */
export function extraireUsernames(texte: string): string[] {
  const trouves = new Set<string>();
  for (const m of texte.matchAll(/instagram\.com\/([A-Za-z0-9._]{2,30})/gi)) {
    const u = usernameInstagram(`https://www.instagram.com/${m[1]}/`);
    if (u) trouves.add(u);
  }
  for (const m of texte.matchAll(/@([A-Za-z0-9._]{2,30})/g)) {
    const u = usernameInstagram(`https://www.instagram.com/${m[1]}/`);
    if (u) trouves.add(u);
  }
  return [...trouves].slice(0, 40);
}

/** Découvre des comptes d'entreprises depuis des mots-clés — les
 * extraits de chaque résultat sont CONSERVÉS (nom, abonnés, bio) :
 * ils servent de repli si Instagram refuse le serveur, sans
 * interroger le moteur une seconde fois par compte. */
async function decouvrirComptes(
  recherche: string,
  limite: number,
): Promise<Map<string, ResultatMoteur>> {
  const resultats = await chercherViaMoteurs(
    `site:instagram.com ${recherche}`,
    Math.max(20, limite * 2),
    { timeoutMs: 7_000, budgetMs: 12_000 },
  );
  const comptes = new Map<string, ResultatMoteur>();
  for (const r of resultats) {
    const u = usernameInstagram(r.url);
    if (!u || comptes.has(u)) continue;
    comptes.set(u, r);
    if (comptes.size >= limite) break;
  }
  return comptes;
}

type ProfilInstagram = {
  username: string;
  nomComplet?: string;
  bio?: string;
  categorie?: string;
  email?: string;
  telephone?: string;
  siteWeb?: string;
  localisation?: string;
  abonnes?: number;
  bloque?: boolean;
};

/** Parse la réponse du point d'entrée public web_profile_info. */
function parserWebProfile(json: string, username: string): ProfilInstagram | null {
  try {
    const donnees = JSON.parse(json) as {
      data?: {
        user?: {
          username?: string;
          full_name?: string;
          biography?: string;
          category_name?: string;
          public_email?: string;
          public_phone_number?: string;
          contact_phone_number?: string;
          edge_followed_by?: { count?: number };
          edge_owner_to_timeline_media?: { count?: number };
          external_url?: string;
          business_address_json?: string;
        };
      };
    };
    const u = donnees?.data?.user;
    if (!u) return null;
    let localisation: string | undefined;
    try {
      const adr = JSON.parse(u.business_address_json || "null") as
        | { city?: string; city_name?: string; country?: string; country_code?: string }
        | null;
      if (adr) localisation = [adr.city || adr.city_name, adr.country].filter(Boolean).join(", ");
    } catch {
      /* adresse absente */
    }
    const tel = u.public_phone_number || u.contact_phone_number;
    return {
      username: (u.username || username).toLowerCase(),
      nomComplet: nettoyerTexte(u.full_name, 90) || undefined,
      bio: nettoyerTexte(u.biography, 300) || undefined,
      categorie: nettoyerTexte(u.category_name, 60) || undefined,
      email: u.public_email?.toLowerCase() || undefined,
      telephone: tel ? (tel.startsWith("+") ? tel : `+${tel.replace(/[^\d]/g, "")}`) : undefined,
      siteWeb: normaliserSiteWeb(u.external_url) ?? undefined,
      localisation: localisation || undefined,
      abonnes: u.edge_followed_by?.count,
    };
  } catch {
    return null;
  }
}

/** Un extrait de recherche « X Followers, Y Following — Instagram
 * photos and videos from NAME (@username) » → profil partiel. */
function profilDepuisExtrait(username: string, r: ResultatMoteur): ProfilInstagram {
  const abonnes = r.titre.match(/([\d.,\s]{1,12})[KkMm]?[,\s]+Followers/i)?.[1];
  let nombre: number | undefined;
  if (abonnes) {
    const brut = Number(abonnes.replace(/[\s,]/g, ""));
    if (Number.isFinite(brut) && brut > 0) nombre = brut;
  }
  return {
    username,
    nomComplet: nettoyerTexte(r.titre.split("(")[0], 90) || undefined,
    bio: nettoyerTexte(r.extrait, 300) || undefined,
    abonnes: nombre,
    bloque: true,
  };
}

/** Profil public complet : point d'entrée Instagram, puis extrait
 * de recherche (fourni par la découverte ou cherché une fois). */
async function profilPublic(username: string, extrait?: ResultatMoteur): Promise<ProfilInstagram | null> {
  const entetes = {
    Accept: "application/json",
    "x-ig-app-id": "936619743392459",
    Referer: `https://www.instagram.com/${username}/`,
    "X-Requested-With": "XMLHttpRequest",
  };
  for (const hote of ["https://www.instagram.com", "https://i.instagram.com"]) {
    const corps = await telechargerTexte(
      `${hote}/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`,
      { timeoutMs: 6_000, entetes },
    );
    if (corps && corps.trimStart().startsWith("{")) {
      const profil = parserWebProfile(corps, username);
      if (profil) return profil;
    }
  }
  /* Repli : l'extrait conservé à la découverte, ou UNE recherche. */
  if (extrait) return profilDepuisExtrait(username, extrait);
  const resultats = await chercherViaMoteurs(`"${username}" instagram followers`, 5, {
    timeoutMs: 6_000,
    budgetMs: 7_000,
  });
  for (const r of resultats) {
    if (usernameInstagram(r.url) === username) return profilDepuisExtrait(username, r);
  }
  return null;
}

/** Construit l'entreprise depuis un profil public. */
function versEntreprise(profil: ProfilInstagram): EntrepriseScraped {
  const bio = profil.bio ?? "";
  const siteWeb =
    profil.siteWeb ?? (extraireSiteWeb(bio) ? normaliserSiteWeb(extraireSiteWeb(bio)) : undefined);
  return {
    source: "instagram",
    nom: profil.nomComplet || profil.username,
    niche: profil.categorie || "Entreprise Instagram",
    bio: bio || undefined,
    localisation: profil.localisation || undefined,
    pays: profil.localisation?.split(",").pop()?.trim() || undefined,
    telephone: profil.telephone || extraireTelephone(bio),
    email: profil.email || extraireEmail(bio),
    siteWeb: siteWeb ?? undefined,
    employes: profil.abonnes
      ? `${profil.abonnes.toLocaleString("fr-FR")} abonnés`
      : undefined,
    contact: profil.username,
    urlSource: `https://www.instagram.com/${profil.username}/`,
    siteWebPresent: Boolean(siteWeb),
  };
}

/** Fusionne un profil Instagram dans une entreprise trouvée par le
 * pivot Google Maps : la bio, l'email et les abonnés d'Instagram
 * complètent la fiche SANS écraser ses coordonnées réelles
 * (téléphone, adresse — la fiche Google Maps les publie). */
function fusionnerProfilInstagram(e: EntrepriseScraped, p: ProfilInstagram): void {
  if (p.bio && p.bio.length > (e.bio?.length ?? 0)) e.bio = p.bio;
  if (p.categorie) e.niche = p.categorie;
  if (p.email) e.email = p.email;
  if (p.telephone && !e.telephone) e.telephone = p.telephone;
  if (p.siteWeb && !e.siteWeb) {
    e.siteWeb = p.siteWeb;
    e.siteWebPresent = true;
  }
  if (p.localisation && !e.localisation) e.localisation = p.localisation;
  if (p.abonnes) e.employes = `${p.abonnes.toLocaleString("fr-FR")} abonnés`;
  e.contact = p.username;
  e.urlSource = `https://www.instagram.com/${p.username}/`;
  e.reseauxSociaux = { ...e.reseauxSociaux, instagram: `https://www.instagram.com/${p.username}/` };
}

/** POINT D'ENTRÉE : pages d'entreprises Instagram.
 * `lieu` (ville, pays) active le pivot Google Maps — les fiches des
 * commerçants du lieu publient souvent leur lien Instagram. */
export async function scraperInstagram(params: {
  recherche: string;
  limite?: number;
  lieu?: string;
  codePays?: string;
  echeanceMs?: number;
}): Promise<{
  entreprises: EntrepriseScraped[];
  avertissement?: string;
}> {
  const limite = params.limite ?? 25;
  const echeance = params.echeanceMs ?? Date.now() + 32_000;
  const restant = () => echeance - Date.now();
  const recherche = params.recherche.trim();
  if (!recherche) return { entreprises: [], avertissement: "Recherche vide." };

  const entreprises: EntrepriseScraped[] = [];
  const vues = new Set<string>();
  let profilsComplets = 0;
  let profilsPartiels = 0;
  const ajouter = (e: EntrepriseScraped) => {
    const cle = cleEntreprise(e, "instagram");
    if (vues.has(cle)) return;
    vues.add(cle);
    entreprises.push(e);
  };
  const lireProfils = async (comptes: Map<string, ResultatMoteur>) => {
    const usernames = [...comptes.keys()];
    for (let i = 0; i < usernames.length; i += 4) {
      if (restant() <= 6_000 || entreprises.length >= limite) break;
      const morceau = usernames.slice(i, i + 4);
      const profils = await Promise.all(
        morceau.map((u) => profilPublic(u, comptes.get(u))),
      );
      for (const profil of profils) {
        if (!profil) continue;
        if (profil.bloque) profilsPartiels += 1;
        else profilsComplets += 1;
        ajouter(versEntreprise(profil));
      }
    }
  };

  /* 1. usernames directs (@comptes / liens) collés. */
  const directs = extraireUsernames(recherche);
  if (directs.length > 0) {
    const comptes = new Map<string, ResultatMoteur>();
    for (const u of directs) comptes.set(u, { url: `https://www.instagram.com/${u}/`, titre: "", extrait: "" });
    await lireProfils(comptes);
    if (entreprises.length === 0) {
      return {
        entreprises: [],
        avertissement:
          "Instagram n'a répondu à aucune requête depuis ce serveur (limitations d'accès) — réessayez dans un instant.",
      };
    }
  } else {
    /* 2. Découverte par moteurs (extraits conservés — repli sans
     * nouvelle requête par compte). */
    if (restant() > 8_000) {
      const comptes = await decouvrirComptes(
        [recherche, params.lieu ?? ""].filter(Boolean).join(" "),
        limite,
      );
      await lireProfils(comptes);
    }

    /* 3. PIVOT GOOGLE MAPS : commerçants du lieu qui publient leur
     *    lien Instagram (sur la fiche ou sur leur site) — y compris
     *    les vendeurs SANS site web. */
    if (entreprises.length < limite && params.lieu && restant() > 14_000) {
      const fiches = await entreprisesViaGoogleMaps({
        recherche,
        lieu: params.lieu,
        limite: Math.max(10, limite),
        codePays: params.codePays,
        echeanceMs: Math.min(echeance - 10_000, Date.now() + 16_000),
      });
      for (let i = 0; i < fiches.length; i += 4) {
        if (restant() <= 8_000 || entreprises.length >= limite) break;
        const morceau = fiches.slice(i, i + 4);
        await Promise.all(
          morceau.map(async (f) => {
            let username = usernameInstagram(f.reseauxSociaux?.instagram);
            /* Pas de lien sur la fiche : lire le SITE de l'entreprise
             * (diagnostic économe — il remplit aussi reseauxSociaux,
             * email, dirigeant… réutilisés par le lot). */
            if (!username && f.siteWebPresent && restant() > 11_000) {
              await diagnostiquerEntreprise(f, {
                echeanceMs: Math.min(echeance - 7_000, Date.now() + 14_000),
                complet: false,
              });
              username = usernameInstagram(f.reseauxSociaux?.instagram);
            }
            if (!username) return; /* l'outil Instagram ne garde que
             * les entreprises QUI ONT un compte Instagram */
            f.source = "instagram";
            const profil = restant() > 8_000 ? await profilPublic(username) : null;
            if (profil && !profil.bloque) profilsComplets += 1;
            else profilsPartiels += 1;
            if (profil) fusionnerProfilInstagram(f, profil);
            else {
              f.contact = username;
              f.urlSource = `https://www.instagram.com/${username}/`;
              f.reseauxSociaux = { ...f.reseauxSociaux, instagram: f.urlSource };
            }
            ajouter(f);
          }),
        );
      }
    }
  }

  if (entreprises.length === 0) {
    return {
      entreprises: [],
      avertissement: params.lieu
        ? `Aucun compte Instagram trouvé pour « ${recherche} » à ${params.lieu} — essayez une autre niche ou un autre lieu.`
        : "Aucun compte trouvé — choisissez le pays (et la ville) de la recherche, ou collez directement des comptes (@entreprise ou liens instagram.com).",
    };
  }
  let avertissement: string | undefined;
  if (profilsComplets === 0 && profilsPartiels > 0) {
    avertissement =
      "Instagram a refusé la réponse complète depuis ce serveur — coordonnées des fiches et extraits de recherche affichés ; réessayez plus tard pour les bios complètes.";
  } else if (profilsPartiels > 0) {
    avertissement = `${profilsPartiels} profil${profilsPartiels > 1 ? "s" : ""} sur ${entreprises.length} n'ont répondu qu'en partie (limites d'Instagram) — coordonnées complètes pour les autres.`;
  }
  return { entreprises, avertissement };
}
