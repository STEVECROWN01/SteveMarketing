"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { useT } from "@/i18n";
import { useResumeAvis } from "@/lib/avis/client";
import type { AvisClient } from "@/lib/avis/types";
import { PreuveSocialeAvis } from "@/components/marketing/PreuveSociale";
import { Marquee } from "@/components/ui/marquee";

/**
 * SECTION TÉMOIGNAGES — les avis clients publiés depuis le
 * back-office, présentés selon les DEUX composants de référence de
 * l'éditeur (volet 54) :
 *
 * - SIX AVIS ET PLUS → LE MARQUEE 3D (la présentation et l'animation
 *   actuelles) : les cartes défilent en COLONNES VERTICALES continues
 *   (deux vers le bas, deux vers le haut — pause au survol), le
 *   groupe entier incliné en 3D (perspective + rotation,
 *   .temoignages-3d de globals.css), fondu aux quatre bords ;
 * - CINQ AVIS OU MOINS → LE CARROUSEL STAGGER : cartes de même
 *   taille en quinconce autour de la carte centrale (cliquer une
 *   carte l'amène au centre), boutons précédent / suivant.
 *
 * LA MISE EN PAGE (demande de l'éditeur, volet 55) :
 * - SIX AVIS ET PLUS — l'ensemble du TEXTE (nom de la section, titre,
 *   bloc de résumé d'avis, invitation « Vous avez travaillé avec
 *   moi ? » et bouton « Laisser un avis ») est RANGÉ À GAUCHE, et le
 *   bloc de témoignages animé est À DROITE (sur mobile : le texte,
 *   puis le mur, puis l'invitation) ;
 * - CINQ AVIS OU MOINS — le bloc de texte (titre, sous-titre, bloc
 *   d'avis clients, nom de la section) est HORIZONTAL EN HAUT, le
 *   bloc de témoignages est EN DESSOUS, puis l'invitation et le
 *   bouton « Laisser un avis » EN DESSOUS DU BLOC DE TÉMOIGNAGES.
 *
 * LES CARTES (demande de l'éditeur) : « peu importe le contenu texte
 * des témoignages, les cartes doivent avoir la même taille. Toutes
 * les cartes doivent avoir la même taille. Et si le témoignage est
 * long, ça doit s'afficher en entier avec un lien "Lire plus" — si
 * on clique, ça déplie pour voir l'entièreté » → hauteur FIXE en
 * repos, le lien « Lire plus » déplie la carte le temps de la
 * lecture. Et « les cartes doivent avoir du border-radius comme le
 * border-radius qu'on vient d'utiliser sur le site » → rounded-2xl
 * partout, JAMAIS de coins coupés (clip-path).
 *
 * LA PREUVE SOCIALE SOUS LE TITRE — le MÊME bloc que le hero
 * (composant partagé PreuveSocialeAvis, mêmes dimensions réduites :
 * 6 px de chaque côté du trait vertical, note « X,X/5 », « — N
 * clients satisfaits »).
 *
 * LES AVIS PAR DÉFAUT vivent désormais DANS LE CLASSEUR (volet 55) :
 * ils comptent dans le résumé comme n'importe quel avis publié, et
 * chaque retrait ou approbation depuis le back-office se voit ici
 * EN TEMPS RÉEL — la présentation suit le nombre d'avis publiés
 * (marquee 3D à six et plus, carrousel stagger en dessous).
 *
 * TERMINOLOGIE (demande de l'éditeur) : « ILS ONT TRAVAILLÉ AVEC
 * MOI », « CE QUE MES CLIENTS DISENT », « VOUS AVEZ TRAVAILLÉ AVEC
 * MOI ? LAISSEZ VOTRE AVIS ».
 */

