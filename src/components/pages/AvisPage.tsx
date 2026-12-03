"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, Loader2, Star, Upload } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { useT } from "@/i18n";

/**
 * LA PAGE « LAISSER UN AVIS » — le formulaire public du site.
 *
 * DEUX COLONNES (demande de l'éditeur) : le FORMULAIRE à gauche, et
 * À CÔTÉ l'ÉVALUATION DÉTAILLÉE du travail réalisé — communication,
 * professionnalisme, qualité du travail livré, respect des délais —
 * chaque critère noté de 1 à 5 étoiles, avec l'ensemble des
 * évaluations résumé en bas du panneau.
 *
 * LA NOTE GLOBALE (demande de l'éditeur) : EN PREMIÈRE POSITION du
 * formulaire, cinq étoiles cliquables — le nombre d'étoiles
 * s'affiche directement à côté (« 4/5 »), sans libellé.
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
 *
 * TERMINOLOGIE (demande de l'éditeur) : « VOUS AVEZ TRAVAILLÉ AVEC
 * MOI ? LAISSEZ VOTRE AVIS ».
 *
 * Après l'envoi : le BOX VERT dit exactement « Votre témoignage est
 * bien reçu. Il paraîtra sur le site après une courte validation »
 * (l'avis naît EN ATTENTE — il paraît une fois approuvé depuis le
 * back-office).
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

/** Les cinq étoiles jaunes CLIQUABLES — un choix de note. */
function EntreeEtoiles({
  valeur,
  surChoix,
  taille = "h-7 w-7",
  libelle,
}: {
  valeur: number;
  surChoix: (n: number) => void;
  taille?: string;
  libelle: string;
}) {
  const { t } = useT();
  return (
    <span className="flex items-center gap-1" role="radiogroup" aria-label={libelle}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => surChoix(i)}
          role="radio"
          aria-checked={valeur === i}
          aria-label={`${i} ${t("sur 5")}`}
          className="cursor-pointer rounded p-0.5 transition-transform hover:scale-110"
        >
          <Star
            className={taille}
            fill={i <= valeur ? "#FACC15" : "none"}
            stroke={i <= valeur ? "#FACC15" : "#c8c8c8"}
            strokeWidth={1.6}
            aria-hidden="true"
          />
        </button>
      ))}
    </span>
  );
}

/** Les cinq étoiles jaunes d'un affichage (remplies au prorata). */
function EtoilesAffichage({ note, taille = "h-[18px] w-[18px]" }: { note: number; taille?: string }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const part = Math.max(0, Math.min(1, note - (i - 1)));
        if (part >= 1) return <Star key={i} fill="#FACC15" strokeWidth={0} className={taille} />;
        if (part <= 0) return <Star key={i} className={`${taille} text-[#525252]`} strokeWidth={1.5} />;
        return (
          <span key={i} className="relative inline-flex h-[18px] w-[18px] items-center justify-center">
            <Star className={`absolute ${taille} text-[#525252]`} strokeWidth={1.5} />
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.round(part * 100)}%` }}>
              <Star fill="#FACC15" strokeWidth={0} className={taille} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function AvisPage() {
  const { t } = useT();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [entreprise, setEntreprise] = useState("");
  const [site, setSite] = useState("");
  const [note, setNote] = useState(5);
  const [criteres, setCriteres] = useState({ communication: 5, professionnalisme: 5, qualite: 5, delais: 5 });
  const [commentaire, setCommentaire] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<"attente" | "envoi" | "envoye" | "erreur">("attente");
  const [messageErreur, setMessageErreur] = useState<string | null>(null);
  const champPhoto = useRef<HTMLInputElement>(null);

  /* l'ensemble des évaluations — la moyenne des quatre critères. */
  const moyenneCriteres =
    Math.round(((criteres.communication + criteres.professionnalisme + criteres.qualite + criteres.delais) / 4) * 10) /
    10;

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
          note,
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
    <section className="section-dark min-h-svh py-16 sm:py-24">
      <div className="container-site max-w-5xl">
        {/* L'ENTÊTE — CENTRÉE (demande de l'éditeur). */}
        <Reveal direction="up">
          <p className="text-center text-[13px] font-medium uppercase tracking-[0.22em] text-[#c8c8c8] sm:text-sm">
            {t("Vous avez travaillé avec moi ? Laissez votre avis")}
          </p>
        </Reveal>
        <Reveal direction="up" delay={0.08}>
          <h1 className="text-hero-title-viewport mt-[clamp(0.5rem,1.2vw,1.05rem)] text-center text-white">
            {t("Laisser un avis")}
          </h1>
        </Reveal>
        <Reveal direction="up" delay={0.14}>
          <p className="mx-auto mt-4 max-w-xl text-center text-body text-[#c8c8c8]">
            {t(
              "Votre témoignage aidera les prochains clients à se décider — il apparaîtra sur le site après une courte validation.",
            )}
          </p>
        </Reveal>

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
                DROITE (demande de l'éditeur : « le form peut être à
                gauche et ce rating, cette évaluation sera à droite »)
                — très bien organisé, avec un bon spacing, dans le
                design du site. */}
            <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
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
                {/* LA NOTE GLOBALE — EN PREMIÈRE POSITION : cinq
                    étoiles cliquables, le nombre d'étoiles affiché
                    directement à côté (demande de l'éditeur). */}
                <div className="flex items-center justify-between gap-3">
                  <EntreeEtoiles valeur={note} surChoix={setNote} libelle={t("Votre note sur 5")} />
                  <span className="font-display text-lg font-semibold text-white">
                    {note}
                    <span className="text-[#c8c8c8]">/5</span>
                  </span>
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

                <button
                  type="submit"
                  disabled={envoi === "envoi"}
                  className="mt-6 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#e4e4e4] bg-white px-7 py-2.5 text-sm font-medium text-[#1c1c1c] transition-colors hover:bg-[#e4e4e4] disabled:opacity-60 sm:w-auto"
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
                  FORMULAIRE (demande de l'éditeur : « une façon
                  d'évaluer le travail que j'ai réalisé »). ---------- */}
              <aside className="rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6 sm:p-7">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#c8c8c8]">
                  <Star className="h-4 w-4" fill="#FACC15" strokeWidth={0} aria-hidden="true" />
                  {t("Votre évaluation")}
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-[#c8c8c8]">
                  {t("Évaluez le travail réalisé, critère par critère — l'ensemble de vos évaluations complète votre note globale.")}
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
                        <span className="text-xs font-semibold text-[#c8c8c8]">{criteres[cle]}/5</span>
                      </div>
                      <div className="mt-1.5">
                        <EntreeEtoiles
                          valeur={criteres[cle]}
                          surChoix={(n) => setCriteres((c) => ({ ...c, [cle]: n }))}
                          taille="h-6 w-6"
                          libelle={`${libelle} — ${t("Votre note sur 5")}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* L'ENSEMBLE DES ÉVALUATIONS — la moyenne des
                    critères, en direct. */}
                <div className="mt-6 rounded-xl border border-[#e4e4e4]/10 bg-[#1c1c1c] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c8c8c8]/80">
                    {t("L'ensemble de vos évaluations")}
                  </p>
                  <p className="mt-2 flex items-center gap-3">
                    <EtoilesAffichage note={moyenneCriteres} />
                    <span className="font-display text-xl font-semibold text-white">
                      {moyenneCriteres.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                      <span className="text-[#c8c8c8]">/5</span>
                    </span>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#c8c8c8]/70">
                    {t("Votre note globale — celle publiée avec votre témoignage — se choisit en première position du formulaire.")}
                  </p>
                </div>
              </aside>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
