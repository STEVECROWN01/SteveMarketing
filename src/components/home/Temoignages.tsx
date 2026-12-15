"use client";

import React from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { useT } from "@/i18n";
import { useResumeAvis } from "@/lib/avis/client";
import type { AvisClient } from "@/lib/avis/types";
import { PreuveSocialeAvis } from "@/components/marketing/PreuveSociale";
import { AvatarDefaut } from "@/components/marketing/AvatarDefaut";
import { Marquee } from "@/components/ui/marquee";

/**
 * SECTION TÉMOIGNAGES — les avis clients publiés depuis le
 * back-office (volet 60, demande de l'éditeur) :
 *
 * LE MARQUEE 3D PARTOUT : fini le basculement de design selon le
 * nombre d'avis (« on va plus suivre cela, mais plutôt on garde ce
 * design actuel ») — QUEL QUE SOIT le nombre de témoignages, ce
 * sont les cartes qui défilent en COLONNES VERTICALES continues
 * (deux vers le bas, deux vers le haut), le groupe entier incliné
 * en 3D (perspective + rotation, .temoignages-3d de
 * globals.css), fondu aux quatre bords.
 *
 * LE CYCLE DU CLIC (volet 60, demande de l'éditeur : « lorsqu'on
 * clique sur un témoignage défilant ou le bloc de témoignages
 * défilant, ça s'arrête de défiler. Et maintenant on doit être
 * capable de cliquer. Lorsque ça s'arrête, ça doit être cliquable.
 * C'est la carte de ce témoignage sur lequel s'est arrêté qui doit
 * être cliquable. Lorsqu'on clique dessus, ça va ouvrir une sorte
 * de fenêtre dans laquelle on aura l'ensemble de tous les
 * témoignages en présentation horizontale, c'est-à-dire exactement
 * le deuxième design ») :
 * 1. UN PREMIER CLIC (sur le mur ou une carte) FIGE LE DÉFILEMENT ;
 * 2. FIGÉ, chaque carte devient CLIQUABLE (curseur main, liseré au
 *    survol) ;
 * 3. LE CLIC D'UNE CARTE OUvre LA FENÊTRE PLEIN ÉCRAN — le
 *    CARROUSEL STAGGER (le « deuxième design » : cartes en quinconce
 *    autour de la carte centrale, boutons précédent / suivant,
 *    clic d'une carte latérale qui l'amène au centre) présentant
 *    L'ENSEMBLE DES TÉMOIGNAGES, OUVERT SUR LA CARTE CLIQUÉE ;
 * 4. LA CROIX (ou Échap, ou un clic sur le fond) REFERME la fenêtre
 *    — et le défilement REPREND.
 * Le lien « Lire plus » n'existe PLUS dans l'animation de défilement
 * (demande explicite) : le texte y est simplement rogné — il se lit
 * en entier dans la fenêtre, qui garde son « Lire plus ».
 *
 * VOLET 70 — LA PRÉSENTATION UNIFORME ET LA CARTE EN LECTURE QUI
 * DOMINE (retours de l'éditeur) :
 * • SOUS LE NOM, UNIQUEMENT L'ENTREPRISE : les avis approuvés
 *   déposés depuis la page « Laisser un avis » s'affichaient avec
 *   l'URL de leur site en plus de l'entreprise — contrairement aux
 *   témoignages par défaut. L'URL a DISPARU des cartes (marquee et
 *   fenêtre) : sous le nom, il n'y a plus QUE l'entreprise ou ce
 *   que fait le client (l'URL reste consultable dans le
 *   back-office) ;
 * • DANS LA FENÊTRE, LA CARTE EN LECTURE (centrale) est PLUS
 *   GRANDE que les autres (+30 % en largeur et en plancher de
 *   hauteur) ;
 * • LES CARTES LATÉRALES ajustent leur police À LEUR TAILLE : le
 *   texte ne déborde plus jamais de la carte ni ne chevauche le
 *   pied — le pied vit en flux, sous la zone de texte.
 *
 * VOLET 62 — LA FENÊTRE SANS MODAL, L'ARRIÈRE SEUL ASSOMBI
 * (demandes de l'éditeur) :
 * • SUR MOBILE ET TABLETTE le clic d'une carte n'ouvre PLUS un
 *   modal : le deuxième design s'ouvre DIRECTEMENT À L'ÉCRAN ; sur
 *   desktop le mécanisme de la fenêtre demeure (Échap, clic du
 *   fond, verrou du défilement) ;
 * • PLUS DE PANNEAU sur AUCUN écran (« Même sur desktop aussi
 *   fais pareil. Donc l'arrière sera juste assombri pour qu'on
 *   puisse voir les cartes de témoignages sur tous les écrans ») :
 *   seul l'ARRIÈRE EST ASSOMBI, les cartes vivent en plein air sur
 *   le voile noir ;
 * • LA CROIX devient le BOUTON CIRCULAIRE du panneau plein écran
 *   du hamburger, posé en plein air en haut à droite des cartes ;
 * • LES CARTES DU STAGGER sont UN PEU PLUS PETITES pour qu'on
 *   SENTE les cartes derrière la principale, à gauche et à droite ;
 * • LES FLÈCHES restent TOUJOURS SOUS la scène ;
 * • LE MUR passe à TROIS COLONNES ENTIÈREMENT VISIBLES sur mobile
 *   (« on ne voit que presque deux colonnes, deux colonnes et
 *   demie… on doit pouvoir voir entièrement trois colonnes qui
 *   défilent. Réduis un peu les tailles ») : cartes compactes et
 *   inclinaison 3D allégée sous 768 px.
 *
 * VOLET 61 — LA FENÊTRE REFAITE (retours de l'éditeur) :
 * • L'OUVERTURE EST IMMÉDIATE : plus AUCUN backdrop-blur sur le fond
 *   (le flou de tout l'écran au-dessus du mur 3D coûtait plusieurs
 *   secondes de composition — « ça bug, ça fait quelques secondes
 *   avant d'ouvrir le modal ») : le fond est un voile noir opaque à
 *   90 %, la fenêtre s'ouvre en un clin d'œil ;
 * • PLUS AUCUNE BARRE DE DÉFILEMENT (« comment est-ce qu'on peut
 *   avoir de barres de scroll dans le modal ? C'est pas possible »)
 *   : le panneau est overflow-hidden et TOUJOURS dans l'écran — la
 *   scène entière se RÉDUIT DOUCEMENT D'ÉCHELLE quand la carte
 *   centrale dépliée dépasse la fenêtre ; jamais de barre, jamais de
 *   rognage ;
 * • LA CARTE CENTRALE EST EN VERRE TRANSPARENT (elle était blanche
 *   — « ça blesse l'œil ») : translucide, floutée, texte clair et
 *   lisible, même famille que les cartes « ice » du site ;
 * • « LIRE PLUS » VIT INLINE, juste après les points de suspension
 *   (« ça doit être juste après le point de fin du témoignage et
 *   non en dessous. Et en dessous ça chevauche le trait ») et le
 *   dépliage est MÉCANIQUE (« ça ne se déplie pas de façon
 *   mécanique… le lien lit moins se superpose au contenu de la
 *   photo de profil ») : la hauteur de la zone s'anime, le lien
 *   reste à la fin du texte, le pied de carte suit le flux — plus
 *   aucun chevauchement ;
 * • La navigation (précédent / suivant) vit SOUS la scène, en flux
 *   — elle ne bouge plus quand la carte grandit.
 *
 * LA MISE EN PAGE : l'ensemble du TEXTE (nom de la section, titre,
 * bloc de résumé d'avis, invitation « Vous avez travaillé avec
 * moi ? » et bouton « Laisser un avis ») est RANGÉ À GAUCHE, le
 * bloc de témoignages animé À DROITE (sur mobile : le texte, puis
 * le mur, puis l'invitation).
 *
 * LES CARTES — VOLET 61 : LA TAILLE JUSTE (demande de l'éditeur :
 * « la taille de carte ne correspond pas au contenu témoignage que
 * ça contient. Il y a souvent des espaces en dessous du contenu sur
 * la carte. C'est pas bien. Il faut que ce soit une taille juste » —
 * elle supplante l'ancienne hauteur fixe « même taille pour
 * toutes ») : chaque carte du marquee épouse SON contenu, le texte
 * long reste rogné à huit lignes ; coins arrondis rounded-2xl, le
 * border-radius du site, JAMAIS de coins coupés.
 *
 * LA PREUVE SOCIALE SOUS LE TITRE — le MÊME bloc que le hero
 * (composant partagé PreuveSocialeAvis, mêmes dimensions réduites :
 * 6 px de chaque côté du trait vertical, note « X,X/5 », « — N
 * clients satisfaits »).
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

/** La photo de profil d'un témoignage — à gauche du nom. VOLET 67 :
 * un témoignage SANS PHOTO (ou à l'image cassée) retombe sur
 * l'AVATAR PAR DÉFAUT du site — les initiales du client en blanc
 * sur un dégradé déterministe, à la manière de Google et comme les
 * photos de profil par défaut des avis (AvatarDefaut). */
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
  return <AvatarDefaut nom={nom} classe={classe} />;
}