/** Les cinq étoiles jaunes d'une note (remplies au prorata). */
function EtoilesTemoignage({ note, taille = "h-[15px] w-[15px]" }: { note: number; taille?: string }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const part = Math.max(0, Math.min(1, note - (i - 1)));
        if (part >= 1) return <Star key={i} fill="#FACC15" strokeWidth={0} className={taille} />;
        if (part <= 0) return <Star key={i} className={`${taille} text-[#525252]`} strokeWidth={1.5} />;
        return (
          <span key={i} className={`relative inline-flex ${taille} items-center justify-center`}>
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

/** La photo de profil d'un témoignage — à gauche du nom, retombe sur
 * les INITIALES du client (jamais d'image cassée). */
function PhotoTemoignage({
  nom,
  photo,
  classe = "h-10 w-10 text-sm",
}: {
  nom: string;
  photo?: string;
  classe?: string;
}) {
  const [cassee, setCassee] = React.useState(false);
  if (photo && !cassee) {
    return (
      <img
        src={photo}
        alt={`Photo de profil de ${nom}`}
        loading="lazy"
        onError={() => setCassee(true)}
        className={`${classe.split(" ")[0]} ${classe.split(" ")[1]} shrink-0 rounded-full border border-[#e4e4e4]/20 object-cover`}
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
      className={`flex ${classe} shrink-0 items-center justify-center rounded-full bg-[#e4e4e4]/10 font-semibold text-[#e4e4e4]`}
    >
      {initiales || "—"}
    </span>
  );
}

/** L'entreprise et le site livré, sur une ligne (« A · B »). */
function metaLigne(avis: AvisClient): string {
  return [avis.entreprise, avis.site?.replace(/^https?:\/\//, "").replace(/\/$/, "")]
    .filter(Boolean)
    .join(" · ");
}

/** LE DÉPLIAGE « LIRE PLUS » — le texte du témoignage est rogné au
 *-delà de `lignes` lignes ; dès qu'il déborde, le lien « Lire plus »
 * apparaît et déplie l'entièreté (la carte grandit le temps de la
 * lecture, puis « Lire moins » la referme). Retourne la RÉFÉRENCE
 * de la zone de texte (à poser sur le paragraphe) ET l'état du
 * dépliage — séparés, pour que le rendu ne touche jamais la
 * référence. */
function useTemoignageDeplie(
  texte: string,
): [React.RefObject<HTMLParagraphElement | null>, { ouvert: boolean; basculer: () => void; deborde: boolean }] {
  const [ouvert, setOuvert] = React.useState(false);
  const zone = React.useRef<HTMLParagraphElement>(null);
  const [deborde, setDeborde] = React.useState(false);
  React.useLayoutEffect(() => {
    /* la mesure ne se fait qu'en repos (replié) : une fois déplié,
     * le lien reste « Lire moins » jusqu'au repli. */
    if (ouvert) return;
    const el = zone.current;
    setDeborde(!!el && el.scrollHeight > el.clientHeight + 4);
  }, [ouvert, texte]);
  return [zone, { ouvert, basculer: () => setOuvert((o) => !o), deborde }];
}

/** Le paragraphe rogné + le lien « Lire plus / Lire moins ». */
function TexteTemoignage({
  texte,
  lignes,
  classe,
  zone,
  deplie,
  surClair = false,
}: {
  texte: string;
  lignes: number;
  classe: string;
  zone: React.RefObject<HTMLParagraphElement | null>;
  deplie: { ouvert: boolean; basculer: () => void; deborde: boolean };
  surClair?: boolean;
}) {
  const { t } = useT();
  return (
    <>
      <p
        ref={zone}
        style={
          deplie.ouvert
            ? undefined
            : {
                display: "-webkit-box",
                WebkitLineClamp: lignes,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }
        }
        className={classe}
      >
        <span aria-hidden="true" className="mr-1 font-display text-lg leading-none">
          “
        </span>
        {texte}
      </p>
      {deplie.deborde || deplie.ouvert ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            deplie.basculer();
          }}
          className={`mt-2 self-start text-xs font-medium underline underline-offset-4 ${
            surClair
              ? "text-[#1c1c1c]/70 decoration-[#1c1c1c]/30 hover:text-[#1c1c1c]"
              : "text-[#e4e4e4] decoration-[#e4e4e4]/40 hover:text-white"
          }`}
        >
          {deplie.ouvert ? t("Lire moins") : t("Lire plus")}
        </button>
      ) : null}
    </>
  );
}

/* ==================== LA CARTE DU MARQUEE (compacte) ==================== */

/** La carte qui défile dans les colonnes du marquee 3D — TAILLE
 * FIXE (même hauteur pour toutes, demande de l'éditeur), fond noir,
 * coins arrondis rounded-2xl (le border-radius du site). */
function CarteDefilement({ avis }: { avis: AvisClient }) {
  const { t } = useT();
  const [zoneTexte, deplie] = useTemoignageDeplie(avis.commentaire);
  const texte = t(avis.commentaire);
  return (
    <figure
      className={`flex w-52 flex-col rounded-2xl bg-black p-5 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)] sm:w-56${
        deplie.ouvert ? "" : " h-[310px]"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <PhotoTemoignage nom={avis.nom} photo={avis.photo} classe="h-9 w-9 text-xs" />
        <span className="min-w-0">
          <p className="truncate text-[13px] font-medium leading-tight text-white">{avis.nom}</p>
          <p className="truncate text-[11px] leading-tight text-[#c8c8c8]">{metaLigne(avis)}</p>
        </span>
      </div>
      <div className="mt-3">
        <EtoilesTemoignage note={avis.note} taille="h-3 w-3" />
      </div>
      <TexteTemoignage
        texte={texte}
        lignes={7}
        classe="mt-2.5 text-[13px] leading-relaxed text-[#e4e4e4]"
        zone={zoneTexte}
        deplie={deplie}
      />
    </figure>
  );
}

/* ==================== LE MARQUEE 3D (six avis et plus) ==================== */

/** Les cartes en COLONNES VERTICALES qui défilent en continu — deux
 * colonnes descendent, deux remontent, pause au survol — le groupe
 * entier incliné en 3D (composant de référence de l'éditeur). Sur
 * mobile, deux colonnes seulement restent visibles. */
function Defilement3D({ avis }: { avis: AvisClient[] }) {
  const { t } = useT();
  return (
    <div className="relative flex h-[440px] w-full items-center justify-center overflow-hidden [perspective:300px] sm:h-[480px]">
      <div className="temoignages-3d relative flex items-center gap-4 sm:gap-6">
        {/* Quatre colonnes : descend, remonte, descend, remonte —
            chacune exactement à la HAUTEUR de la fenêtre visible du
            mur (le reste de la piste défile dedans, recadré). */}
        {[false, true, false, true].map((inverse, i) => (
          <Marquee
            key={i}
            vertical
            pauseOnHover
            reverse={inverse}
            repeat={3}
            className={`h-[440px] sm:h-[480px]${i > 1 ? " hidden md:flex" : ""}`}
            ariaLabel={t("Témoignages de clients — défilement continu, pause au survol")}
          >
            {avis.map((a) => (
              <CarteDefilement key={`${a.id}-col${i}`} avis={a} />
            ))}
          </Marquee>
        ))}
        {/* Les fondus aux quatre bords du mur de cartes. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-[#1c1c1c]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#1c1c1c]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-[#1c1c1c]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-[#1c1c1c]" />
      </div>
    </div>
  );
}

/* ==================== LE CARROUSEL STAGGER (cinq avis ou moins) ==================== */

/** Une carte du carrousel stagger — TAILLE FIXE (carré), coins
 * arrondis rounded-2xl (le border-radius du site, JAMAIS de coins
 * coupés). La carte centrale est mise en avant (fond blanc) ; les
 * autres l'entourent en quinconce, légèrement pivotées. Cliquer une
 * carte l'amène au centre. */
function CarteStagger({
  avis,
  position,
  taille,
  auCentre,
  onDeplacer,
}: {
  avis: AvisClient;
  position: number;
  taille: number;
  auCentre: boolean;
  onDeplacer: (pas: number) => void;
}) {
  const { t } = useT();
  const [zoneTexte, deplie] = useTemoignageDeplie(avis.commentaire);
  const texte = t(avis.commentaire);
  return (
    <figure
      onClick={() => onDeplacer(position)}
      className={`absolute left-1/2 top-1/2 cursor-pointer rounded-2xl border-2 p-6 transition-all duration-500 ease-in-out sm:p-7 ${
        auCentre
          ? "z-10 border-[#e4e4e4] bg-white text-[#1c1c1c] shadow-[0_24px_70px_-24px_rgba(0,0,0,0.9)]"
          : "z-0 border-[#e4e4e4]/15 bg-black text-[#e4e4e4] hover:border-[#e4e4e4]/40"
      }`}
      style={{
        width: taille,
        /* même taille pour toutes ; seule la carte dépliée grandit
         * le temps de la lecture. */
        height: deplie.ouvert && auCentre ? "auto" : taille,
        transform: `translate(-50%, -50%) translateX(${(taille / 1.5) * position}px) translateY(${
          auCentre ? -55 : position % 2 ? 15 : -15
        }px) rotate(${auCentre ? 0 : position % 2 ? 2.5 : -2.5}deg)`,
      }}
    >
      <EtoilesTemoignage note={avis.note} taille="h-4 w-4" />
      <TexteTemoignage
        texte={texte}
        lignes={auCentre ? 8 : 6}
        classe={`mt-4 text-[15px] leading-relaxed sm:text-base ${auCentre ? "text-[#1c1c1c]" : "text-[#e4e4e4]"}`}
        zone={zoneTexte}
        deplie={deplie}
        surClair={auCentre}
      />
      <figcaption
        className={`absolute bottom-6 left-6 right-6 mt-2 flex items-center gap-3 border-t pt-4 ${
          auCentre ? "border-[#1c1c1c]/10" : "border-[#e4e4e4]/10"
        }`}
      >
        <PhotoTemoignage nom={avis.nom} photo={avis.photo} classe="h-9 w-9 text-xs" />
        <span className="min-w-0">
          <p className={`truncate text-sm font-medium leading-tight ${auCentre ? "text-[#1c1c1c]" : "text-white"}`}>
            — {avis.nom}
          </p>
          <p className={`truncate text-xs leading-tight ${auCentre ? "text-[#1c1c1c]/60" : "text-[#c8c8c8]"}`}>
            {metaLigne(avis)}
          </p>
        </span>
      </figcaption>
    </figure>
  );
}

/** Le carrousel stagger : les cartes se répondent autour de la carte
 * centrale (composant de référence de l'éditeur) — clic sur une
 * carte ou boutons précédent / suivant pour faire tourner. */
function CarrouselStagger({ avis }: { avis: AvisClient[] }) {
  const { t } = useT();
  const [liste, setListe] = React.useState(avis);
  const [taille, setTaille] = React.useState(340);

  React.useEffect(() => {
    const maj = () => setTaille(window.matchMedia("(min-width: 640px)").matches ? 340 : 272);
    maj();
    window.addEventListener("resize", maj);
    return () => window.removeEventListener("resize", maj);
  }, []);

  const deplacer = (pas: number) => {
    setListe((actuelle) => {
      const nouvelle = [...actuelle];
      if (pas > 0) {
        for (let i = pas; i > 0; i--) {
          const item = nouvelle.shift();
          if (!item) return actuelle;
          nouvelle.push(item);
        }
      } else {
        for (let i = pas; i < 0; i++) {
          const item = nouvelle.pop();
          if (!item) return actuelle;
          nouvelle.unshift(item);
        }
      }
      return nouvelle;
    });
  };

  return (
    <div className="relative mt-12 h-[480px] w-full overflow-hidden sm:h-[600px]">
      {liste.map((avis, index) => {
        /* position symétrique autour du centre (−2…+2 pour cinq). */
        const position = index - (liste.length - 1) / 2;
        return (
          <CarteStagger
            key={avis.id}
            avis={avis}
            position={position}
            taille={taille}
            auCentre={position === 0}
            onDeplacer={deplacer}
          />
        );
      })}
      {liste.length > 1 ? (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
          <button
            type="button"
            onClick={() => deplacer(-1)}
            aria-label={t("Témoignage précédent")}
            className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#e4e4e4]/25 bg-[#1c1c1c] text-white transition-colors hover:border-[#e4e4e4] hover:bg-white hover:text-[#1c1c1c] sm:h-14 sm:w-14"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => deplacer(1)}
            aria-label={t("Témoignage suivant")}
            className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#e4e4e4]/25 bg-[#1c1c1c] text-white transition-colors hover:border-[#e4e4e4] hover:bg-white hover:text-[#1c1c1c] sm:h-14 sm:w-14"
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ==================== LA SECTION ==================== */

/** L'invitation — « Vous avez travaillé avec moi ? Laissez votre
 * avis » + le bouton (terminologie de l'éditeur : MOI). À gauche de
 * la section quand le mur 3D occupe la droite, centrée sous le
 * carrousel stagger. */
function InvitationAvis({ centre = false }: { centre?: boolean }) {
  const { t } = useT();
  return (
    <div className={centre ? "mt-10 text-center sm:mt-12" : "mt-8"}>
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
  );
}

export function TemoignagesSection() {
  const { t } = useT();
  const { resume: resumeAvis } = useResumeAvis();
  const resume = resumeAvis ?? { ok: true as const, moyenne: null, total: 0, avis: [] };

  /* La section vit uniquement avec des avis PUBLIÉS : sans avis,
   * elle disparaît de l'accueil (jamais de section vide). */
  if (resume.total === 0 || resume.avis.length === 0) return null;

  /* Six avis et plus → LE MARQUEE 3D à droite, le texte à gauche ;
   * cinq ou moins → LE CARROUSEL STAGGER sous une entête horizontale. */
  const auMoinsSix = resume.avis.length >= 6;

  return (
    <section
      id="temoignages"
      aria-label="Témoignages de clients"
      className="section-dark relative scroll-mt-20 py-16 sm:py-24"
    >
      <div className="container-site">
        {auMoinsSix ? (
          /* ============== SIX AVIS ET PLUS ==============
           * Le bloc de textes et de boutons RANGÉ À GAUCHE (nom de
           * la section, titre, résumé d'avis, invitation et bouton),
           * le bloc de témoignages animé À DROITE. Sur mobile : le
           * texte, puis le mur 3D, puis l'invitation. */
          <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-x-8">
            {/* Le texte — colonne de gauche. */}
            <div className="order-1 lg:col-start-1 lg:row-start-1">
              <Reveal direction="up">
                <p className="text-[13px] font-medium uppercase tracking-[0.22em] text-[#c8c8c8] sm:text-sm">
                  {t("Ils ont travaillé avec moi")}
                </p>
              </Reveal>
              <RevealText
                as="h2"
                text={t("Ce que disent mes clients")}
                boldText={t("clients")}
                delay={0.08}
                className="text-hero-title-viewport mt-[clamp(0.5rem,1.2vw,1.05rem)] text-white"
              />
              <Reveal direction="up" delay={0.14}>
                <div className="mt-4">
                  <PreuveSocialeAvis />
                </div>
              </Reveal>
            </div>
            {/* Le mur de témoignages 3D — À DROITE (les deux rangées
                de la grille, centré verticalement). */}
            <Reveal direction="up" delay={0.1} className="order-2 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <Defilement3D avis={resume.avis} />
            </Reveal>
            {/* L'invitation et le bouton — colonne de gauche, sous le
                résumé d'avis. */}
            <Reveal direction="up" delay={0.1} className="order-3 lg:order-none lg:col-start-1 lg:row-start-2">
              <InvitationAvis />
            </Reveal>
          </div>
        ) : (
          /* ============== CINQ AVIS OU MOINS ==============
           * Le bloc de texte HORIZONTAL EN HAUT (nom de la section,
           * titre — puis le bloc de résumé d'avis à droite), le bloc
           * de témoignages EN DESSOUS, puis l'invitation et le
           * bouton EN DESSOUS DU BLOC DE TÉMOIGNAGES. */
          <>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
              <div>
                <Reveal direction="up">
                  <p className="text-[13px] font-medium uppercase tracking-[0.22em] text-[#c8c8c8] sm:text-sm">
                    {t("Ils ont travaillé avec moi")}
                  </p>
                </Reveal>
                <RevealText
                  as="h2"
                  text={t("Ce que disent mes clients")}
                  boldText={t("clients")}
                  delay={0.08}
                  className="text-hero-title-viewport mt-[clamp(0.5rem,1.2vw,1.05rem)] text-white"
                />
              </div>
              <Reveal direction="up" delay={0.14}>
                <div className="pb-1">
                  <PreuveSocialeAvis />
                </div>
              </Reveal>
            </div>
            <Reveal direction="up" delay={0.1}>
              <CarrouselStagger avis={resume.avis} />
            </Reveal>
            <Reveal direction="up" delay={0.1}>
              <InvitationAvis centre />
            </Reveal>
          </>
        )}
      </div>
    </section>
  );
}
