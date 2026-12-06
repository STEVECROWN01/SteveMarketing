"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { useT } from "@/i18n";
import { useResumeAvis } from "@/lib/avis/client";
import type { AvisClient } from "@/lib/avis/types";
import { PreuveSocialeAvis } from "@/components/marketing/PreuveSociale";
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
 *    autour de la carte centrale blanche, boutons précédent / suivant,
 *    clic d'une carte latérale qui l'amène au centre) présentant
 *    L'ENSEMBLE DES TÉMOIGNAGES, OUVERT SUR LA CARTE CLIQUÉE ;
 * 4. LA CROIX (ou Échap, ou un clic sur le fond) REFERME la fenêtre
 *    — et le défilement REPREND.
 * Le lien « Lire plus » n'existe PLUS dans l'animation de défilement
 * (demande explicite) : le texte y est simplement rogné — il se lit
 * en entier dans la fenêtre, qui garde son « Lire plus ».
 *
 * LA MISE EN PAGE : l'ensemble du TEXTE (nom de la section, titre,
 * bloc de résumé d'avis, invitation « Vous avez travaillé avec
 * moi ? » et bouton « Laisser un avis ») est RANGÉ À GAUCHE, le
 * bloc de témoignages animé À DROITE (sur mobile : le texte, puis
 * le mur, puis l'invitation).
 *
 * LES CARTES (demande de l'éditeur) : « peu importe le contenu
 * texte des témoignages, les cartes doivent avoir la même taille »
 * → hauteur FIXE, coins arrondis rounded-2xl (le border-radius du
 * site), JAMAIS de coins coupés. VOLET 60 : le bloc est UN PEU
 * PLUS HAUT (cartes 310 → 350 px, fenêtre du mur 440/480 →
 * 500/540 px).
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

/** LE DÉPLIAGE « LIRE PLUS » — utilisé par les cartes du CARROUSEL
 * STAGGER (la fenêtre plein écran) : le texte est rogné au-delà de
 * `lignes` lignes ; dès qu'il déborde, le lien « Lire plus »
 * apparaît et déplie l'entièreté. (VOLET 60 : les cartes du MARQUEE
 * n'ont PLUS ce lien — « le savoir plus ne sera plus cliquable dans
 * l'animation de défilement ».) */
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
 * coins arrondis rounded-2xl. VOLET 60 : PLUS de lien « Lire plus »
 * dans le défilement (le texte est rogné — il se lit en entier dans
 * la fenêtre) ; la carte réagit au clic du cycle ARRÊT → FENÊTRE :
 * tant que le mur défile, le clic FIGE le mur ; une fois figée, la
 * carte est CLIQUABLE (curseur main, liseré au survol) et ouvre la
 * fenêtre des témoignages SUR SON AVIS. */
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
      className={`flex h-[350px] w-52 flex-col rounded-2xl bg-black p-5 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)] sm:w-56 ${
        figee
          ? "cursor-pointer border-2 border-transparent transition-colors hover:border-[#e4e4e4]/40 focus-visible:outline-2 focus-visible:outline-offset-2"
          : ""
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
      {/* Le texte, simplement rogné à HUIT lignes — plus de lien
          « Lire plus » dans le défilement (volet 60) : la fenêtre
          présente le témoignage en entier. */}
      <p
        className="mt-2.5 text-[13px] leading-relaxed text-[#e4e4e4]"
        style={{
          display: "-webkit-box",
          WebkitLineClamp: 8,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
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
 * entier incliné en 3D. Sur mobile, deux colonnes seulement restent
 * visibles. VOLET 60 : LE CLIC FIGE LE DÉFILEMENT (premier clic sur
 * le mur ou une carte) ; figé, les cartes sont CLIQUABLES et ouvrent
 * LA FENÊTRE des témoignages (le carrousel stagger, ouvert sur la
 * carte cliquée) ; la fenêtre refermée, le défilement REPREND. */
function Defilement3D({ avis }: { avis: AvisClient[] }) {
  const { t } = useT();
  const [fige, setFige] = React.useState(false);
  const [ouvertId, setOuvertId] = React.useState<string | null>(null);

  /* LE CYCLE DU CLIC : mur qui défile → le clic FIGE ; mur figé →
   * le clic d'une carte OUvre la fenêtre sur son témoignage. */
  const clicCarte = (avisClique: AvisClient) => {
    if (!fige) {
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
        <div className="temoignages-3d relative flex items-center gap-4 sm:gap-6">
          {/* Quatre colonnes : descend, remonte, descend, remonte —
              chacune exactement à la HAUTEUR de la fenêtre visible du
              mur (le reste de la piste défile dedans, recadré).
              VOLET 60 : la classe .marquee-arrete (globals.css) FIGE
              les pistes quand le mur est cliqué. */}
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
                <CarteDefilement key={`${a.id}-col${i}`} avis={a} figee={fige} onClic={clicCarte} />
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
      {/* LA FENÊTRE DES TÉMOIGNAGES — refermée, le défilement REPREND
          (demande de l'éditeur : la fenêtre présentée, naviguée puis
          fermée par la croix). */}
      {ouvertId ? (
        <FenetreTemoignages
          avis={avis}
          idInitial={ouvertId}
          onFermer={() => {
            setOuvertId(null);
            setFige(false);
          }}
        />
      ) : null}
    </>
  );
}

/* ==================== LE CARROUSEL STAGGER (la fenêtre plein écran) ==================== */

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

/** Le carrousel stagger — LE « DEUXIÈME DESIGN » de l'éditeur,
 * présenté dans LA FENÊTRE plein écran (volet 60) : les cartes se
 * répondent autour de la carte centrale, boutons précédent / suivant
 * et clic d'une carte latérale pour faire tourner. `idInitial` :
 * l'avis OUVERT (la carte cliquée du marquee) est placé AU CENTRE
 * dès l'ouverture. */
function CarrouselStagger({ avis, idInitial = null }: { avis: AvisClient[]; idInitial?: string | null }) {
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
    <div className="relative h-[480px] w-full overflow-hidden sm:h-[600px]">
      {liste.map((avis, index) => {
        /* position autour du centre — voir listeInitiale : le centre
         * est TOUJOURS un index entier (floor((n − 1) / 2)). */
        const position = index - Math.floor((liste.length - 1) / 2);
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
 * lecture. */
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Tous les témoignages de clients")}
      data-fenetre-temoignages="ouverte"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
    >
      {/* Le fond : un clic referme la fenêtre (div décoratif — la
          CROIX est le contrôle étiqueté, Échap le raccourci clavier). */}
      <div
        onClick={onFermer}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full bg-black/80 backdrop-blur-sm"
      />
      {/* Le panneau : le carrousel stagger (le deuxième design). */}
      <div className="relative max-h-[calc(100svh-3rem)] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#e4e4e4]/15 bg-[#1c1c1c] p-4 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] sm:p-6">
        {/* La CROIX de fermeture — bouton icône, angle supérieur
            droit (demande de l'éditeur). */}
        <button
          type="button"
          onClick={onFermer}
          aria-label={t("Fermer la fenêtre des témoignages")}
          className="absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-[#e4e4e4]/25 bg-black/60 text-white transition-colors hover:border-[#e4e4e4] hover:bg-[#e4e4e4] hover:text-[#1c1c1c] focus-visible:outline-2 focus-visible:outline-offset-2 sm:right-4 sm:top-4 sm:h-12 sm:w-12"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <CarrouselStagger avis={avis} idInitial={idInitial} />
      </div>
    </div>
  );
}

/* ==================== LA SECTION ==================== */

/** L'invitation — « Vous avez travaillé avec moi ? Laissez votre
 * avis » + le bouton. À gauche de la section, sous le résumé
 * d'avis. */
function InvitationAvis() {
  const { t } = useT();
  return (
    <div className="mt-8">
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

  /* VOLET 60 : LE MARQUEE 3D PARTOUT — plus aucun basculement de
   * design selon le nombre de témoignages ; le carrousel stagger
   * (le « deuxième design ») vit dans LA FENÊTRE que le clic
   * ouvre. Le bloc de textes et de boutons est RANGÉ À GAUCHE (nom
   * de la section, titre, résumé d'avis, invitation et bouton), le
   * bloc de témoignages animé À DROITE (sur mobile : le texte, puis
   * le mur, puis l'invitation). */
  return (
    <section
      id="temoignages"
      aria-label="Témoignages de clients"
      className="section-dark relative scroll-mt-20 py-16 sm:py-24"
    >
      <div className="container-site">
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
      </div>
    </section>
  );
}
