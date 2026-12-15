/**
 * CONTENU ÉDITORIAL DE RÉFÉRENCE
 * Source : document copywriting validé — respecté intégralement.
 * Aucun témoignage, chiffre ou résultat inventé.
 */

/* ============================ LIBELLÉS CTA CANONIQUES ============================ */

/** Les 4 libellés d'action canoniques du site (unifiés le
 * lors de la résolution des freins CTA — « même libellé = même
 * comportement partout »). Source UNIQUE de vérité : les composants
 * qui affichent l'un de ces libellés référencent CTA_LABELS, ou une
 * constante de section qui y renvoie (HERO.ctaPrimary, FINAL_CTA.cta1,
 * QUESTIONING.cta, SOLUTION.cta2) — plus AUCUN libellé canonique en
 * dur dans les composants (recommandation de l'audit intégral * : WorksSection et FaqFinal duraient leurs libellés au
 * lieu des variables ; généralisé aux 9 fichiers concernés). Un
 * changement ici se propage partout, sans risque de divergence.
 * Les libellés CONTEXTUELS de section (PROBLEM.cta, INCLUDED.cta,
 * SERVICES_SUMMARY.cta, ABOUT.cta…) restent définis dans leur
 * section : ils sont volontairement spécifiques à son message. */
export const CTA_LABELS = {
  appel: "Réserver Un Appel",
  /* VOLET 77 (14/12/2026) — demande de l'éditeur : « le bouton
   * Demandez un devis personnalisé, renomme ce bouton en
   * Demandez un devis, simplement » — le libellé global du CTA
   * devis, simplement « Demandez Un Devis » (la casse du site :
   * comme « Réserver Un Appel »). */
  devis: "Demandez Un Devis",
  realisations: "Voir Mes Réalisations",
  audit: "Demander Mon Audit Gratuit",
} as const;

/* ============================ HERO ============================ */

export const HERO = {
  eyebrow: "CONCEPTION DE SITES WEB PROFESSIONNELS",
  h1: "Je crée des Sites Web Professionnels qui Génèrent des Ventes.",
  /** titre TOUJOURS en TROIS LIGNES, sur
   * TOUTES les tailles d'écran (demande de l'éditeur : « peu
   * importe la taille d'écran mobile, tablette ou desktop, je veux
   * que le titre du hero soit toujours en trois lignes. La première
   * ligne ce sera la portion du titre “Je crée des sites web”. Et
   * la deuxième ligne sera la portion du titre “professionnels
   * qui” et la troisième ligne portera la portion du titre
   * “génèrent des ventes” »). La casse d'origine du titre (celle
   * que les moteurs indexent depuis le premier jour) est
   * conservée — seuls les SAUTS DE LIGNE sont imposés, par des
   * <span class="block"> (RevealText prop `lines`). h1 (ci-dessus)
   * reste la source du texte complet ; h1Lines doit vérifier
   * h1 === h1Lines.join(" ") (contrôle de cohérence en sonde). */
  h1Lines: ["Je crée des Sites Web", "Professionnels qui", "Génèrent des Ventes."],
  /** Partie du titre en gras (700) — le reste reste en graisse normale. */
  h1Bold: "qui Génèrent des Ventes.",
  text:
    "Valorisez bien vos services, attirez du trafic qualifié et transformez vos visiteurs en clients grâce à un site web professionnel conçu avec du code pur dans un délai très court.",
  /** Premier segment de la description — affiché en gras (demande de
   * l'éditeur). Volet 59 : la description recomposée (« Valorisez bien
   * vos services, attirez du trafic qualifié et transformez vos
   * visiteurs en clients grâce à… ») garde la même hiérarchie visuelle
   * qu'avant — le SEGMENT D'ACCROCHE en gras (les trois bénéfices :
   * valoriser, attirer, transformer), puis le « comment » en graisse
   * normale. */
  textBold: "Valorisez bien vos services, attirez du trafic qualifié et transformez vos visiteurs en clients",
  /** Segments supplémentaires en gras DANS la suite de la description
   * : « code pur » (la méthode de
   * fabrication) et « délai très court » (la rapidité de livraison) —
   * les deux spécificités de service deviennent visibles dès le
   * premier écran. Orthographe corrigée par rapport à la formulation
   * demandée : « code pur » (et non « code pure ») et « délai » au
   * singulier (et non « délais ») — une faute dans le hero coûterait
   * cher à un site qui vend une rédaction professionnelle incluse. */
  textBoldSpans: ["code pur", "délai très court"],
  /** Mention « à qui je vends » en ITALIQUE, DANS le fil de la
   * description — à la suite de « …délai très court. », sans saut
   * de ligne (demande de l'éditeur, — volets 11 puis
   * 12 : propre ligne, puis inline à la demande de l'éditeur) :
   * la description complète se lit « … conçu avec du code pur
   * dans un délai très court. — PMEs / PROFESSIONNELS ». Elle
   * remplace les deux badges épinglés sur l'image du hero (volet
   * 10, supprimés) : la cible commerciale se lit dans le texte et
   * l'image reste entièrement dégagée. Casse exacte de l'éditeur
   * respectée (« PMEs » garde son s bas-de-casse). */
  targetItalic: "— PMEs / Professionnels",
  ctaPrimary: CTA_LABELS.appel,
  /** « Voir Mes Réalisations » — libellé unifié :
   * « Voir Mes Travaux » désignait la même page sous un autre
   * nom ; le libellé s'aligne sur le menu (« Mes Réalisations »)
   * et sur le bouton de la section Projets Réalisés. */
  ctaTertiary: CTA_LABELS.realisations,
  reassurance: "30 minutes · Gratuit · Sans engagement",
  portraitAlt:
    "Portrait professionnel de Stevens Akpovi, concepteur de sites web orientés conversion",
  /** Photo paysage (espace de travail) — image du hero sur mobile et
   * tablette ; le bureau affiche
   * exclusivement le portrait vertical (apropos-portrait.webp). */
  portraitLongAlt:
    "Stevens Akpovi, concepteur de sites web professionnels, dans son espace de travail",
} as const;

