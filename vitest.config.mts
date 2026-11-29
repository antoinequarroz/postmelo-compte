import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  // The admin pages are called in test/security.test.ts: their JSX is compiled as Next.js does it.
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      // The "@/…" imports of tsconfig.json.
      "@": at("./src"),
      // "server-only" refuses to load outside Next: the tests swap it for nothing.
      "server-only": at("./test/server-only.ts"),
    },
  },
});
