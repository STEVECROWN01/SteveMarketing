"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Send, Star } from "lucide-react";
import { PageHero } from "@/components/marketing/Marketing";
import { Reveal } from "@/components/motion/Reveal";
import { useResumeAvis } from "@/lib/avis/client";

/**
 * PAGE « LAISSER UN AVIS » — le client qui a travaillé avec Stevens
 * dépose son témoignage (note de 1 à 5 étoiles + commentaire).
 *
 * L'avis naît « EN ATTENTE » : il n'apparaît sur le site (note du
 * hero + section témoignages) qu'une fois PUBLIÉ depuis le
 * back-office — pas de témoignage non validé, pas de spam.
 *
 * La page propose AUSSI le lien d'avis Google de l'éditeur quand il
 * est configuré (GOOGLE_AVIS_URL — Google Business Profile) : les
 * deux se complètent, le témoignage ici est relu immédiatement.
 */

export function AvisPage() {
  const { resume } = useResumeAvis();
  const [nom, setNom] = useState("");
  const [entreprise, setEntreprise] = useState("");
  const [site, setSite] = useState("");
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [envoye, setEnvoye] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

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
            : "Vous avez travaillé avec Stevens ? Quelques lignes suffisent pour aider les prochains clients."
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
                    validation — la note du site et la section témoignages se mettront à jour
                    toutes seules.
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
                                ? "h-7 w-7 fill-[#e4e4e4] text-[#e4e4e4]"
                                : "h-7 w-7 text-[#525252] transition-colors hover:text-[#c8c8c8]"
                            }
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-sm text-[#c8c8c8]">{note}/5</span>
                    </div>
                  </fieldset>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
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
                  <p className="mt-3 text-[11px] leading-relaxed text-[#c8c8c8]/60">
                    Votre avis sera publié après une courte validation — les témoignages non
                    validés n&apos;apparaissent jamais sur le site.
                  </p>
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
                              ? "h-4 w-4 fill-[#e4e4e4] text-[#e4e4e4]"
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
