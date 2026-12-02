"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, Camera, Loader2, Send, Star, X } from "lucide-react";
import { PageHero } from "@/components/marketing/Marketing";
import { Reveal } from "@/components/motion/Reveal";
import { useResumeAvis } from "@/lib/avis/client";

/**
 * PAGE « LAISSER UN AVIS » — le client qui a travaillé avec l'éditeur
 * dépose son témoignage (note de 1 à 5 étoiles + commentaire + SA
 * PHOTO DE PROFIL, affichée dans la carte du témoignage À GAUCHE de
 * son nom — demande de l'éditeur : « on ne peut pas avoir des
 * témoignages sans photos de profil de la personne, du client »).
 *
 * L'avis naît « EN ATTENTE » : il n'apparaît sur le site (note du
 * hero + section témoignages) qu'une fois PUBLIÉ depuis le
 * back-office — pas de témoignage non validé, pas de spam.
 *
 * La page propose AUSSI le lien d'avis Google de l'éditeur quand il
 * est configuré (GOOGLE_AVIS_URL — Google Business Profile) : les
 * deux se complètent, le témoignage ici est relu immédiatement.
 */

/** Compresse la photo choisie en CARRÉ 256 px JPEG (~15-25 Ko) —
 * recadrage centré, lisible en avatar comme en carte de
 * témoignage ; la photo voyage en data URL avec le dépôt. */
async function compresserPhoto(fichier: File): Promise<string | null> {
  if (!fichier.type.startsWith("image/")) return null;
  const bitmap = await createImageBitmap(fichier).catch(() => null);
  if (!bitmap) return null;
  const cote = 256;
  const canvas = document.createElement("canvas");
  canvas.width = cote;
  canvas.height = cote;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const coteSource = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - coteSource) / 2;
  const sy = (bitmap.height - coteSource) / 2;
  ctx.drawImage(bitmap, sx, sy, coteSource, coteSource, 0, 0, cote, cote);
  bitmap.close();
  try {
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
}

