"use client";

import React from "react";
import { Reveal, RevealText } from "@/components/motion/Reveal";
import { LeadForm, type ServiceDevis } from "@/components/forms/LeadForm";
/* VOLET 81 (15/12/2026) — LA MENTION CINQ ÉTOILES devient le bloc
   d'avis PARTAGÉ PreuveSocialeAvis (celui du hero, de la section
   témoignages et du footer — demande de l'éditeur : « que ça soit
   exactement comme on a présenté la mention et les mentions d'avis
   dans le hero et dans la section témoignages et dans le footer.
   Que ce soit exactement, que ce soit la même chose. Et lorsqu'on
   clique aussi, ça va ramener directement dans la section là-bas »)
   : le clic des photos de profil mène à la section témoignages de
   l'accueil, exactement comme dans le hero et le footer. */
import { PreuveSocialeAvis } from "@/components/marketing/PreuveSociale";
import { useRouter } from "@/components/router-context";
/* i18n : textes inline via t/tf ; la phrase croisée
   « Vous préférez commencer par une conversation ?… » est traduite
   ENTIÈRE (clé complète) puis découpée sur le libellé du lien pour
   reconstruire le JSX (convention RECONSTITUTION de trad-ui-en.ts). */
import { useT } from "@/i18n";

/** Icône « coche pleine » (icon-park-solid:check-one) — celle de la
 * liste de bénéfices de sheragency.com, reproduite en inline SVG
 * (aucune requête réseau) ; cercle dans l'accent du site #e4e4e4
 * (purge du beige, — la coche de la référence est
 * beige) et coche sombre, comme la référence. */