/* ============================ 02 — LE PROBLÈME ============================ */

export const PROBLEM = {
  /* VOLET 78 (14/12/2026) — demande de l'éditeur : « corrige le
   * nom de la section en “VOTRE PRÉSENCE WEB” au lieu de
   * “VOTRE ACTIVITÉ MÉRITE D'ÊTRE DAVANTAGE VISIBLE” ». */
  eyebrow: "VOTRE PRÉSENCE WEB",
  /* VOLET 78 — « Corrige le titre de la section en “Disposez-vous
   * d'un site web capable d'aider votre activité ?” » (le
   * “réellement” disparaît). */
  title: "Disposez-vous d'un site web capable d'aider votre activité ?",
  /* VOLET 78 — la description de la section est remplacée (demande
   * de l'éditeur, mot pour mot). */
  text: "Sans un véritable espace professionnel sur Internet, vous laissez de l'argent sur la table. Car votre présence sur les réseaux sociaux ne suffit pas toujours à présenter toute la valeur de votre activité.\n\nAussi, un site web peut être en ligne depuis plusieurs années, avoir une belle apparence et pourtant ne pas contribuer suffisamment à la croissance de votre activité.",
  pains: [
    "Aucune vitrine professionnelle pour présenter votre activité.",
    /* VOLET 78 — les cartes 2, 4 et 6 sont remplacées (demande de
     * l'éditeur) : la section pose désormais SES questions au
     * prospect. */
    "Votre site est-il à la hauteur de votre image professionnelle actuelle ?",
    "Des clients potentiels qui ne trouvent pas facilement vos informations.",
    "Votre site actuel amène-t-il vos visiteurs à vous faire confiance ?",
    "Des demandes et des réservations difficiles à organiser.",
    "Votre site vous apporte-t-il des ventes, plus de rendez-vous ou de devis ?",
  ],
  /* VOLET 78 — le bloc sous la section est remplacé (demande de
   * l'éditeur, mot pour mot). */
  conclusion:
    "Votre site web ne doit pas être une simple décoration numérique. Il doit être un véritable outil au service de votre entreprise.",
  /* VOLET 78 — « renomme le bouton en “Démarrer mon projet” au lieu
   * de “Construire Mon Site Professionnel” » (l'icône de gauche du
   * bouton est SUPPRIMÉE — voir ProblemQuestioning.tsx). */
  cta: "Démarrer mon projet",
} as const;