/** L'entreprise du client — UNIQUEMENT l'entreprise ou ce qu'il
 * fait, sous le nom, EXACTEMENT COMME LES TÉMOIGNAGES PAR DÉFAUT
 * du site (demande de l'éditeur, volet 70 : « l'URL de son site ne
 * doit pas s'afficher là »). L'URL du site livré reste stockée et
 * consultable dans le back-office — elle ne s'affiche PLUS sur
 * AUCUNE carte du site public, qui présentait « Entreprise · URL »
 * pour les seuls avis déposés depuis « Laisser un avis ». */
function metaLigne(avis: AvisClient): string {
  return avis.entreprise?.trim() || "";
}

/** LE DÉPLIAGE « LIRE PLUS » INLINE — VOLET 61 : le texte rogné
 * se termine par des points de suspension et le lien « Lire plus »
 * vit À CETTE EXACTE EXTREMITÉ, DANS LE FLUX DU TEXTE (demande de
 * l'éditeur : « ça doit être juste après le point de fin du
 * témoignage et non en dessous. Et en dessous ça chevauche le
 * trait ») ; le dépliage est MÉCANIQUE : la hauteur de la zone
 * s'anime de la hauteur d'avant le clic vers celle d'après
 * (demande : « ça ne se déplie pas de façon mécanique… le lien lit
 * moins se superpose au contenu de la photo de profil ») — le lien
 * « Lire moins » reste à la fin du texte déplié et le pied de
 * carte suit le flux, plus aucun chevauchement. Utilisé par LA
 * CARTE CENTRALE de la fenêtre. (Les cartes du marquee n'ont pas
 * ce lien ; les cartes latérales non plus — le clic les amène au
 * centre.) */
function TexteDepliableInline({
  texte,
  lignes,
  classe,
}: {
  texte: string;
  /** nombre de lignes au-delà duquel le texte est rogné (lien
   * « Lire plus » posé juste après les points de suspension). */
  lignes: number;
  classe: string;
}) {
  const { t } = useT();
  const [ouvert, setOuvert] = React.useState(false);
  /** la coupe en caractères (null = le texte tient, pas de lien). */
  const [coupe, setCoupe] = React.useState<number | null>(null);
  const refZone = React.useRef<HTMLDivElement>(null);
  const refP = React.useRef<HTMLParagraphElement>(null);

  /* La mesure se fait UNE FOIS, en repos, texte ENTIER rendu : si
   * le paragraphe dépasse `lignes` lignes, la coupe en caractères
   * est déduite au prorata (les points de suspension tombent au
   * voisinage de la fin de la dernière ligne visible). */
  React.useLayoutEffect(() => {
    if (ouvert || coupe !== null) return;
    const p = refP.current;
    if (!p) return;
    const lh = parseFloat(getComputedStyle(p).lineHeight) || 24;
    const lignesReelles = p.scrollHeight / lh;
    if (lignesReelles > lignes + 0.3) {
      setCoupe(Math.max(60, Math.floor((texte.length * lignes) / lignesReelles) - 12));
    } else {
      setCoupe(null);
    }
    /* VOLET 82 — la directive eslint-disable exhaustive-deps est
       RETIRÉE : le nouveau moteur ne signale plus rien ici (elle
       était « inutilisée » — avertissement de lint). */
  }, [texte, lignes]);

  /* LE DÉPLIAGE MÉCANIQUE : on capture la hauteur AVANT le clic,
   * on rend le nouvel état, puis on anime la hauteur de la zone de
   * l'ancienne valeur à la nouvelle (transition CSS) — le texte se
   * déplie comme un accordéon ; à la fin du mouvement, la hauteur
   * revient à « auto » (la zone suit à nouveau son contenu). */
  const basculer = () => {
    const zone = refZone.current;
    const avant = zone ? zone.offsetHeight : 0;
    setOuvert((o) => !o);
    requestAnimationFrame(() => {
      const z = refZone.current;
      if (!z) return;
      const apres = z.scrollHeight;
      if (!apres || apres === avant) return;
      z.style.height = `${avant}px`;
      void z.offsetHeight; /* reflow forcé : le point de départ est posé */
      z.style.height = `${apres}px`;
    });
  };

  const lienClasse =
    "ms-1 align-baseline text-[13px] font-medium text-white underline decoration-[#e4e4e4]/40 underline-offset-4 transition-colors hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <div
      ref={refZone}
      onTransitionEnd={(e) => {
        /* le mouvement fini, la hauteur revient à « auto » — la
         * zone redevient indépendante de tout redimensionnement. */
        if (e.propertyName === "height" && e.target === refZone.current) {
          const z = refZone.current;
          if (z) z.style.height = "";
        }
      }}
      className="overflow-hidden transition-[height] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
    >
      <p ref={refP} className={classe}>
        <span aria-hidden="true" className="mr-1 font-display text-lg leading-none">
          “
        </span>
        {ouvert || coupe === null ? texte : `${texte.slice(0, coupe).trimEnd()}…`}
        {ouvert ? (
          <button
            type="button"
            data-lire-temoignage="moins"
            onClick={(e) => {
              e.stopPropagation();
              basculer();
            }}
            className={lienClasse}
          >
            {t("Lire moins")}
          </button>
        ) : coupe !== null ? (
          <button
            type="button"
            data-lire-temoignage="plus"
            onClick={(e) => {
              e.stopPropagation();
              basculer();
            }}
            className={lienClasse}
          >
            {t("Lire plus")}
          </button>
        ) : null}
      </p>
    </div>
  );
}

