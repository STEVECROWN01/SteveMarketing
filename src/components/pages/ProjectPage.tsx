"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { PageHero, SectionHeading, CTAButton, CTAIcons, ReassuranceBar } from "@/components/marketing/Marketing";
import { Reveal } from "@/components/motion/Reveal";
/* L'APERÇU BUREAU EST UN VRAI
   ORDINATEUR POSÉ 3D : ComputerMockup3D — le moniteur sur son pied
   et sa plaque (style d'origine, RESTAURÉ à la demande de
   l'éditeur, volet 61 : « ramène-les à le mockup desktop qui était
   là » — l'intermède laptop du volet 60 est retiré), même famille
   que la page Réalisations. */
import { ComputerMockup3D, PhoneMockup3D } from "@/components/media/Mockups3D";
import { ProjectCard } from "@/components/marketing/ProjectCard";
/* i18n : CTA_LABELS via useContenu, textes inline et
   attributs interpolés via t()/tf().
   PORTFOLIO ÉVOLUTIF : les pages projet
   couvrent AUSSI les projets publiés depuis l'espace admin ; la
   capture mobile est OPTIONNELLE (le bureau occupe alors toute la
   largeur) ; la grille « autres projets » suit la même règle que
   l'accueil (trois → trois colonnes, quatre ou plus → deux). */
import { useContenu, useT } from "@/i18n";
import { useTousLesProjets, useCaptureLive } from "@/hooks/use-projets-admin";
import { PortfolioPage } from "./PortfolioPage";
import { SITE } from "@/lib/site";

/**
 * PAGE DE PRÉSENTATION D'UN PROJET (#/projet/<id>)
 * Structure inspirée des pages de cas client de sheragency.com :
 * titre du projet + « Voir le site en direct », section « Le Site »
 * avec les aperçus desktop et mobile, section « Autres Projets »,
 * et appel à l'action final. Contenu strictement factuel —
 * uniquement les données réelles du projet.
 */
