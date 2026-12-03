"use client";

import React from "react";
import { Star, UserRound } from "lucide-react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { CTAButton, CTAIcons, ReassuranceBar } from "@/components/marketing/Marketing";
import { BrowserMockup, PhoneMockup } from "@/components/media/Media";
/* i18n : HERO traduit via useContenu. */
import { useContenu, useT } from "@/i18n";
import { ASSETS } from "@/lib/site";
/* La note du hero se met à jour TOUTE SEULE : elle suit les AVIS
 * CLIENTS publiés (moyenne réelle) — sans avis publié, le bloc de
 * preuve sociale garde le MÊME design avec des PLACEHOLDERS (cercles
 * gris à l'icône de profil, étoiles vides). */
import { useResumeAvis } from "@/lib/avis/client";
/* Les DEUX MOCKUPS ÉPINGLÉS sont CONFIGURABLES depuis l'espace
 * Portfolio du back-office (demande de l'éditeur) : le réglage
 * arrive par la même requête que les projets publiés, avec repli
 * permanent sur le projet d'origine (AFRIBAYIT) — jamais de mockup
 * vide. */
import { useMockupsHero } from "@/hooks/use-projets-admin";

/**
 * SECTION 01 — HERO
 * Totalement visible à l'écran, sans défilement, sur TOUTES les
 * tailles (la section occupe exactement la hauteur du viewport).
 *
 * Deux mises en page selon l'écran (demande de l'éditeur,
* :
 * - BUREAU (≥ 1024 px) : grille deux colonnes — texte à gauche
 * (note, titre, description, CTA, réassurance), à droite SON
 * PORTRAIT VERTICAL (stevens-akpovi-portrait.webp) sur sa plaque
 * grise inclinée, épinglé des deux mockups.
 * - MOBILE / TABLETTE : note, titre, puis la PHOTO HORIZONTALE
 * (stevens-akpovi-portrait-long.webp) sur la même plaque grise
 * (d'où la plaque rectangulaire horizontale sur ces écrans) avec
 * les deux mockups épinglés, puis description, CTA et
 * réassurance.
 *
 * PLAQUE GRISE (demande de l'éditeur, , précisée le
 * même jour) : sur BUREAU elle est en FORMAT CARRÉ — le portrait
 * étant vertical, la plaque ne suit plus sa forme : son côté
 * mesure la HAUTEUR de l'image + 24 px et elle est centrée
 * derrière le portrait, qu'elle déborde largement à gauche et à
 * droite (les deux mockups épinglés reposent alors sur elle).
 * Sur TABLETTE/MOBILE elle reste rectangulaire : photo
 * horizontale + débord uniforme de 12 px sur les quatre côtés.
 *
 * EFFET DE SURVOL DE L'IMAGE :
 * les deux variantes sont enveloppées dans .mono-media.mono-touch
 * noir et blanc par défaut PARTOUT : sur les périphériques
 * capables de survoler, retour progressif à la couleur au
 * survol. toutes
 * les images du site, celle-ci comprise, sont désormais en NOIR
 * ET BLANC PAR DÉFAUT SUR TOUS LES ÉCRANS (mobile et tablette
 * compris) — au SURVOL (bureau) ou à L'APPUI SIMPLE (mobile /
 * tablette : un appui révèle la couleur, un appui À L'EXTÉRIEUR
 * de l'image la fait revenir au noir et blanc), via la classe
 * .couleur-active et le composant InteractionCouleurs. L'ancien
 * comportement « couleur seulement pendant l'appui » (.mono-touch,
* est supprimé au profit de ce basculement durable.
 *
 * MOCKUPS ÉPINGLÉS : les deux
 * mockups (navigateur et smartphone) sont TOUJOURS en COULEURS
 * ORIGINALES sur tous les écrans (prop `color`).
 * : ils présentent désormais le MÊME projet —
 * AFRIBAYIT, la plateforme immobilière (demande de l'éditeur :
 * « le mockup desktop sera le mockup du projet de la plateforme
 * immobilière, c'est-à-dire le même site, le même mockup que le
 * mockup téléphone qui est épinglé de l'autre côté. Donc ce sera
 * la version desktop du mockup téléphone ») — jamais deux
 * projets différents sur les deux appareils épinglés. Le mockup
 * NAVIGATEUR reste réduit pour ne pas cacher l'image : 36 % de
 * la largeur de l'image sur mobile, 40 % sur tablette, 52 % sur
 * bureau (portrait vertical) ; le SMARTPHONE : 19 / 20 / 24 %.
 *
 * ANIMATION D'APPARITION (à chaque chargement, 4 s au total, chaque
 * élément en exactement 1 s — demande de l'éditeur) :
 * 0-1 s : la plaque grise surgit sur place depuis un point,
 * en grossissant subitement (rebond) ;
 * 1-2 s : l'image arrive depuis la droite et se pose dessus ;
 * 2-3 s : le nom « Stevens Akpovi » apparaît en fondu (pendant que
 * le premier mockup arrive) et le mockup NAVIGATEUR est
 * jeté sur l'image pour l'épingler (coin bas-gauche) ;
 * 3-4 s : le mockup SMARTPHONE est jeté à son tour (coin
 * haut-droit).
 * Après leur apparition, les deux mockups gardent une animation
 * continue : un léger balancement gauche-droite, comme une image
 * épinglée au mur (rotation autour du point d'appui haut).
 *
 * MENTION « À QUI JE VENDS » : « — PMEs / PROFESSIONNELS » en
 * italique, DANS le fil de la description — à la suite de « …délai
 * très court. », sans saut de ligne (inline). Elle remplace les
 * badges épinglés d'origine (supprimés) : la cible commerciale
 * reste lisible au premier écran, et l'image redevient entièrement
 * dégagée — seuls les deux mockups et la mention « Stevens Akpovi »
 * y restent épinglés.
 * Toute la chorégraphie est en ANIMATIONS CSS (globals.css,
 * classes .hero-anim-* / .mockup-sway) : elle démarre dès le premier
 * rendu, sans attendre l'hydratation, et `prefers-reduced-motion`
 * fait tout apparaître immédiatement (règle globale du site).
 *
 * COLONNE TEXTE : les
 * cinq révélations du bloc texte (note 4,9/5, titre, description,
 * CTA, réassurance) passent en mode « aboveFold » — animations CSS
 * .reveal-fold-* démarrées au premier rendu, au lieu d'attendre
 * l'hydratation + IntersectionObserver comme les révélations au
 * scroll (le paragraphe .hero-desc, élément LCP de l'accueil, n'était
 * peint qu'à ~950 ms pour un FCP à 168 ms). Mêmes courbes, durées et
 * décalages : la cascade étoiles → titre → description → CTA →
 * réassurance est conservée ; elle démarre simplement dès la
 * première frame, pendant que la plaque du bloc visuel surgit
 * (0-1 s), au lieu d'après l'hydratation. Tout ce qui est PLUS BAS
 * que le premier écran reste en révélations au scroll (comportement
 * inchangé sur tout le reste du site).
 *
 * CENTRAGE VERTICAL :
 * l'IMAGE du hero et le BLOC TEXTE (étoiles, titre, description,
 * CTA, réassurance) sont désormais CENTRÉS VERTICALEMENT dans
 * l'espace qui commence au BAS DU HEADER et finit à la FIN DU HERO,
 * sur TOUTES LES TAILLES D'ÉCRAN (demande : « peu importe la taille
 * d'écran, que ce soit toujours verticalement centré dans l'espace
 * qui commence au bottom du header et qui arrive à la fin du hero.
 * Pareil pour le bloc de texte »).
 * Mécanique :
 * - BUREAU : le conteneur passe en justify-center (il était ancré
 * en haut depuis le) ; la grille (lg:items-center) aligne
 * image et bloc texte l'un sur l'autre — les deux rangées se
 * répartissent symétriquement autour de l'image (row-span-2), les
 * deux colonnes partagent le MÊME axe vertical central ;
 * - MOBILE/TABLETTE : la mise en page interne devient une COLONNE
 * FLEX (flex-1 : hauteur = l'espace exact sous le header, le
 * plancher min-content restant la pile empilée) — les deux zones
 * de texte portent « flex-1 basis-0 » : elles se répartissent
 * l'espace restant À PARTS ÉGALES au-dessus et en-dessous de
 * l'IMAGE, chacune centrant son contenu dans sa zone et étant
 * plafonnée par la hauteur de ce contenu (min-height auto), un
 * ajustement mesuré (voir visualRef ci-dessous) posant en plus le
 * CENTRE DE L'IMAGE sur l'axe central dans la limite de l'air
 * disponible. Sur les empilements, l'image et le bloc texte ne
 * peuvent pas être centrés ISOLÉMENT l'un de l'autre (le bloc
 * texte enjambe l'image : centrer l'un décale l'autre de la
 * moitié de la différence de hauteur des deux zones) — l'image,
 * objet de la demande explicite « toujours centrée », est servie
 * en priorité ; le bloc texte reste réparti symétriquement autour
 * d'elle (il s'étend des étoiles à la réassurance : centré dès
 * que la pile remplit l'espace). Quand l'espace manque
 * (téléphones courts), chaque zone retombe à la hauteur de son
 * contenu et le hero GRANDIT exactement comme avant — il
 * reste entièrement visible grâce aux paliers de compacité
 * (globals.css), sans jamais rogner ni chevaucher.
 */
