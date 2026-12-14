"use client";

import React, { useEffect, useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useRouter } from "@/components/router-context";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading, CTAButton, CTAIcons } from "@/components/marketing/Marketing";
/* i18n : CTA_LABELS / WORKS traduits via useContenu ; libellés de
 * carte interpolés via t()/tf(). */
import { useContenu, useT } from "@/i18n";
import { useTousLesProjets, type ProjetSite } from "@/hooks/use-projets-admin";

/**
 * SECTION 09 — RÉALISATIONS — VOLET 80 (15/12/2026) : FOND NOIR
 * COMME « COMMENT JE TRAVAILLE » (demande de l'éditeur : « la
 * session de réalisation soit et ait un fond noir, comme le fond
 * de la section comment on travaille ») : section-dark #1c1c1c,
 * textes clairs (tone="dark"), bouton secondaire BLANC.
 *
 * VOLET 76 — LA MISE EN PAGE ET L'ANIMATION EXACTEMENT COMME LA
 * SECTION « WEBSITES WE CREATED » DE SHERAGENCY.COM (demande de
 * l'éditeur : « les réalisations : le titre, le sous-titre et les
 * deux boutons à GAUCHE, et les projets/réalisations à DROITE —
 * la présentation et l'animation COMPLÈTEMENT imitées de la
 * section "Websites We Created" de https://sheragency.com/ »).
 * Les valeurs de la référence sont extraites de son code réel
 * (HTML/CSS + interactions Webflow IX2 du site en ligne) :
 *
 * VOLET 77 (14/12/2026) — TROIS révisions demandées par
 * l'éditeur sur cette section :
 * - LE TITRE « Mes réalisations » (au lieu de « Des réalisations
 *   concrètes. Des expériences digitales pensées avec
 *   intention. ») ET SA TAILLE D'ORIGINE : titre court + colonne
 *   de gauche élargie = la réduction du volet 76
 *   (.titre-colonne-realisations, retirée) n'a plus lieu d'être —
 *   le titre retrouve le clamp standard .text-section-title ;
 * - LA ZONE DES QUATRE VIGNETTES EXACTEMENT AUSSI LARGE QUE LE
 *   MUR DES TÉMOIGNAGES : le conteneur de la grille prend LA
 *   MÊME LARGEUR que .container-site des témoignages (100 %
 *   plafonné 78 rem, padding-inline 2,5 rem dès 1024 px) et LA
 *   MÊME GRILLE (minmax(0,5fr) minmax(0,7fr), écart 32 px) : la
 *   colonne 7fr qui porte les cartes occupe la largeur EXACTE de
 *   la colonne du mur, à CHAQUE viewport, par construction
 *   identique ; les deux colonnes de cartes vivent dedans
 *   (sous-grille 1fr 1fr, écart 16 px), la colonne de gauche
 *   (5fr) gagne tout l'espace horizontal libéré ;
 * - LA CAPTURE DE CHAQUE CARTE ASSOMBRIE : un voile plat sur
 *   TOUTE la capture + le dégradé du bas ouvert plus tôt et fini
 *   plus noir — le nom du projet et le bouton blanc deviennent
 *   lisibles, le mockup reste visible en arrière-plan.
 *
 * BUREAU (≥ 1024 px ici ; 992 px là-bas) :
 * - une zone HAUTE (400 vh fixes chez la référence — ici calculée
 *   au contenu réel : viewport + la distance de défilement
 *   consacrée au mouvement) contenant une grille ÉPINGLÉE
 *   (position: sticky, hauteur 100 vh, overflow: hidden —
 *   .vertical-columns-new ; VOLET 76 : 3 colonnes égales 1fr 1fr
 *   1fr, écart 16 px, largeur 90 % plafonnée 1333 px ; VOLET 77 :
 *   le conteneur et la grille DES TÉMOIGNAGES — voir ci-dessus) ;
 * - colonne GAUCHE : titre (48 px chez la référence, enfoncé à
 *   300 px du haut — .div-block-63 top: 300px) puis les DEUX
 *   boutons EMPIÉLÉS verticalement (flex column, écart 20 px,
 *   .div-block-62) ;
 * - colonnes MILIEU + DROITE : les projets en cartes HAUTES
 *   (400 px minimum chacune, arrondies 20 px, capture pleine
 *   carte, dégradé sombre en bas, NOM DU PROJET EN BLANC SUR LA
 *   CAPTURE à 98 px du bas, bouton blanc « View Project » en bas
 *   à gauche à 25 px — .column-item-inner/.vs-image/.heading-21/
 *   .vertical-scroll-cta-wrap). Ici les cartes montent à 58 vh :
 *   à quatre projets (deux par colonne), les colonnes dépassent
 *   ALORS déjà le viewport — ce dépassement EST la course de
 *   l'animation, les deux colonnes bougent dès les quatre
 *   projets et aucune colonne ne reste vide ;
 * - L'ANIMATION (interaction IX2 « our works », n° a-71, liée à
 *   la progression de défilement de la section) : entre 19 % et
 *   85 % de la progression, la colonne du milieu descend de
 *   -117 vh à +4 vh et la colonne droite monte de 0 à -115 vh —
 *   les deux colonnes défilent EN SENS INVERSE pendant que le
 *   reste de la section reste épinglé. ICI : les mêmes paliers
 *   (fenêtre 19 % → 85 %, tenue des états avant/après, même
 *   overshoot final +4 vh de la colonne descendante), avec des
 *   portées mesurées sur le contenu réel (portée = hauteur de
 *   colonne − viewport, bornée par le bas de l'écran : la
 *   colonne part ancrée en bas, finit quasiment au naturel) ;
 *   le lissé « smoothing 93 » de la référence est couvert par
 *   Lenis (SmoothScroll), qui lisse déjà chaque défilement — la
 *   transformation suit la progression SANS double lissé.
 *
 * MOBILE ET TABLETTE (< 1024 px) — exactement comme la référence
 * qui masque sa section épinglée sous 992 px : titre CENTRÉ
 * (.hs-title-mobile), boutons centrés (.hs-cta-mobile), puis un
 * CARROUSEL HORIZONTAL à glisser (.container.is--slider : diapo
 * 50 % sur tablette, pleine largeur sur téléphone, flèches
 * centrées dessous) — ici en défilement natif à magnétisme
 * (scroll-snap), sans dépendance.
 *
 * RÈGLE DES TROIS SUR UNE LIGNE / DEUX PAR LIGNE (volets
 * antérieurs) : remplacée par la présentation de la référence
 * demandée expressément par l'éditeur — les projets ajoutés
 * depuis l'espace admin suivent la même présentation, partout.
 *
 * Captures en COULEUR (volet 62, inchangé) : les captures des
 * cartes restent dans leurs couleurs d'origine sur tous les
 * écrans — chez la référence aussi, les captures sont en
 * couleur ; aucun zoom de survol (la référence n'en a pas).
 * VOLET 77 : les captures demeurent en couleur MAIS voilées
 * d'assombrissement (lisibilité du nom et du bouton, le mockup
 * reste visible — voir CarteRealisation).
 */

