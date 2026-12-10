import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // New React Compiler rules (eslint-config-next 16). The compiler is not switched on here, and the
    // flagged spots are deliberate: data loaded when a panel mounts, the demos' animation refs, the
    // date in a server page. Shown as warnings, to be cleaned up when the compiler is turned on.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/purity": "warn",
    },
  },
  {
    // Charte, chapitre 14 : une icône s'appelle par son sens, via components/icons.tsx.
    // Les maquettes des démos et du site dessinent les apps elles-mêmes et gardent leurs glyphes.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/icons.tsx", "src/components/demos/**", "src/components/landing/mocks.tsx", "src/components/landing/hero.tsx", "src/lib/product-pages.ts"],
    rules: {
      "no-restricted-imports": ["error", { paths: [{ name: "lucide-react", message: "Utilise <Icon name> ou icons de @/components/icons (charte, chapitre 14)." }] }],
    },
  },
  globalIgnores(["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts", "video/**", "design/**"]),
]);