export function ProjectPage({ projectId }: { projectId: string }) {
  const { t, tf } = useT();
  const { CTA_LABELS } = useContenu();
  const { projets: PROJECTS, chargement } = useTousLesProjets();
  const index = PROJECTS.findIndex((p) => p.id === projectId);
  /* VOLET 82 — RÈGLES DES HOOKS : useCaptureLive est appelé AVANT
   * tout retour conditionnel (exigence des règles des hooks) ;
   * l'identifiant est NULL quand le projet est inconnu ou que la
   * liste est en chargement — le hook reste alors inactif (aucun
   * sondage, aucune capture). */
  const captureLive = useCaptureLive(index === -1 ? null : projectId);
  /* identifiant ADMIN en cours de chargement : écran
     d'attente discret ; identifiant définitivement inconnu : repli
     sur la liste des réalisations (comportement historique). */
  if (index === -1) {
    if (chargement) {
      return (
        <div className="flex min-h-[60svh] items-center justify-center" aria-hidden="true">
          <Loader2 className="h-7 w-7 animate-spin text-[#e4e4e4]/70" />
        </div>
      );
    }
    return <PortfolioPage />;
  }
  const project = PROJECTS[index];
  const others = PROJECTS.filter((p) => p.id !== projectId);

  /* VOLET 60 — LES MOCKUPS EN TEMPS RÉEL (demande de l'éditeur :
   * « j'ai récemment effectué des modifications sur le site [d'un
   * projet]… je vois que ça garde la version ancienne. Ça doit être
   * automatisé en temps réel ») : le serveur recapture
   * périodiquement le site réel du projet ; cette page sonde son
   * état (au montage, toutes les 20 s, au retour sur l'onglet) et
   * sert la capture automatique dès qu'elle existe — par l'API,
   * avec le JETON de fraîcheur ?v=<instant> : quand une recapture
   * atterrit, l'image change SANS RECHARGEMENT. Les projets
   * STATIQUES comme les projets admin y passent ; sans capture
   * automatique, les images d'origine du projet sont servies.
   * VOLET 82 : le hook est appelé PLUS HAUT, avant les retours
   * conditionnels (règles des hooks) — voir captureLive en tête
   * de composant. */
  const srcDesktop = captureLive
    ? `/api/projects/${encodeURIComponent(project.id)}/desktop?v=${captureLive.instant}`
    : project.desktop;
  const srcMobile =
    project.mobile && captureLive
      ? `/api/projects/${encodeURIComponent(project.id)}/mobile?v=${captureLive.instant}`
      : project.mobile;
  const largeurDesktop = captureLive?.largeurDesktop ?? project.largeurDesktop ?? 1440;
  const hauteurDesktop = captureLive?.hauteurDesktop ?? project.hauteurDesktop ?? 900;
  const largeurMobile = captureLive?.largeurMobile ?? project.largeurMobile ?? 390;
  const hauteurMobile = captureLive?.hauteurMobile ?? project.hauteurMobile ?? 844;

  return (
    <>
      {/* ---------- En-tête du projet ---------- */}
      <PageHero
        eyebrow={tf("PROJETS RÉALISÉS · PROJET {num}", { num: String(index + 1).padStart(2, "0") })}
        title={project.name}
        intro={project.description}
      >
        <div className="flex flex-col gap-3.5 sm:flex-row sm:flex-wrap">
          <CTAButton
            action={{ kind: "external", url: project.url }}
            variant="secondary"
            size="lg"
            icon={CTAIcons.works}
            ariaLabel={tf("{cta} — {name} (nouvel onglet)", { cta: project.cta, name: project.name })}
          >
            {project.cta}
          </CTAButton>
          <CTAButton
            action={{ kind: "page", page: "devis" }}
            variant="ghostLight"
            size="lg"
            icon={CTAIcons.quote}
          >
            {CTA_LABELS.devis}
          </CTAButton>
        </div>
        <ReassuranceBar className="mt-6" />
      </PageHero>

      {/* ---------- Le site : aperçus ---------- */}
      <section
        id="le-site"
        aria-labelledby="le-site-titre"
        className="section-light bg-grid-light scroll-mt-20 py-16 sm:py-20 lg:py-24"
      >
        <div className="container-site">
          <SectionHeading
            eyebrow={t("LE SITE")}
            title={t("Le site, tel qu'il est en ligne.")}
            tone="light"
          />
          <Reveal direction="up" delay={0.15}>
            <p className="text-body mt-6 max-w-2xl on-paper-muted">
              {tf("{category}. Voici les aperçus de la version publiée — l'aperçu bureau et l'aperçu mobile, côte à côte.", { category: project.category })}
            </p>
          </Reveal>

              {/* VOLET 60 — L'ORDINATEUR ET LE SMARTPHONE, JAMAIS PLUS
              GRANDS QUE L'ÉCRAN DU VISITEUR (demande de l'éditeur : « il
              faut que la taille du mockup ne dépasse pas la taille de
              l'écran… il faut que ça suffise exactement à la taille
              d'écran mais quand même avec de léger espace entre le
              top de l'écran et le mockup ainsi qu'entre le bottom de
              l'écran et le mockup ») : chaque scène porte sa classe
              .mockup-ajuste-ecran / -tel (globals.css) — la largeur
              de l'appareil est plafonnée pour que sa hauteur totale
              (capture + châssis + socle) tienne dans la fenêtre du
              visiteur (100svh − 170 px, ~85 px de léger espace en
              haut et en bas) ; plafonnés ensemble, les DEUX appareils
              gardent LA MÊME HAUTEUR (demande permanente de
              l'éditeur : « la hauteur du mockup téléphone doit être
              à la même hauteur que le mockup desktop »). Sur bureau,
              la part lg du téléphone est l'équation d'égalité des
              hauteurs pour l'ORDINATEUR POSÉ (volet 61) — constante
              calibrée par mesure navigateur headless (voir
              .mockup-ajuste-ecran de globals.css). En dessous de lg,
              la colonne empilée d'origine est conservée (téléphone
              sous l'ordinateur, pleine largeur puis 1/3, plafonné à
              la fenêtre). */}
          <div
            className={`mt-12 flex flex-col gap-8 ${
              project.mobile ? "lg:flex-row lg:items-center lg:gap-12" : ""
            }`}
          >
            <Reveal direction="up" delay={0.1} className="min-w-0 flex-1">
              {/* Aperçu bureau — VRAI ORDINATEUR POSÉ 3D (volet 61 :
                  RETOUR au moniteur d'origine, demande de l'éditeur :
                  « ramène-les à le mockup desktop qui était là »),
                  légèrement tourné vers le smartphone qui
                  l'accompagne, redressement face au visiteur au
                  survol. Capture en COULEUR permanente — TEMPS RÉEL
                  (volet 60) : l'API sert la capture automatique la
                  plus récente du site réel, dimensions comprises. */}
              <ComputerMockup3D
                src={srcDesktop}
                alt={tf("Aperçu desktop du site {name}", { name: project.name })}
                width={largeurDesktop}
                height={hauteurDesktop}
                face="droite"
                priority
                sizes="(max-width: 640px) 92vw, (max-width: 1024px) 80vw, 760px"
                className="mockup-ajuste-ecran"
              />
            </Reveal>
            {project.mobile ? (
              <Reveal
                direction="left"
                delay={0.2}
                /* PLAFONNÉ partout (volet 60) : .mockup-ajuste-
                   ecran-tel borne la hauteur du téléphone à la
                   fenêtre du visiteur. La LARGEUR lg est l'équation
                   d'égalité des hauteurs AVEC L'ORDINATEUR POSÉ
                   (pre-volet 60, restaurée volet 61 — la pente 62,5 %
                   suit le ratio 1440×900 de la capture bureau, la
                   constante 45 px et le diviseur 2,789 absorbent les
                   châssis : les DEUX appareils gardent LA MÊME
                   HAUTEUR à toute largeur de conteneur, écart
                   résiduel 0 px mesuré sur 1024→1920 ; quand un
                   plafond d'écran s'applique (fenêtre basse), il
                   recale les DEUX appareils à 100svh − 170 px). */
                className="mx-auto w-full max-w-[300px] sm:mx-0 sm:w-1/3 sm:max-w-none lg:w-[calc((62.5%_+_45px)/2.789)]"
              >
                {/* Aperçu mobile — VRAI SMARTPHONE 3D, lui aussi EN
                    TEMPS RÉEL (volet 60). Il fait face à l'ordinateur
                    qui l'accompagne et se redresse au survol. OPTIONNEL
                    (projet admin sans capture mobile → seul l'aperçu
                    bureau est affiché). */}
                <PhoneMockup3D
                  src={srcMobile ?? ""}
                  alt={tf("Aperçu mobile du site {name}", { name: project.name })}
                  width={largeurMobile}
                  height={hauteurMobile}
                  face="gauche"
                  sizes="(max-width: 640px) 92vw, (max-width: 1023px) 32vw, 250px"
                  className="mockup-ajuste-ecran-tel"
                />
              </Reveal>
            ) : null}
          </div>

          <Reveal direction="up" delay={0.25}>
            <div className="mt-12">
              <CTAButton
                action={{ kind: "external", url: project.url }}
                variant="secondary"
                size="lg"
                icon={CTAIcons.works}
                ariaLabel={tf("{cta} — {name} (nouvel onglet)", { cta: project.cta, name: project.name })}
              >
                {project.cta}
              </CTAButton>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Autres projets ---------- */}
      <section
        aria-labelledby="autres-projets-titre"
        className="section-bright relative py-16 sm:py-20 lg:py-24"
      >
        {/* VOLET 64 — la lueur « glace » est retirée ici aussi : le
            fond de la grille des autres projets redevient NET (la
            lueur bleue/blanche rendait les captures floues). */}
        <div className="container-site">
          <SectionHeading
            eyebrow={t("PROJETS RÉALISÉS")}
            title={t("Découvrez les autres réalisations.")}
            tone="light"
          />
          {/* même règle que l'accueil : TROIS cartes →
              trois colonnes ; QUATRE ou plus → deux par ligne.
              précision : mêmes PLAFONDS DE
              LARGEUR que la section « PROJETS RÉALISÉS » de l'accueil
              (mockups plus petits sur tablette et bureau, demande de
              l'éditeur) — la grille était ici pleine largeur du
              conteneur (cartes jusqu'à ~600 px).
              même remontée « légère » que
              l'accueil (+8 % : 760/950 et 640/860). */}
          <div
            className={`mx-auto mt-12 grid w-full gap-6 ${
              others.length === 3
                ? "md:max-w-[760px] md:grid-cols-3 lg:max-w-[950px]"
                : "md:max-w-[640px] md:grid-cols-2 lg:max-w-[860px]"
            }`}
          >
            {others.map((other) => (
              <ProjectCard key={other.id} project={other} index={PROJECTS.indexOf(other)} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Conversion finale ---------- */}
      <section
        aria-labelledby="projet-cta-titre"
        className="section-deep relative overflow-hidden py-20 sm:py-24 lg:py-28"
      >
        <div className="bg-grid-dark absolute inset-0" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e4e4e4] opacity-[0.08] blur-[130px]"
        />
        <div className="container-site relative text-center">
          <Reveal direction="up">
            <p className="text-eyebrow">{t("IL EST TEMPS DE DONNER UNE NOUVELLE DIMENSION À VOTRE ACTIVITÉ")}</p>
          </Reveal>
          <Reveal direction="up" delay={0.08}>
            <h2 id="projet-cta-titre" className="text-section-title mx-auto mt-5 max-w-3xl text-white">
              {t("Votre projet peut être la prochaine réalisation.")}
            </h2>
          </Reveal>
          <Reveal direction="up" delay={0.16}>
            <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:flex-wrap">
              <CTAButton
                action={{ kind: "calendly" }}
                variant="secondary"
                size="lg"
                icon={CTAIcons.calendar}
                ariaLabel={tf("Réserver un appel de 30 minutes sur Calendly — {calendlyMention}", { calendlyMention: SITE.calendlyMention })}
          arrow="up-right"
        >
                {CTA_LABELS.appel}
              </CTAButton>
              <CTAButton
                action={{ kind: "page", page: "devis" }}
                variant="ghostLight"
                size="lg"
                icon={CTAIcons.quote}
              >
                {CTA_LABELS.devis}
              </CTAButton>
            </div>
          </Reveal>
          <Reveal direction="fade" delay={0.24}>
            <ReassuranceBar className="mt-8 justify-center" />
          </Reveal>
        </div>
      </section>
    </>
  );
}
