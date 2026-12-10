import { useEffect } from "react";
import type { Decorator, Preview } from "@storybook/react-vite";
import { Toaster } from "sonner";
import { ACCENTS, accentVars } from "../src/accents";
import { route } from "../src/next-navigation";
import "./preview.css";

/**
<<<<<<< HEAD
 * Toolbar menus: the theme (system, day, night) and the app whose accent is shown.
 * A third menu sets data-motion (Réglages › Animations). The theme is set with data-theme on <html>, exactly as Réglages does in every app.
 */
const withTheme: Decorator = (Story, ctx) => {
  const theme = ctx.globals.theme as "system" | "light" | "dark";
  const motion = ctx.globals.motion as "system" | "reduce" | "full";
=======
 * Two toolbar menus: the theme (system, day, night) and the app whose accent is shown.
 * The theme is set with data-theme on <html>, exactly as Réglages does in every app.
 */
const withTheme: Decorator = (Story, ctx) => {
  const theme = ctx.globals.theme as "system" | "light" | "dark";
>>>>>>> origin/main
  const app = ACCENTS.find((a) => a.id === ctx.globals.accent) ?? ACCENTS[0];
  route.pathname = (ctx.parameters.pathname as string) ?? "/admin";

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") delete root.dataset.theme;
    else root.dataset.theme = theme;
<<<<<<< HEAD
    // Réglages › Animations, as in the apps (src/lib/motion.ts).
    if (motion === "system") delete root.dataset.motion;
    else root.dataset.motion = motion;
=======
>>>>>>> origin/main

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const night = theme === "dark" || (theme === "system" && media.matches);
      for (const k of ["--accent", "--accent-ink", "--accent-soft"]) root.style.removeProperty(k);
      // The hub's own accent comes from globals.css: only the other apps are set inline.
      if (app.id !== "compte") for (const [k, v] of Object.entries(accentVars(night ? app.night : app.day, night))) root.style.setProperty(k, v);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
<<<<<<< HEAD
  }, [theme, motion, app]);
=======
  }, [theme, app]);
>>>>>>> origin/main

  return (
    <>
      <Story />
      <Toaster position="bottom-center" toastOptions={{ className: "!rounded-xl !border-line-strong !bg-surface !text-ink !shadow-card !font-sans" }} />
    </>
  );
};

const preview: Preview = {
  decorators: [withTheme],
  globalTypes: {
    theme: {
      description: "Jour ou nuit",
      toolbar: {
        title: "Thème",
        icon: "mirror",
        items: [
          { value: "system", title: "Auto (système)", icon: "browser" },
          { value: "light", title: "Jour", icon: "sun" },
          { value: "dark", title: "Nuit", icon: "moon" },
        ],
        dynamicTitle: true,
      },
    },
<<<<<<< HEAD
    motion: {
      description: "Réglages › Animations",
      toolbar: {
        title: "Animations",
        icon: "play",
        items: [
          { value: "system", title: "Auto (système)" },
          { value: "full", title: "Complètes" },
          { value: "reduce", title: "Réduites" },
        ],
        dynamicTitle: true,
      },
    },
=======
>>>>>>> origin/main
    accent: {
      description: "Accent du logiciel",
      toolbar: {
        title: "Logiciel",
        icon: "paintbrush",
        items: ACCENTS.map((a) => ({ value: a.id, title: a.name, right: a.day.accent })),
        dynamicTitle: true,
      },
    },
  },
<<<<<<< HEAD
  initialGlobals: { theme: "light", motion: "system", accent: "compte" },
=======
  initialGlobals: { theme: "light", accent: "compte" },
>>>>>>> origin/main
  parameters: {
    layout: "padded",
    controls: { expanded: true },
    backgrounds: { disable: true },
    a11y: { test: "todo" },
    options: {
<<<<<<< HEAD
      storySort: { order: ["Bienvenue", "Fondations", ["Couleurs", "Accents de la suite", "Typographie", "Forme et espace", "Mouvement", "Icônes"], "Composants", "Modèles"] },
=======
      storySort: { order: ["Bienvenue", "Fondations", ["Couleurs", "Accents de la suite", "Typographie", "Forme et espace", "Mouvement"], "Composants", "Modèles"] },
>>>>>>> origin/main
    },
  },
};

export default preview;