export function Hero() {
  const { t, tf } = useT();
  const { HERO } = useContenu();
  /* les deux mockups épinglés (configurables depuis le back-office,
   * repli AFRIBAYIT — le rendu de PREMIÈRE image est toujours le
   * réglage d'origine : la configuration, quand elle existe, arrive
   * pendant l'animation d'apparition des mockups, sans saut). */
  const { bureau: mockupBureau, mobile: mockupMobile } = useMockupsHero();

  /* ESPACEMENT TITRE → DESCRIPTION → BOUTON, CONSTANT SUR TOUTES
   * LES TAILLES D'ÉCRAN (demande de l'éditeur : « sur les différentes
   * tailles d'écran desktop, l'espace qui sépare le titre et la
   * description et l'espace qui sépare la description et le bouton
   * doit être constant, équilibré, toujours équilibré en fonction de
   * la taille d'écran »).
   *
   * L'ajustement JavaScript historique (qui CENTRAIT la description
   * dans l'espace disponible en la déplaçant) est SUPPRIMÉ : c'était
   * lui qui creusait un ÉCART TRÈS LARGE sur certains écrans de
   * bureau — l'écart dépendait de la hauteur du portrait, donc de
   * la taille de l'écran. À la place, une GÉOMÉTRIE PUREMENT CSS :
   * le bloc titre est aligné en BAS de sa rangée de grille
   * (lg:self-end) et le bloc description + boutons en HAUT de la
   * suivante (lg:self-start) — l'écart titre → description vaut
   * EXACTEMENT le gap vertical FLUIDE de la grille (clamp), et
   * l'écart description → boutons la marge fluide du CTA. Tout
   * l'air restant se répartit AUTOUR de l'ensemble (au-dessus du
   * titre, sous la réassurance) : le bloc texte reste centré
   * verticalement sans jamais étirer ses espaces internes. */

  /* précision — CENTRAGE VERTICAL DE
     L'IMAGE SUR MOBILE / TABLETTE : CORRECTIF du .
     L'ajustement MESURÉ historique (transform translateY qui posait
     le centre de l'image sur le centre de l'espace) est SUPPRIMÉ :
     sur les écrans où la pile remplit le viewport (la quasi-totalité
     des mobiles), il poussait l'image et ses mockups épinglés SUR la
     description (chevauchement mesuré de 37 px à 375×667 ET à
     390×844 — c'était le « le hero n'est pas responsive sur mobile »
     signalé par l'éditeur). Or la colonne flex (zones « flex-1
     basis-0 » au-dessus et en-dessous de l'image) répartit DÉJÀ
     l'air restant à parts égales : l'image est centrée PAR
     CONSTRUCTION, sans aucun décalage post-rendu — et quand l'espace
     manque, chaque zone retombe à son contenu sans jamais
     chevaucher. Plus de JS, plus de course avec le chargement des
     polices, zéro CLS : le rendu est stable dès la première frame. */

  /* Description : première phrase en gras, suite normale — plus des
     segments internes en gras (HERO.textBoldSpans, demande de
     l'éditeur, : « code pur » et « délai très court »).
     Découpage par RegExp de capture : les segments correspondants
     ressortent du split et sont rendus en <strong> blanc, le reste
     en texte normal — l'ordre du DOM suit exactement la phrase. */
  const rest =
    HERO.text.startsWith(HERO.textBold) ? HERO.text.slice(HERO.textBold.length).trim() : HERO.text;
  const boldSpans = HERO.textBoldSpans as readonly string[];
  const restParts = boldSpans.length
    ? rest.split(
        new RegExp(
          `(${boldSpans.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
          "g",
        ),
      )
    : [rest];

  return (
    <section
      id="hero"
      aria-label={t("Introduction — Stevens Akpovi, conception de sites web orientés conversion")}
      className="section-deep relative flex min-h-svh flex-col overflow-hidden"
    >
      {/* Préchargement des images du hero (performance) : chaque
          variante n'est préchargée que sur les écrans qui
          l'affichent (attribut media).
          NOTE : le mockup
          navigateur n'a PLUS de preload manuel — l'ancien
          `<link rel="preload" href={PROJECTS[0].desktop}>` (vestige
          du travail LCP) téléchargeait le fichier 1440w (80 Ko) sur
          TOUS les écrans, y compris mobile où le mockup s'affiche à
          130 px : il défaisait l'économie du candidat 640w et forçait
          un double téléchargement (preload 1440w + candidat 640w de
          l'img). React 19 génère automatiquement, pour tout
          <img fetchPriority="high"> avec srcset/sizes, un preload
          RESPONSIVE (imageSrcSet + imageSizes — vérifié dans le HTML
          servi) qui sélectionne le bon candidat par écran : mobile
          → 640w, bureau étroit → 640w, bureaux très denses → 1440w.
          Les deux preloads du portrait (media queries) restent :
          fichiers à source unique, la sélection responsive n'a pas
          d'intérêt. */}
      <link rel="preload" as="image" href={ASSETS.portraitLong} media="(max-width: 1023px)" fetchPriority="high" />
      <link rel="preload" as="image" href={ASSETS.portrait} media="(min-width: 1024px)" fetchPriority="high" />

      {/* Décor : grille discrète + halo neutre */}
      <div className="bg-grid-dark absolute inset-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-[-10%] h-[560px] w-[560px] rounded-full bg-[#e4e4e4] opacity-[0.09] blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-20%] left-[-12%] h-[420px] w-[420px] rounded-full bg-[#e4e4e4] opacity-[0.05] blur-[110px]"
      />

      {/* précision : CENTRAGE VERTICAL DU
          CONTENU DU HERO — l'image ET le bloc texte (étoiles →
          réassurance) dans l'espace [bas du header → fin du hero],
          quelle que soit la taille d'écran. Deux mécanismes :
          - MOBILE/TABLETTE : la colonne interne (flex-1 + zones
            flexibles autour de l'image) reçoit la hauteur exacte de
            l'espace et place l'IMAGE au centre (les deux zones de
            texte se répartissent l'espace restant à parts égales,
            chacune plafonnée par la hauteur de son contenu) ;
          - BUREAU : la grille redevient auto (lg:flex-none) et le
            conteneur (flex-1, justify-center — il était ancré en
            haut depuis le) la centre : colonne image et
            colonne texte partagent le même axe (lg:items-center).
          Sur les écrans où le contenu DÉPASSE (téléphones courts),
          les zones retombent à leur hauteur de contenu et le
          conteneur grandit avec elles — le centrage est alors
          neutre, les paliers de compacité restent responsables de
          l'absence de défilement. */}
      <div className="container-site relative flex flex-1 flex-col justify-center pb-2 pt-[76px] sm:pb-8 lg:pb-8 lg:pt-[124px]">
        {/* précision — COLONNE FLEXIBLE :
            en dessous de 1024 px, la mise en page interne du hero
            devient une colonne FLEX (flex-1 : elle reçoit
            exactement la hauteur de l'espace sous le header,
            flex-basis 0 — son plancher min-content reste la pile
            empilée, donc le hero ne peut que grandir comme avant,
            jamais se rogner) : les deux zones de texte portent
            « flex-1 basis-0 » — elles se répartissent l'espace
            restant À PARTS ÉGALES au-dessus et en-dessous de
            l'image, chacune centrant son contenu dans sa zone et
            plafonnée par la hauteur de ce contenu (min-height
            auto). À partir de 1024 px : lg:grid (grille deux
            colonnes, rangées implicites) + lg:flex-none (hauteur =
            contenu) + lg:items-center — le conteneur
            justify-center prend le relais du centrage ; les
            propriétés flex des zones sont inertes sur un item de
            grille. NB : items-center passe en lg: SEULEMENT —
            l'axe de align-items s'inverse entre flex-colonne
            (horizontal) et grille (vertical). */}
        <div className="flex flex-1 flex-col gap-2.5 sm:gap-5 lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:flex-none lg:items-center lg:gap-x-7 lg:gap-y-[clamp(1.25rem,2vw,2.25rem)] xl:gap-x-9">
          {/* ---------- Bloc texte haut : note 5 étoiles, titre ---------- */}
          {/* lg:relative + lg:z-10 : sur les bureaux étroits (≈ 1024 px),
              la plaque carrée du portrait déborde jusqu'à la colonne de
              texte — le texte reste ainsi TOUJOURS au-dessus d'elle,
              jamais sous son léger voile gris.
              lg:self-end (demande de l'éditeur, espacement constant) :
              le bloc titre est aligné en BAS de sa rangée — l'écart
              titre → description vaut EXACTEMENT le gap fluide de la
              grille, quelle que soit la hauteur de l'écran. */}
          <div className="order-1 flex flex-1 flex-col justify-center lg:col-start-1 lg:row-start-1 lg:relative lg:z-10 lg:block lg:self-end">
            {/* RYTHME VERTICAL RESPONSIVE : les
                espacements du bloc texte (étoiles→titre, titre→description,
                description→CTA) sont des marges FLUIDES en clamp(), sans
                aucun palier par breakpoint — demande de l'éditeur : « il ne
                faut pas qu'on arrive sur une taille d'écran et constate que
                l'espace devient plus large. Il faut que ce soit normal,
                cohérent, responsive et vraiment adaptable » (mobile,
                tablette ET bureau). */}
            {/* CINQ ÉTOILES + LA NOTE — la note suit les AVIS CLIENTS
                publiés (moyenne réelle, mise à jour automatique) ;
                sans avis publié, la preuve sociale reste affichée
                avec des placeholders. aboveFold : voir le commentaire
                d'en-tête (LCP). */}
            <Reveal direction="up" aboveFold>
              <NoteHeroAvis />
            </Reveal>

            {/* titre TOUJOURS en TROIS LIGNES imposées
                (HERO.h1Lines, prop `lines` de RevealText) — « Je crée
                des Sites Web » / « Professionnels qui » / « Génèrent
                des Ventes. » — quelle que soit la taille d'écran ;
                l'espace étoiles→titre devient fluide (clamp). */}
            <RevealText
              as="h1"
              text={HERO.h1}
              lines={HERO.h1Lines as readonly string[] as unknown as string[]}
              boldText={HERO.h1Bold}
              delay={0.08}
              aboveFold
              className="text-hero-title-viewport mt-[clamp(0.375rem,1.2vw,1.05rem)] text-white"
            />
          </div>

          {/* ---------- Bloc visuel : plaque + image + mockups épinglés ---------- */}
          {/* Bureau : colonne droite sur les deux rangées de la grille,
              hauteur du portrait plafonnée en svh pour que le hero
              tienne dans l'écran.
              précision — CENTRAGE VERTICAL :
              la marge haute de bureau du (clamp en svh,
              « respiration au-dessus de l'image ») est SUPPRIMÉE au
              profit du centrage exact — lg:items-center sur la grille
              centre l'image dans SA colonne, justify-center sur le
              conteneur centre l'ensemble sous le header : conserver
              une marge haute décalerait l'image d'autant sous son
              axe central. Sur MOBILE/TABLETTE, le rythme autour de
              l'image passe sur le bloc visuel lui-même — mt-5/mb-5
              (sm:mt-6/mb-6), strictement symétrique : la colonne
              flex répartit l'air restant à parts égales au-dessus et
              en-dessous de l'image, qui reste centrée dans l'espace.
              shrink-0 : l'image ne peut jamais être comprimée. */}
          <div
            className="hero-visual order-2 relative mx-auto mt-5 mb-5 w-full max-w-md shrink-0 sm:mt-6 sm:mb-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:mb-0 lg:max-w-none"
          >
            {/* Enveloppe « w-fit » : exactement la largeur de l'image —
                les pourcentages des mockups épinglés (largeur,
                décalages) se réfèrent donc à l'image elle-même. */}
            <div className="relative mx-auto flex w-fit justify-center">
              {/* PLAQUE GRISE derrière l'image — animation 0-1 s :
                  elle surgit sur place depuis un petit point, en
                  grossissant subitement (rebond croissant).
                  BUREAU : FORMAT CARRÉ — l'enveloppe
                  externe occupe exactement la surface de l'image et
                  centre son contenu (flex) ; la plaque animée a pour
                  côté la hauteur de l'image + 24 px (aspect-square),
                  elle déborde donc à gauche et à droite du portrait
                  vertical sans jamais être découpée. Le centrage se
                  fait en flex — AUCUN translate sur l'élément animé,
                  dont l'animation (transform: scale) resterait
                  sinon en conflit avec lui. TABLETTE/MOBILE :
                  débord uniforme de 12 px autour de la photo
                  horizontale, comme à l'origine. */}
              <div
                aria-hidden="true"
                className="absolute -inset-3 lg:inset-0 lg:flex lg:items-center lg:justify-center"
              >
                <div className="hero-anim-plate h-full w-full lg:aspect-square lg:h-[calc(100%+1.5rem)] lg:w-auto lg:shrink-0">
                  <div className="h-full w-full rotate-[2.5deg] rounded-[2rem] bg-[#e4e4e4]/90 opacity-[0.16] sm:rotate-[3deg]" />
                </div>
              </div>

              {/* IMAGE — animation 1-2 s : elle arrive depuis la
                  droite et se pose sur la plaque. Deux figures, une
                  seule visible : le PORTRAIT VERTICAL de l'éditeur
                  (stevens-akpovi-portrait.webp) sur bureau, la PHOTO
                  HORIZONTALE (stevens-akpovi-portrait-long.webp) sur
                  mobile/tablette .
                  Les deux sont enveloppées dans .mono-media : noir
                  et blanc par défaut sur TOUS les ÉCRANS,
                  couleur au survol (bureau) ou à
                  l'appui simple (mobile/tablette — .couleur-active,
                  composant InteractionCouleurs). l'effet ZOOM des deux mockups
                  épinglés au survol est SUPPRIMÉ (demande de
                  l'éditeur — prop `zoom` retirée des deux mockups).
                  Celle qui est
                  masquée en display:none
                  avec loading="lazy" n'est jamais téléchargée. */}
              <div className="hero-anim-img">
                {/* Portrait vertical — BUREAU EXCLUSIVEMENT. Classe
                    « hero-portrait » : cible des adaptations CSS aux
                    téléphones courts (règles sans objet sur ces
                    écrans, la figure y est masquée). */}
                <figure className="hero-portrait relative hidden overflow-hidden rounded-[1.75rem] border border-[#e4e4e4]/15 bg-[#232323] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)] lg:block">
                  <span className="mono-media block">
                    <img
                      src={ASSETS.portrait}
                      alt={HERO.portraitAlt}
                      width={1024}
                      height={1536}
                      loading="lazy"
                      fetchPriority="high"
                      decoding="async"
                      className="block h-[min(72svh,640px)] w-auto object-cover object-top"
                    />
                  </span>
                </figure>

                {/* Photo horizontale — MOBILE ET TABLETTE : plaque
                    rectangulaire horizontale. Pleine largeur,
                    hauteur naturelle (1672×941) : le hero reste
                    entièrement visible sans défilement. */}
                <figure className="relative overflow-hidden rounded-[1.25rem] border border-[#e4e4e4]/15 bg-[#232323] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)] lg:hidden">
                  <span className="mono-media block">
                    <img
                      src={ASSETS.portraitLong}
                      alt={HERO.portraitLongAlt}
                      width={1672}
                      height={941}
                      /* PAS DE SRCSET SUR CETTE IMAGE — décision mesurée
                         du : ajouter des candidats responsives
                         (836w/1170w/1672w + sizes) ici provoquait un
                         CLS 0,136 (seuil Google 0,1) dans 1 à 2 runs
                         Lighthouse sur 3 — Chrome ne réserve pas la
                         boîte d'une image loading=lazy avec sizes tant
                         que le candidat choisi n'est pas connu, et la
                         grille du hero (items-center) déplace alors
                         tout son contenu (~208 px, la hauteur de
                         l'image). Un style aspectRatio inline N'A PAS
                         suffi à l'immuniser. Sans srcset : CLS 0 — 6/6 runs
                         Lighthouse + sonde dédiée 12/12 à 0,000.
                         L'économie de bande passante mobile est
                         captée sur les MOCKUPS du hero (candidats
                         640w/290w dans Media.tsx), mesurés sans
                         aucun décalage : leur boîte est épinglée par
                         un style aspectRatio ET ils n'ont pas
                         height:auto (w-full object-cover). */
                      loading="lazy"
                      fetchPriority="high"
                      decoding="async"
                      className="block h-auto w-full object-cover"
                    />
                  </span>
                </figure>
              </div>

              {/* Mention épinglée « Stevens Akpovi » : bas-droit de
                  l'image, une seule ligne, taille réduite — le nom
                  reste protégé. Apparition en fondu à 2 s (dès que
                  l'image est posée, en même temps que le premier
                  mockup). */}
              <span className="hero-anim-name absolute bottom-3 right-3 z-10">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#070707]/75 px-2.5 py-1 text-[10px] font-medium leading-none text-white backdrop-blur-sm">
                  {/* Point indicateur vert brillant (demande de l'éditeur,
                       : passer du gris neutre à un vert vif
                      attirant l'œil) + léger halo lumineux. */}
                  <span
                    className="h-1 w-1 shrink-0 rounded-full bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.95)]"
                    aria-hidden="true"
                  />
                  <span>{t("Stevens Akpovi")}</span>
                </span>
              </span>

              {/* Mockup navigateur épinglé — LE PROJET CHOISI DEPUIS
                  L'ESPACE PORTFOLIO du back-office (demande de
                  l'éditeur : « je peux définir le mockup du site qui
                  sera affiché au niveau des mockups épinglés du hero »
                  — ordinateur, smartphone ou les deux). Sans
                  réglage, le projet d'origine reste AFRIBAYIT — les
                  DEUX appareils présentent TOUJOURS le même projet
                  tant que le même réglage est appliqué aux deux.
                  Animation 2-3 s : jeté sur l'image (arrive en gros,
                  de face, et atterrit en rebond pour l'épingler),
                  puis balancement continu gauche-droite autour de
                  son point d'appui haut. Couleurs originales
                  PERMANENTES (prop `color`). RÉDUIT sur mobile : 36 %
                  de la largeur de l'image sur mobile, 40 % sur
                  tablette, 52 % sur bureau (portrait vertical). */}
              <div className="hero-anim-browser absolute -bottom-2 -left-[4%] z-10 w-[36%] sm:-bottom-4 sm:-left-[10%] sm:w-[40%] lg:-bottom-5 lg:-left-[13%] lg:w-[52%]">
                <div className="mockup-sway">
                  {/* ATTRIBUTS 640×400 (ratio 1.6 IDENTIQUE à 1440×900 —
                      correctif du ) : cet img est
                      eager+sync+fetchPriority=high ; quand la sélection
                      du candidat srcset gagne la course contre la mise
                      en page (comportement non déterministe observé 6/6
                      puis 0/6 selon l'environnement Chrome), le
                      navigateur retombe sur la largeur INTRINSÈQUE de
                      l'attribut width. Avec 1440, il choisissait le
                      candidat 1440w (80 Ko) pour 130 px affichés sur
                      iPhone ; avec 640, le pire cas devient le candidat
                      léger 640w (30 Ko) — et le cas normal (sélection
                      après layout, via sizes) reste exact. La réserve
                      de place ne change pas : elle vient du ratio
                      (aspect-ratio 640/400 = 1440/900), pas des
                      valeurs absolues. Aucun changement visuel. */}
                  <BrowserMockup
                    src={mockupBureau.src}
                    src2x={mockupBureau.src2x}
                    srcSmall={mockupBureau.srcSmall}
                    srcSmallWidth={mockupBureau.srcSmallWidth}
                    alt={tf("Aperçu du site {name}", { name: mockupBureau.nom })}
                    url={mockupBureau.url}
                    width={mockupBureau.width}
                    height={mockupBureau.height}
                    color
                    priority
                    sizes="(max-width: 640px) 130px, (max-width: 1023px) 290px, 230px"
                  />
                </div>
              </div>

              {/* Mockup smartphone épinglé — LE PROJET CHOISI DEPUIS
                  L'ESPACE PORTFOLIO (coin haut-droit), version MOBILE.
                  Sans réglage : AFRIBAYIT, comme le navigateur épinglé.
                  Animation 3-4 s : jeté sur l'image à son tour, puis
                  balancement continu décalé. Couleurs originales
                  PERMANENTES (prop `color`).
                  Taille modeste pour ne pas recouvrir l'image : 19 %
                  sur mobile, 20 % sur tablette (l'image horizontale
                  étant courte), 24 % sur bureau (portrait
                  vertical). */}
              <div className="hero-anim-phone absolute -top-2 -right-[4%] z-10 w-[19%] sm:-top-4 sm:-right-[8%] sm:w-[20%] lg:-top-5 lg:-right-[10%] lg:w-[24%]">
                <div className="mockup-sway mockup-sway--phone">
                  {/* ATTRIBUTS 290×628 (correctif du , même mécanisme que le mockup navigateur ci-dessus) :
                      290×628 conserve le ratio du cadre 390×844 à 0,07 %
                      près (imperceptible) et aligne la largeur
                      intrinsèque sur le candidat léger 290w : le pire
                      cas de la course sélection-vs-layout devient le
                      candidat 290w (~20 Ko) au lieu de 390w (52 Ko). */}
                  <PhoneMockup
                    src={mockupMobile.src}
                    src2x={mockupMobile.src2x}
                    srcSmall={mockupMobile.srcSmall}
                    srcSmallWidth={mockupMobile.srcSmallWidth}
                    alt={tf("Aperçu mobile du site {name}", { name: mockupMobile.nom })}
                    width={mockupMobile.width}
                    height={mockupMobile.height}
                    color
                    priority
                    sizes="(max-width: 640px) 68px, (max-width: 1023px) 145px, 104px"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ---------- Bloc texte bas : description, CTA, réassurance ---------- */}
          {/* Mobile : succède à l'image avec la marge fluide du bloc
              visuel (clamp en svh : la même proportion d'espace sur
              tous les écrans) ; bureau : colonne gauche, rangée 2.
              lg:self-start (espacement CONSTANT, demande de
              l'éditeur) : le bloc description + boutons est aligné
              en HAUT de sa rangée — l'écart titre → description reste
              le gap fluide de la grille et l'écart description →
              boutons la marge fluide du CTA, sur TOUTES les tailles
              d'écran de bureau ; l'air restant se répartit au-dessus
              du titre et sous la réassurance. */}
          <div className="order-3 flex flex-1 flex-col justify-center lg:col-start-1 lg:row-start-2 lg:relative lg:z-10 lg:block lg:self-start">
            {/* aboveFold="rise" — translation sans fondu : ce
                paragraphe est l'ÉLÉMENT LCP du site, il doit être
                PEINT dès la première frame (voir Reveal.tsx et
                globals.css) ; les autres révélations du
                hero gardent le fondu. */}
            <Reveal direction="up" delay={0.18} aboveFold="rise">
              <p className="hero-desc text-body max-w-xl text-[#c8c8c8]">
                <strong className="font-semibold text-white">{HERO.textBold}</strong>{" "}
                {restParts.map((part, i) =>
                  boldSpans.includes(part) ? (
                    <strong key={i} className="font-semibold text-white">
                      {part}
                    </strong>
                  ) : (
                    <React.Fragment key={i}>{part}</React.Fragment>
                  ),
                )}
                {/* Mention « à qui je vends » — italique, DANS le fil
                    de la description (demande de l'éditeur,
                     —) : à la suite de
                    « …délai très court. », sans saut de ligne — la
                    description se lit d'une traite : « … conçu avec du
                    code pur dans un délai très court. — PMEs /
                    PROFESSIONNELS ». Elle remplace les badges du ; elle reste DANS le même paragraphe
                    pour que l'équilibrage vertical bureau
                    (descriptionEquilibree, qui mesure ce paragraphe)
                    reste exact. Inline (et non bloc) : la hauteur
                    du paragraphe ne peut qu’être ≤ celle du
                    (mention sur sa propre ligne), déjà vérifiée
                    sans rognage sur les 6 viewports. */}
                {" "}
                <em className="italic">{HERO.targetItalic}</em>
              </p>
            </Reveal>

            {/* CTA — les deux boutons partagent TOUJOURS la même
                ligne, quelle que soit la taille de l'écran (demande
                de l'éditeur, : « Je préfère que les deux
                CTA du hero restent sur une seule ligne peu importe
                la taille d'écran ») : rangée en flex-nowrap, classes
                compactes propres au hero (padding 8 px, police fluide
                clamp(10px, 3vw, 12px) — 10 px à 280-330 px, 12 px à
                partir de 400 px) et, sous 640 px, libellés seuls (la
                flèche du premier et l'icône œil du second sont
                masquées). Réservation d'appel (blanc, fenêtre
                Calendly) + découverte des réalisations (noir). */}
            <Reveal direction="up" delay={0.24} aboveFold>
              <div
                className="hero-cta mt-[clamp(0.625rem,2vw,1.4rem)] flex flex-nowrap items-center gap-2 sm:gap-3"
              >
                <CTAButton
                  action={{ kind: "calendly" }}
                  variant="secondary"
                  size="lg"
                  hideArrowBelowSm
                  arrow="up-right"
                  ariaLabel={t("Réserver Un Appel — 30 minutes, gratuit et sans engagement")}
                  className="px-2 text-[length:clamp(10px,3vw,12px)] sm:px-7 sm:text-[15px]"
                >
                  {HERO.ctaPrimary}
                </CTAButton>
                <CTAButton
                  action={{ kind: "page", page: "realisations" }}
                  variant="ghostLight"
                  icon={
                    /* Icône « œil » masquée sous 640 px : sous cette
                       largeur, les deux CTA du hero n'affichent que
                       leur libellé pour tenir sur UNE seule ligne à
                       toutes les tailles ; icône + pleine taille dès 640 px. */
                    <span className="hidden sm:inline-flex">{CTAIcons.works}</span>
                  }
                  hideArrow
                  className="px-2 text-[length:clamp(10px,3vw,12px)] sm:px-4 sm:py-3 sm:text-sm"
                >
                  {HERO.ctaTertiary}
                </CTAButton>
              </div>
            </Reveal>

            <Reveal direction="up" delay={0.3} aboveFold>
              <ReassuranceBar mention={HERO.reassurance} className="mt-[clamp(0.5rem,1.6vw,1.25rem)]" />
            </Reveal>
          </div>
        </div>
      </div>

      {/* Fondu progressif vers la section suivante : le fond du hero
          (#070707) se fond dans celui de la section suivante (#1c1c1c),
          sur ~36-44 px seulement, sans limite nette. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-9 bg-gradient-to-b from-transparent to-[#1c1c1c] sm:h-11"
      />
    </section>
  );
}

/* ------------------------------------------------------------------
 * LA PREUVE SOCIALE DU HERO — le bloc AU-DESSUS DU TITRE
 * (composant de référence de l'éditeur) : les PHOTOS DE PROFIL des
 * derniers clients publiés EMPIILÉES, les CINQ ÉTOILES JAUNES
 * remplies au prorata de la MOYENNE RÉELLE, la note et « — N
 * clients ». Mise à jour AUTOMATIQUE dès qu'un avis est publié
 * depuis le back-office (demande de l'éditeur : « j'ai cinq ou bien
 * quatre étoiles… en fonction de la réalité »).
 *
 * LES AVIS PAR DÉFAUT (demande de l'éditeur : « lorsqu'il n'y a
 * pas d'avis, ça ne met aucun nombre d'avis, ça dit "devenez mon
 * premier client" — c'est pas logique. Il faut mettre 4,9 étoiles
 * avec des images de profil par défaut ») : le résumé servi par
 * l'API COMPLÈTE toujours l'affichage — six témoignages d'exemple
 * (avatars par défaut, moyenne 4,9) tant que les avis publiés sont
 * moins de six ; chaque avis approuvé en remplace un, la note et
 * « — N clients » suivent l'ensemble affiché.
 *
 * TAILLE FRANCHEMENT RÉDUITE (demande de l'éditeur : « je t'ai dit
 * de réduire ça la taille, mais tu n'as pas réduit. Réduis la
 * taille de moitié ou de un quart, c'est trop gros ») : pastilles
 * 28→20 px, icônes 14→10 px, étoiles 16→12 px, textes 12/13→10/11 px
 * et « — N clients » 11/12→9/10 px — et les ESPACES DE PART ET
 * D'AUTRE DU TRAIT VERTICAL DE SÉPARATION réduits DE MOITIÉ
 * (12→6 px à gauche comme à droite).
 * ------------------------------------------------------------------ */
function NoteHeroAvis() {
  const { tf } = useT();
  const { resume: resumeAvis } = useResumeAvis();
  const resume = resumeAvis ?? { ok: true as const, moyenne: null, total: 0, avis: [] };
  const moyenne = resume.moyenne;

  /* PENDANT LE CHARGEMENT du résumé (un instant, le temps de la
   * requête) : le SQUELETTE du bloc — cinq cercles gris à l'icône
   * de profil, cinq étoiles vides — aux dimensions du bloc final
   * (zéro saut de mise en page). Les données arrivées, le bloc
   * affiche les avis publiés — complétés, tant qu'ils sont moins de
   * six, par les témoignages D'EXEMPLE servis par l'API (voir
   * lib/avis/defauts.ts : avatars par défaut, moyenne 4,9). */
  if (moyenne === null) {
    return (
      <div className="flex items-center divide-x divide-[#e4e4e4]/20" aria-hidden="true">
        <span className="flex -space-x-1.5 pr-1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="relative inline-flex" style={{ zIndex: 5 - i }}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-[#070707] bg-[#e4e4e4]/15">
                <UserRound className="h-2.5 w-2.5 text-[#c8c8c8]/70" aria-hidden="true" />
              </span>
            </span>
          ))}
        </span>
        <span className="pl-1.5">
          <span className="flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} className="h-3 w-3 text-[#525252]" strokeWidth={1.5} />
            ))}
          </span>
        </span>
      </div>
    );
  }

  /* LES AVIS AFFICHÉS — les publiés d'abord, complétés par les
   * témoignages d'exemple tant qu'ils sont moins de six (la moyenne
   * et le compteur portent sur l'ensemble) : les photos de profil
   * des DERNIERS clients (jusqu'à 5, de la plus récente à la plus
   * ancienne — les suivantes seules se chevauchent en piles), puis
   * les CINQ ÉTOILES JAUNES (#FACC15) remplies au prorata, la note
   * et « — N clients » — séparées par de fins traits verticaux
   * (divide-x), comme le composant de référence. TAILLE
   * FRANCHEMENT RÉDUITE (demande de l'éditeur) : 6 px seulement de
   * chaque côté du trait (espaces réduits de moitié). */
  const noteAffichee = moyenne.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const derniers = resume.avis.slice(0, 5);
  return (
    <div
      className="flex flex-wrap items-center divide-x divide-[#e4e4e4]/20 text-[10px] font-medium leading-[1.5] tracking-[0.02em] text-[#c8c8c8] sm:text-[11px]"
      aria-label={tf("Note moyenne de {note} sur 5, {total} avis clients", { note: noteAffichee, total: resume.total })}
    >
      {/* LES AVATARS EMPILÉS — les photos de profil des derniers
          clients publiés ; un avis sans photo retombe sur ses
          INITIALES (jamais d'image cassée). */}
      <span className="flex -space-x-1.5 pr-1.5">
        {derniers.map((avis, i) => {
          const initiales = avis.nom
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((m) => m.charAt(0).toUpperCase())
            .join("");
          return (
            <span
              key={avis.id}
              className="relative inline-flex"
              style={{ zIndex: derniers.length - i }}
              title={avis.nom}
            >
              {avis.photo ? (
                <img
                  src={avis.photo}
                  alt={`Photo de profil de ${avis.nom}`}
                  width={20}
                  height={20}
                  loading="lazy"
                  className="h-5 w-5 rounded-full border-[1.5px] border-[#070707] object-cover transition-transform hover:-translate-y-0.5"
                  onError={(e) => {
                    /* l'image ne charge pas : la pastille initiales
                     * la remplace (jamais d'image cassée). */
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-[#070707] bg-[#e4e4e4]/15 text-[8px] font-semibold text-[#e4e4e4] transition-transform hover:-translate-y-0.5"
                >
                  {initiales || "—"}
                </span>
              )}
            </span>
          );
        })}
      </span>
      {/* LES CINQ ÉTOILES JAUNES + LA NOTE, puis « — N clients ». */}
      <span className="pl-1.5">
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span className="flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => {
              /* la part remplie de cette étoile (0 → 1) — la
               * fraction remplit la dernière en largeur. */
              const part = Math.max(0, Math.min(1, moyenne - (i - 1)));
              if (part >= 1) return <Star key={i} fill="#FACC15" strokeWidth={0} className="h-3 w-3" />;
              if (part <= 0) return <Star key={i} className="h-3 w-3 text-[#525252]" strokeWidth={1.5} />;
              return (
                <span key={i} className="relative inline-flex h-3 w-3 items-center justify-center">
                  <Star className="absolute h-3 w-3 text-[#525252]" strokeWidth={1.5} />
                  <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.round(part * 100)}%` }}>
                    <Star fill="#FACC15" strokeWidth={0} className="h-3 w-3" />
                  </span>
                </span>
              );
            })}
          </span>
          <span className="font-semibold text-white">{noteAffichee}</span>
        </span>
        <span className="mt-0.5 block text-[9px] font-normal text-[#c8c8c8]/80 sm:text-[10px]">
          {tf(
            resume.total > 1 ? "— {total} clients" : "— {total} client",
            { total: resume.total },
          )}
        </span>
      </span>
    </div>
  );
}
