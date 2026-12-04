"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, Loader2, Star, Upload } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { PageHero } from "@/components/marketing/Marketing";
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
   * comptent, à une décimale) ; tant qu'aucun critère n'est évalué,
   * la note choisie directement en haut du formulaire. C'est CETTE
   * note — et elle seule — qui s'affiche en haut, au pied de
   * l'évaluation détaillée, et qui part vers le serveur : la même
   * partout, mise à jour en direct. */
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
   * tout n'est pas rempli (demande de l'éditeur, volet 54) : les
   * champs obligatoires — nom, e-mail valide, témoignage — ET la
   * note (les étoiles du haut ou les critères, tout est
   * synchronisé sur la même valeur). */
  const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const formulaireValide =
    nom.trim().length > 0 &&
    emailValide &&
    commentaire.trim().length >= 10 &&
    noteFinale >= 1;

  async function deposer(e: React.FormEvent) {
    e.preventDefault();
    if (envoi === "envoi") return;
    setMessageErreur(null);
    if (!nom.trim() || commentaire.trim().length < 10) {
      setMessageErreur(t("Indiquez votre nom et un témoignage (au moins 10 caractères)."));
      return;
    }
    /* L'E-MAIL EST OBLIGATOIRE (jamais publié — voir le panneau
     * d'évaluation et le back-office). */
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setMessageErreur(t("Indiquez une adresse e-mail valide — elle ne sera jamais publiée."));
      return;
    }
    /* UNE NOTE EST OBLIGATOIRE — les étoiles du haut ou les critères
     * de l'évaluation détaillée (tout est synchronisé sur la même
     * valeur). */
    if (noteFinale < 1) {
      setMessageErreur(
        t("Attribuez une note : les étoiles en haut du formulaire ou les critères de l'évaluation."),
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
          site: site.trim() || undefined,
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
                    étoiles, le nombre d'étoiles affiché directement à
                    côté. Tant qu'aucun critère n'est évalué, les
                    étoiles se CLIQUENT ; dès qu'un critère est noté,
                    elles deviennent le MIROIR EN DIRECT de la moyenne
                    (demande de l'éditeur : « il faut que tout soit
                    absolument en synchronisation »). */}
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <EntreeEtoiles
                      valeur={noteFinale}
                      surChoix={setNote}
                      interactive={!criteresActifs}
                      libelle={t("Votre note sur 5")}
                    />
                    <span className="font-display text-lg font-semibold text-white">
                      {noteAffichee}
                      <span className="text-[#c8c8c8]">/5</span>
                    </span>
                  </div>
                  {criteresActifs ? (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#c8c8c8]/70">
                      {t("Cette note suit en direct la moyenne de votre évaluation détaillée.")}
                    </p>
                  ) : null}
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
                      className="min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                    />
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
                      className="min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                    />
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
                        className="h-16 w-16 rounded-full border border-[#e4e4e4]/25 object-cover"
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
                        <span className="text-xs text-[#c8c8c8]/70">{t("Optionnel — elle paraîtra à côté de votre nom.")}</span>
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
                    className="min-h-[130px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                  />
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
    </>
  );
}