function CheckOne({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 31 30" fill="none" className={className} aria-hidden="true">
      <circle cx="15.72" cy="15" r="13.75" fill="#e4e4e4" />
      <path
        d="M10.72 15l3.75 3.75 7.5-7.5"
        stroke="#070707"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * PAGE DEMANDER UN DEVIS (#/demander-un-devis) — présentation
 * calquée sur « /request-a-quote » de sheragency.com : page claire,
 * grand titre centré, sous-texte, trois bénéfices à cocher (icône
 * coche pleine) et le bloc d'avis PreuveSocialeAvis — puis le
 * formulaire de devis — reproduit EXACTEMENT le
 * widget « New Client Application » de la référence :
 * carte blanche à ombre douce, Prénom/Nom sur deux colonnes,
 * consentement SMS, questions à choix unique et bouton vert
 * « Obtenir Un Devis » pleine largeur.
 *
 * VOLET 81 (15/12/2026) — LES TROIS MENTIONS SOUS LE SOUS-TITRE
 * (demande de l'éditeur : « les deux premières mentions devaient
 * être sur la même ligne, les deux mentions à check devaient être
 * sur la même ligne horizontale. Le premier à gauche et le
 * deuxième à droite. Et le troisième sera sur la ligne suivante,
 * sur une deuxième ligne, sur la ligne suivante en dessous des
 * autres. Et horizontalement centré par rapport aux autres qui
 * sont au-dessus ») : la PREMIÈRE ligne porte les mentions 1 et 2
 * CÔTE À CÔTE (la première à gauche, la deuxième à droite), la
 * TROISIÈME mention vit sur la ligne suivante, CENTRÉE
 * horizontalement par rapport aux deux — le groupe vit hors de
 * la colonne max-w-3xl pour que la première ligne reste entière
 * même sur ses variantes longues (SEO) ; LA MENTION CINQ ÉTOILES
 * devient le bloc PARTAGÉ PreuveSocialeAvis (photos empilées |
 * cinq étoiles jaunes | note réelle X,X/5 | — N clients
 * satisfaits), le clic des photos ramène à la section témoignages
 * de l'accueil, exactement comme dans le hero et le footer.
 *
 * PAGES DE DEVIS DÉDIÉES PAR SERVICE
 * (demande de l'éditeur : « tous les boutons de demande de devis
 * redirigent vers la demande de devis de conception de site web.
 * Or par exemple sur la page de référencement et la page de
 * publicité Meta Ads… il s'agit d'autres services… il faut qu'on
 * crée des pages dédiées… très bien adaptées tout en concevant et
 * respectant le design du site web ») : la page s'adapte au SERVICE —
 * sur-titre, titre, introduction, bénéfices et questions * formulaire. Le variant « site » (#/demander-un-devis, défaut)
 * garde les textes historiques MOT POUR MOT.
 */
const BENEFITS: Record<ServiceDevis, string[]> = {
  site: [
    "Attirer les bons visiteurs",
    "Transformer les visiteurs en clients",
    "Présenter votre activité avec professionnalisme",
  ],
  seo: [
    "Apparaître sur les recherches de vos clients",
    "Attirer des visiteurs qualifiés, pas seulement du trafic",
    "Construire une visibilité qui dure, sans publicité",
  ],
  metaads: [
    "Toucher exactement vos clients idéaux",
    "Des campagnes pensées pour générer des ventes",
    "Un pilotage clair : budget, résultats, prochaines étapes",
  ],
};

export function DevisPage({ service = "site" }: { service?: ServiceDevis }) {
  const { t } = useT();
  /* VOLET 81 — le clic des photos du bloc d'avis ramène à la
   * section témoignages de l'accueil, comme dans le hero et le
   * footer. */
  const router = useRouter();

  /* contenus par service ; le variant « site » garde les
   * textes historiques. */
  const eyebrow =
    service === "seo"
      ? "DEMANDE DE DEVIS — RÉFÉRENCEMENT SEO"
      : service === "metaads"
        ? "DEMANDE DE DEVIS — PUBLICITÉ META ADS"
        : "DEMANDE DE DEVIS PERSONNALISÉ";
  const titre =
    service === "seo"
      ? t("Gagnez En Visibilité Sur Google Pour Attirer Plus De Clients")
      : service === "metaads"
        ? t("Transformez Facebook Et Instagram En Sources De Clients")
        : t("Optimisez Votre Site Web Pour Augmenter Vos Ventes");
  const titreGras =
    service === "seo"
      ? t("Attirer Plus De Clients")
      : service === "metaads"
        ? t("Sources De Clients")
        : t("Augmenter Vos Ventes");
  const intro =
    service === "seo"
      ? t(
          "Je positionne votre site sur Google pour qu'il attire durablement les visiteurs les plus susceptibles de devenir vos clients — sans dépendre de la publicité.",
        )
      : service === "metaads"
        ? t(
            "Je conçois et pilote vos campagnes publicitaires Facebook et Instagram pour toucher les bonnes personnes, avec un message clair et des objectifs de vente précis.",
          )
        : t(
            "Je prends des sites web obsolètes et les transforme en sites web qui attirent davantage de visiteurs, transforment ces visiteurs en clients et valorisent votre image de marque.",
          );

  const benefices = BENEFITS[service];

  const libelleAppel = t("Réservez un appel de 30 minutes");
  const [avantAppel, apresAppel] = (() => {
    const phrase = t("Vous préférez commencer par une conversation\u00A0? Réservez un appel de 30 minutes — gratuit et sans engagement.");
    const i = phrase.indexOf(libelleAppel);
    return i === -1 ? [phrase, ""] : [phrase.slice(0, i), phrase.slice(i + libelleAppel.length)];
  })();

  return (
    <>
      <section
        aria-label={t("Demande de devis personnalisé")}
        className="section-bright relative overflow-hidden pb-20 pt-[128px] sm:pb-24 sm:pt-[150px] lg:pt-[160px]"
      >
        <div className="container-site">
          <div className="mx-auto max-w-3xl text-center">
            <Reveal direction="up">
              <p className="text-eyebrow">{t(eyebrow)}</p>
            </Reveal>

            <RevealText
              as="h1"
              text={titre}
              boldText={titreGras}
              delay={0.06}
              className="text-hero-title on-paper mt-5"
            />

            <Reveal direction="up" delay={0.14}>
              <p className="text-body mx-auto mt-6 max-w-2xl on-paper-muted">
                {intro}
              </p>
            </Reveal>

          </div>

          {/* VOLET 81 — LES TROIS MENTIONS SOUS LE SOUS-TITRE, hors de
              la colonne max-w-3xl (la première ligne doit rester
              ENTIÈRE même sur ses variantes longues — SEO) : les DEUX
              PREMIÈRES mentions sur la MÊME LIGNE HORIZONTALE (la
              première à GAUCHE, la deuxième à DROITE), la TROISIÈME
              sur la ligne suivante, CENTRÉE horizontalement par
              rapport aux deux (demande de l'éditeur). Sur écran
              étroit (mobile / tablette), la première ligne se replie
              (flex-wrap) : le groupe reprend sa présentation
              EMPILÉE d'origine — coches ALIGNÉES à gauche, groupe
              centré (items-start sous lg) — puis, à partir de lg, la
              troisième se centre sous la paire (items-center). */}
          <Reveal direction="up" delay={0.18}>
            <ul className="mx-auto mt-8 flex w-fit max-w-full flex-col items-start gap-3.5 lg:items-center">
              {/* Première ligne : les mentions 1 et 2 côte à côte —
                  la première à gauche, la deuxième à droite.
                  justify-start JUSQU'À lg : quand la ligne se replie
                  (mobile / tablette), les mentions empilées gardent
                  leurs coches ALIGNÉES à gauche comme la troisième
                  (qui remplit la largeur quand son texte s'enroule) ;
                  à partir de lg, la ligne tient entière et le groupe
                  est centré (justify-center) — première à gauche,
                  deuxième à droite, exactement la demande. */}
              <li className="flex w-full flex-wrap items-center justify-start gap-x-10 gap-y-3.5 lg:justify-center">
                {benefices.slice(0, 2).map((benefit) => (
                  <span
                    key={benefit}
                    className="flex items-center gap-3 text-left text-[16px] font-medium text-[#1c1c1c]"
                  >
                    <CheckOne className="h-[26px] w-[27px] shrink-0" />
                    {t(benefit)}
                  </span>
                ))}
              </li>
              {/* Deuxième ligne : la troisième mention, centrée sous
                  les deux premières. */}
              <li className="flex items-center gap-3 text-left text-[16px] font-medium text-[#1c1c1c]">
                <CheckOne className="h-[26px] w-[27px] shrink-0" />
                {t(benefices[2])}
              </li>
            </ul>
          </Reveal>

          {/* VOLET 81 — LA MENTION CINQ ÉTOILES : le bloc d'avis
              PARTAGÉ PreuveSocialeAvis, EXACTEMENT comme dans le
              hero, la section témoignages et le footer — photos de
              profil empilées | cinq étoiles jaunes remplies au
              prorata de la moyenne réelle | note X,X/5 | — N clients
              satisfaits. Le clic des PHOTOS ramène à la section
              témoignages de l'accueil, comme dans le hero et le
              footer. tone="light" : les textes suivent le fond BLANC
              de la section (photos et étoiles gardent leurs couleurs
              originales). Sans avis publié, le bloc disparaît
              (jamais de fausse preuve sociale), comme partout. */}
          <Reveal direction="up" delay={0.22}>
            <div className="mt-8 flex justify-center">
              <PreuveSocialeAvis
                tone="light"
                onClicPhotos={() => router.navigate("accueil", "temoignages")}
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Bande gris clair pleine largeur portant la carte du formulaire —
          comme le widget GoHighLevel de sheragency.com/request-a-quote :
          bande #f5f5f5, carte blanche à ombre douce flottant dedans. */}
      <section aria-label={t("Formulaire de demande de devis")} className="section-light pb-24 pt-4 sm:pb-28">
        <div className="container-site">
          {/* Formulaire de devis — carte blanche façon sheragency
              (« New Client Application »), adapté au service. */}
          <Reveal direction="up" delay={0.26}>
            <div className="mx-auto max-w-[680px]">
              <LeadForm kind="quote" service={service} />
            </div>
          </Reveal>

          <Reveal direction="up" delay={0.3}>
            <p className="mx-auto mt-8 max-w-xl text-center text-sm on-paper-muted">
              {avantAppel}
              <a
                href="/reserver-un-appel"
                className="font-medium text-[#1c1c1c] underline underline-offset-4"
              >
                {libelleAppel}
              </a>
              {apresAppel}
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