/* ============================ 03 — (SUPPRIMÉ AU VOLET 78) ============================
 * VOLET 78 (14/12/2026) — LA SECTION « VOUS AVEZ DÉJÀ UN SITE ? »
 * (REMISE EN QUESTION) N'EXISTE PLUS : à la demande de l'éditeur,
 * « supprime complètement et définitivement le contenu de la
 * section “VOUS AVEZ DÉJÀ UN SITE ?” pour le remplacer avec le
 * contenu de la section “ET SI VOTRE SITE DEVENAIT UN VÉRITABLE
 * ATOUT ?” (le fond blanc en grille restant intact) ». Le contenu
 * de l'ancienne section — titre « Votre site web vous
 * rapporte-t-il réellement quelque chose ? », texte, six
 * questions, conclusion et CTA audit — est RETIRÉ DU SITE et de
 * la traduction ; la section TRANSFORMATION (renommée « VOTRE
 * ACTIVITÉ MÉRITE MIEUX ») occupe désormais son emplacement sur
 * son fond blanc en grille (voir TransformationSolution.tsx). */

/* ============================ 04 — LA TRANSFORMATION ============================ */

export const TRANSFORMATION = {
  /* VOLET 78 (14/12/2026) — la section est DÉPLACÉE à l'emplacement
   * de l'ancienne section « VOUS AVEZ DÉJÀ UN SITE ? » (fond blanc
   * en grille conservé — voir TransformationSolution.tsx) et son
   * nom est corrigé : « corrige le texte “ET SI VOTRE SITE DEVENAIT
   * UN VÉRITABLE ATOUT ?” en “VOTRE ACTIVITÉ MÉRITE MIEUX” ». */
  eyebrow: "VOTRE ACTIVITÉ MÉRITE MIEUX",
  /* VOLET 78 — « corrige le titre de la section en “Imaginez un
   * Site Web professionnel qui travaille pour votre activité,
   * même en votre absence.” ». */
  title: "Imaginez un Site Web professionnel qui travaille pour votre activité, même en votre absence.",
  /* VOLET 78 — « peut facilement vous faire confiance puis vous
   * contacter » (la confiance précède le contact). */
  text: "Un visiteur découvre votre entreprise. Il consulte vos services, comprend votre proposition, découvre votre expertise et peut facilement vous faire confiance puis vous contacter.\n\nVoilà ce qu'un site professionnel bien pensé peut rendre possible.",
  benefits: [
    {
      title: "Une disponibilité permanente",
      text: "Votre entreprise reste accessible en ligne, même en dehors de vos heures de travail.",
    },
    {
      title: "Une image professionnelle plus forte",
      text: "Votre site valorise votre activité et aide vos visiteurs à mieux percevoir la qualité de vos services.",
    },
    {
      title: "Davantage de possibilités commerciales",
      text: "Les personnes intéressées peuvent découvrir vos offres, demander un devis et réserver un rendez-vous.",
    },
    {
      title: "Un espace qui vous appartient",
      text: "Vous disposez d'une véritable vitrine professionnelle, indépendante de la visibilité parfois fluctuante des réseaux sociaux.",
    },
    {
      title: "Un outil qui évolue avec votre entreprise",
      text: "Votre site peut grandir avec votre activité et accompagner vos nouvelles offres et ambitions.",
    },
  ],
  cta: "Je Veux Développer Ma Présence En Ligne",
} as const;

/* ============================ 05 — COMMENT JE TRAVAILLE ============================ */

/** Section processus (ex-« UNE APPROCHE QUI VA AU-DELÀ DU DESIGN »,
 * puis « COMMENT ÇA FONCTIONNE ? ») — grand titre « Comment Je
 * Travaille », trait vertical à hauteur de la liste des étapes et
 * espaces symétriques de part et d'autre du trait (demande de
 * l'éditeur). La page Méthode réutilise `steps`. */
