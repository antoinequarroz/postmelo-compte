import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import type { StorybookConfig } from "@storybook/react-vite";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/**
 * The Storybook of the PostMelo suite. It never copies the hub's code: tokens (../src/app/globals.css)
 * and components (../src/components) are read where they live, so the catalogue and the apps cannot drift.
 */
const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-themes", "@storybook/addon-a11y"],
  // The suite's pictos (public/<slug>/…, public/_compte/brand/…) are served as in the hub.
  staticDirs: ["../../public"],
  core: { disableTelemetry: true },
  async viteFinal(config) {
    config.plugins = [...(config.plugins ?? []), tailwindcss()];
    config.resolve ??= {};
    config.resolve.alias = [
      // The "@/…" imports of the hub.
      { find: /^@\//, replacement: at("../../src/") + "/" },
      // Next.js is not here: links and the router are swapped for small stand-ins.
      { find: /^next\/link$/, replacement: at("../src/next-link.tsx") },
      { find: /^next\/navigation$/, replacement: at("../src/next-navigation.ts") },
      // One React only: the hub's files would otherwise load the copy of ../node_modules.
      { find: /^react$/, replacement: at("../node_modules/react") },
      { find: /^react\/(.*)$/, replacement: at("../node_modules/react") + "/$1" },
      { find: /^react-dom$/, replacement: at("../node_modules/react-dom") },
      { find: /^react-dom\/(.*)$/, replacement: at("../node_modules/react-dom") + "/$1" },
      { find: /^(clsx|lucide-react|sonner)$/, replacement: at("../node_modules") + "/$1" },
    ];
    return config;
  },
};

export default config;