export function AvisPage() {
  const { resume } = useResumeAvis();
  const [nom, setNom] = useState("");
  const [entreprise, setEntreprise] = useState("");
  const [site, setSite] = useState("");
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState("");
  /* la photo de profil du client (data URL compressée). */
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoErreur, setPhotoErreur] = useState<string | null>(null);
  const champPhoto = useRef<HTMLInputElement>(null);
  const [envoi, setEnvoi] = useState(false);
  const [envoye, setEnvoye] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  /** Choisit et compresse une photo de profil. */
  async function choisirPhoto(fichier: File | undefined) {
    setPhotoErreur(null);
    if (!fichier) return;
    const compressee = await compresserPhoto(fichier);
    if (!compressee) {
      setPhotoErreur("Cette image n'a pas pu être lue — essayez une autre photo.");
      return;
    }
    setPhoto(compressee);
  }

  async function deposer(e: React.FormEvent) {
    e.preventDefault();
    if (envoi || envoye) return;
    if (!nom.trim() || !commentaire.trim()) {
      setErreur("Votre nom et votre témoignage sont indispensables.");
      return;
    }
    setEnvoi(true);
    setErreur(null);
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
        setErreur(data?.error ?? "Le dépôt a échoué — réessayez dans un instant.");
        return;
      }
      setEnvoye(true);
    } catch {
      setErreur("Le serveur n'a pas répondu — réessayez dans un instant.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <>
      <PageHero
        eyebrow="Votre expérience compte"
        title="Laissez votre avis"
        intro={
          resume.total > 0
            ? `Vous rejoindrez les ${resume.total} clients qui ont déjà partagé leur expérience — merci !`
            : "Vous avez travaillé avec moi ? Quelques lignes suffisent pour aider les prochains clients."
        }
      />
      <section aria-label="Déposer un avis" className="section-dark py-14 sm:py-16 lg:py-20">
        <div className="container-site">
          <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
            {/* ---------- Le formulaire ---------- */}
            <Reveal direction="up">
              {envoye ? (
                <div className="rounded-2xl border border-[#22c55e]/30 bg-[#22c55e]/8 p-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-[#22c55e]" aria-hidden="true" />
                  <h2 className="mt-4 font-display text-xl font-semibold text-white">
                    Merci pour votre avis !
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#c8c8c8]">
                    Votre témoignage est bien reçu. Il paraîtra sur le site après une courte
                    validation.
                  </p>
                </div>
              ) : (
                <form onSubmit={deposer} className="rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6 sm:p-8" noValidate>
                  {/* La note */}
                  <fieldset>
                    <legend className="text-xs font-medium text-white">Votre note</legend>
                    <div className="mt-2 flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setNote(i)}
                          aria-label={`${i} étoile${i > 1 ? "s" : ""}`}
                          aria-pressed={note === i}
                          className="cursor-pointer rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          <Star
                            className={
                              i <= note
                                ? "h-7 w-7 fill-[#FACC15] text-[#FACC15]"
                                : "h-7 w-7 text-[#525252] transition-colors hover:text-[#c8c8c8]"
                            }
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-sm text-[#c8c8c8]">{note}/5</span>
                    </div>
                  </fieldset>

                  {/* La photo de profil — affichée avec le témoignage,
                      à gauche du nom du client. */}
                  <div className="mt-5">
                    <p className="mb-1.5 text-xs font-medium text-white">
                      Votre photo <span className="font-normal text-[#c8c8c8]/70">(affichée avec votre témoignage)</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-3">
                      {photo ? (
                        <>
                          <img
                            src={photo}
                            alt="Aperçu de votre photo de profil"
                            width={56}
                            height={56}
                            className="h-14 w-14 rounded-full border border-[#e4e4e4]/25 object-cover"
                          />
                          <p className="flex-1 text-xs text-[#c8c8c8]">
                            Photo ajoutée — elle apparaîtra à côté de votre nom.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setPhoto(null);
                              if (champPhoto.current) champPhoto.current.value = "";
                            }}
                            aria-label="Retirer la photo"
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e4e4e4]/25 text-[#c8c8c8] transition-colors hover:border-[#e4e4e4] hover:text-white"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <>
                          <span
                            aria-hidden="true"
                            className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#e4e4e4]/30 text-[#c8c8c8]/60"
                          >
                            <Camera className="h-5 w-5" />
                          </span>
                          <p className="flex-1 text-xs leading-relaxed text-[#c8c8c8]">
                            Ajoutez votre photo de profil — elle s'affichera dans votre
                            témoignage, juste à côté de votre nom.
                          </p>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => champPhoto.current?.click()}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#e4e4e4]"
                      >
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        {photo ? "Changer" : "Choisir une photo"}
                      </button>
                      <input
                        ref={champPhoto}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void choisirPhoto(e.target.files?.[0])}
                      />
                    </div>
                    {photoErreur ? (
                      <p className="mt-1.5 text-xs text-[#ffdede]">{photoErreur}</p>
                    ) : null}
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-white">Votre nom *</span>
                      <input
                        value={nom}
                        onChange={(e) => setNom(e.target.value)}
                        required
                        maxLength={80}
                        placeholder="Marie D."
                        className="min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-medium text-white">Votre entreprise</span>
                      <input
                        value={entreprise}
                        onChange={(e) => setEntreprise(e.target.value)}
                        maxLength={120}
                        placeholder="Le Gourmet Paris"
                        className="min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                      />
                    </label>
                  </div>
                  <label className="mt-4 block">
                    <span className="mb-1.5 block text-xs font-medium text-white">Le site réalisé (URL)</span>
                    <input
                      value={site}
                      onChange={(e) => setSite(e.target.value)}
                      type="url"
                      maxLength={300}
                      placeholder="https://mon-site.fr"
                      className="min-h-[46px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                    />
                  </label>
                  <label className="mt-4 block">
                    <span className="mb-1.5 block text-xs font-medium text-white">Votre témoignage *</span>
                    <textarea
                      value={commentaire}
                      onChange={(e) => setCommentaire(e.target.value)}
                      required
                      minLength={10}
                      maxLength={1200}
                      rows={5}
                      placeholder="Comment s'est passé le travail ? Qu'est-ce que votre nouveau site vous apporte ?"
                      className="min-h-[120px] w-full rounded-lg border border-[#e4e4e4]/18 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-[#c8c8c8]/45 focus:border-[#e4e4e4] focus:outline-none"
                    />
                  </label>

                  {erreur ? (
                    <p className="mt-3 rounded-lg border border-[#ea384c]/30 bg-[#ea384c]/8 px-3.5 py-2.5 text-xs text-[#ffdede]">
                      {erreur}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={envoi}
                    className="mt-6 inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#e4e4e4] bg-white px-7 py-3 text-sm font-medium text-[#1c1c1c] transition-colors hover:bg-[#e4e4e4] disabled:opacity-50"
                  >
                    {envoi ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    Déposer mon avis
                  </button>
                </form>
              )}
            </Reveal>

            {/* ---------- Le lien Google ---------- */}
            <Reveal direction="left" delay={0.1}>
              <div className="flex h-full flex-col gap-5">
                {/* la note actuelle */}
                {resume.total > 0 && resume.moyenne !== null ? (
                  <div className="rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6">
                    <p className="flex items-center gap-1" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          className={
                            i <= Math.round(resume.moyenne as number)
                              ? "h-4 w-4 fill-[#FACC15] text-[#FACC15]"
                              : "h-4 w-4 text-[#525252]"
                          }
                        />
                      ))}
                    </p>
                    <p className="mt-2 font-display text-2xl font-semibold text-white">
                      {resume.moyenne.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5
                    </p>
                    <p className="mt-1 text-xs text-[#c8c8c8]">
                      sur {resume.total} avis publié{resume.total > 1 ? "s" : ""}
                    </p>
                  </div>
                ) : null}
                {/* l'avis Google */}
                <div className="rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6">
                  <p className="text-xs font-semibold tracking-[0.14em] text-[#c8c8c8] uppercase">
                    Vous préférez Google ?
                  </p>
                  {resume.lienGoogle ? (
                    <>
                      <p className="mt-2 text-sm leading-relaxed text-[#c8c8c8]">
                        Votre avis compte autant sur la fiche Google de Stevens — elle aide les
                        clients qui cherchent sur Google à le trouver.
                      </p>
                      <a
                        href={resume.lienGoogle}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#e4e4e4]/25 px-5 py-2.5 text-sm text-white transition-colors hover:border-[#e4e4e4]"
                      >
                        <Star className="h-4 w-4" aria-hidden="true" />
                        Laisser un avis Google
                      </a>
                    </>
                  ) : (
                    <p className="mt-2 text-sm leading-relaxed text-[#c8c8c8]">
                      Le lien d&apos;avis Google arrive très bientôt — en attendant, votre
                      témoignage ici est lu et publié au plus vite.
                    </p>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
