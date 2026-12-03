"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { useRouter } from "@/components/router-context";

/**
 * DÉFILEMENT FLUIDE : le site public défile aussi souplement que
 * sheragency.com — même lorsqu'on lance un défilement d'un coup et
 * qu'on relâche la souris, la page continue sur son élan au lieu
 * de s'arrêter net. Lenis intercepte la molette et anime scrollTop
 * avec une inertie douce.
 *
 * - Désactivé quand « prefers-reduced-motion » est actif (le
 *   défilement natif, instantané, est alors la bonne réponse) ;
 * - le menu plein écran STOPPE Lenis pendant son ouverture (événement
 *   « app:lenis-control » émis par le header) — le fond ne défile pas
 *   derrière l'overlay ;
 * - DÉTRUIT sur l'espace administrateur : l'interception de la
 *   molette par Lenis empêchait de faire défiler le panneau vertical,
 *   les dropdowns et les modales du back office avec la roulette
 *   (demande de l'éditeur : « lorsqu'on pointe le curseur à
 *   l'intérieur et qu'on utilise la roulette, ça ne défile pas »).
 *   Le back-office retrouve le défilement NATIF du navigateur — la
 *   molette fonctionne partout ; Lenis revient dès qu'on retourne
 *   sur le site public.
 */
export function SmoothScroll() {
  const { page } = useRouter();
  const actif = page !== "admin";

  useEffect(() => {
    if (!actif) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    // Contrôle externe (ouverture du menu plein écran).
    const onControl = (e: Event) => {
      const detail = (e as CustomEvent<"stop" | "start">).detail;
      if (detail === "stop") lenis.stop();
      else lenis.start();
    };
    window.addEventListener("app:lenis-control", onControl as EventListener);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("app:lenis-control", onControl as EventListener);
      lenis.destroy();
    };
  }, [actif]);

  return null;
}
