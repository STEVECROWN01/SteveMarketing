"use client";

import Link from "next/link";
import { CompassIcon, HomeIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

/**
 * PAGE 404 PERSONNALISÉE — SHADCN/UI (VOLET 75, demande de l'éditeur :
 * « c'est pour avoir une page 404 personnalisée que je t'ai envoyé un
 * prompt spécifique sur le design de cette page-là »).
 *
 * Design EXACT du prompt :
 * - le « 404 » GÉANT en typographie serrée, dont le BAS DU NOMBRE SE
 *   FOND DANS LA PAGE via les masques linéaires natifs de Tailwind v4
 *   (mask-b-from-20% mask-b-to-80% : plein en haut, fondu progressif
 *   sur la portion basse) ;
 * - le bloc Empty officiel shadcn (EmptyHeader / EmptyTitle /
 *   EmptyDescription / EmptyContent) pour le titre, la description
 *   et la zone d'action ;
 * - DEUX BOUTONS « asChild » (Radix Slot) : icônes lucide
 *   HomeIcon et CompassIcon ;
 * - les href du prompt (« # ») sont remplacés par les VRAIES
 *   destinations du site, en français : « Retour à l'accueil » → /
 *   (la racine, point d'entrée de toute la navigation) et
 *   « Explorer » → /realisations (la page Portfolio, vitrine des
 *   travaux).
 *
 * Fond : le jeton --background du site (#1c1c1c) — la page 404 vit
 * dans la même enveloppe visuelle sombre que le reste du site, sans
 * header ni pied de page, plein écran.
 */
export function NotFound2() {
  return (
    /* .page-404 : réserve la place du bandeau de consentement sur
       téléphone tant qu'il est visible (voir VOLET 75 dans
       globals.css) — le contenu se recentre au-dessus, jamais
       dessous. */
    <div className="page-404 bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      {/* « 404 » GÉANT — le bas se fond dans le fond de la page
          (masque linéaire Tailwind v4 : de 20 % à 80 % de la
          hauteur). Sora (font-display du site), graisse forte,
          interlettrage resserré. */}
      <h1 className="font-display mask-b-from-20% mask-b-to-80% text-foreground text-[clamp(5.5rem,22vw,20rem)] leading-none font-bold tracking-tighter select-none">
        404
      </h1>

      <Empty>
        <EmptyHeader>
          <EmptyTitle>Page introuvable</EmptyTitle>
          <EmptyDescription>
            La page que vous cherchez n&apos;existe pas — ou a changé d&apos;adresse.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild size="lg">
            <Link href="/">
              <HomeIcon />
              Retour à l&apos;accueil
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/realisations">
              <CompassIcon />
              Explorer
            </Link>
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  );
}
