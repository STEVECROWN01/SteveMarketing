"use client";

import React, { useRef, useState } from "react";
import { Check, CheckCircle2, Loader2, Share2, Star, Upload } from "lucide-react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { PageHero } from "@/components/marketing/Marketing";
import { AvatarDefaut } from "@/components/marketing/AvatarDefaut";
import { BrowserMockup, PhoneMockup } from "@/components/media/Media";
import { PROJECTS, SITE } from "@/lib/site";
import { useT } from "@/i18n";

/**
 * LA PAGE « LAISSER UN AVIS » — le formulaire public du site.
 *
 * L'ENTÊTE (demande de l'éditeur, volet 54 : « la partie le bloc de
 * texte qui est avant le formulaire — je veux que tu le mettes avec
 * un design comme tel que tu l'as fait pour la page de SEO,
 * Méthode etc. ») : le même PageHero que ces pages — eyebrow, grand
 * titre, description, fond quadrillé.
 *
 * DEUX COLONNES À MÊME HAUTEUR (demande de l'éditeur) : le
 * FORMULAIRE à gauche, et À CÔTÉ l'ÉVALUATION DÉTAILLÉE du travail
 * réalisé — communication, professionnalisme, qualité du travail
 * livré, respect des délais — chaque critère noté de 1 à 5 étoiles,
 * le panneau TOUJOURS À LA MÊME HAUTEUR que le formulaire, la note
 * totale ancrée en bas.
 *
 * CHAQUE ÉTOILE SE SÉLECTIONNE ET SE DÉSÉLECTIONNE PAR ELLE-MÊME
 * (demande de l'éditeur, volet 54 : « si on veut sélectionner une
 * étoile, c'est cette étoile qu'on doit cliquer. Et si on veut
 * désélectionner une étoile, c'est cette étoile qu'on doit cliquer
 * pour la désélectionner ») : cliquer la DERNIÈRE étoile active la
 * retire (5→4→…→0) ; cliquer une étoile au-delà étend la note.
 *
 * LE BOUTON « DÉPOSER MON AVIS » N'EST PAS CLIQUABLE tant que les
 * champs obligatoires (nom, e-mail, témoignage) et la note ne sont
 * pas remplis (demande de l'éditeur, volet 54).
 *
 * LA NOTE TOTALE, TOUT EN SYNCHRONISATION (demande de l'éditeur) :
 * la MOYENNE des critères ÉVALUÉS (à une décimale) — c'est exactement
 * elle qui est envoyée, puis publiée sur le site après approbation
 * (4,8 reste 4,8) ; les étoiles du haut en sont le miroir en direct.
 *
 * L'E-MAIL (demande de l'éditeur) : OBLIGATOIRE — mais jamais
 * publié sur le site : il sert uniquement à recontacter le client
 * (visible dans le back-office uniquement).
 *
 * LE CLIENT DÉPOSE SA PHOTO DE PROFIL : champ dédié « Choisir une
 * photo », aperçu rond immédiat, compression NAVIGATEUR en carré
 * 256 px JPEG (~15-25 Ko) — la photo s'affichera DANS la carte du
 * témoignage, à gauche du nom. Un avis sans photo reste possible.
 *
 * VOLET 68 — SANS PHOTO, L'AVATAR PAR DÉFAUT DU SITE (demande de
 * l'éditeur, 3e rappel) : la photo est OPTIONNELLE — le bouton
 * n'en dépend JAMAIS — et l'avis publié porte l'avatar par défaut
 * à initiales sur dégradé (AvatarDefaut), le même style que les
 * témoignages par défaut du site ; le formulaire le PRÉVISUALISE
 * en direct à côté du nom saisi.
 *
 * VOLET 68 — VALIDATIONS EN DIRECT : l'e-mail doit être un VRAI
 * format (champ en rouge + message sinon), l'URL du site livré —
 * optionnelle — doit être valide elle aussi, et le témoignage
 * compte 10 caractères au moins ; sous le bouton, la liste de ce
 * qui manque s'affiche en direct.
 *
 * LES ÉTOILES SONT JAUNES (#FACC15 — demande de l'éditeur),
 * cohérentes avec la preuve sociale du site.
 */

/** Compresse la photo choisie en carré 256 px JPEG (data URL,
 * ~15-25 Ko) — le recadrage est centré. */