/* ---------- Une carte « Websites We Created » ---------- */

function CarteRealisation({
  projet,
  index,
  sizes,
}: {
  projet: ProjetSite;
  index: number;
  /** Attribut sizes — colonnes épinglées ou carrousel mobile. */
  sizes: string;
}) {
  const router = useRouter();
  const { t, tf } = useT();

  const allerProjet = (e: React.MouseEvent) => {
    e.preventDefault();
    router.navigate("projet", projet.id);
  };

  /* Hauteur : 400 px minimum comme la référence, élastique
   * jusqu'à 58 vh pour que les colonnes dépassent le viewport
   * même à quatre projets — c'est CE dépassement qui donne sa
   * course à l'animation des deux colonnes.
   *
   * VOLET 78 — LE MOUVEMENT DE SURVOL DES MOCKUPS EST RESTAURÉ
   * (demande de l'éditeur : « lorsqu'on survole les mockups, les
   * mockups s'il y avait des effets, s'il y avait d'animation, voilà
   * de mouvement lorsqu'on survole, ça se présente bien à l'écran
   * et quand on enlève le curseur ou bien la main, ça se met à son
   * état de départ. Mais je ne sais pas pourquoi tu as supprimé ce
   * mouvement-là. Ramène ça comme c'était, ramène ce mouvement-là
   * comme c'était ») : le volet 76 l'avait retiré (« la référence
   * n'en a pas ») — il REVIENT, exactement comme AVANT le volet 76
   * (l'ancienne carte ProjectCard, volet 65) :
   * - la capture zoome LÉGÈREMENT au survol de la carte (scale 1.035,
   *   transition 0,55 s de .couleur-zoom) et RETOURNE à son état de
   *   départ quand le curseur s'en va — le mécanisme STANDARD du
   *   site (media-group sur la carte + .couleur-zoom sur le porteur
   *   de la capture, neutralisé sur les appareils tactiles par
   *   html.hoverable) ;
   * - la carte se soulève d'un demi-pixel (hover:-translate-y-1,
   *   transition transform/box-shadow 0,3 s) et retombe au retrait. */
  return (
    <Reveal direction="up" delay={Math.min(index * 0.06, 0.3)} as="article">
      <a
        href={`/projet/${projet.id}`}
        onClick={allerProjet}
        aria-label={tf("Voir Le Projet — {name}", { name: projet.name })}
        className="group/btn media-group relative block h-[clamp(440px,58vh,680px)] overflow-hidden rounded-[20px] bg-[#232323] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_-35px_rgba(0,0,0,0.55)]"
      >
        {/* La capture couvre TOUTE la carte, rognee par l'arrondi
            — object-top : le HAUT du site capturé reste visible
            (.vs-image : object-position 50% 0%).
            VOLET 78 — le porteur .couleur-zoom (position absolue
            inset-0, overflow hidden) porte le ZOOM DE SURVOL : la
            règle .media-group:hover .couleur-zoom > img de
            globals.css fait le reste — le voile et le dégradé
            ci-dessous restent FIXES au-dessus du zoom. */}
        <span className="couleur-zoom absolute inset-0">
          <img
            src={projet.desktop}
            srcSet={projet.desktop2x ? `${projet.desktop} 1440w, ${projet.desktop2x} 1920w` : undefined}
            sizes={sizes}
            alt={tf("Aperçu du site {name}", { name: projet.name })}
            width={projet.largeurDesktop ?? 1440}
            height={projet.hauteurDesktop ?? 900}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top"
          />
        </span>
        {/* VOLET 77 — LA CAPTURE ASSOMBRIE (demande de l'éditeur :
            « rends les mockups en arrière-plan dans les cartes un
            peu plus sombres afin que le nom des projets et les
            boutons affichés sur les cartes soient plus lisibles,
            tout en gardant les mockups visibles ») : DEUX
            couches — (1) UN VOILE PLAT rgba(9,9,9,0.32) couvre
            TOUTE la capture : le mockup reste visible, un cran
            plus sombre ; (2) le dégradé de la référence
            (.vs-overlay) s'ouvre PLUS TÔT et finit PLUS NOIR
            (rgba(9,9,9,0.45) dès 72 %, #070707 à 88 % — l'ancien
            75 % ne survenait qu'à 94 %) : le nom du projet et le
            bouton blanc reposent sur un fond quasi noir, lisibles
            sur toute capture. */}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[rgba(9,9,9,0.32)]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(35,35,35,0)_0%,rgba(9,9,9,0.45)_72%,rgba(7,7,7,0.88)_100%)]"
        />
        {/* Nom du projet — EN BLANC SUR LA CAPTURE, comme
            .heading-21 (bas 98 px, gauche/droite 20 px). */}
        <h3 className="absolute bottom-[100px] left-5 right-5 font-display text-[clamp(24px,2.2vw,36px)] font-semibold leading-[1.08] text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.4)]">
          {projet.name}
        </h3>
        {/* Bouton blanc « Voir Le Projet » — comme .button-white-3
            (bas 25 px, gauche 20 px) ; la carte entière mène à la
            page projet, le bouton est le même lien visuel.
            NOTE TECHNIQUE : .btn-fill porte position:relative (son
            remplissage progressif au survol en a besoin) — cette
            règle, définie dans globals.css APRÈS les utilitaires,
            l'emporte sur la classe `absolute` : c'est donc
            L'ENVELOPPE qui porte le placement absolu (bas 24 px,
            gauche 20 px), la PILULE intérieure garde .btn-fill et
            son remplissage au survol. */}
        <span className="absolute bottom-6 left-5 inline-block">
          <span className="btn-fill inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-full bg-white px-6 py-3 text-sm font-medium tracking-[0.01em] text-[#1c1c1c] transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)]">
            {t("Voir Le Projet")}
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
          </span>
        </span>
      </a>
    </Reveal>
  );
}

