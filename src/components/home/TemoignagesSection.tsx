"use client";

import React from "react";
import { Quote, Star } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { useResumeAvis } from "@/lib/avis/client";

/**
 * SECTION TÉMOIGNAGES — page d'accueil.
 *
 * Demande de l'éditeur : les AVIS CLIENTS (témoignages déposés sur
 * la page « Laisser un avis », publiés depuis le back-office) se
 * montrent AUTOMATIQUEMENT sur le site. La section n'existe QUE
 * lorsqu'au moins un avis est publié — aucune section vide, aucun
 * titre orphelin.
 *
 * Chaque témoignage : les étoiles, le commentaire, l'auteur (et son
 * entreprise), le lien du site réalisé quand il existe.
 */

export function TemoignagesSection() {
  const { resume } = useResumeAvis();
  const avis = resume.avis;

  /* Aucun avis publié : la section N'EXISTE PAS (demande de
   * l'éditeur : elle n'apparaît que lorsqu'il existe des avis). */
  if (avis.length === 0) return null;

  const moyenne =
    resume.moyenne ??
    Math.round((avis.reduce((s, a) => s + a.note, 0) / avis.length) * 10) / 10;

  return (
    <section aria-label="Témoignages de clients" className="section-dark py-16 sm:py-20 lg:py-24">
      <div className="container-site">
        <Reveal direction="up">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-eyebrow">Ils ont travaillé avec Stevens</p>
            <h2 className="text-card-title mt-3 text-white">
              Ce que mes clients racontent
            </h2>
            {/* la note moyenne — calculée sur les avis PUBLIÉS */}
            <p className="mt-4 flex flex-wrap items-center justify-center gap-2.5 text-sm text-[#c8c8c8]">
              <span className="flex items-center gap-1" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={
                      i <= Math.round(moyenne)
                        ? "h-4 w-4 fill-[#e4e4e4] text-[#e4e4e4]"
                        : "h-4 w-4 text-[#525252]"
                    }
                  />
                ))}
              </span>
              <span className="font-medium text-white">
                {moyenne.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5
              </span>
              <span>
                — {resume.total} avis client{resume.total > 1 ? "s" : ""}
              </span>
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {avis.slice(0, 6).map((a, i) => (
            <Reveal key={a.id} direction="up" delay={Math.min(i * 0.08, 0.3)}>
              <figure className="flex h-full flex-col rounded-2xl border border-[#e4e4e4]/12 bg-[#232323] p-6">
                <Quote className="h-6 w-6 text-[#e4e4e4]/40" aria-hidden="true" />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-[#d9d9d9]">
                  « {a.commentaire} »
                </blockquote>
                <figcaption className="mt-5 border-t border-[#e4e4e4]/10 pt-4">
                  <p className="flex items-center gap-1" aria-label={`${a.note} sur 5 étoiles`}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={
                          i <= a.note
                            ? "h-3.5 w-3.5 fill-[#e4e4e4] text-[#e4e4e4]"
                            : "h-3.5 w-3.5 text-[#525252]"
                        }
                        aria-hidden="true"
                      />
                    ))}
                  </p>
                  <p className="mt-2 text-sm font-medium text-white">{a.nom}</p>
                  {a.entreprise ? (
                    <p className="text-xs text-[#c8c8c8]">{a.entreprise}</p>
                  ) : null}
                  {a.site ? (
                    <a
                      href={a.site}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-xs text-[#c8c8c8] underline decoration-[#c8c8c8]/40 underline-offset-2 transition-colors hover:text-white hover:decoration-white"
                    >
                      {a.site.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                    </a>
                  ) : null}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        {/* vers la page « Laisser un avis » */}
        <Reveal direction="up" delay={0.15}>
          <p className="mt-10 text-center text-sm text-[#c8c8c8]">
            Vous avez travaillé avec Stevens ?{" "}
            <a
              href="/laisser-un-avis"
              className="font-medium text-white underline decoration-[#e4e4e4]/50 underline-offset-4 transition-colors hover:decoration-[#e4e4e4]"
            >
              Laissez votre avis
            </a>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