export const SOLUTION = {
  title: "Comment Je Travaille",
  /* VOLET 81 (15/12/2026) — SAUTS DE LIGNE IMPOSÉS du titre
   * (convention HERO.h1Lines) : « Comment » sur la PREMIÈRE ligne,
   * « Je Travaille » sur la DEUXIÈME, quelle que soit la taille
   * d'écran (demande de l'éditeur : « au niveau du titre de cette
   * section, le mot Comment et le mot je travaille doit être à la
   * ligne. C'est-à-dire on aura Comment en première ligne et à la
   * ligne on aura je travaille »). La page Méthode s'en sert aussi
   * pour ses DEUX LIGNES VERTICALES (demande de l'éditeur : « C'est
   * Comment qui sera sur la première ligne verticale et je
   * travaille sera sur la deuxième ligne verticale »). Contrôle de
   * cohérence : title === titleLines.join(" "). */
  titleLines: ["Comment", "Je Travaille"],
  text: "Je ne crée pas simplement des sites web. Je conçois des sites pensés pour convaincre et transformer vos visiteurs en clients.",
  steps: [
    {
      name: "Échange & Compréhension",
      text: "Chaque projet commence par une compréhension réelle de votre activité.\n\nJe cherche à comprendre votre marché, vos services, vos clients et vos objectifs pour construire un site qui présente clairement votre valeur et facilite la prise de décision de vos visiteurs.",
    },
    {
      name: "Le Parcours de Vos Visiteurs",
      text: "Le premier élément, et le plus important à prendre en compte, est le parcours que suit un visiteur sur votre site web.\n\nQuelles questions se pose-t-il lorsqu'il arrive sur votre site ? Quelles hésitations ou objections faut-il lever ? Comment instaurer un climat de confiance avec lui ?\n\nJ'aborde toutes ces questions dès le premier jour du projet, lors d'un atelier d'environ 1h, au cours duquel je vous présente la structure du site web et nous échangeons nos idées.",
    },
    {
      name: "Conception Visuelle",
      text: "En fonction du public que vous visez, plusieurs styles esthétiques peuvent être envisagés pour mieux correspondre à ses goûts et renforcer sa confiance.\n\nDans la troisième phase du projet, j'explorerai plusieurs pistes créatives et retiendrai la plus adaptée.\n\nJe peux réaliser ce travail tout en respectant votre charte graphique et vos contraintes existantes — ou choisir de les repenser entièrement.",
    },
    {
      name: "Rédaction de Contenu",
      text: "La clé d'une rédaction web efficace réside dans la concision et la pertinence de votre contenu.\n\nJe rédige les textes des sites web que je conçois et, lorsque cela est pertinent, je les optimise pour les moteurs de recherche (SEO).",
    },
    {
      name: "Développement & Mise en Ligne",
      text: "Durant cette phase, je transforme les maquettes graphiques que j'ai conçues en un site web fonctionnel, grâce au code.\n\nJe veille à ce que votre site web offre un rendu impeccable sur tous les formats d'écran : ordinateurs, tablettes et smartphones.\n\nUne fois le développement initial terminé, je vous présente le site pour recueillir vos retours et intégrer les éventuels ajustements ou personnalisations souhaités. Après validation et finalisation, je procède à sa mise en ligne afin de le rendre accessible à vos visiteurs sur Internet.",
    },
    {
      name: "Attirer des visiteurs",
      text: "Maintenant que votre site web est prêt, il est temps de le faire connaître.\n\nJ'optimise votre site pour les moteurs de recherche (SEO) et attire des visiteurs grâce aux campagnes publicitaires Meta Ads.",
    },
  ],
  cta1: "Démarrons Votre Projet",
  cta2: CTA_LABELS.realisations,
} as const;

/* Résumé de l'ancienne approche — conservé pour la page « À propos »
   (section « MON APPROCHE », trois piliers). */
export const ABOUT_APPROACH = {
  eyebrow: "MON APPROCHE",
  title: "Je ne crée pas simplement des sites web. Je conçois des sites pensés pour convaincre et transformer vos visiteurs en clients.",
  pillars: [
    {
      name: "Stratégie",
      text: "Comprendre votre activité et déterminer le message à transmettre.",
    },
    {
      name: "Design",
      text: "Créer une expérience élégante, cohérente et agréable à parcourir.",
    },
    {
      name: "Conversion",
      text: "Construire un parcours qui facilite les prises de contact, les réservations et les demandes commerciales.",
    },
  ],
} as const;

