"use client";

import React from "react";
import { Star } from "lucide-react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { useT } from "@/i18n";
import { useResumeAvis } from "@/lib/avis/client";

/**
 * SECTION TÉMOIGNAGES — les avis clients publiés depuis le
 * back-office, présentés selon le design STAGGER TESTIMONIALS
 * (composant de référence de l'éditeur) : cartes au fond NOIR, coins
 * arrondis, note en étoiles JAUNES, guillemet, photo de profil ronde
 * À GAUCHE du nom « — Prénom », entreprise et site réalisé —
 * apparition EN CASCADE au défilement, cartes de longueurs
 * différentes qui se répondent en colonnes décalées.
 *
 * LES AVIS PAR DÉFAUT (demande de l'éditeur : « lorsqu'il n'y a
 * pas d'avis, ça ne met aucun nombre d'avis, ça dit "devenez mon
 * premier client" — c'est pas logique ») : le résumé servi par
 * l'API complète toujours l'affichage — six témoignages d'exemple
 * tant que les avis publiés sont moins de six ; chaque avis
 * approuvé en remplace un. La section vit donc en permanence, la
 * note et le compteur « — N clients » suivant l'ensemble affiché
 * (le garde-fous ci-dessous ne tient plus que le temps du
 * chargement du résumé).
 *
 * LA PREUVE SOCIALE SOUS LE TITRE (demande de l'éditeur) : les
 * photos de profil des derniers clients empilées, les cinq étoiles
 * jaunes remplies au prorata de la MOYENNE RÉELLE, la note et « — N
 * clients » — le même bloc que le hero.
 *
 * TERMINOLOGIE (demande de l'éditeur) : « ILS ONT TRAVAILLÉ AVEC
 * MOI » (plus jamais « avec Stevens »), « CE QUE MES CLIENTS
 * DISENT » (plus « racontent »), « VOUS AVEZ TRAVAILLÉ AVEC MOI ?
 * LAISSEZ VOTRE AVIS ».
 */