/* ==================== LA CARTE DU MARQUEE (compacte) ==================== */

/** La carte qui défile dans les colonnes du marquee 3D — TAILLE
 * JUSTE (volet 61 : « la taille de carte ne correspond pas au
 * contenu témoignage… il y a souvent des espaces en dessous du
 * contenu sur la carte… il faut que ce soit une taille juste » —
 * fini la hauteur fixe qui laissait du vide sous les textes
 * courts) : la carte épouse SON contenu, fond noir, coins arrondis
 * rounded-2xl ; le texte long reste rogné à huit lignes. VOLET 60 :
 * PLUS de lien « Lire plus » dans le défilement ; la carte réagit
 * au clic du cycle ARRÊT → FENÊTRE : tant que le mur défile, le clic
 * FIGE le mur ; une fois figée, la carte est CLIQUABLE (curseur
 * main, liseré au survol) et ouvre la fenêtre des témoignages SUR
 * SON AVIS. */
function CarteDefilement({
  avis,
  figee,
  onClic,
}: {
  avis: AvisClient;
  /** le mur est figé : la carte ouvre la fenêtre (sinon son clic fige le mur). */
  figee: boolean;
  onClic: (avis: AvisClient) => void;
}) {
  const { t, tf } = useT();
  const texte = t(avis.commentaire);
  return (
    <figure
      onClick={(e) => {
        e.stopPropagation();
        onClic(avis);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onClic(avis);
        }
      }}
      role={figee ? "button" : undefined}
      tabIndex={figee ? 0 : undefined}
      aria-label={figee ? tf("Ouvrir le témoignage de {nom}", { nom: avis.nom }) : undefined}
      data-carte-temoignage={avis.id}
      /* VOLET 73 — TAILLE DES CARTES POUR DEUX RANGÉES (demande de
         l'éditeur : « c'est deux rangées de témoignages défilant
         qu'on devait avoir et non trois ») : la largeur fluide du
         volet 62 (28 vw, calée pour TROIS colonnes entières)
         s'élargit à 42 vw — les DEUX colonnes visibles remplissent
         le mur et les cartes reprennent de la lisibilité ; le
         plancher 115 px garantit que la rangée tient même sur
         l'écran de couverture du Galaxy Fold (280 px), la pleine
         taille sm:w-52 reprend dès 640 px et md:w-56 (quatre
         colonnes) dès 768 px, INCHANGÉS. */
      className={`flex w-[clamp(115px,42vw,208px)] flex-col rounded-2xl bg-black p-3 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)] sm:w-52 sm:p-5 md:w-56 ${
        figee
          ? "cursor-pointer border-2 border-transparent transition-colors hover:border-[#e4e4e4]/40 focus-visible:outline-2 focus-visible:outline-offset-2"
          : ""
      }`}
    >
      <div className="flex items-center gap-2 sm:gap-2.5">
        <PhotoTemoignage nom={avis.nom} photo={avis.photo} classe="h-7 w-7 text-[10px] sm:h-9 sm:w-9 sm:text-xs" />
        <span className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-white sm:text-[13px]">{avis.nom}</p>
          {/* La ligne entreprise (VOLET 70 : PLUS JAMAIS l'URL du
              site — uniquement l'entreprise, exactement comme les
              témoignages par défaut) se cache sur les toutes
              petites cartes du mobile (volet 62) : l'espace y est
              compté, le nom et le texte priment. */}
          {metaLigne(avis) ? (
            <p className="hidden truncate text-[11px] leading-tight text-[#c8c8c8] sm:block">{metaLigne(avis)}</p>
          ) : null}
        </span>
      </div>
      <div className="mt-2 sm:mt-3">
        <EtoilesTemoignage note={avis.note} taille="h-2.5 w-2.5 sm:h-3 sm:w-3" />
      </div>
      {/* Le texte, simplement rogné — SIX lignes sur les petites
          cartes mobiles, HUIT au-delà — plus de lien « Lire plus »
          dans le défilement (volet 60) : la fenêtre présente le
          témoignage en entier. */}
      <p className="mt-2 line-clamp-6 text-[10.5px] leading-snug text-[#e4e4e4] sm:mt-2.5 sm:line-clamp-8 sm:text-[13px] sm:leading-relaxed">
        <span aria-hidden="true" className="mr-1 font-display text-lg leading-none">
          “
        </span>
        {texte}
      </p>
    </figure>
  );
}

/* ==================== LE MARQUEE 3D (tous les témoignages) ==================== */

/** Les cartes en COLONNES VERTICALES qui défilent en continu — deux
 * colonnes descendent, deux remontent, pause au survol — le groupe
 * entier incliné en 3D. VOLET 62 : sur mobile, TROIS colonnes
 * restent ENTIÈREMENT visibles (la quatrième se joint au mur dès
 * 768 px). VOLET 60 : LE CLIC FIGE LE DÉFILEMENT (premier clic sur
 * le mur ou une carte) ; figé, les cartes sont CLIQUABLES et ouvrent
 * LA FENÊTRE des témoignages (le carrousel stagger, ouvert sur la
 * carte cliquée) ; la fenêtre refermée, le défilement REPREND. */
