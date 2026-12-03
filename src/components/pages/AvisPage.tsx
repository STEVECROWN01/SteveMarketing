"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, Loader2, Star, Upload } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { useT } from "@/i18n";
import { useResumeAvis } from "@/lib/avis/client";

/**
 * LA PAGE « LAISSER UN AVIS » — le formulaire public du site.
 *
 * LE CLIENT DÉPOSE SA PHOTO DE PROFIL (demande de l'éditeur : « on ne
 * peut pas avoir des témoignages sans photos de profil de la
 * personne, du client ») : champ dédié « Choisir une photo », aperçu
 * rond immédiat, compression NAVIGATEUR en carré 256 px JPEG
 * (~15-25 Ko) — la photo voyage avec le témoignage et s'affichera
 * DANS la carte, à gauche du nom. Un avis sans photo reste possible.
 *
 * LES ÉTOILES SONT JAUNES (#FACC15 — demande de l'éditeur),
 * cohérentes avec la preuve sociale du site.
 *
 * TERMINOLOGIE (demande de l'éditeur) : « VOUS AVEZ TRAVAILLÉ AVEC
 * MOI ? LAISSEZ VOTRE AVIS » — plus jamais « avec Stevens ».
 *
 * Après l'envoi : le BOX VERT dit exactement « Votre témoignage est
 * bien reçu. Il paraîtra sur le site après une courte validation »
 * (l'avis naît EN ATTENTE — il paraît une fois publié depuis le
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

export function AvisPage() {
  const { t } = useT();
  const [nom, setNom] = useState("");
  const [entreprise, setEntreprise] = useState("");
  const [site, setSite] = useState("");
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<"attente" | "envoi" | "envoye" | "erreur">("attente");
  const [messageErreur, setMessageErreur] = useState<string | null>(null);
  const champPhoto = useRef<HTMLInputElement>(null);
  /* le lien d'avis Google éventuel (GOOGLE_AVIS_URL). */
  const { resume } = useResumeAvis();
  const lienGoogle = resume?.lienGoogle;

  async function deposer(e: React.FormEvent) {
    e.preventDefault();
    if (envoi === "envoi") return;
    setMessageErreur(null);
    if (!nom.trim() || commentaire.trim().length < 10) {
      setMessageErreur(t("Indiquez votre nom et un témoignage (au moins 10 caractères)."));
      return;
    }
    setEnvoi("envoi");
    try {
      const res = await fetch("/api/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom: nom.trim(),
          entreprise: entreprise.trim() || undefined,
          site: site.trim() || undefined,
          note,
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
      <div className="container-site max-w-2xl">
        <Reveal direction="up">
          <p className="text-[13px] font-medium uppercase tracking-[0.22em] text-[#c8c8c8] sm:text-sm">
            {t("Vous avez travaillé avec moi ? Laissez votre avis")}
          </p>
        </Reveal>
        <Reveal direction="up" delay={0.08}>
          <h1 className="text-hero-title-viewport mt-[clamp(0.5rem,1.2vw,1.05rem)] text-white">
            {t("Laisser un avis")}
          </h1>
        </Reveal>
        <Reveal direction="up" delay={0.14}>
          <p className="mt-4 max-w-xl text-body text-[#c8c8c8]">
            {t(
              "Votre témoignage aidera les prochains clients à se décider — il apparaîtra sur le site après une courte validation.",
            )}
          </p>
        </Reveal>

        {/* LE BOX VERT de confirmation — texte exact demandé par
            l'éditeur (plus de deuxième phrase). */}
        {envoi === "envoye" ? (
          <div
            className="mt-8 rounded-2xl border border-[#22c55e]/40 bg-[#22c55e]/10 p-6 sm:p-7"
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
            <form
              onSubmit={deposer}
              className="mt-8 rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6 sm:p-8"
            >
              {/* LA NOTE — étoiles jaunes cliquables. */}
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#c8c8c8]">
                {t("Votre note")}
              </p>
              <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label={t("Votre note sur 5")}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setNote(i)}
                    role="radio"
                    aria-checked={note === i}
                    aria-label={`${i} ${t("sur 5")}`}
                    className="cursor-pointer rounded p-0.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className="h-7 w-7"
                      fill={i <= note ? "#FACC15" : "none"}
                      stroke={i <= note ? "#FACC15" : "#c8c8c8"}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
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
              </div>

              <label className="mt-4 block">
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
          </Reveal>
        )}

        {/* LE LIEN GOOGLE — l'éditeur propose AUSSI sa fiche d'avis
            Google (variable GOOGLE_AVIS_URL) : les deux se
            complètent. */}
        {lienGoogle ? (
          <p className="mt-6 text-center text-sm text-[#c8c8c8]">
            {t("Vous préférez Google ?")}{" "}
            <a
              href={lienGoogle}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-white underline decoration-[#e4e4e4]/40 underline-offset-2 hover:decoration-[#e4e4e4]"
            >
              {t("Laisser un avis Google")}
            </a>
          </p>
        ) : null}
      </div>
    </section>
  );
}
