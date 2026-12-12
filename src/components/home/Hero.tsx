"use client";

import React from "react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { CTAButton, CTAIcons, ReassuranceBar } from "@/components/marketing/Marketing";
/* La preuve sociale du hero (bloc d'avis au-dessus du titre) — le
 * composant PARTAGÉ avec la section témoignages : il vit
 * EXCLUSIVEMENT DANS SA COULEUR ORIGINALE (photos de profil et
 * étoiles jaunes — demande de l'éditeur, volet 57 : fini le noir et
 * blanc du volet 54) et suit les AVIS CLIENTS publiés (moyenne
 * réelle) — sans avis publié, il garde le MÊME design avec des
 * PLACEHOLDERS (cercles gris à l'icône de profil, étoiles vides). */
import { PreuveSocialeAvis } from "@/components/marketing/PreuveSociale";
import { BrowserMockup, PhoneMockup } from "@/components/media/Media";
import { useRouter } from "@/components/router-context";
/* i18n : HERO traduit via useContenu. */
import { useContenu, useT } from "@/i18n";
import { ASSETS } from "@/lib/site";
/* Les DEUX MOCKUPS ÉPINGLÉS sont CONFIGURABLES depuis l'espace
 * Portfolio du back-office (demande de l'éditeur) : le réglage
 * arrive par la même requête que les projets publiés, avec repli
 * permanent sur le projet d'origine (AFRIBAYIT) — jamais de mockup
 * vide. */
import { useMockupsHero, useImagesHero } from "@/hooks/use-projets-admin";