function Defilement3D({ avis }: { avis: AvisClient[] }) {
  const { t } = useT();
  const [fige, setFige] = React.useState(false);
  const [ouvertId, setOuvertId] = React.useState<string | null>(null);

  /* VOLET 64 — LES APPAREILS CAPABLES DE SURVOLER (bureau) : le mur
     y est DÉJÀ figé par le survol (pause au survol) — le premier
     clic qui ne faisait que FIGER était vécu comme un « retard »
     (« il faut cliquer plusieurs fois avant que ça s'ouvre »,
     signalé par l'éditeur). Sur ces appareils, le clic d'une carte
     ouvre DONC DIRECTEMENT la fenêtre ; le cycle complet ARRÊT →
     CARTE CLIQUABLE reste réservé aux écrans tactiles. Détection
     au montage : la classe .hoverable posée par le script inline
     du <head>, doublée de la media query standard. */
  const [peutSurvoler, setPeutSurvoler] = React.useState(false);
  React.useEffect(() => {
    setPeutSurvoler(
      document.documentElement.classList.contains("hoverable") ||
        window.matchMedia("(hover: hover) and (pointer: fine)").matches,
    );
  }, []);

  /* LE CYCLE DU CLIC : mur qui défile → le clic FIGE (écran
   * tactile) ou OUVERT DIRECT (bureau) ; mur figé →
   * le clic d'une carte OUvre la fenêtre sur son témoignage. */
  const clicCarte = (avisClique: AvisClient) => {
    if (!fige && !peutSurvoler) {
      setFige(true);
      return;
    }
    setOuvertId(avisClique.id);
  };

  return (
    <>
      <div
        onClick={() => {
          /* le clic du MUR (hors carte) fige le défilement ; le mur
           * déjà figé ne fait rien — seules les cartes ouvrent. */
          if (!fige) setFige(true);
        }}
        data-temoignages-mur={fige ? "fige" : "defile"}
        className={`relative flex h-[500px] w-full items-center justify-center overflow-hidden [perspective:300px] sm:h-[540px] ${
          fige ? "" : "cursor-pointer"
        }`}
      >
        {/* VOLET 62 : écart resserré sous 768 px (les trois colonnes
            doivent tenir ENTIÈREMENT dans le mur) — l'écran large
            retrouve son ancienne gouttière. */}
        <div className="temoignages-3d relative flex items-center gap-2.5 md:gap-6">
          {/* Quatre colonnes : descend, remonte, descend, remonte —
              chacune exactement à la HAUTEUR de la fenêtre visible du
              mur (le reste de la piste défile dedans, recadré).
              VOLET 73 : DEUX colonnes visibles sur mobile et petite
              tablette (demande de l'éditeur : « Sur les appareils
              mobiles, c'est deux rangées de témoignages défilant
              qu'on devait avoir et non trois ») — les colonnes 3 et
              4 se joignent au mur dès 768 px (les QUATRE colonnes
              de la tablette/bureau sont inchangées). VOLET 60 : la
              classe .marquee-arrete (globals.css) FIGE les pistes
              quand le mur est cliqué. */}
          {[false, true, false, true].map((inverse, i) => (
            <Marquee
              key={i}
              vertical
              pauseOnHover
              reverse={inverse}
              repeat={3}
              className={`h-[500px] sm:h-[540px]${i > 1 ? " hidden md:flex" : ""}${fige ? " marquee-arrete" : ""}`}
              ariaLabel={t("Témoignages de clients — défilement continu, pause au survol")}
            >
              {avis.map((a) => (
                <CarteDefilement
                  key={`${a.id}-col${i}`}
                  avis={a}
                  /* Sur les appareils à survol, les cartes sont
                     IMMÉDIATEMENT présentées cliquables (curseur
                     main, liseré au survol) — leur clic ouvre
                     directement la fenêtre (VOLET 64). */
                  figee={fige || peutSurvoler}
                  onClic={clicCarte}
                />
              ))}
            </Marquee>
          ))}
          {/* Les fondus aux quatre bords du mur de cartes.
              VOLET 80 — la section vit désormais sur le FOND NOIR
              #070707 AVEC GRILLAGE (section-deep + bg-grid-dark,
              EXACTEMENT comme la dernière section d'appel à l'action
              — demande de l'éditeur : « noir avec gris… avec un
              grillage dans le fond et un fond noir. Voilà,
              exactement comme cela ») : les voiles de fondu suivent
              la NOUVELLE couleur de fond — les cartes défilantes,
              elles, RESTENT NOIRES (demandé au VOLET 78). */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-[#070707]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#070707]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-[#070707]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-[#070707]" />
        </div>
      </div>
      {/* LA FENÊTRE DES TÉMOIGNAGES — refermée, le défilement REPREND
          (demande de l'éditeur : la fenêtre présentée, naviguée puis
          fermée par la croix). VOLET 61 : la fenêtre vit dans un
          PORTAL (document.body) — elle est position:fixed : si elle
          restait dans l'arbre de la section, le TRANSFORM du Reveal
          d'apparition (rejoué quand le mur sort du viewport, p.ex. au
          redimensionnement de la fenêtre du navigateur) la
          repositionnerait contre CE parent au lieu de l'écran —
          mesuré : la fenêtre sautait à 4 632 px sous le haut du
          document au passage en 390 px. */}
      {ouvertId
        ? createPortal(
            <FenetreTemoignages
              avis={avis}
              idInitial={ouvertId}
              onFermer={() => {
                setOuvertId(null);
                setFige(false);
              }}
            />,
            document.body
          )
        : null}
    </>
  );
}

/* ==================== LE CARROUSEL STAGGER (la fenêtre plein écran) ==================== */

/** VOLET 70 — LA TAILLE DE LA CARTE EN LECTURE : la carte centrale
 * de la fenêtre est PLUS GRANDE que les latérales (demande de
 * l'éditeur : « la carte en lecture doit être supérieure de taille
 * par rapport aux autres ») — la carte qu'on lit domine visiblement
 * le stagger, les latérales restent carrées `taille` et se
 * découvrent derrière elle.
 * VOLET 73 — LÉGÈREMENT PLUS PETITE SUR TÉLÉPHONE (demande de
 * l'éditeur : « le modal qui s'ouvre pour présenter les
 * témoignages sur mobile — réduis légèrement la taille de la carte
 * qui se présente en avant, tout en gardant tout son contenu bien
 * visible et tout bien lisible. Pas de chevauchement ») : le
 * facteur de domination passe de +30 % à +15 % sur les écrans <
 * 640 px (235 → 270 px au lieu de 306 px) — la carte en lecture
 * reste nettement plus grande que les latérales mais laisse
 * respirer l'écran du téléphone ; À PARTIR DE 640 px le +30 % du
 * volet 70 est strictement conservé (300 → 390 px). */
function tailleCarteCentre(taille: number, facteur = 1.3): number {
  return Math.round(taille * facteur);
}

/** Une carte du carrousel stagger — coins arrondis rounded-2xl (le
 * border-radius du site, JAMAIS de coins coupés). VOLET 61 : la
 * carte centrale est en VERRE TRANSPARENT (elle était blanche —
 * « ça blesse l'œil » — demande de l'éditeur : « je ne veux pas que
 * ce soit du blanc. Il faut que ce soit de l'effet verre
 * transparent tout en laissant bien sûr le contenu du témoignage
 * lisible ») : translucide, floutée, texte clair ; sa hauteur
 * épouse le contenu (hauteur auto, plancher `taille` : un texte
 * court garde la carrure du stagger) et SON PIED (photo, nom) vit
 * EN FLUX sous le texte — plus de position absolue : le dépliage
 * du texte pousse naturellement le pied, plus AUCUN
 * chevauchement. Les cartes latérales gardent la taille fixe
 * carrée, le texte y est rogné (six lignes, pas de lien — le clic
 * les amène au centre). Cliquer une carte l'amène au centre. */
function CarteStagger({
  avis,
  position,
  taille,
  facteurCentre,
  auCentre,
  onDeplacer,
  refCentre,
}: {
  avis: AvisClient;
  position: number;
  taille: number;
  /** VOLET 73 — le facteur de la carte en lecture (1,3 au bureau,
   * 1,15 sur téléphone) : voir tailleCarteCentre. */
  facteurCentre: number;
  auCentre: boolean;
  onDeplacer: (pas: number) => void;
  /** le ref de la carte centrale — le carrousel mesure sa hauteur
   * pour dimensionner la scène (elle grandit au dépliage). */
  refCentre: (el: HTMLElement | null) => void;
}) {
  const { t } = useT();
  const texte = t(avis.commentaire);
  const meta = metaLigne(avis);
  /* VOLET 70 — LA CARTE EN LECTURE DOMINE : la carte centrale est
   * PLUS GRANDE que les latérales (largeur ET plancher de hauteur,
   * facteur du VOLET 73 : +30 % au bureau, +15 % sur téléphone) —
   * les latérales restent carrées `taille`. */
  const largeur = auCentre ? tailleCarteCentre(taille, facteurCentre) : taille;
  /* VOLET 70 — LA POLICE DES LATÉRALES S'AJUSTE À LA TAILLE DE LEUR
   * CARTE (demande : « la taille de police de leurs textes doit
   * s'ajuster par rapport à la taille de la carte pour ne pas la
   * déborder ou être plus grosse qu'elle ») : corps du texte, nom
   * et entreprise suivent la carte — sur les petites cartes d'un
   * téléphone, le texte ne déborde plus jamais. */
  const policeTexte = Math.max(10, Math.round(taille * 0.048));
  const policeNom = Math.max(11, Math.round(taille * 0.047));
  const policeMeta = Math.max(10, Math.round(taille * 0.04));
  return (
    <figure
      ref={auCentre ? refCentre : undefined}
      data-carte-centre={auCentre ? avis.id : undefined}
      onClick={() => onDeplacer(position)}
      className={`absolute left-1/2 top-1/2 cursor-pointer rounded-2xl border p-6 transition-all duration-500 ease-in-out sm:p-7 ${
        auCentre
          ? "z-10 flex flex-col border-[#e4e4e4]/40 bg-[#e4e4e4]/10 text-white shadow-[0_24px_70px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl"
          : "z-0 flex flex-col border-[#e4e4e4]/15 bg-black text-[#e4e4e4] hover:border-[#e4e4e4]/40"
      }`}
      style={{
        width: largeur,
        /* La centrale épouse son contenu (plancher `largeur`, VOLET
         * 70 : elle est PLUS GRANDE que les latérales) ; les
         * latérales restent carrées. La centrale est parfaitement
         * centrée dans la scène (translateY 0) : la scène suit sa
         * hauteur — plus aucun décalage qui la ferait sortir du
         * cadre (volet 61). L'écart des latérales suit AUSSI la
         * carte centrale (VOLET 70) : elles se découvrent derrière
         * elle sans s'y fondre. */
        height: auCentre ? "auto" : taille,
        minHeight: auCentre ? largeur : undefined,
        transform: `translate(-50%, -50%) translateX(${(tailleCarteCentre(taille, facteurCentre) / 1.5) * position}px) translateY(${
          auCentre ? 0 : position % 2 ? 15 : -15
        }px) rotate(${auCentre ? 0 : position % 2 ? 2.5 : -2.5}deg)`,
      }}
    >
      <EtoilesTemoignage note={avis.note} taille="h-4 w-4" />
      {auCentre ? (
        /* La carte centrale : le texte dépliable INLINE (« Lire plus »
         * juste après les points de suspension — volet 61). */
        <TexteDepliableInline
          texte={texte}
          lignes={8}
          classe="mt-4 text-[15px] leading-relaxed text-[#e4e4e4] sm:text-base"
        />
      ) : (
        /* Les cartes latérales : texte simplement rogné — le clic
         * amène la carte au centre, c'est là que tout se lit. VOLET
         * 70 : la zone de texte occupe TOUTE la place restante de
         * la carte (flex-1 + min-h-0 + overflow-hidden) et sa
         * police suit PROPORTIONNELLEMENT la taille de la carte —
         * le texte ne peut plus déborder de la carte ni chevaucher
         * le pied. */
        <div className="mt-3 min-h-0 flex-1 overflow-hidden">
          <p
            className="text-[#e4e4e4]"
            style={{
              fontSize: policeTexte,
              lineHeight: 1.45,
              display: "-webkit-box",
              WebkitLineClamp: 6,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            <span
              aria-hidden="true"
              className="mr-1 font-display leading-none"
              style={{ fontSize: Math.round(policeTexte * 1.3) }}
            >
              “
            </span>
            {texte}
          </p>
        </div>
      )}
      {/* Le pied de la carte centrale vit EN FLUX (mt-auto : il
          descend au plancher quand le texte est court, suit le texte
          quand il se déplie) ; VOLET 70 : celui des latérales vit
          AUSSI EN FLUX, sous la zone de texte — plus de position
          absolue : le texte, même long, ne peut plus le chevaucher
          — et sa police suit la taille de la carte. VOLET 70 : sous
          le nom, UNIQUEMENT l'entreprise (plus jamais l'URL du
          site). */}
      <figcaption
        className={
          auCentre
            ? "mt-auto flex items-center gap-3 border-t border-[#e4e4e4]/15 pt-4"
            : "mt-3 flex shrink-0 items-center gap-3 border-t border-[#e4e4e4]/10 pt-3"
        }
      >
        <PhotoTemoignage nom={avis.nom} photo={avis.photo} classe="h-9 w-9 text-xs" />
        <span className="min-w-0">
          <p
            className={`truncate font-medium leading-tight text-white${auCentre ? " text-sm" : ""}`}
            style={auCentre ? undefined : { fontSize: policeNom }}
          >
            — {avis.nom}
          </p>
          {meta ? (
            <p
              className={`truncate leading-tight text-[#c8c8c8]${auCentre ? " text-xs" : ""}`}
              style={auCentre ? undefined : { fontSize: policeMeta }}
            >
              {meta}
            </p>
          ) : null}
        </span>
      </figcaption>
    </figure>
  );
}

/** Le carrousel stagger — LE « DEUXIÈME DESIGN » de l'éditeur,
 * présenté dans LA FENÊTRE plein écran (volet 60) : les cartes se
 * répondent autour de la carte centrale, boutons précédent / suivant
 * et clic d'une carte latérale pour faire tourner. `idInitial` :
 * l'avis OUVERT (la carte cliquée du marquee) est placé AU CENTRE
 * dès l'ouverture. VOLET 62 : les cartes sont UN PEU PLUS PETITES
 * (demande : « réduis un peu la taille des cartes pour qu'on sente
 * au moins qu'il y a des cartes derrière la carte principale à
 * gauche et à droite ») — 300 px de large à partir de 640 px,
 * 235 px en dessous. VOLET 70 : la carte EN LECTURE (centrale) est
 * PLUS GRANDE que les latérales (+30 % — voir tailleCarteCentre).
 * VOLET 61 : LA SCÈNE EST TOUJOURS DANS L'ÉCRAN —
 * sa hauteur suit la carte centrale (transition douce : le dépliage
 * « Lire plus » fait GRANDIR la scène mécaniquement) et si le tout
 * dépasse la fenêtre, la scène se RÉDUIT D'ÉCHELLE (jamais de barre
 * de défilement, jamais de rognage) ; la navigation vit SOUS la
 * scène, en flux. */
function CarrouselStagger({
  avis,
  idInitial = null,
  onClicFond,
}: {
  avis: AvisClient[];
  idInitial?: string | null;
  /** VOLET 62 : plus de panneau — TOUT l'écran est la scène ; le
   * clic du FOND (hors cartes, hors navigation) referme la
   * fenêtre, comme le clic du voile. */
  onClicFond?: () => void;
}) {
  const { t } = useT();
  /* La liste INITIALE tournée pour que l'avis cliqué soit AU CENTRE
   * (position 0). Le centre d'une liste de n cartes est l'index
   * floor((n − 1) / 2) — entier quel que soit le nombre (un nombre
   * PAIR de cartes garde une seule carte centrale, les positions
   * s'étendent d'un cran plus loin à droite). */
  const listeInitiale = React.useMemo(() => {
    const n = avis.length;
    if (n <= 1 || !idInitial) return avis;
    const idx = Math.max(0, avis.findIndex((a) => a.id === idInitial));
    const decalage = (idx - Math.floor((n - 1) / 2) + n) % n;
    return [...avis.slice(decalage), ...avis.slice(0, decalage)];
  }, [avis, idInitial]);
  const [liste, setListe] = React.useState(listeInitiale);
  const [taille, setTaille] = React.useState(340);
  /* VOLET 73 — LE FACTEUR DE LA CARTE EN LECTURE : +30 % au bureau
   * (volet 70, inchangé), +15 % sur téléphone — voir
   * tailleCarteCentre. */
  const [facteurCentre, setFacteurCentre] = React.useState(1.3);
  /* La hauteur de la scène = la hauteur de la carte centrale (auto,
   * mesurée) ; l'échelle réduit la scène si elle dépasse le cadre. */
  const [hauteurScene, setHauteurScene] = React.useState(340);
  const [echelle, setEchelle] = React.useState(1);
  const refCadre = React.useRef<HTMLDivElement>(null);
  const refScene = React.useRef<HTMLDivElement>(null);
  const carteCentre = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    /* VOLET 62 : cartes UN PEU PLUS PETITES (340 → 300, 272 → 235)
     * pour que les cartes DERRIÈRE la principale se sentent à
     * gauche et à droite, même sur téléphone. */
    const maj = () => {
      /* VOLET 73 : la carte en lecture domine de +15 % sur
       * téléphone (au lieu de +30 %) — « réduis légèrement la
       * taille de la carte qui se présente en avant » — le bureau
       * garde son +30 % du volet 70. */
      const bureau = window.matchMedia("(min-width: 640px)").matches;
      setTaille(bureau ? 300 : 235);
      setFacteurCentre(bureau ? 1.3 : 1.15);
    };
    maj();
    window.addEventListener("resize", maj);
    return () => window.removeEventListener("resize", maj);
  }, []);

  /* La scène suit la carte centrale : sa hauteur est mesurée à
   * chaque rotation, à chaque dépliage, à chaque redimensionnement
   * (ResizeObserver) — la transition CSS du conteneur fait le
   * mouvement MÉCANIQUE. */
  React.useLayoutEffect(() => {
    const majHauteur = () => {
      const el = carteCentre.current;
      if (el && el.offsetHeight > 0) setHauteurScene(el.offsetHeight);
    };
    const majEchelle = () => {
      const cadre = refCadre.current;
      const scene = refScene.current;
      if (!cadre || !scene) return;
      const kH =
        scene.offsetHeight > cadre.clientHeight && scene.offsetHeight > 0
          ? cadre.clientHeight / scene.offsetHeight
          : 1;
      const kW =
        scene.offsetWidth > cadre.clientWidth && scene.offsetWidth > 0
          ? cadre.clientWidth / scene.offsetWidth
          : 1;
      setEchelle(Math.max(0.5, Math.min(kH, kW)));
    };
    const maj = () => {
      majHauteur();
      majEchelle();
    };
    maj();
    const ro = new ResizeObserver(maj);
    if (refCadre.current) ro.observe(refCadre.current);
    if (refScene.current) ro.observe(refScene.current);
    if (carteCentre.current) ro.observe(carteCentre.current);
    return () => ro.disconnect();
  }, [liste, taille]);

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
    <div className="flex min-h-0 w-full flex-1 flex-col">
      {/* LE CADRE — la place disponible (le panneau est
          overflow-hidden : les cartes latérales qui dépassent sont
          recadrées aux bords, effet stagger) ; la scène y est
          centrée et réduite d'échelle si elle dépasse. */}
      <div
        ref={refCadre}
        onClick={(e) => {
          /* VOLET 62 : plus de panneau, tout l'écran est la scène —
           * le clic qui n'atteint NI une carte NI la navigation
           * referme la fenêtre (même geste que le clic du voile). */
          if (e.target === e.currentTarget) onClicFond?.();
        }}
        className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden"
      >
        <div
          ref={refScene}
          style={{ transform: `scale(${echelle})` }}
          className="transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
        >
          {/* La scène : sa hauteur suit la carte centrale (transition
              douce — le dépliage « Lire plus » la fait grandir).
              VOLET 70 : sa LARGEUR est celle de la carte CENTRALE,
              plus grande que les latérales. */}
          <div
            className="relative transition-[height] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
            style={{ height: hauteurScene, width: tailleCarteCentre(taille, facteurCentre) }}
          >
            {liste.map((avis, index) => {
              /* position autour du centre — voir listeInitiale : le
               * centre est TOUJOURS un index entier (floor((n − 1) / 2)). */
              const position = index - Math.floor((liste.length - 1) / 2);
              return (
                <CarteStagger
                  key={avis.id}
                  avis={avis}
                  position={position}
                  taille={taille}
                  facteurCentre={facteurCentre}
                  auCentre={position === 0}
                  onDeplacer={deplacer}
                  refCentre={(el) => {
                    if (position === 0) carteCentre.current = el;
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
      {/* LA NAVIGATION — SOUS la scène, en flux : elle ne bouge pas
          quand la carte centrale grandit. */}
      {liste.length > 1 ? (
        <div className="relative z-20 flex shrink-0 items-center justify-center gap-2 pt-1">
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

/* ==================== LA FENÊTRE PLEIN ÉCRAN ==================== */

/** LA FENÊTRE DES TÉMOIGNAGES (volet 60, demande de l'éditeur :
 * « lorsqu'on clique dessus, ça va ouvrir une sorte de fenêtre dans
 * laquelle on aura l'ensemble de tous les témoignages en
 * présentation horizontale, c'est-à-dire exactement le deuxième
 * design […] on pourra naviguer entre les témoignages et si on
 * finit, on peut aussi fermer par un bouton icône de fermeture ») :
 * le CARROUSEL STAGGER (le deuxième design) présentant L'ENSEMBLE
 * des témoignages, OUVERT sur la carte cliquée, dans une fenêtre
 * modale sombre — la CROIX en angle supérieur droit, Échap ou un
 * clic sur le fond la referment (et le défilement du mur reprend).
 * Le défilement de la page derrière est bloqué le temps de la
 * lecture. VOLET 61 : PLUS AUCUN BACKDROP-BLUR SUR LE FOND (le
 * flou de tout l'écran au-dessus du mur 3D figeait l'ouverture
 * plusieurs secondes — demande de l'éditeur : « ça bug, ça fait
 * quelques secondes avant d'ouvrir le modal ») : le voile est un
 * noir opaque à 90 % ; le PANNEAU est overflow-hidden et TOUJOURS
 * à la taille de l'écran (max-h calé sur la fenêtre, plus
 * AUCUNE barre de défilement — demande : « comment est-ce qu'on
 * peut avoir de barres de scroll dans le modal ? C'est pas
 * possible ») : c'est la scène du carrousel qui se réduit
 * d'échelle quand il le faut. */
function FenetreTemoignages({
  avis,
  idInitial,
  onFermer,
}: {
  avis: AvisClient[];
  idInitial: string;
  onFermer: () => void;
}) {
  const { t } = useT();
  React.useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
    };
    window.addEventListener("keydown", surTouche);
    const defilement = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", surTouche);
      document.body.style.overflow = defilement;
    };
  }, [onFermer]);
  return (
    /* VOLET 62 — PLUS DE PANNEAU, SUR AUCUN ÉCRAN (demandes de
     * l'éditeur : « je ne veux pas que ce soit un modal qui
     * s'ouvre [sur mobile et tablette], mais plutôt que ce soit le
     * deuxième design […] qui s'ouvre simplement à l'écran, sans
     * modal… Mais sur desktop on garde. Même sur desktop aussi
     * fais pareil. Donc l'arrière sera juste assombri pour qu'on
     * puisse voir les cartes de témoignages sur tous les écrans »)
     * : la FENÊTRE reste une fenêtre (fixed, Échap, clic du fond,
     * verrou du défilement — « sur desktop on garde ») mais elle
     * n'est PLUS une boîte — seul l'ARRIÈRE EST ASSOMBI, et les
     * cartes vivent en plein air dessus, sur mobile, tablette ET
     * bureau. JAMAIS de barre de défilement : la racine est
     * overflow-hidden, la scène se réduit d'échelle (volet 61). */
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Tous les témoignages de clients")}
      data-fenetre-temoignages="ouverte"
      className="fixed inset-0 z-[100] flex flex-col overflow-hidden"
    >
      {/* Le fond : un clic referme la fenêtre (div décoratif — la
          CROIX est le contrôle étiqueté, Échap le raccourci clavier).
          Voile OPAQUE sans AUCUN backdrop-blur (volet 61 : le flou
          coûtait plusieurs secondes à l'ouverture) — l'arrière
          ASSOMBI sur lequel les cartes se détachent (volet 62). */}
      <div
        onClick={onFermer}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full bg-black/90"
      />
      {/* LA CROIX CIRCULAIRE EN PLEIN AIR — LE MÊME BOUTON que le
          panneau plein écran du hamburger (demande de l'éditeur :
          « on veut juste un bouton circulaire comme celui du panneau
          plein écran du hamburger, un bouton de fermeture comme cela
          qui se rajoute à l'air libre en haut des cartes ») : elle
          flotte en angle supérieur droit, au-dessus des cartes. */}
      <button
        type="button"
        onClick={onFermer}
        aria-label={t("Fermer la fenêtre des témoignages")}
        className="absolute right-4 top-4 z-30 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#e4e4e4]/25 bg-[#232323] text-white transition-colors duration-300 hover:border-[#c9baac] hover:bg-[#e4e4e4] hover:text-[#1c1c1c] focus-visible:outline-2 focus-visible:outline-offset-4 sm:right-6 sm:top-6 sm:h-14 sm:w-14"
      >
        <X className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
      </button>
      {/* La scène : le carrousel stagger (le deuxième design)
          DIRECTEMENT À L'ÉCRAN — le cadre recadre les cartes
          latérales aux bords de l'écran (effet stagger) et la scène
          se réduit d'échelle quand la carte centrale dépliée
          dépasse (volet 61) ; le rembourrage supérieur dégage la
          croix flottante, les flèches vivent SOUS la scène. Le clic
          qui n'atteint NI une carte NI la navigation (le fond de la
          scène, comme le voile) REFERME la fenêtre. */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onFermer();
        }}
        className="relative z-10 flex min-h-0 w-full flex-1 flex-col p-4 pt-16 sm:p-6 sm:pt-20"
      >
        <CarrouselStagger avis={avis} idInitial={idInitial} onClicFond={onFermer} />
      </div>
    </div>
  );
}

/* ==================== LA SECTION ==================== */

/** L'invitation — « Vous avez travaillé avec moi ? Laissez votre
 * avis » + le bouton. À gauche de la section, sous le résumé
 * d'avis.
 *
 * VOLET 71 — LE SURVOL DU BOUTON, EXACTEMENT COMME LES AUTRES CTA
 * DU SITE (demande de l'éditeur : « Le style de hover du bouton
 * laisser un avis […] ça doit faire comme celui des autres CTA du
 * site. Par exemple sur les autres CTA du site, lorsqu'on survole,
 * la couleur de hover apparaît depuis le bas et couvre le bouton »)
 * : le bouton portait un simple swap de fond (transition-colors +
 * hover:bg) — il adopte à la place le MÉCANISME UNIVERSEL des CTA
 * du site (classe .btn-fill de globals.css, variante « dark » de
 * CTAButton) : le remplissage #e4e4e4 ENTRE DU BAS et COUVRE le
 * bouton en 0,4 s, la bordure vire au beige #c9baac et le bouton
 * se soulève d'un demi-pixel (hover:-translate-y-0.5), la
 * transition ne porte plus que transform/box-shadow/border-color
 * — fond, glyphe étoile et libellé inchangés. */
function InvitationAvis() {
  const { t } = useT();
  return (
    <div className="mt-8">
      {/* VOLET 80 — texte CLAIR sur le FOND NOIR de la section
          (les couleurs du VOLET 78, fond gris, sont inversées). */}
      <p className="text-sm text-[#c8c8c8] sm:text-base">
        {t("Vous avez travaillé avec moi ? Laissez votre avis")}
      </p>
      <a
        href="/laisser-un-avis"
        /* VOLET 80 — BOUTON BLANC sur la section NOIRE (la règle du
            VOLET 61 s'applique à nouveau : sur fond sombre, le
            bouton secondaire porte un corps BLANC — texte noir,
            remplissage #e4e4e4 au survol) ; le mécanisme .btn-fill
            du VOLET 71 est conservé tel quel. */
        className="btn-fill mt-4 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#e4e4e4] bg-white px-7 py-2.5 text-sm font-medium text-[#1c1c1c] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-[#c9baac] focus-visible:outline-2 focus-visible:outline-offset-3 [&::before]:bg-[#e4e4e4]"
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

  /* VOLET 60 : LE MARQUEE 3D PARTOUT — plus aucun basculement de
   * design selon le nombre de témoignages ; le carrousel stagger
   * (le « deuxième design ») vit dans LA FENÊTRE que le clic
   * ouvre. Le bloc de textes et de boutons est RANGÉ À GAUCHE (nom
   * de la section, titre, résumé d'avis, invitation et bouton), le
   * bloc de témoignages animé À DROITE (sur mobile : le texte, puis
   * le mur, puis l'invitation).
   * VOLET 78 — LA SECTION EST DÉPLACÉE à l'emplacement de
   * l'ancienne section « Création et refonte de site web » (entre
   * « VOTRE ACTIVITÉ MÉRITE MIEUX » et « COMMENT JE TRAVAILLE »).
   * VOLET 80 (15/12/2026) — LE FOND DEVIENT NOIR AVEC GRILLAGE,
   * EXACTEMENT COMME LA DERNIÈRE SECTION D'APPEL À L'ACTION du
   * site (demande de l'éditeur : « le fond de la session de
   * témoignage soit plutôt noir. Noir avec gris, comme la dernière
   * session du site, la dernière session d'appel à l'action du
   * site… avec un grillage dans le fond et un fond noir. Voilà,
   * exactement comme cela. Au lieu d'un fond blanc ») : la section
   * passe de section-light (#f5f5f5) à section-deep (#070707) +
   * .bg-grid-dark, LA MÊME recette que la section contact-final
   * (FaqFinal.tsx) ; TOUS les textes clairs deviennent CLAIRS, le
   * bouton d'invitation noir devient BLANC (règle du VOLET 61) et
   * les fondus du mur suivent le NOUVEAU fond — les CARTES
   * DÉFILANTES RESTENT NOIRES (demandé au VOLET 78, inchangé). */
  return (
    <section
      id="temoignages"
      aria-label="Témoignages de clients"
      /* VOLET 64 — MARGES HAUTES ET BASSES RÉDUITES DE MOITIÉ
         (demande de l'éditeur) : py-16 sm:py-24 → py-8 sm:py-12.
         VOLET 80 — fond NOIR AVEC GRILLAGE (#070707 + .bg-grid-dark)
         EXACTEMENT COMME LA SECTION D'APPEL À L'ACTION FINALE —
         au lieu du fond clair du VOLET 78. */
      className="section-deep relative overflow-hidden scroll-mt-20 py-8 sm:py-12"
    >
      {/* VOLET 80 — LE GRILLAGE DU FOND : la même couche absolute
          que la section contact-final (FaqFinal.tsx) — le motif de
          grille discret sur le noir. */}
      <div className="bg-grid-dark absolute inset-0" aria-hidden="true" />
      <div className="container-site relative">
        <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-x-8">
          {/* Le texte — colonne de gauche. VOLET 80 : textes
              CLAIRS sur le fond noir. */}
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
                {/* VOLET 80 — le résumé d'avis en teinte SOMBRE sur le
                    fond noir (prop tone de PreuveSocialeAvis). */}
                <PreuveSocialeAvis tone="dark" />
              </div>
            </Reveal>
          </div>
          {/* Le mur de témoignages 3D — À DROITE (les deux rangées
              de la grille, centré verticalement).
              VOLET 73 — LES ESPACES DU MUR RÉDUITS DE MOITIÉ SUR
              MOBILE (demande de l'éditeur : « Réduis cet espace de
              moitié. Et au-dessus du bloc de témoignages défilant
              aussi, l'espace qui est là, réduit-le de moitié ») :
              sur mobile la pile est espacée par le gap-10 (40 px) de
              la colonne flex, et le bloc invitation porte EN PLUS sa
              propre marge interne mt-8 (32 px) — l'espace visible
              AU-DESSUS du mur valait 40 px (gap seul) et
              EN-DESSOUS 72 px (gap 40 + marge interne 32). Le mur porte
              donc DEUX marges négatives distinctes : -mt-5 (−20 px
              → l'air au-dessus tombe à 20 px, LA MOITIÉ) et -mb-9
              (−36 px → l'air en-dessous tombe à 36 px, LA MOITIÉ) ;
              l'invitation garde sa marge interne intacte. lg: annule
              tout à partir de 1024 px : la mise en page bureau
              (grille deux colonnes) est strictement inchangée —
              entre 768 et 1023 px (tablette, toujours en pile) les
              espaces réduits demeurent, la disposition y est celle
              du mobile. */}
          <Reveal
            direction="up"
            delay={0.1}
            className="-mt-5 -mb-9 order-2 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mb-0 lg:mt-0"
          >
            <Defilement3D avis={resume.avis} />
          </Reveal>
          {/* L'invitation et le bouton — colonne de gauche, sous le
              résumé d'avis. */}
          <Reveal direction="up" delay={0.1} className="order-3 lg:order-none lg:col-start-1 lg:row-start-2">
            <InvitationAvis />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
