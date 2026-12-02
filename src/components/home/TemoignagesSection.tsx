"use client";

import React, { useState } from "react";
import { Quote, Star } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { useResumeAvis } from "@/lib/avis/client";
import type { AvisClient } from "@/lib/avis/types";
import { PreuveSocialeAvis } from "@/components/home/PreuveSocialeAvis";

/**
 * SECTION TÉMOIGNAGES — page d'accueil.
 *
 * Demande de l'éditeur : les AVIS CLIENTS (témoignages déposés sur
 * la page « Laisser un avis », publiés depuis le back-office) se
 * montrent AUTOMATIQUEMENT sur le site. La section n'existe QUE
 * lorsqu'au moins un avis est publié — aucune section vide, aucun
 * titre orphelin.
 *
 * LES CARTES suivent le design « stagger testimonials » (composant
 * de référence de l'éditeur) : cartes noires aux coins arrondis,
 * apparition EN CASCADE (chaque carte se révèle après la précédente),
 * la PHOTO DE PROFIL du client À GAUCHE de son nom (demande de
 * l'éditeur : « on ne peut pas avoir des témoignages sans photos de
 * profil » — un avis sans photo montre les initiales), sa note en
 * étoiles, son entreprise et le site réalisé.
 *
 * Terminologie (demande de l'éditeur) : « Ils ont travaillé avec
 * MOI », « Ce que mes clients DISENT », « Vous avez travaillé avec
 * MOI ? ».
 */

/** Les initiales d'un nom (« Marie D. » → « MD »). */
function initiales(nom: string): string {
  const parties = nom
    .trim()
    .split(/\s+/)
    .filter((p) => /[a-zA-ZÀ-ÿ0-9]/.test(p))
    .slice(0, 2);
  if (parties.length === 0) return "?";
  return parties.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

/** La photo de profil d'un témoignage — à gauche du nom, ou les
 * initiales du client quand il n'en a pas déposé (ou si la photo
 * ne charge pas : repli propre, jamais d'image cassée). */
function PhotoTemoignage({ avis }: { avis: AvisClient }) {
  const [photoOk, setPhotoOk] = useState(true);
  if (avis.photo && photoOk) {
    return (
      <img
        src={avis.photo}
        alt={avis.nom}
        width={88}
        height={88}
        loading="lazy"
        onError={() => setPhotoOk(false)}
        className="h-11 w-11 shrink-0 rounded-full border border-[#e4e4e4]/20 object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 select-none items-center justify-center rounded-full border border-[#e4e4e4]/20 bg-[#2f2f2f] text-sm font-medium text-[#e4e4e4]"
    >
      {initiales(avis.nom)}
    </span>
  );
}

export function TemoignagesSection() {
  const { resume } = useResumeAvis();
  const avis = resume.avis;

  /* Aucun avis publié : la section N'EXISTE PAS (demande de
   * l'éditeur : elle n'apparaît que lorsqu'il existe des avis). */
  if (avis.length === 0) return null;

  return (
    <section aria-label="Témoignages de clients" className="section-dark py-16 sm:py-20 lg:py-24">
      <div className="container-site">
        <Reveal direction="up">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-eyebrow">Ils ont travaillé avec moi</p>
            <h2 className="text-card-title mt-3 text-white">
              Ce que mes clients disent
            </h2>
            {/* LA PREUVE SOCIALE sous le titre (demande de l'éditeur) :
                avatars des clients + note réelle + nombre de clients. */}
            <div className="mt-5 flex justify-center">
              <PreuveSocialeAvis bordure="border-[#1c1c1c]" />
            </div>
          </div>
        </Reveal>

        {/* LES CARTES — design « stagger testimonials » : apparition
            en cascade (chaque carte suit la précédente de 90 ms),
            carte noire arrondie, légère élévation au survol. */}
        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {avis.slice(0, 6).map((a, i) => (
            <Reveal key={a.id} direction="up" delay={Math.min(i * 0.09, 0.36)}>
              <figure className="flex h-full flex-col rounded-2xl border border-[#e4e4e4]/10 bg-black p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e4e4e4]/30">
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-center gap-0.5" aria-label={`${a.note} sur 5 étoiles`}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={
                          i <= a.note
                            ? "h-4 w-4 fill-[#FACC15] text-[#FACC15]"
                            : "h-4 w-4 text-[#525252]"
                        }
                        aria-hidden="true"
                      />
                    ))}
                  </p>
                  <Quote className="h-6 w-6 shrink-0 text-[#e4e4e4]/40" aria-hidden="true" />
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-[#d9d9d9]">
                  « {a.commentaire} »
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-[#e4e4e4]/15 pt-4">
                  {/* la photo de profil, À GAUCHE du nom */}
                  <PhotoTemoignage avis={a} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">— {a.nom}</p>
                    {a.entreprise ? (
                      <p className="truncate text-xs text-[#c8c8c8]">{a.entreprise}</p>
                    ) : null}
                    {a.site ? (
                      <a
                        href={a.site}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-block truncate text-xs text-[#c8c8c8] underline decoration-[#c8c8c8]/40 underline-offset-2 transition-colors hover:text-white hover:decoration-white"
                      >
                        {a.site.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                      </a>
                    ) : null}
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        {/* vers la page « Laisser un avis » */}
        <Reveal direction="up" delay={0.15}>
          <p className="mt-10 text-center text-sm text-[#c8c8c8]">
            Vous avez travaillé avec moi ?{" "}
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