/**
 * SECTION 01 — HERO
 * VOLET 71 — UN HERO ENTIÈREMENT RESPONSIVE, PLUS AUCUN VERROU DE
 * HAUTEUR (demande de l'éditeur : « Ça me crée des problèmes
 * actuellement […] le hero n'est plus du tout responsive. Les
 * trucs sont bizarres, bizarres. Donc il faut corriger cela pour
 * que on n'ait plus cette histoire de le hero doit s'adapter à
 * toutes les tailles d'écran pour être entièrement visible. Il
 * faut juste que le hero soit responsive, entièrement responsive
 * […] pour qu'on revienne à notre présentation normale pour que
 * le hero soit normal surtout sur toutes les tailles d'écran »).
 * SUR MOBILE/TABLETTE UNIQUEMENT (< 1024 px) : le hero n'occupe
 * PLUS la hauteur du viewport (min-h-svh supprimé) : c'est une
 * SECTION NORMALE — le contenu coule à sa hauteur naturelle, les
 * écrans petits voient simplement la fin du hero en défilant,
 * comme n'importe quelle section du site. Le système « entièrement
 * visible sans défilement » y est démonté de bout en bout : plus
 * de zones flex-1 qui se partagent l'espace (elles COLLaient le
 * titre à la description et au CTA dès que le contenu dépassait
 * l'écran), plus de paliers max-height dans globals.css (ils
 * RÉTRÉCISSAIENT la photo à 78/70/60 % de sa largeur et les
 * mockups avec elle).
 *
 * VOLET 72 — L'ÉTAT D'ORIGINE DU BUREAU RESTAURÉ (réaction de
 * l'éditeur au volet 71 : « Je t'ai dit que c'est uniquement sur
 * les appareils mobiles qu'on doit faire la correction. Mais
 * pourquoi tu es allé faire la correction sur les appareils
 * desktop ? Concernant les appareils desktop, restaure-moi
 * l'état du hero ») : le volet 71 avait démonté le verrou de
 * hauteur sur TOUS les écrans, y compris les bureaux où il
 * n'y avait RIEN à corriger — le hero bureau défilait et le
 * portrait vertical y perdait sa taille d'écran. TOUT ce que le
 * volet 71 a retiré sur bureau revient, à l'IDENTIQUE de l'état
 * d'avant le volet 71 : le verrou lg:min-h-svh, la colonne
 * flexible centrée (lg:flex-1 + lg:justify-center), la grille à
 * sa hauteur de contenu (lg:flex-none) et le portrait vertical à
 * la taille de l'écran (h-[min(72svh,640px)]). Toutes les classes
 * de restauration sont préfixées lg: (≥ 1024 px) : la correction
 * MOBILE du volet 71 reste INTÉGRALE en dessous de 1024 px.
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
 * réassurance — une pile simple, dans l'ordre, avec des marges
 * fluides constantes.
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
  /* le routeur — les PHOTOS DE PROFIL du bloc d'avis mènent à la
   * section témoignages (volet 59). */
  const router = useRouter();
  /* LES IMAGES DU HERO CONFIGURABLES (volet 59) : le portrait de
   * l'éditeur existe en deux versions, configurées depuis le bouton
   * « Visuel du hero » de l'espace Portfolio du back-office ; chaque
   * version configurée (data URL) REMPLACE l'image d'origine, un
   * champ null la garde. Mise à jour AUTOMATIQUE en temps réel
   * (sondage — comme les mockups épinglés).
   *
   * VOLET 66 — CHAQUE FORMAT REVIENT À SA PLACE, COMME À L'ORIGINE
   * (demande de l'éditeur : « Mais pourquoi sur mobile, tu as mis
   * la version verticale desktop de l'image dans le héro au lieu de
   * la version horizontale desktop ? Corrigé vite pour que chaque
   * format de l'image du héro soit comme c'était ») : le volet 64
   * avait échangé les DEUX images du hero — le portrait VERTICAL
   * sur les téléphones et la photo HORIZONTALE sur le bureau. C'est
   * l'inverse de toujours : la BANDE du hero mobile montre depuis
   * l'origine la PHOTO HORIZONTALE (stevens-akpovi-portrait-long.webp
   * — « la version horizontale desktop » dans les mots de l'éditeur)
   * et la COLONNE du hero bureau le PORTRAIT VERTICAL
   * (stevens-akpovi-portrait.webp).
   * La modale du back-office garde le NOMMAGE de l'éditeur (volet
   * 59 : « la version mobile, c'est l'image en format vertical ; la
   * version desktop, c'est l'image en format horizontal ») : son
   * emplacement « Version mobile » porte l'image VERTICALE, son
   * emplacement « Version ordinateur » l'image HORIZONTALE — et
   * chaque version alimente l'emplacement du hero qui montre SON
   * format : la version mobile (verticale) la colonne bureau, la
   * version ordinateur (horizontale) la bande mobile. */
  const imagesHero = useImagesHero();
  const srcPortraitBureau = imagesHero?.mobile || ASSETS.portrait;
  const srcPortraitMobile = imagesHero?.desktop || ASSETS.portraitLong;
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
   * GÉOMÉTRIE PUREMENT CSS (volet 71) : le bloc titre est aligné
   * en BAS de sa rangée de grille (lg:self-end) et le bloc
   * description + boutons en HAUT de la suivante (lg:self-start) —
   * l'écart titre → description vaut EXACTEMENT le gap vertical
   * FLUIDE de la grille (clamp), et l'écart description → boutons
   * la marge fluide du CTA. Sur MOBILE, la pile coule avec les
   * MÊMES marges fluides (marges hautes des blocs image et
   * description) : plus aucune zone flexible ne peut les écraser —
   * les textes ne se collent plus, quelle que soit la hauteur de
   * l'écran (c'était le « le titre du hero est collé à la
   * description, au CTA » signalé par l'éditeur). */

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
      className="section-deep relative overflow-hidden lg:flex lg:min-h-svh lg:flex-col"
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
      <link rel="preload" as="image" href={srcPortraitMobile} media="(max-width: 1023px)" fetchPriority="high" />
      <link rel="preload" as="image" href={srcPortraitBureau} media="(min-width: 1024px)" fetchPriority="high" />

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

      {/* VOLET 72 — DEUX COMPORTEMENTS, UN SEUL CONTENEUR :
          MOBILE/TABLETTE (< 1024 px, volet 71 INCHANGÉ) : une
          section NORMALE — padding-top qui dégage l'entête fixe
          (76 px), padding-bottom (pb-14/sm:pb-16) qui respire avant
          la section suivante, plus AUCUNE mécanique de remplissage :
          le contenu part sous l'entête et la section mesure
          exactement son contenu, quitte à dépasser l'écran.
          BUREAU (≥ 1024 px, ÉTAT D'ORIGINE RESTAURÉ) : le verrou du
          hero revient — la section (lg:flex lg:min-h-svh
          lg:flex-col) reprend la hauteur exacte de l'écran, et ce
          conteneur redevient la colonne flexible centrée d'origine
          (lg:flex-1 lg:justify-center, lg:pb-8 comme avant le volet
          71) : le contenu se place au centre de l'espace [entête →
          bas de l'écran], entièrement visible sans défilement.
          Toutes les classes de restauration sont préfixées lg: —
          la correction mobile du volet 71 reste INTÉGRALE en
          dessous de 1024 px. */}
      <div className="container-site relative pb-14 pt-[76px] sm:pb-16 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pb-8 lg:pt-[124px]">
        {/* VOLET 71 (MOBILE, INCHANGÉ) / VOLET 72 (BUREAU RESTAURÉ) :
            en dessous de 1024 px, les blocs (titre, image,
            description) s'empilent dans l'ordre avec leurs MARGES
            FLUIDES propres (mt-7/sm:mt-8) — les textes ne peuvent
            plus se coller, l'espace ne dépend plus de la hauteur de
            l'écran. À partir de 1024 px : lg:grid (grille deux
            colonnes, rangées implicites) + lg:items-center — la
            colonne image et la colonne texte partagent le même axe
            vertical central, et lg:flex-none (volet 72) rend à la
            grille sa hauteur de CONTENU d'origine : c'est le
            conteneur lg:flex-1/lg:justify-center qui centre
            l'ensemble dans l'écran, comme avant le volet 71.
            NB : items-center passe en lg: SEULEMENT — l'axe de
            align-items s'inverse entre flex-colonne (horizontal)
            et grille (vertical). */}
        <div className="flex flex-col lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:flex-none lg:items-center lg:gap-x-7 lg:gap-y-[clamp(1.25rem,2vw,2.25rem)] xl:gap-x-9">
          {/* ---------- Bloc texte haut : note 5 étoiles, titre ---------- */}
          {/* lg:relative + lg:z-10 : sur les bureaux étroits (≈ 1024 px),
              la plaque carrée du portrait déborde jusqu'à la colonne de
              texte — le texte reste ainsi TOUJOURS au-dessus d'elle,
              jamais sous son léger voile gris.
              lg:self-end (demande de l'éditeur, espacement constant) :
              le bloc titre est aligné en BAS de sa rangée — l'écart
              titre → description vaut EXACTEMENT le gap fluide de la
              grille, quelle que soit la hauteur de l'écran. */}
          <div className="order-1 lg:col-start-1 lg:row-start-1 lg:relative lg:z-10 lg:self-end">
            {/* RYTHME VERTICAL RESPONSIVE : les
                espacements du bloc texte (étoiles→titre, titre→description,
                description→CTA) sont des marges FLUIDES en clamp(), sans
                aucun palier par breakpoint — demande de l'éditeur : « il ne
                faut pas qu'on arrive sur une taille d'écran et constate que
                l'espace devient plus large. Il faut que ce soit normal,
                cohérent, responsive et vraiment adaptable » (mobile,
                tablette ET bureau). */}
            {/* LA PREUVE SOCIALE — la note suit les AVIS CLIENTS
                publiés (moyenne réelle, mise à jour automatique) ;
                sans avis publié, elle reste affichée avec des
                placeholders. LE BLOC VIT EXCLUSIVEMENT DANS SA
                COULEUR ORIGINALE (photos et étoiles jaunes —
                demande de l'éditeur, volet 57 : plus AUCUN niveau de
                gris, plus de révélation au survol). aboveFold : voir
                le commentaire d'en-tête (LCP).
                VOLET 59 — LE GROUPE DE PHOTOS DE PROFIL EST
                CLIQUABLE (demande de l'éditeur : « lorsqu'on clique
                dessus, ça doit scroller la page jusqu'au niveau de
                la section des témoignages ») : le routeur mène à
                l'ancre #temoignages — SEULES les photos, jamais le
                bloc des étoiles. */}
            <Reveal direction="up" aboveFold>
              <PreuveSocialeAvis onClicPhotos={() => router.navigate("accueil", "temoignages")} />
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
              className="text-hero-title-viewport mt-[clamp(1.125rem,2.8vw,1.875rem)] text-white"
            />
          </div>

          {/* ---------- Bloc visuel : plaque + image + mockups épinglés ---------- */}
          {/* Bureau : colonne droite sur les deux rangées de la grille.
              VOLET 66 — CHAQUE FORMAT À SA PLACE, COMME À L'ORIGINE
              (demande de l'éditeur) : la colonne bureau porte le
              PORTRAIT VERTICAL ; la bande mobile/tablette porte la
              PHOTO HORIZONTALE pleine largeur, hauteur naturelle.
              VOLET 71 — MARGE HAUTE FLUIDE UNIQUE (mt-7/sm:mt-8,
              annulée en lg où le gap de la grille prend le relais) :
              l'espace titre → image est le même sur toute la famille
              mobile/tablette, indépendant de la hauteur de l'écran.
              lg:items-center sur la grille centre l'image dans SA
              colonne. shrink-0 : l'image ne peut jamais être
              comprimée. */}
          <div
            className="hero-visual order-2 relative mx-auto mt-7 w-full max-w-md shrink-0 sm:mt-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:max-w-none"
          >
            {/* Enveloppe « w-fit » : exactement la largeur de l'image —
                les pourcentages des mockups épinglés (largeur,
                décalages) se réfèrent donc à l'image elle-même. */}
            <div className="relative mx-auto flex w-fit justify-center">
              {/* PLAQUE GRISE derrière l'image — animation 0-1 s :
                  elle surgit sur place depuis un petit point, en
                  grossissant subitement (rebond croissant).
                  VOLET 66 — la plaque revient COMME À L'ORIGINE :
                  BUREAU : FORMAT CARRÉ — l'enveloppe externe occupe
                  exactement la surface de l'image et centre son
                  contenu (flex) ; la plaque animée a pour côté la
                  hauteur de l'image + 24 px (aspect-square), elle
                  déborde donc à gauche et à droite du portrait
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
                  seule visible — VOLET 66, CHAQUE FORMAT COMME
                  C'ÉTAIT (demande de l'éditeur : « sur mobile […] la
                  version horizontale desktop ») : la PHOTO
                  HORIZONTALE (stevens-akpovi-portrait-long.webp —
                  « la version desktop » dans le nommage de
                  l'éditeur) sur MOBILE/TABLETTE, le PORTRAIT
                  VERTICAL (stevens-akpovi-portrait.webp — « la
                  version mobile ») sur BUREAU — l'agencement
                  d'origine du hero, celui que le volet 64 avait
                  inversé.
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
                {/* Portrait vertical — BUREAU EXCLUSIVEMENT
                    (VOLET 66 : chaque format comme c'était — la
                    colonne bureau porte le portrait vertical
                    d'origine, « la version mobile » de l'éditeur).
                    Classe « hero-portrait » : simple identification
                    CSS. VOLET 72 — TAILLE D'ÉCRAN RESTAURÉE :
                    h-[min(72svh,640px)] EXACTEMENT comme avant le
                    volet 71 — le portrait suit la hauteur de
                    l'écran (72 %, plafonné à 640 px), le hero
                    bureau est à nouveau entièrement visible sans
                    défilement (le volet 71 l'avait plafonné à une
                    limite fixe de 640 px indépendante de l'écran,
                    ce qui rétrécissait l'image sur les grands
                    écrans). Cette figure est masquée en dessous de
                    1024 px (hidden lg:block) : AUCUN effet sur
                    mobile/tablette. Cadré depuis le haut
                    (object-top). */}
                <figure className="hero-portrait relative hidden overflow-hidden rounded-[1.75rem] border border-[#e4e4e4]/15 bg-[#232323] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)] lg:block">
                  <span className="mono-media block">
                    <img
                      src={srcPortraitBureau}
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

                {/* Photo horizontale — MOBILE ET TABLETTE
                    (VOLET 66 : chaque format comme c'était — la bande
                    mobile porte la photo horizontale d'origine, celle
                    que l'éditeur appelle « la version horizontale
                    desktop »). Plaque rectangulaire horizontale.
                    Pleine largeur, hauteur naturelle (1672×941) —
                    VOLET 71 : TOUJOURS pleine largeur, quel que soit
                    l'écran ; plus AUCUN palier ne réduit sa largeur,
                    les mockups épinglés (dimensionnés en % de
                    l'image) suivent naturellement. */}
                <figure className="relative overflow-hidden rounded-[1.25rem] border border-[#e4e4e4]/15 bg-[#232323] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)] lg:hidden">
                  <span className="mono-media block">
                    <img
                      src={srcPortraitMobile}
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
                  PERMANENTES (prop `color`). VOLET 68 — LÉGÈREMENT
                  RÉDUIT sur les appareils verticaux (demande de
                  l'éditeur) : 40 % de la largeur de l'image sur
                  mobile, 36 % sur tablette, 52 % sur bureau (portrait
                  vertical — inchangé). */}
              <div className="hero-anim-browser absolute -bottom-2 -left-[4%] z-10 w-[40%] sm:-bottom-4 sm:-left-[10%] sm:w-[36%] lg:-bottom-5 lg:-left-[13%] lg:w-[52%]">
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
                    alt={
                      mockupBureau.vide
                        ? t("Aperçu par défaut — aucun projet épinglé")
                        : tf("Aperçu du site {name}", { name: mockupBureau.nom })
                    }
                    url={mockupBureau.url}
                    width={mockupBureau.width}
                    height={mockupBureau.height}
                    color
                    priority
                    sizes="(max-width: 640px) 118px, (max-width: 1023px) 260px, 230px"
                  />
                </div>
              </div>

              {/* Mockup smartphone épinglé — LE PROJET CHOISI DEPUIS
                  L'ESPACE PORTFOLIO (coin haut-droit), version MOBILE.
                  Sans réglage : AFRIBAYIT, comme le navigateur épinglé.
                  Animation 3-4 s : jeté sur l'image à son tour, puis
                  balancement continu décalé. Couleurs originales
                  PERMANENTES (prop `color`).
                  Taille modeste pour ne pas recouvrir l'image —
                  VOLET 68, LÉGÈREMENT RÉDUITE sur les appareils
                  verticaux (demande de l'éditeur) : 21 % sur mobile,
                  18 % sur tablette (l'image horizontale étant
                  courte), 24 % sur bureau (portrait vertical —
                  inchangé). */}
              <div className="hero-anim-phone absolute -top-2 -right-[4%] z-10 w-[21%] sm:-top-4 sm:-right-[8%] sm:w-[18%] lg:-top-5 lg:-right-[10%] lg:w-[24%]">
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
                    alt={
                      mockupMobile.vide
                        ? t("Aperçu par défaut — aucun projet épinglé")
                        : tf("Aperçu mobile du site {name}", { name: mockupMobile.nom })
                    }
                    width={mockupMobile.width}
                    height={mockupMobile.height}
                    color
                    priority
                    sizes="(max-width: 640px) 60px, (max-width: 1023px) 130px, 104px"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ---------- Bloc texte bas : description, CTA, réassurance ---------- */}
          {/* Mobile : succède à l'image avec la MÊME marge fluide que
              le bloc visuel (mt-7/sm:mt-8, annulée en lg où le gap
              de la grille prend le relais) ; bureau : colonne gauche,
              rangée 2.
              lg:self-start (espacement CONSTANT, demande de
              l'éditeur) : le bloc description + boutons est aligné
              en HAUT de sa rangée — l'écart titre → description
              reste le gap fluide de la grille et l'écart description
              → boutons la marge fluide du CTA, sur TOUTES les
              tailles d'écran de bureau. */}
          <div className="order-3 mt-7 sm:mt-8 lg:col-start-1 lg:row-start-2 lg:relative lg:z-10 lg:mt-0 lg:self-start">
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
                className="hero-cta mt-[clamp(1.25rem,3vw,2.25rem)] flex flex-nowrap items-center gap-2 sm:gap-3"
              >
                <CTAButton
                  action={{ kind: "calendly" }}
                  variant="secondary"
                  size="lg"
                  hideArrowBelowSm
                  arrow="up-right"
                  ariaLabel={t("Réserver Un Appel — 30 minutes, gratuit et sans engagement")}
                  /* VOLET 73 — LES CTA RESPIRENT HORIZONTALEMENT
                     COMME LES AUTRES BOUTONS DU SITE (demande de
                     l'éditeur : « Pare mobile les boutons les CTA
                     du hero sont encore compressés horizontalement.
                     Il faut que les CTA soient relax et que ça
                     respire à l'intérieur des boutons, l'espace
                     interne gauche-droite… comme les autres
                     boutons du site. Pourquoi tu les as compressés
                     comme cela ? ») : le padding horizontal fluide
                     du volet 62 (8 → 18 px) montait trop
                     lentement — il passe à 12 → 24 px (le px-6 des
                     boutons « size md » du site), police et
                     hauteur de pastille inchangées ; la rangée
                     tient toujours sur UNE ligne (la garde des
                     écrans ≤ 320 px suit le même relâchement dans
                     globals.css). MOBILE UNIQUEMENT : sm:px-7 prend
                     le relais dès 640 px, le bureau est inchangé. */
                  className="min-h-[46px] px-[clamp(12px,5vw,24px)] py-3 text-[length:clamp(11px,3.2vw,13px)] sm:min-h-[52px] sm:px-7 sm:py-4 sm:text-[15px]"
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
                  className="min-h-[46px] px-[clamp(12px,5vw,24px)] py-3 text-[length:clamp(11px,3.2vw,13px)] sm:min-h-[52px] sm:px-4 sm:py-3 sm:text-sm"
                >
                  {HERO.ctaTertiary}
                </CTAButton>
              </div>
            </Reveal>

            <Reveal direction="up" delay={0.3} aboveFold>
              <ReassuranceBar mention={HERO.reassurance} className="mt-[clamp(0.75rem,1.8vw,1.5rem)]" />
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