/* Résumé « trois cartes » de la section services de l'accueil — la
   page Méthode conserve les mêmes cartes. Volet 59 : le NOM DE LA
   SECTION devient « Création et refonte de site web » (demande de
   l'éditeur : « corrige le nom de la section en “Création et
   refonte de site web” au lieu de “DES SOLUTIONS ADAPTÉES À VOS
   OBJECTIFS” ») et le TITRE devient « Votre activité mérite un site
   web qui travaille pour vous. » — la classe .text-eyebrow affiche
   le nom en MAJUSCULES (text-transform: uppercase), la casse
   stockée suit la demande de l'éditeur. */
export const SERVICES_SUMMARY = {
  eyebrow: "Création et refonte de site web",
  title: "Votre activité mérite un site web qui travaille pour vous.",
  items: [
    {
      title: "Site Web Professionnel",
      text: "Présentez votre entreprise, vos services et votre identité avec une véritable présence professionnelle sur Internet.",
    },
    /* VOLET 78 (14/12/2026) — LES CARTES 2 ET 3 PRÉSENTENT DÉSORMAIS
     * LES TROIS SERVICES DU SITE (demande de l'éditeur : « l'objectif
     * de ces modifications de ces deux cartes, c'est en fait de
     * finalement avoir ces trois cartes qui présentent plutôt nos
     * services, c'est-à-dire la première carte concerne la création
     * de site, c'est-à-dire site web professionnel. La deuxième carte
     * référencement SEO et référencement SEO pour moteur de
     * recherche. Et la troisième carte qui est publicité méta ») :
     * carte 2 « Page de vente » → « Référencement SEO », carte 3
     * « Refonte de Site Web » → « Publicité Meta » — descriptions
     * adaptées, icônes adaptées (ProcessPage.tsx). La première
     * carte est MAINTENUEE telle quelle. */
    {
      title: "Référencement SEO",
      text: "Améliorez votre positionnement sur les moteurs de recherche, renforcez votre visibilité et attirez des visiteurs sur la durée grâce à une stratégie de référencement adaptée à votre marché.",
    },
    {
      title: "Publicité Meta",
      text: "Développez votre présence sur Facebook et Instagram grâce à des campagnes publicitaires ciblées et structurées autour de vos objectifs.",
    },
  ],
  cta: "Discuter De Mon Projet",
} as const;

/* ============================ 06 — SERVICES ============================ */

export const SERVICES = {
  eyebrow: "Création et refonte de site web",
  title: "Votre activité mérite un site web qui travaille pour vous.",
  items: [
    {
      title: "Site vitrine professionnel",
      text: "Présentez votre entreprise, vos services et votre identité avec une véritable présence professionnelle sur Internet.",
    },
    {
      title: "Site web multipages",
      text: "Structurez vos différentes activités et offres dans une expérience cohérente et complète.",
    },
    {
      title: "Landing page",
      text: "Concentrez l'attention de vos visiteurs sur une seule offre et une action précise.",
    },
    {
      title: "Page de vente",
      text: "Présentez votre offre, valorisez ses bénéfices, répondez aux hésitations et facilitez le passage à l'action.",
    },
    {
      title: "Refonte de site web",
      text: "Modernisez votre site, améliorez son expérience et donnez une nouvelle dimension à votre présence digitale.",
    },
    {
      title: "Système d'acquisition client",
      text: "Associez plusieurs pages et parcours commerciaux pour accompagner les visiteurs de leur première découverte jusqu'à la prise de contact.",
    },
  ],
  cta: "Discuter De Mon Projet",
} as const;

/* ============================ 07 — AVANTAGES INCLUS ============================ */

export const INCLUDED = {
  eyebrow: "DAVANTAGE DE VALEUR, SANS FRAIS SUPPLÉMENTAIRES",
  title: "Votre site est livré avec ses textes professionnels et ses bases de référencement.",
  items: [
    {
      title: "Rédaction professionnelle incluse",
      text: "Vous n'avez pas besoin de chercher un rédacteur supplémentaire.\n\nJe rédige les contenus de votre site pour mettre en valeur votre activité, présenter vos offres et encourager vos visiteurs à vous contacter.",
    },
    {
      title: "Optimisation SEO de base incluse",
      text: "Votre site bénéficie des optimisations essentielles pour faciliter sa compréhension par les moteurs de recherche : titres, descriptions, structure, images et éléments techniques de base.",
    },
  ],
  conclusion: "Deux éléments essentiels, intégrés à votre projet sans facturation supplémentaire.",
  cta: "Parlons De Mon Futur Site",
} as const;