/** Les cinq étoiles jaunes d'une note (remplies au prorata). */
function EtoilesTemoignage({ note }: { note: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const part = Math.max(0, Math.min(1, note - (i - 1)));
        if (part >= 1) return <Star key={i} fill="#FACC15" strokeWidth={0} className="h-[15px] w-[15px]" />;
        if (part <= 0) return <Star key={i} className="h-[15px] w-[15px] text-[#525252]" strokeWidth={1.5} />;
        return (
          <span key={i} className="relative inline-flex h-[15px] w-[15px] items-center justify-center">
            <Star className="absolute h-[15px] w-[15px] text-[#525252]" strokeWidth={1.5} />
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.round(part * 100)}%` }}>
              <Star fill="#FACC15" strokeWidth={0} className="h-[15px] w-[15px]" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** La photo de profil d'un témoignage — à gauche du nom, retombe sur
 * les INITIALES du client (jamais d'image cassée). */
function PhotoTemoignage({ nom, photo }: { nom: string; photo?: string }) {
  const [cassee, setCassee] = React.useState(false);
  if (photo && !cassee) {
    return (
      <img
        src={photo}
        alt={`Photo de profil de ${nom}`}
        width={40}
        height={40}
        loading="lazy"
        onError={() => setCassee(true)}
        className="h-10 w-10 shrink-0 rounded-full border border-[#e4e4e4]/20 object-cover"
      />
    );
  }
  const initiales = nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m.charAt(0).toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e4e4e4]/10 text-sm font-semibold text-[#e4e4e4]"
    >
      {initiales || "—"}
    </span>
  );
}

export function TemoignagesSection() {
  const { t, tf } = useT();
  const { resume: resumeAvis } = useResumeAvis();
  const resume = resumeAvis ?? { ok: true as const, moyenne: null, total: 0, avis: [] };

  /* La section vit uniquement avec des avis PUBLIÉS : sans avis,
   * elle disparaît de l'accueil (jamais de section vide). */
  if (resume.total === 0 || resume.avis.length === 0) return null;

  const noteAffichee =
    resume.moyenne !== null
      ? resume.moyenne.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
      : "5,0";
  const derniers = resume.avis.slice(0, 5);

  return (
    <section
      aria-label="Témoignages de clients"
      className="section-dark relative py-16 sm:py-24"
    >
      <div className="container-site">
        {/* L'entrée en matière + LE TITRE. */}
        <Reveal direction="up">
          <p className="text-[13px] font-medium uppercase tracking-[0.22em] text-[#c8c8c8] sm:text-sm">
            {t("Ils ont travaillé avec moi")}
          </p>
        </Reveal>
        <RevealText
          as="h2"
          text={t("Ce que mes clients disent")}
          boldText={t("clients")}
          delay={0.08}
          className="text-hero-title-viewport mt-[clamp(0.5rem,1.2vw,1.05rem)] text-white"
        />

        {/* LA PREUVE SOCIALE SOUS LE TITRE — mêmes avatars empilés,
            mêmes étoiles jaunes que le hero. */}
        <Reveal direction="up" delay={0.14}>
          <div
            className="mt-5 flex flex-wrap items-center divide-x divide-[#e4e4e4]/20 text-[13px] font-medium text-[#c8c8c8] sm:mt-6 sm:text-sm"
            aria-label={tf("Note moyenne de {note} sur 5, {total} avis clients", { note: noteAffichee, total: resume.total })}
          >
            <span className="flex -space-x-2.5 pr-3.5">
              {derniers.map((avis, i) => {
                const initiales = avis.nom
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((m) => m.charAt(0).toUpperCase())
                  .join("");
                return (
                  <span key={avis.id} className="relative inline-flex" style={{ zIndex: derniers.length - i }}>
                    {avis.photo ? (
                      <img
                        src={avis.photo}
                        alt={`Photo de profil de ${avis.nom}`}
                        width={32}
                        height={32}
                        loading="lazy"
                        className="h-8 w-8 rounded-full border-2 border-[#070707] object-cover transition-transform hover:-translate-y-1"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#070707] bg-[#e4e4e4]/15 text-[11px] font-semibold text-[#e4e4e4] transition-transform hover:-translate-y-1"
                      >
                        {initiales || "—"}
                      </span>
                    )}
                  </span>
                );
              })}
            </span>
            <span className="pl-3.5">
              <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <EtoilesTemoignage note={resume.moyenne ?? 5} />
                <span className="font-semibold text-white">{noteAffichee}</span>
              </span>
              <span className="mt-0.5 block text-[12px] font-normal text-[#c8c8c8]/80 sm:text-[13px]">
                {tf(
                  resume.total > 1 ? "— {total} clients" : "— {total} client",
                  { total: resume.total },
                )}
              </span>
            </span>
          </div>
        </Reveal>

        {/* LES CARTES — fond noir, coins arrondis, colonnes
            décalées : la cascade suit le défilement (chaque carte
            arrive après la précédente), et les hauteurs différentes
            des témoignages dessinent le décalage stagger. */}
        <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {resume.avis.slice(0, 6).map((avis, i) => (
            <Reveal
              key={avis.id}
              direction="up"
              delay={0.08 * i}
              /* La 2e colonne démarre plus bas (stagger) sur les
               * grandes largeurs. */
              className={i % 3 === 1 ? "lg:mt-8" : i % 3 === 2 ? "lg:mt-16" : ""}
            >
              <figure className="flex h-full max-w-[420px] flex-col rounded-2xl bg-black p-6 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.8)] sm:p-7">
                <EtoilesTemoignage note={avis.note} />
                <blockquote className="mt-3.5 flex-1 text-[15px] leading-relaxed text-[#e4e4e4] sm:text-base">
                  <span aria-hidden="true" className="mr-1 font-display text-xl leading-none text-white">“</span>
                  {/* t() : les témoignages D'EXEMPLE sont traduits en
                   * anglais comme le reste du site ; les vrais
                   * témoignages, déposés par les clients, restent
                   * tels quels (repli français automatique). */}
                  {t(avis.commentaire)}
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-[#e4e4e4]/10 pt-4">
                  {/* LA PHOTO DE PROFIL — À GAUCHE du nom. */}
                  <PhotoTemoignage nom={avis.nom} photo={avis.photo} />
                  <span className="min-w-0">
                    <p className="block truncate text-sm font-medium text-white">— {avis.nom}</p>
                    <p className="block truncate text-xs text-[#c8c8c8]">
                      {[avis.entreprise, avis.site?.replace(/^https?:\/\//, "").replace(/\/$/, "")]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        {/* L'INVITATION — « Vous avez travaillé avec moi ? Laissez
            votre avis » (terminologie de l'éditeur : MOI). */}
        <Reveal direction="up" delay={0.1}>
          <div className="mt-10 text-center sm:mt-12">
            <p className="text-sm text-[#c8c8c8] sm:text-base">
              {t("Vous avez travaillé avec moi ? Laissez votre avis")}
            </p>
            <a
              href="/laisser-un-avis"
              className="mt-4 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#e4e4e4] bg-white px-7 py-2.5 text-sm font-medium text-[#1c1c1c] transition-colors hover:bg-[#e4e4e4]"
            >
              <Star className="h-4 w-4" fill="#FACC15" strokeWidth={1.8} aria-hidden="true" />
              {t("Laisser un avis")}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