async function compresserPhoto(fichier: File): Promise<string | null> {
  if (!fichier.type.startsWith("image/")) return null;
  try {
    const bitmap = await createImageBitmap(fichier);
    const cote = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const contexte = canvas.getContext("2d");
    if (!contexte) return null;
    contexte.drawImage(
      bitmap,
      (bitmap.width - cote) / 2,
      (bitmap.height - cote) / 2,
      cote,
      cote,
      0,
      0,
      256,
      256,
    );
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
}

/** Une étoile remplie au prorata (part de 0 à 1) — entière,
 * vide, ou fractionnée (la fraction remplit la dernière en largeur).
 * Partagée par le CHOIX de note et les AFFICHAGES : la note totale
 * calculée (ex. 4,5) se voit exactement pareil partout. */
function EtoileProRata({ part, taille }: { part: number; taille: string }) {
  if (part >= 1) return <Star fill="#FACC15" strokeWidth={1.6} className={taille} />;
  if (part <= 0) return <Star fill="none" stroke="#c8c8c8" strokeWidth={1.6} className={taille} />;
  return (
    <span className={`relative inline-flex ${taille} items-center justify-center`}>
      <Star className={`absolute ${taille}`} fill="none" stroke="#c8c8c8" strokeWidth={1.6} />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.round(part * 100)}%` }}>
        <Star fill="#FACC15" strokeWidth={1.6} className={taille} />
      </span>
    </span>
  );
}

/** Les cinq étoiles jaunes CLIQUABLES — un choix de note. La valeur
 * affichée peut être FRACTIONNAIRE (la note totale calculée, ex.
 * 4,5) : les étoiles se remplissent alors au prorata. Quand
 * `interactive` est faux — la note suit l'évaluation détaillée —
 * les étoiles deviennent un affichage en direct, sans clics.
 *
 * CHAQUE ÉTOILE SE SÉLECTIONNE ET SE DÉSÉLECTIONNE PAR ELLE-MÊME
 * (demande de l'éditeur, volet 54) : cliquer la dernière étoile
 * active la RETIRE (la note 5 redevient 4, …, la dernière étoile
 * restante se désélectionne elle aussi) ; cliquer une étoile
 * au-delà de la note actuelle l'étend. */
function EntreeEtoiles({
  valeur,
  surChoix,
  taille = "h-7 w-7",
  libelle,
  interactive = true,
}: {
  valeur: number;
  surChoix: (n: number) => void;
  taille?: string;
  libelle: string;
  interactive?: boolean;
}) {
  const { t } = useT();
  return (
    <span className="flex items-center gap-1" role="radiogroup" aria-label={libelle}>
      {[1, 2, 3, 4, 5].map((i) => {
        const etoile = (
          <EtoileProRata part={Math.max(0, Math.min(1, valeur - (i - 1)))} taille={taille} />
        );
        if (!interactive) {
          return (
            <span key={i} className="rounded p-0.5" aria-hidden="true">
              {etoile}
            </span>
          );
        }
        return (
          <button
            key={i}
            type="button"
            /* l'étoile cliquée : si elle est la DERNIÈRE active, elle
             * se désélectionne (la note redescend d'un cran) ; sinon
             * la note monte jusqu'à elle. */
            onClick={() => surChoix(valeur === i ? i - 1 : i)}
            role="radio"
            aria-checked={valeur === i}
            aria-label={`${i} ${t("sur 5")}`}
            className="cursor-pointer rounded p-0.5 transition-transform hover:scale-110"
          >
            {etoile}
          </button>
        );
      })}
    </span>
  );
}

/** Les cinq étoiles jaunes d'un affichage (remplies au prorata). */
function EtoilesAffichage({ note, taille = "h-[18px] w-[18px]" }: { note: number; taille?: string }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <EtoileProRata key={i} part={Math.max(0, Math.min(1, note - (i - 1)))} taille={taille} />
      ))}
    </span>
  );
}

/** VOLET 64 — LA SECTION « RECOMMANDATIONS » (demande de
 * l'éditeur : avant le footer de la page « Laisser un avis », une
 * section qui invite à RECOMMANDER le concepteur — design soigné,
 * animations d'entrée, titre, description, visuel, texte, et un
 * bouton PARTAGER / COPIER LE LIEN qui mène les visiteurs vers le
 * site, où ils peuvent prendre contact).
 *
 * LE LIEN PARTAGÉ : la page CONTACT du site (SITE.url/contact) — la
 * personne qui le reçoit découvre le travail de Stevens Akpovi et
 * peut lui écrire directement.
 *
 * LE BOUTON : l'API navigator.share quand elle existe (mobile,
 * partage natif) ; à défaut le lien est COPIÉ dans le presse-papiers
 * (avec repli ancien execCommand) et le bouton confirme « Lien
 * copié ». VOLET 68 : PLUS AUCUNE URL AFFICHÉE SOUS LE BOUTON
 * (demande de l'éditeur : « il faut supprimer le lien qui est sous
 * le bouton ») — la copie marche partout sans elle.
 *
 * LE VISUEL : la même composition de MOCKUPS ÉPINGLÉS que le hero
 * (navigateur + téléphone, projet AFRIBAYIT — le réglage d'origine)
 * sur sa plaque inclinée — le produit partagé se voit littéralement. */
function SectionRecommandations() {
  const { t, tf } = useT();
  const [copie, setCopie] = useState(false);
  const lienContact = `${SITE.url}/contact`;
  const afribayit = PROJECTS.find((p) => p.id === "afribayit") ?? PROJECTS[0];

  async function partager() {
    const donnees = {
      title: t("Stevens Akpovi — création de sites web professionnels"),
      text: t("Un professionnel qui crée des sites web qui génèrent des ventes — je le recommande."),
      url: lienContact,
    };
    /* Partage natif quand disponible (mobile)… */
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(donnees);
        return;
      } catch {
        /* partage annulé — on retombe sur la copie */
      }
    }
    /* …sinon COPIE du lien dans le presse-papiers — avec repli
     * ancien (textarea éphémère + execCommand) pour les navigateurs
     * sans clipboard API : la copie marche TOUJOURS, plus besoin
     * de l'URL affichée sous le bouton (supprimée, volet 68). */
    try {
      await navigator.clipboard.writeText(lienContact);
      setCopie(true);
      window.setTimeout(() => setCopie(false), 2600);
    } catch {
      try {
        const zone = document.createElement("textarea");
        zone.value = lienContact;
        zone.style.position = "fixed";
        zone.style.opacity = "0";
        document.body.appendChild(zone);
        zone.select();
        document.execCommand("copy");
        document.body.removeChild(zone);
        setCopie(true);
        window.setTimeout(() => setCopie(false), 2600);
      } catch {
        /* copie impossible — le partage natif reste le chemin principal. */
      }
    }
  }

  return (
    <section
      aria-labelledby="recommandations-titre"
      className="section-deep relative overflow-hidden py-16 sm:py-20 lg:py-24"
    >
      {/* Décor : la grille discrète du site + un halo citron très
          doux — la section célèbre le bouche-à-oreille. */}
      <div className="bg-grid-dark absolute inset-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full bg-[#BFFF00] opacity-[0.05] blur-[120px]"
      />
      <div className="container-site relative">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 xl:gap-20">
          {/* ---------- Le texte ---------- */}
          <div>
            <Reveal direction="up">
              <p className="text-eyebrow">{t("RECOMMANDATIONS")}</p>
            </Reveal>
            <RevealText
              as="h2"
              text={t("Recommandez-moi autour de vous.")}
              boldText={t("autour")}
              delay={0.08}
              className="text-section-title mt-4 max-w-xl text-white"
            />
            <Reveal direction="up" delay={0.15}>
              <p className="text-body mt-5 max-w-xl text-[#c8c8c8]">
                {t(
                  "Un professionnel de votre entourage a besoin d'un site web qui valorise son activité ? Partagez mon travail en un geste : le lien mène à ma page de contact, où il pourra me découvrir et prendre directement contact.",
                )}
              </p>
            </Reveal>
            <Reveal direction="up" delay={0.2}>
              <div className="mt-8 flex flex-col items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => void partager()}
                  aria-label={t("Partager la page de contact de Stevens Akpovi")}
                  className="btn-fill inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#a9d400] bg-[#BFFF00] px-8 py-4 text-sm font-medium text-[#1c1c1c] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(191,255,0,0.45)] [&::before]:bg-[#a9d400]"
                >
                  {copie ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  {copie ? t("Lien copié !") : t("Partager mon travail")}
                </button>
              </div>
            </Reveal>
          </div>

          {/* ---------- Le visuel : la composition de mockups du hero
              (navigateur + téléphone épinglés, AFRIBAYIT — le réglage
              d'origine), sur sa plaque inclinée. ---------- */}
          <Reveal direction="left" delay={0.12} className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative mx-auto flex w-fit rotate-[2deg] justify-center py-6">
              {/* La plaque grise inclinée. */}
              <div
                aria-hidden="true"
                className="absolute inset-0 -rotate-[2.5deg] rounded-[2rem] bg-[#e4e4e4] opacity-[0.12]"
              />
              {/* Le mockup NAVIGATEUR — la version ordinateur du
                  projet, couleurs d'origine. */}
              <div className="relative w-[78%]">
                {afribayit ? (
                  <BrowserMockup
                    src={afribayit.desktop}
                    src2x={afribayit.desktop2x}
                    srcSmall={afribayit.desktopSmall}
                    srcSmallWidth={640}
                    alt={tf("Aperçu du site {name}", { name: afribayit.name })}
                    url={afribayit.url}
                    width={1440}
                    height={900}
                    color
                    sizes="(max-width: 640px) 70vw, (max-width: 1023px) 340px, 420px"
                  />
                ) : null}
              </div>
              {/* Le mockup TÉLÉPHONE épinglé par-dessus, en bas à
                  droite — la version mobile du même projet. */}
              <div className="absolute -bottom-3 -right-2 z-10 w-[26%] sm:-right-4 sm:w-[24%]">
                {afribayit ? (
                  <PhoneMockup
                    src={afribayit.mobile}
                    src2x={afribayit.mobile2x}
                    alt={tf("Aperçu mobile du site {name}", { name: afribayit.name })}
                    width={390}
                    height={844}
                    color
                    sizes="(max-width: 640px) 90px, 110px"
                  />
                ) : null}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function AvisPage() {
  const { t } = useT();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [entreprise, setEntreprise] = useState("");
  const [site, setSite] = useState("");
  /* LES ÉTOILES PARTENT VIDES (demande de l'éditeur) : « ça devait
   * être vide et maintenant il faut sélectionner pour noter » —
   * plus aucune présélection, chaque note se choisit d'un clic. */
  const [note, setNote] = useState(0);
  const [criteres, setCriteres] = useState({ communication: 0, professionnalisme: 0, qualite: 0, delais: 0 });
  const [commentaire, setCommentaire] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<"attente" | "envoi" | "envoye" | "erreur">("attente");
  const [messageErreur, setMessageErreur] = useState<string | null>(null);
  const champPhoto = useRef<HTMLInputElement>(null);

  /* LA NOTE TOTALE — TOUT EN SYNCHRONISATION (demande de l'éditeur) :
   * la moyenne des critères ÉVALUÉS (seuls ceux réellement notés
   * comptent, à une décimale). C'est CETTE note — et elle seule —
   * qui s'affiche en haut du formulaire (miroir non cliquable,
   * VOLET 64), au pied de l'évaluation détaillée, et qui part vers
   * le serveur : la même partout, mise à jour en direct. */
  const noteCriteres = [
    criteres.communication,
    criteres.professionnalisme,
    criteres.qualite,
    criteres.delais,
  ].filter((n) => n > 0);
  const criteresActifs = noteCriteres.length > 0;
  const noteFinale = criteresActifs
    ? Math.round((noteCriteres.reduce((s, n) => s + n, 0) / noteCriteres.length) * 10) / 10
    : note;
  const noteAffichee =
    noteFinale > 0
      ? noteFinale.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
      : "—";

  /* LE BOUTON « DÉPOSER MON AVIS » N'EST PAS CLIQUABLE tant que
   * tout n'est pas rempli (demande de l'éditeur — TROISIÈME
   * rappel, appliqué pour de bon au volet 68) : nom, e-mail à un
   * VRAI format, témoignage d'au moins 10 caractères ET la note
   * (l'évaluation détaillée). LA PHOTO DE PROFIL N'Y COMPTE PAS :
   * elle est OPTIONNELLE — un avis sans photo se dépose tout
   * pareil, et le site lui donne son avatar par défaut.
   *
   * PLUS JAMAIS D'ÉCHEC SILENCIEUX (volet 68) : chaque exigence non
   * remplie s'affiche EN DIRECT — le champ fautif passe en rouge
   * (e-mail, URL du site, témoignage trop court) et une ligne
   * sous le bouton liste ce qui manque, une par une. */
  const emailValide = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(
    email.trim(),
  );
  /* L'URL du site livré : champ OPTIONNEL, mais s'il est rempli
   * il doit être un VRAI format d'URL (domaine avec point) — le
   * schéma https:// reste facultatif à la saisie (volet 68). */
  const urlSiteValide =
    site.trim().length === 0 ||
    /^(https?:\/\/)?([\w-]+\.)+[A-Za-z]{2,}(:\d+)?(\/[^\s]*)?$/.test(site.trim());
  const formulaireValide =
    nom.trim().length > 0 &&
    emailValide &&
    urlSiteValide &&
    commentaire.trim().length >= 10 &&
    noteFinale >= 1;

  /* Les retours EN DIRECT de chaque champ (volet 68) : un champ
   * rempli mais invalide se signale immédiatement — plus jamais un
   * bouton qui « ne s'active pas sans raison ». */
  const emailInvalide = email.trim().length > 0 && !emailValide;
  const siteInvalide = site.trim().length > 0 && !urlSiteValide;
  const commentaireCourt = commentaire.trim().length > 0 && commentaire.trim().length < 10;
  /* L'indice sous le bouton n'apparaît qu'après un premier contact
   * avec le formulaire (page vierge : rien à signaler). */
  const formulaireTouche =
    nom.trim().length > 0 ||
    email.trim().length > 0 ||
    site.trim().length > 0 ||
    commentaire.trim().length > 0 ||
    criteresActifs;
  const manquants: string[] = [];
  if (!nom.trim()) manquants.push(t("votre nom"));
  if (!emailValide)
    manquants.push(t(email.trim() ? "une adresse e-mail valide" : "votre e-mail"));
  if (!urlSiteValide) manquants.push(t("une URL de site valide"));
  if (commentaire.trim().length < 10)
    manquants.push(t("un témoignage d'au moins 10 caractères"));
  if (noteFinale < 1)
    manquants.push(t("votre note — les étoiles de l'évaluation détaillée"));

  async function deposer(e: React.FormEvent) {
    e.preventDefault();
    if (envoi === "envoi") return;
    setMessageErreur(null);
    if (!nom.trim() || commentaire.trim().length < 10) {
      setMessageErreur(t("Indiquez votre nom et un témoignage (au moins 10 caractères)."));
      return;
    }
    /* L'E-MAIL EST OBLIGATOIRE (jamais publié — voir le panneau
     * d'évaluation et le back-office) et à un VRAI format (volet 68). */
    if (!emailValide) {
      setMessageErreur(t("Indiquez une adresse e-mail valide — elle ne sera jamais publiée."));
      return;
    }
    /* L'URL du site livré (optionnelle) : un VRAI format si elle
     * est remplie (volet 68). */
    if (!urlSiteValide) {
      setMessageErreur(t("L'adresse du site livré n'est pas valide (ex. : https://monsite.com)."));
      return;
    }
    /* UNE NOTE EST OBLIGATOIRE — elle se donne dans les critères de
     * l'évaluation détaillée (VOLET 64 : les étoiles du haut du
     * formulaire sont le miroir de cette moyenne, plus un bouton
     * cliquable). */
    if (noteFinale < 1) {
      setMessageErreur(
        t("Attribuez une note : les critères de l'évaluation détaillée."),
      );
      return;
    }
    setEnvoi("envoi");
    try {
      const res = await fetch("/api/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom: nom.trim(),
          email: email.trim(),
          entreprise: entreprise.trim() || undefined,
          /* L'URL normalisée : le schéma https:// est ajouté s'il
           * manque — le lien stocké est directement cliquable. */
          site: site.trim()
            ? /^https?:\/\//i.test(site.trim())
              ? site.trim()
              : `https://${site.trim()}`
            : undefined,
          /* LA NOTE TOTALE CALCULÉE — pas la note brute du haut : la
           * moyenne des critères évalués (ou la note directe sans
           * critère) : le site publiera EXACTEMENT cette valeur. */
          note: noteFinale,
          criteres,
          commentaire: commentaire.trim(),
          photo: photo ?? undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setMessageErreur(data?.error ?? t("L'envoi a échoué — réessayez dans un instant."));
        setEnvoi("erreur");
        return;
      }
      setEnvoi("envoye");
    } catch {
      setMessageErreur(t("L'envoi a échoué — réessayez dans un instant."));
      setEnvoi("erreur");
    }
  }

  return (
    <>
      {/* L'ENTÊTE — LE MÊME DESIGN que les pages SEO, Méthode, etc.
          (demande de l'éditeur, volet 54) : PageHero — eyebrow, grand
          titre, description, fond quadrillé. */}
      <PageHero
        eyebrow={t("Vous avez travaillé avec moi ?")}
        title={t("Laissez votre avis.")}
        intro={t(
          "Votre témoignage aidera les prochains clients à se décider — il apparaîtra sur le site après une courte validation.",
        )}
      />

      <section className="section-dark py-16 sm:py-20 lg:py-24">
        <div className="container-site max-w-5xl">
          {/* LE BOX VERT de confirmation — texte exact demandé par
              l'éditeur (plus de deuxième phrase). */}
          {envoi === "envoye" ? (
            <div
              className="mx-auto mt-8 max-w-xl rounded-2xl border border-[#22c55e]/40 bg-[#22c55e]/10 p-6 sm:p-7"
              role="status"
            >
              <p className="flex items-center gap-3 font-display text-lg font-semibold text-white">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#22c55e]" aria-hidden="true" />
                {t("Merci pour votre avis !")}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#d9f5e2]">
                {t("Votre témoignage est bien reçu. Il paraîtra sur le site après une courte validation.")}
              </p>
            </div>
          ) : (
            <Reveal direction="up" delay={0.2}>
              {/* LE FORMULAIRE À GAUCHE, L'ÉVALUATION DÉTAILLÉE À
                  DROITE — LES DEUX PANNEAUX À LA MÊME HAUTEUR
                  (demande de l'éditeur : « le bloc du rating qui est
                  à droite du formulaire d'avis doit avoir la même
                  hauteur que le bloc du formulaire d'avis ») :
                  lg:items-stretch + panneau flex — la note totale
                  s'ancre en bas. */}
              <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
              {/* ---------------- LE FORMULAIRE ---------------- */}
              <form
                onSubmit={deposer}
                /* noValidate : les messages d'erreur du SITE (encadré
                 * rouge) s'affichent systématiquement — la validation
                 * native du navigateur (bulle « veuillez inclure un @ »)
                 * ne s'en mêle plus, tout passe par nos contrôles. */
                noValidate
                className="rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6 sm:p-8"
              >
                {/* LA NOTE TOTALE — EN PREMIÈRE POSITION : cinq
                    étoiles, la note affichée directement à côté.
                    VOLET 64 — LES ÉTOILES NE SONT PLUS CLIQUABLES
                    (demande de l'éditeur) : elles sont le MIROIR EN
                    DIRECT de l'évaluation détaillée « Votre
                    évaluation » — la moyenne des critères notés se
                    reflète ici automatiquement, note et remplissage
                    à l'unisson ; la note se donne UNIQUEMENT dans
                    les critères de droite. */}
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <EntreeEtoiles
                      valeur={noteFinale}
                      surChoix={() => {}}
                      interactive={false}
                      libelle={t("Votre note sur 5")}
                    />
                    <span className="font-display text-lg font-semibold text-white">
                      {noteAffichee}
                      <span className="text-[#c8c8c8]">/5</span>
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#c8c8c8]/70">
                    {t("Cette note suit en direct la moyenne de votre évaluation détaillée.")}
                  </p>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-white">{t("Votre nom *")}</span>
                    <input
                      value={nom}
                      onChange={(e) => setNom(e.target.value)}
                      placeholder="Marie D."
                      maxLength={80}
                      required
                      className="min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                    />
                  </label>
                  {/* L'E-MAIL — OBLIGATOIRE, jamais publié : il sert
                      uniquement à recontacter le client (back-office). */}
                  <label className="block">
                    <span className="mb-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-white">{t("Votre e-mail *")}</span>
                      <span className="text-[10px] text-[#c8c8c8]/70">{t("Jamais publié")}</span>
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="marie@entreprise.com"
                      maxLength={160}
                      required
                      aria-invalid={emailInvalide}
                      className={`min-h-[46px] w-full rounded-lg border bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:outline-none ${
                        emailInvalide
                          ? "border-[#ea384c]/70 focus:border-[#ea384c]"
                          : "border-[#e4e4e4]/18 focus:border-[#e4e4e4]"
                      }`}
                    />
                    {emailInvalide ? (
                      <span className="mt-1.5 block text-[11px] leading-snug text-[#ff9aa5]">
                        {t("Format d'e-mail invalide — ex. : marie@entreprise.com")}
                      </span>
                    ) : null}
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-white">{t("Votre entreprise")}</span>
                    <input
                      value={entreprise}
                      onChange={(e) => setEntreprise(e.target.value)}
                      placeholder={t("Le Gourmet Paris")}
                      maxLength={120}
                      className="min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-white">
                      {t("Le site que je vous ai livré (optionnel)")}
                    </span>
                    <input
                      value={site}
                      onChange={(e) => setSite(e.target.value)}
                      placeholder="https://…"
                      maxLength={300}
                      aria-invalid={siteInvalide}
                      className={`min-h-[46px] w-full rounded-lg border bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:outline-none ${
                        siteInvalide
                          ? "border-[#ea384c]/70 focus:border-[#ea384c]"
                          : "border-[#e4e4e4]/18 focus:border-[#e4e4e4]"
                      }`}
                    />
                    {siteInvalide ? (
                      <span className="mt-1.5 block text-[11px] leading-snug text-[#ff9aa5]">
                        {t("Format d'URL invalide — ex. : https://monsite.com")}
                      </span>
                    ) : null}
                  </label>
                </div>

                {/* LA PHOTO DE PROFIL — champ dédié avec aperçu compressé. */}
                <div className="mt-4">
                  <p className="mb-1.5 text-xs font-medium text-white">{t("Votre photo de profil")}</p>
                  <div className="flex flex-wrap items-center gap-4">
                    {photo ? (
                      <img
                        src={photo}
                        alt="Aperçu de votre photo de profil"
                        width={64}
                        height={64}
                        /* VOLET 81 — PERFORMANCE : l'aperçu (64 px, bas de
                           page) charge AU DÉFILEMENT, décodage asynchrone. */
                        loading="lazy"
                        decoding="async"
                        className="h-16 w-16 rounded-full border border-[#e4e4e4]/25 object-cover"
                      />
                    ) : nom.trim() ? (
                      /* VOLET 68 — L'AVATAR PAR DÉFAUT, PRÉVISUALISÉ EN
                       * DIRECT : sans photo, c'est EXACTEMENT cet
                       * avatar (initiales sur dégradé, comme les
                       * témoignages par défaut) qui accompagnera le
                       * nom sur le site — le client le voit avant
                       * même de déposer son avis. */
                      <AvatarDefaut
                        nom={nom.trim()}
                        classe="h-16 w-16 text-lg"
                        habillage="border border-[#e4e4e4]/25"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e4e4e4]/10 text-[#c8c8c8]/60"
                      >
                        <Upload className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => champPhoto.current?.click()}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-4 py-2 text-sm text-white transition-colors hover:border-[#e4e4e4]"
                      >
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        {t("Choisir une photo")}
                      </button>
                      {photo ? (
                        <button
                          type="button"
                          onClick={() => setPhoto(null)}
                          className="inline-flex min-h-[42px] cursor-pointer items-center rounded-full px-3 py-2 text-sm text-[#c8c8c8] underline decoration-[#c8c8c8]/40 underline-offset-2 hover:text-white"
                        >
                          {t("Retirer la photo")}
                        </button>
                      ) : (
                        <span className="text-xs text-[#c8c8c8]/70">{t("Optionnel — sans photo, l'avatar par défaut à vos initiales accompagnera votre nom.")}</span>
                      )}
                    </div>
                    <input
                      ref={champPhoto}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      aria-label={t("Choisir une photo de profil")}
                      onChange={async (e) => {
                        const fichier = e.target.files?.[0];
                        if (!fichier) return;
                        const compressee = await compresserPhoto(fichier);
                        if (compressee) setPhoto(compressee);
                        e.target.value = "";
                      }}
                    />
                  </div>
                </div>

                {/* LE TÉMOIGNAGE. */}
                <label className="mt-4 block">
                  <span className="mb-1.5 block text-xs font-medium text-white">{t("Votre témoignage *")}</span>
                  <textarea
                    value={commentaire}
                    onChange={(e) => setCommentaire(e.target.value)}
                    placeholder={t("Racontez votre expérience : le résultat, le délai, l'accompagnement…")}
                    maxLength={1200}
                    required
                    rows={5}
                    aria-invalid={commentaireCourt}
                    className={`min-h-[130px] w-full rounded-lg border bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:outline-none ${
                      commentaireCourt
                        ? "border-[#ea384c]/70 focus:border-[#ea384c]"
                        : "border-[#e4e4e4]/18 focus:border-[#e4e4e4]"
                    }`}
                  />
                  {commentaireCourt ? (
                    <span className="mt-1.5 block text-[11px] leading-snug text-[#ff9aa5]">
                      {t("Un témoignage d'au moins 10 caractères est requis pour activer le bouton.")}
                    </span>
                  ) : null}
                </label>

                {messageErreur ? (
                  <p className="mt-4 rounded-lg border border-[#ea384c]/30 bg-[#ea384c]/10 px-3.5 py-2.5 text-sm text-[#ffdede]">
                    {messageErreur}
                  </p>
                ) : null}

                {/* LE BOUTON — PAS CLIQUABLE tant que les champs
                    obligatoires et la note ne sont pas remplis
                    (demande de l'éditeur, volet 54) : la garde JS de
                    `deposer` reste en renfort (erreurs serveur). */}
                <button
                  type="submit"
                  disabled={envoi === "envoi" || !formulaireValide}
                  className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#e4e4e4] bg-white px-7 py-2.5 text-sm font-medium text-[#1c1c1c] transition-colors hover:bg-[#e4e4e4] enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {envoi === "envoi" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Star className="h-4 w-4" fill="#FACC15" strokeWidth={1.8} aria-hidden="true" />
                  )}
                  {t("Déposer mon avis")}
                </button>

                {/* VOLET 68 — L'EXPLICATION EN DIRECT sous le bouton :
                    chaque exigence encore manquante est LISTÉE — fini
                    le bouton verrouillé « sans raison ». Elle n'apparaît
                    qu'une fois le formulaire entamé. */}
                {!formulaireValide && formulaireTouche ? (
                  <p className="mt-3 text-xs leading-relaxed text-[#c8c8c8]/85">
                    {t("Le bouton s'activera dès que le formulaire aura :")} {manquants.join(", ")}.
                  </p>
                ) : null}
              </form>

              {/* ---------- L'ÉVALUATION DÉTAILLÉE — À CÔTÉ DU
                  FORMULAIRE, À LA MÊME HAUTEUR (h-full + flex : la
                  note totale s'ancre en bas du panneau). ---------- */}
              <aside className="flex h-full flex-col rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6 sm:p-7">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c8c8c8]">
                  <Star className="h-4 w-4" fill="#FACC15" strokeWidth={0} aria-hidden="true" />
                  {t("Votre évaluation")}
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-[#c8c8c8]">
                  {t("Évaluez le travail réalisé, critère par critère.")}
                </p>

                <div className="mt-5 space-y-4">
                  {(
                    [
                      ["communication", t("Communication")],
                      ["professionnalisme", t("Professionnalisme")],
                      ["qualite", t("Qualité du travail livré")],
                      ["delais", t("Respect des délais")],
                    ] as [keyof typeof criteres, string][]
                  ).map(([cle, libelle]) => (
                    <div key={cle}>
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium text-white">{libelle}</p>
                        <span className="text-xs font-semibold text-[#c8c8c8]">
                          {criteres[cle] > 0 ? criteres[cle] : "—"}/5
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <EntreeEtoiles
                          valeur={criteres[cle]}
                          surChoix={(n) => {
                            const maj = { ...criteres, [cle]: n };
                            setCriteres(maj);
                            /* la note directe du haut suit la moyenne
                             * des critères : si le client désélectionne
                             * TOUS les critères (possible désormais —
                             * chaque étoile se désélectionne par
                             * elle-même), le formulaire retombe sur
                             * cette dernière moyenne, jamais sur une
                             * vielle valeur directe. */
                            const notees = Object.values(maj).filter((v) => v > 0);
                            if (notees.length > 0) {
                              setNote(
                                Math.round((notees.reduce((s, v) => s + v, 0) / notees.length) * 10) / 10,
                              );
                            }
                          }}
                          taille="h-6 w-6"
                          libelle={`${libelle} — ${t("Votre note sur 5")}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* LA NOTE TOTALE — la même qu'en haut du formulaire,
                    en direct (demande de l'éditeur : tout en
                    synchronisation absolue) — ancrée en BAS du
                    panneau pour que l'évaluation garde la MÊME HAUTEUR
                    que le formulaire. */}
                <div className="mt-auto rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]/80">
                    {t("La note totale de votre avis")}
                  </p>
                  <p className="mt-2 flex items-center gap-3">
                    <EtoilesAffichage note={noteFinale} />
                    <span className="font-display text-xl font-semibold text-white">
                      {noteAffichee}
                      <span className="text-[#c8c8c8]">/5</span>
                    </span>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#c8c8c8]/70">
                    {t("La moyenne de vos évaluations — la même note qu'en haut du formulaire, celle publiée avec votre témoignage.")}
                  </p>
                </div>
              </aside>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* VOLET 64 — LA SECTION « RECOMMANDATIONS » : avant le footer
          (demande de l'éditeur) — partage du travail, bouton
          partager/copier le lien vers la page contact. */}
      <SectionRecommandations />
    </>
  );
}