/* ============================ 08 — SERVICES COMPLÉMENTAIRES ============================ */

export const COMPLEMENTARY = {
  eyebrow: "DÉVELOPPER VOTRE VISIBILITÉ",
  title: "Votre site est prêt. Maintenant, faisons-le connaître.",
  items: [
    {
      title: "Meta Ads",
      text: "Développez votre présence sur Facebook et Instagram grâce à des campagnes publicitaires ciblées et structurées autour de vos objectifs.",
    },
    {
      title: "Référencement approfondi sur les moteurs de recherche",
      text: "Améliorez votre positionnement sur Google, renforcez votre visibilité et attirez des visiteurs sur la durée, sans dépendre de la publicité, grâce à une stratégie de référencement adaptée à votre marché.",
    },
  ],
  cta: "Discuter De Ma Stratégie Digitale",
} as const;

/* ============================ 09 — RÉALISATIONS ============================ */

export const WORKS = {
  eyebrow: "PROJETS RÉALISÉS",
  /* VOLET 77 (14/12/2026) — demande de l'éditeur : « Corrige le
   * titre de la section en "Mes réalisations" au lieu de "Des
   * réalisations concrètes. Des expériences digitales pensées
   * avec intention." » — le titre court de la section, partout
   * où WORKS.title paraît (section d'accueil ET page
   * Réalisations). */
  title: "Mes réalisations",
  intro: "Découvrez quelques projets auxquels j'ai donné vie.",
  cta: "Votre projet peut être ma prochaine réalisation.",
} as const;

/* ============================ 10 — MÉTHODE DE TRAVAIL ============================ */

export const METHOD = {
  eyebrow: "COMMENT NOUS ALLONS TRAVAILLER ENSEMBLE",
  title: "Un processus clair. Une collaboration structurée. Un résultat pensé pour votre activité.",
  steps: [
    { name: "Échange et compréhension", text: "Je discute de votre activité, de vos besoins et de vos objectifs." },
    { name: "Stratégie et organisation", text: "Je définis le message, les pages, les contenus et la structure de votre futur site." },
    { name: "Design et conception", text: "Je construis une expérience visuelle cohérente avec votre identité et votre audience." },
    { name: "Développement", text: "Je transforme la conception en un site fonctionnel, performant et impeccable sur tous les formats d'écran." },
    { name: "Tests et optimisation", text: "Je vérifie le comportement du site, ses liens, ses formulaires et son affichage sur tous les appareils." },
    { name: "Mise en ligne", text: "Votre site est publié et prêt à accueillir ses premiers visiteurs." },
  ],
  cta: "Démarrer Mon Projet",
} as const;

/* ============================ 11 — À PROPOS ============================ */

export const ABOUT = {
  eyebrow: "QUI SUIS-JE ?",
  title: "Je suis Stevens Akpovi. Et je crois qu'un bon site web doit servir le business qu'il représente.",
  /* précision : la biographie passe de CINQ
   * paragraphes à TROIS (regroupement demandé par l'éditeur). Les
   * phrases regroupées restent séparées par un RETOUR À LA LIGNE
   * simple « \n » — RichText le rend en <br> depuis le même jour —
   * tandis que « \n\n » sépare toujours les paragraphes : P1 seul,
   * P2 = « Mon travail… » + « Je m'intéresse… », P3 = « Parce qu'un
   * site… » + « Il doit donner… ». */
  text: "Je suis concepteur de sites web professionnels et passionné par la manière dont le numérique peut accompagner le développement des entreprises.\n\nMon travail consiste à transformer les besoins d'un professionnel en une expérience digitale claire, élégante et orientée vers ses objectifs.\nJe m'intéresse autant à la présentation visuelle qu'au message transmis et au chemin que suit un visiteur avant de prendre une décision.\n\nParce qu'un site réussi ne se résume pas à son apparence.\nIl doit donner une bonne première impression, présenter la valeur de votre activité et faciliter la relation avec vos futurs clients.",
  cta: "Faisons Connaissance",
  /** Dernière phrase (« Je travaille à distance et accompagne des
   * professionnels et des entreprises au-delà des frontières. »)
   * et les trois petites cartes (« facts ») SUPPRIMÉES
   * définitivement à la demande de l'éditeur — la
   * biographie de la page « À propos » et celle de l'accueil
   * (textHome) sont désormais identiques. */
  textHome:
    "Je suis concepteur de sites web professionnels et passionné par la manière dont le numérique peut accompagner le développement des entreprises.\n\nMon travail consiste à transformer les besoins d'un professionnel en une expérience digitale claire, élégante et orientée vers ses objectifs.\nJe m'intéresse autant à la présentation visuelle qu'au message transmis et au chemin que suit un visiteur avant de prendre une décision.\n\nParce qu'un site réussi ne se résume pas à son apparence.\nIl doit donner une bonne première impression, présenter la valeur de votre activité et faciliter la relation avec vos futurs clients.",
} as const;