/* ---------- La section ---------- */

/** VOLET 78 — LA SECTION EST RÉUTILISABLE : la page MÉTHODE
 * (ProcessPage) présente désormais ses projets EXACTEMENT comme
 * cette section de l'accueil (« Je veux que ce soit plutôt
 * présenté comment exactement la section mes réalisations de
 * l'accueil. Voilà comment les projets sont en deux colonnes
 * défilant. Voilà, je veux que ce soit exactement comme cela » —
 * demande de l'éditeur) : les PROPS optionnelles surchargent le
 * contenu de la colonne de gauche (eyebrow, titre, intro, boutons)
 * et l'identifiant de section ; SANS PROP, la section de l'accueil
 * reste EXACTEMENT celle d'avant (WORKS + les deux CTA). La
 * PRÉSENTATION — grille épinglée, deux colonnes défilant en sens
 * inverse, carrousel mobile — est PARTAGÉE, identique partout. */
export function WorksSection({
  eyebrow: eyebrowPerso,
  title: titlePerso,
  intro: introPerso,
  boutons: boutonsPerso,
  idSection = "realisations",
}: {
  eyebrow?: string;
  title?: string;
  intro?: string;
  /** Boutons de la colonne gauche — sinon les DEUX CTA de l'accueil. */
  boutons?: React.ReactNode;
  /** Identifiant DOM de la section (accueille aussi le titre :
   * `${idSection}-titre`). */
  idSection?: string;
} = {}) {
  const { CTA_LABELS, WORKS } = useContenu();
  const { t } = useT();
  const { projets } = useTousLesProjets();

  const eyebrow = eyebrowPerso ?? WORKS.eyebrow;
  const title = titlePerso ?? WORKS.title;
  const intro = introPerso !== undefined ? introPerso : WORKS.intro;
  const titreId = `${idSection}-titre`;

  /* Mouvement réduit : la section épinglée disparaît (comme le
   * composant Reveal rend son contenu statique) — les colonnes
   * coulent naturellement dans la page, sans transformation. */
  const motionReduite = useReducedMotion() === true;

  /* Répartition MOITIÉ/MOITIÉ (la première colonne garde l'excédent
   * quand le nombre est impair) : la référence répartit 12 projets
   * en 7 + 5, mais son contenu remplit deux colonnes ENTIÈRES —
   * ici, quatre projets répartis 3 + 1 laisseraient la colonne
   * droite à une seule carte immobile au-dessus d'un grand vide
   * : moitié/moitié (2 + 2), les colonnes pleines de la carte
   * haute 58 vh, garantit que LES DEUX colonnes débordent le
   * viewport et défilent en sens inverse dès quatre projets —
   * l'asymétrie 3 + 2, 4 + 3… revient dès cinq. */
  const nbProjets = projets.length;
  const nbColonneA = Math.max(1, Math.ceil(nbProjets / 2));
  const colonneA = projets.slice(0, nbColonneA);
  const colonneB = projets.slice(nbColonneA);

  const zoneRef = useRef<HTMLDivElement | null>(null);
  const colonneARef = useRef<HTMLDivElement | null>(null);
  const colonneBRef = useRef<HTMLDivElement | null>(null);
  const curseurRef = useRef<HTMLDivElement | null>(null);

  /* L'animation de la référence, adaptée au contenu réel :
   * - la hauteur de la zone est fixée en ligne (viewport + course)
   *   pour que l'épingle couvre EXACTEMENT le mouvement ;
   * - la boucle ne tourne QUE pendant que la zone est proche du
   *   viewport (IntersectionObserver, marge généreuse) ;
   * - les portées se re-mesurent à chaque passage (projets admin
   *   chargés après coup, redimensionnement) — les cartes ont une
   *   hauteur FIXE, la mesure est stable même avant le chargement
   *   des images. */
  useEffect(() => {
    const zone = zoneRef.current;
    const colA = colonneARef.current;
    const colB = colonneBRef.current;
    if (!zone || !colA || !colB) return;

    if (motionReduite) {
      zone.style.height = "";
      colA.style.transform = "";
      colB.style.transform = "";
      return;
    }

    let raf = 0;
    let actif = false;
    const borner = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

    const appliquer = () => {
      const vh = window.innerHeight;
      const porteeA = Math.max(0, colA.scrollHeight - vh);
      const porteeB = Math.max(0, colB.scrollHeight - vh);
      const porteeMax = Math.max(porteeA, porteeB);
      /* Distance de défilement consacrée au mouvement : ~2,2 px
       * défilés par px de mouvement (le rapport de la référence :
       * ~2840 px défilés pour ~1300 px parcourus), bornée pour
       * rester posée (grandes colonnes) et vivante (petites). */
      const denom = Math.min(3 * vh, Math.max(1.2 * vh, porteeMax * 2.2));
      /* Aucune course (colonnes plus courtes que l'écran) : la
       * zone se réduit au viewport — l'épingle ne retient rien. */
      const hauteurZone = porteeMax > 0 ? vh + denom : vh;
      const px = `${Math.round(hauteurZone)}px`;
      if (zone.style.height !== px) zone.style.height = px;

      const progression = borner(-zone.getBoundingClientRect().top / denom, 0, 1);
      /* Les paliers de la référence : rien ne bouge avant 19 % ni
       * après 85 % de la progression. */
      const k = borner((progression - 0.19) / (0.85 - 0.19), 0, 1);
      /* Colonne descendante : ancrée en bas au départ → +4 vh à
       * l'arrivée (l'overshoot final de la référence) ; colonne
       * inverse : 0 → -sa portée. */
      const yA = porteeA > 0 ? -porteeA + k * (porteeA + 0.04 * vh) : 0;
      const yB = -k * porteeB;
      colA.style.transform = `translate3d(0, ${yA.toFixed(1)}px, 0)`;
      colB.style.transform = `translate3d(0, ${yB.toFixed(1)}px, 0)`;
      raf = requestAnimationFrame(appliquer);
    };

    const io = new IntersectionObserver(
      ([entree]) => {
        if (entree?.isIntersecting && !actif) {
          actif = true;
          raf = requestAnimationFrame(appliquer);
        } else if (!entree?.isIntersecting && actif) {
          actif = false;
          cancelAnimationFrame(raf);
        }
      },
      { rootMargin: "200px 0px 200px 0px" },
    );
    io.observe(zone);

    /* Mesure initiale immédiate (hauteur de zone) sans attendre
     * l'entrée dans le viewport — l'observateur arrête la boucle
     * si la section est hors de vue. */
    actif = true;
    raf = requestAnimationFrame(appliquer);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [nbProjets, motionReduite]);

  /* Flèches du carrousel mobile — un pas = une carte + l'écart. */
  const defiler = (sens: 1 | -1) => {
    const curseur = curseurRef.current;
    if (!curseur) return;
    const premiere = curseur.querySelector<HTMLElement>(":scope > *");
    const pas = (premiere?.offsetWidth ?? curseur.clientWidth * 0.86) + 16;
    curseur.scrollBy({ left: sens * pas, behavior: "smooth" });
  };

  const boutons = (empiles: boolean) => (
    <Reveal direction="up" delay={0.15}>
      <div
        className={
          empiles
            ? "mt-8 flex flex-col items-start gap-5"
            : "mt-8 flex flex-wrap items-center justify-center gap-3"
        }
      >
            {/* VOLET 80 — boutons personnalisés (page Méthode) quand ils
            sont fournis ; sinon les DEUX CTA de l'accueil. Le bouton
            secondaire « Voir Mes Réalisations » passe de ghostDark
            (corps noir) à DARK (corps BLANC) : la règle du VOLET 61
            sur section SOMBRE — le fond de la section est désormais
            noir (VOLET 80). */}
        {boutonsPerso ?? (
          <>
            <CTAButton
              action={{ kind: "page", page: "devis" }}
              variant="secondary"
              size="lg"
              icon={CTAIcons.quote}
            >
              {CTA_LABELS.devis}
            </CTAButton>
            <CTAButton
              action={{ kind: "page", page: "realisations" }}
              variant="dark"
              size="lg"
              icon={CTAIcons.works}
            >
              {CTA_LABELS.realisations}
            </CTAButton>
          </>
        )}
      </div>
    </Reveal>
  );

  return (
    <section
      id={idSection}
      aria-labelledby={titreId}
      /* VOLET 80 — FOND NOIR COMME « COMMENT JE TRAVAILLE »
         (demande de l'éditeur : « la session de réalisation soit
         et ait un fond noir, comme le fond de la section comment
         on travaille ») : section-bright (#ffffff) → section-dark
         (#1c1c1c) — la section est PARTAGÉE avec la page Méthode
         (VOLET 78 : « exactement comme l'accueil »), qui suit. Les
         deux SectionHeading passent en tone="dark" et le bouton
         secondaire ghostDark (corps noir, invisible sur noir)
         devient DARK (corps blanc). */
      className="section-dark relative scroll-mt-20 overflow-x-clip"
    >
      {/* ===== MOBILE ET TABLETTE — comme la référence sous 992 px :
          titre centré, boutons centrés, carrousel horizontal à
          glisser avec ses flèches. La section épinglée est alors
          masquée intégralement. ===== */}
      <div className="lg:hidden">
        <div className="container-site pt-16 sm:pt-20">
          <SectionHeading
            eyebrow={eyebrow}
            title={title}
            intro={intro}
            tone="dark"
            align="center"
          />
          {boutons(false)}
        </div>
        <Reveal direction="up" delay={0.1}>
          <div
            ref={curseurRef}
            className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[5vw] pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {projets.map((projet, i) => (
              <div key={projet.id} className="w-[86%] shrink-0 snap-center sm:w-[54%]">
                <CarteRealisation projet={projet} index={i} sizes="(max-width: 639px) 86vw, 54vw" />
              </div>
            ))}
          </div>
        </Reveal>
        <div className="flex items-center justify-center gap-6 pb-16 pt-8 sm:pb-20">
          <button
            type="button"
            aria-label={t("Projet précédent")}
            onClick={() => defiler(-1)}
            className="flex size-11 items-center justify-center rounded-full border border-[#e4e4e4] bg-white text-[#1c1c1c] transition-colors duration-300 hover:border-[#1c1c1c] focus-visible:outline-2 focus-visible:outline-offset-3"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t("Projet suivant")}
            onClick={() => defiler(1)}
            className="flex size-11 items-center justify-center rounded-full border border-[#e4e4e4] bg-white text-[#1c1c1c] transition-colors duration-300 hover:border-[#1c1c1c] focus-visible:outline-2 focus-visible:outline-offset-3"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* ===== BUREAU — la section « Websites We Created » : grille
          épinglée plein écran, titre + double CTA à GAUCHE, les
          deux colonnes de projets à DROITE défilant en sens
          inverse pendant que le reste reste immobile. ===== */}
      <div
        ref={zoneRef}
        className={`relative hidden lg:block ${!motionReduite ? "lg:h-[400vh]" : ""}`}
      >
        <div
          className={
            !motionReduite
              ? "sticky top-0 flex h-screen items-center justify-center overflow-hidden"
              : "flex justify-center py-16"
          }
        >
          {/* VOLET 77 — LA GRILLE EXACTEMENT AUSSI LARGE QUE LA
              SECTION TÉMOIGNAGES (demande de l'éditeur : « réduis
              un peu la taille des quatre vignettes afin que
              l'espace horizontal que l'ensemble de ces quatre
              occupe soit EXACTEMENT égal à l'espace que
              l'ensemble des témoignages occupe horizontalement,
              exactement ; le contenu de gauche aura plus
              d'espace horizontal ») : le conteneur porte LA MÊME
              LARGEUR que .container-site des témoignages
              (100 % plafonné à 78 rem, padding-inline 2,5 rem
              dès 1024 px) et LA MÊME GRILLE
              (minmax(0,5fr) minmax(0,7fr), écart 32 px) : la
              colonne 7fr qui porte les cartes occupe la largeur
              EXACTE du mur des témoignages, à CHAQUE viewport,
              par construction identique — et la colonne de gauche
              (5fr) hérite de tout l'espace horizontal libéré.
              items-start garde chaque colonne à sa hauteur
              NATURELLE (le viewport la rogne, la transformation
              la fait défiler). */}
          <div
            className={`grid w-full max-w-[78rem] grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-x-8 px-10 ${
              !motionReduite ? "h-full pt-[104px]" : ""
            }`}
          >
            {/* Colonne GAUCHE — le titre enfoncé vers le bas
                (top 300 px chez la référence, l'entête fixe du
                site déjà déduite par le pt-[104px] de la grille)
                puis les DEUX boutons empilés (écart 20 px).
                VOLET 77 — le titre « Mes réalisations » est court
                et la colonne 5fr rend l'espace qui manquait : la
                réduction de taille du volet 76
                (.titre-colonne-realisations) disparaît — le titre
                retrouve SA TAILLE D'ORIGINE (demande de
                l'éditeur : « c'est à cause du manque d'espace
                que tu as réduit la taille du titre ; quand on
                aura plus d'espace, ramène la taille du titre à
                sa taille précédente »). */}
            <div className={`min-w-0 ${!motionReduite ? "pt-[clamp(64px,14vh,140px)]" : ""}`}>
              <SectionHeading
                eyebrow={eyebrow}
                title={title}
                intro={intro}
                tone="dark"
                className="max-w-none"
                titleId={titreId}
              />
              {boutons(true)}
            </div>

            {/* La zone des cartes — colonne 7fr, la largeur EXACTE
                du mur des témoignages : les DEUX colonnes de
                projets vivent dedans (sous-grille 1fr 1fr,
                écart 16 px). */}
            <div className="grid min-w-0 grid-cols-2 items-start gap-4">
              {/* Colonne du MILIEU — elle descend pendant le
                  défilement (la « scroll-down » de la référence). */}
              <div ref={colonneARef} className="min-w-0 will-change-transform">
                <div className="flex flex-col gap-5">
                  {colonneA.map((projet, i) => (
                    <CarteRealisation
                      key={projet.id}
                      projet={projet}
                      index={i}
                      sizes="(max-width: 1279px) 27vw, 330px"
                    />
                  ))}
                </div>
              </div>

              {/* Colonne de DROITE — elle monte à l'envers (la
                  « reverse-right » de la référence). */}
              <div ref={colonneBRef} className="min-w-0 will-change-transform">
                <div className="flex flex-col gap-5">
                  {colonneB.map((projet, i) => (
                    <CarteRealisation
                      key={projet.id}
                      projet={projet}
                      index={i}
                      sizes="(max-width: 1279px) 27vw, 330px"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
