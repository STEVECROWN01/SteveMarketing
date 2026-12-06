"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { useRouter } from "@/components/router-context";
import { Reveal } from "@/components/motion/Reveal";
import { MonoImage, DirectionalIcon } from "@/components/media/Media";
/* i18n : libellés du bouton et attributs alt/aria-label
   interpolés via t()/tf() — les données du projet viennent du parent
   (déjà traduites quand il utilise useSite()). */
import { useT } from "@/i18n";

/**
 * Carte de réalisation — présentation calquée sur la section
 * « Websites We Created » de sheragency.com : grande capture * site, nom du projet, bouton « Voir Le Projet ». La carte entière
 * et le bouton mènent à la page de présentation du projet
 * (route #/projet/<id>), comme les fiches de la référence.
 */

export interface Project {
  id: string;
  name: string;
  category: string;
  description: string;
  cta: string;
  url: string;
  desktop: string;
  /* les projets créés depuis l'espace admin n'ont pas
     de variante @2x — les champs deviennent OPTIONNELS, la capture
     simple est servie (et porte ses propres dimensions). */
  desktop2x?: string;
  mobile?: string;
  mobile2x?: string;
  largeurDesktop?: number;
  hauteurDesktop?: number;
}

export function ProjectCard({
  project,
  index,
  couleurOriginale = false,
}: {
  project: Project;
  index: number;
  /** VOLET 62 — la capture s'affiche dans ses COULEURS
   * D'ORIGINE sur tous les écrans, mobile et bureau (demande de
   * l'éditeur : « dans toutes les sections restantes de l'accueil
   * là où il y a des images, les images doivent être en couleur
   * originale… exclusivement leurs couleurs originales sur tous
   * les appareils ») — posé par la section Réalisations de
   * L'ACCUEIL ; les autres pages qui réutilisent la carte gardent
   * le comportement d'origine (noir et blanc au repos, couleur au
   * survol). */
  couleurOriginale?: boolean;
}) {
  const router = useRouter();
  const { t, tf } = useT();

  const goProject = (e: React.MouseEvent) => {
    e.preventDefault();
    router.navigate("projet", project.id);
  };

  return (
    <Reveal direction="up" delay={index * 0.06} as="article" className="h-full">
      <a
        href={`/projet/${project.id}`}
        onClick={goProject}
        aria-label={tf("Voir Le Projet — {name}", { name: project.name })}
        /* LE VERRE TRANSPARENT QUITTE LE
           MOCKUP (demande de l'éditeur : « le mockup des projets
           est un peu flou (…) genre avec une vignette blanche qui
           rend ça flou. Ce n'est pas bien (…) on va juste mettre la
           partie en dessous qui présente et qui affiche les boutons
           et le texte seulement en place ») : l'effet « ice » ne
           couvre plus la CAPTURE — elle est rendue à sa qualité
           d'origine, sans voile, sans flou d'arrière-plan, sans
           reflet diagonal ; seule la ZONE DU BAS (nom, catégorie,
           bouton) garde le verre dépoli (voir .carte-ice-bas dans
           globals.css). Le contour et l'ombre au survol restent. */
        className="group media-group carte-nette flex h-full flex-col overflow-hidden rounded-2xl bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_-35px_rgba(28,28,28,0.4)]"
      >
        {/* Capture du site — COUVRE LA CARTE de gauche à droite et
            au top : plein cadre,
            sans marge ni arrondi propre (la carte rogne les coins
            hauts). Sur bureau : noir et blanc au repos, la couleur
            se révèle + zoom léger au survol de la carte ; sur
            tablette et mobile : couleur d'origine directe.
            VOLET 62 : `couleurOriginale` (section Réalisations de
            l'accueil) affiche la capture dans ses couleurs
            d'origine sur TOUS les écrans. */}
        <MonoImage
          src={project.desktop}
          src2x={project.desktop2x}
          alt={tf("Aperçu du site {name}", { name: project.name })}
          width={project.largeurDesktop ?? 1440}
          height={project.hauteurDesktop ?? 900}
          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 420px"
          src2xWidth={1920}
          color={couleurOriginale}
          className="border-b border-[#e4e4e4]/60"
        />

        {/* Nom du projet + bouton — seuls ces contenus gardent les
            marges intérieures de la carte. c'est ici,
            SEULEMENT ici, que vit le verre dépoli (le mockup
            au-dessus reste net). */}
        <div className="carte-ice-bas flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-eyebrow">{tf("Projet {num}", { num: String(index + 1).padStart(2, "0") })}</p>
              <h3 className="text-card-title mt-2 text-[#1c1c1c]">{project.name}</h3>
              <p className="mt-1 text-sm text-[#525252]">{project.category}</p>
            </div>
            <DirectionalIcon className="hidden shrink-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:flex" />
          </div>

          {/* Bouton « Voir Le Projet » — VOLET 61, chasse aux ghost
              buttons : la carte vit sur une section CLAIRE
              (section-bright) — le bouton blanc devenait invisible ;
              il porte désormais le style NOIR (corps #000000, texte
              blanc, remplissage #3c3c3c au survol), comme toutes les
              actions secondaires des sections claires. */}
          <div className="mt-auto pt-6">
            <span
              aria-hidden="true"
              className="group/btn btn-fill inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full border border-[#e4e4e4]/30 bg-[#000000] px-6 py-3.5 text-sm font-medium tracking-[0.01em] text-white transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 [&::before]:bg-[#3c3c3c]"
            >
              {t("Voir Le Projet")}
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1"
              />
            </span>
          </div>
        </div>
      </a>
    </Reveal>
  );
}