/* ============================ 12 — FAQ ============================ */

export const FAQ = {
  eyebrow: "QUESTIONS FRÉQUENTES",
  title: "Les réponses aux questions que l'on me pose le plus souvent.",
  items: [
    {
      q: "Puis-je créer mon premier site web sans connaissances techniques ?",
      a: "Oui. Je vous accompagne depuis la définition de votre besoin jusqu'à la mise en ligne.",
    },
    {
      q: "Je possède déjà un site. Puis-je demander une refonte ?",
      a: "Oui. Je peux étudier votre site actuel et identifier les améliorations nécessaires.",
    },
    {
      q: "La rédaction des textes est-elle facturée séparément ?",
      a: "Non. La rédaction professionnelle des textes du site est incluse dans votre projet.",
    },
    {
      q: "Le référencement est-il inclus ?",
      a: "L'optimisation SEO de base est incluse. Une stratégie approfondie de référencement constitue une prestation complémentaire.",
    },
    {
      q: "Travaillez-vous à distance ?",
      a: "Oui. La collaboration se déroule à distance, avec des échanges organisés et un suivi structuré.",
    },
    {
      q: "Comment réserver un échange ?",
      a: "Il suffit de choisir un créneau disponible sur mon agenda en ligne (Calendly). Le premier échange dure 30 minutes, est gratuit et sans engagement.",
    },
    {
      q: "Combien coûte un site web ?",
      a: "Le montant dépend du type de site, de son périmètre et de sa complexité. Un devis personnalisé est établi à partir de votre besoin.",
    },
    {
      q: "Pourrai-je gérer mon site après sa livraison ?",
      a: "Oui. Les modalités de gestion et d'accès sont définies dans le cadre du projet.",
    },
  ],
} as const;

/* ============================ 13 — CONVERSION FINALE ============================ */

export const FINAL_CTA = {
  eyebrow: "IL EST TEMPS DE DONNER UNE NOUVELLE DIMENSION À VOTRE ACTIVITÉ",
  title: "Votre activité mérite un site web qui travaille pour vous. Et cela peut commencer aujourd'hui.",
  text: "Construisons une présence en ligne professionnelle qui donne à votre entreprise les moyens de mieux se présenter, de toucher de nouvelles personnes et de transformer davantage d'intérêt en clients.",
  cta1: CTA_LABELS.appel,
  cta2: CTA_LABELS.devis,
  /** cta3 « Demander Un Audit Gratuit » : PLUS RENDU depuis le
   * (bande finale à deux CTA) — l'audit vit désormais
   * via son bouton dédié dans « Vous avez déjà un site ? »,
   * qui mène à la page #/audit-gratuit. Conservé ici pour
   * référence. */
  cta3: CTA_LABELS.audit,
  mention: "30 minutes · Gratuit · Sans engagement",
} as const;

/* ============================ CIBLES COMMERCIALES ============================ */

export const TARGETS = {
  eyebrow: "POUR QUI JE CONÇOIS CES SITES",
  title: "Des professionnels qui veulent transformer leur présence en ligne.",
  items: [
    "Professionnels sans site web ou dont le site web ne génère pas suffisamment de demandes commerciales.",
    "PME sans véritable présence professionnelle en ligne ou ayant un site vieillissant ou inefficace.",
    "Agences et indépendants souhaitant mieux présenter leurs services pour développer leur activité.",
  ],
} as const;
