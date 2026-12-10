/**
 * PostMelo · Mouvement côté JavaScript (charte, chapitre 14).
 * Mêmes valeurs que motion.css, pour les cas que CSS ne couvre pas :
 * gestes, glisser-déposer, défilement du site public (bibliothèque `motion`, ex-framer-motion).
 * Dans les apps, CSS d'abord : n'importer `motion` que pour un geste ou un défilement lié.
 */
"use client";

import { useSyncExternalStore } from "react";
import { MOTION_KEY } from "./theme-script";

export const duration = {
  instant: 0.1,
  fast: 0.15,
  base: 0.22,
  slow: 0.32,
  slower: 0.5,
  story: 1,
} as const;

export const ease = {
  out: [0.23, 1, 0.32, 1],
  in: [0.55, 0, 1, 0.45],
  inOut: [0.77, 0, 0.175, 1],
  drawer: [0.32, 0.72, 0, 1],
} as const;

/** Ressorts amortis, jamais de rebond (bounce 0). `motion` : transition={spring.ui} */
export const spring = {
  ui: { type: "spring", visualDuration: 0.32, bounce: 0 },     // feuille, carte relâchée
  gesture: { type: "spring", visualDuration: 0.45, bounce: 0 }, // après un balayage rapide
} as const;

export const move = { xs: 4, sm: 8, md: 16, lg: 32 } as const;
export const stagger = { app: 0.04, story: 0.08, max: 8 } as const;

/** Vrai si le système ou Réglages demande moins de mouvement (data-motion sur <html>). */
function subscribe(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mo = new MutationObserver(cb);
  mq.addEventListener("change", cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    mq.removeEventListener("change", cb);
    mo.disconnect();
  };
}
function snapshot() {
  const forced = document.documentElement.dataset.motion;
  if (forced === "reduce") return true;
  if (forced === "full") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}

export type MotionPreference = "system" | "reduce" | "full";

/** Le choix fait dans Réglages (pas l'état effectif : voir useReducedMotion). */
export function useMotionPreference(): MotionPreference {
  return useSyncExternalStore(
    subscribe,
    () => {
      const m = document.documentElement.dataset.motion;
      return m === "reduce" || m === "full" ? m : "system";
    },
    () => "system",
  );
}

/** Réglage Animations : "system" | "reduce" | "full", stocké comme le thème. */
export function setMotionPreference(pref: MotionPreference) {
  if (pref === "system") delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = pref;
  try {
    if (pref === "system") localStorage.removeItem(MOTION_KEY);
    else localStorage.setItem(MOTION_KEY, pref);
  } catch {}
}

/** Bascule jour/nuit en fondu enchaîné (View Transitions), instantanée si mouvement réduit. */
export function switchTheme(apply: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  if (!doc.startViewTransition || snapshot()) return apply();
  document.documentElement.classList.add("theme-switching");
  doc.startViewTransition(apply).finished.finally(() => document.documentElement.classList.remove("theme-switching"));
}

/** Site public : ajoute .is-in aux éléments .reveal quand 20 % sont visibles, une seule fois. */
export function observeReveal(root: ParentNode = document) {
  const els = root.querySelectorAll<HTMLElement>(".reveal:not(.is-in)");
  if (snapshot()) {
    els.forEach((el) => el.classList.add("is-in"));
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    }),
    { threshold: 0.2 },
  );
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
