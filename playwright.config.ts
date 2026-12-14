import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests: a real browser goes through every way in, against the production build
 * (pnpm build, then pnpm e2e), with an empty database and a pretend tool of the suite.
 *
 * In the CI, the Docker image itself is tested: E2E_COMPTE_URL points at the running container,
 * started with the same variables as `compteEnv` below (.github/workflows/image.yml).
 *
 * Two tools stand in for the real ones: Lamio, a pretend tool on openid-client that shows all it
 * receives (e2e/outil.mjs), and Cairn, the demo built on clients/compte.ts (exemples/outil-demo.ts).
 *
 * The files run one after the other, in the order of a real start: the first account (and its
 * second factor), then the invitation of a member, the tools, and the ways out.
 */
export const COMPTE_URL = process.env.E2E_COMPTE_URL ?? "http://localhost:3100";
export const OUTIL_URL = "http://localhost:3200";
export const DEMO_URL = "http://localhost:3300";
/** The secrets shared by the account and the two tools. Test values, never used elsewhere. */
export const OUTIL_SECRET = "secret-de-test-e2e-secret-de-test-e2e";
export const DEMO_SECRET = "secret-de-demo-e2e-secret-de-demo-e2e";

const compteEnv = {
  COMPTE_URL,
  AUTH_SECRET: "e2e-secret-e2e-secret-e2e-secret-e2e-secret",
  LAMIO_URL: OUTIL_URL,
  LAMIO_CLIENT_SECRET: OUTIL_SECRET,
  CAIRN_URL: DEMO_URL,
  CAIRN_CLIENT_SECRET: DEMO_SECRET,
  // Cairn (the demo tool on clients/compte.ts) listens for back-channel logout.
  CAIRN_BACKCHANNEL_LOGOUT: "1",
};

export default defineConfig({
  testDir: "e2e",
  // One server, one database: the stories follow each other.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Some steps wait for the next 30-second window of the authenticator app.
  timeout: 120_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: COMPTE_URL,
    ...devices["Desktop Chrome"],
    locale: "fr-CH",
    timezoneId: "Europe/Zurich",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Set E2E_CHROMIUM to use a Chromium already on the machine.
    launchOptions: process.env.E2E_CHROMIUM ? { executablePath: process.env.E2E_CHROMIUM } : {},
  },
  projects: [
    { name: "premier-compte", testMatch: "01-*.spec.ts" },
    { name: "invitation", testMatch: "02-*.spec.ts", dependencies: ["premier-compte"] },
    { name: "outils", testMatch: "03-*.spec.ts", dependencies: ["invitation"] },
    { name: "sorties", testMatch: "04-*.spec.ts", dependencies: ["outils"] },
  ],
  webServer: [
    ...(process.env.E2E_COMPTE_URL
      ? []
      : [{ command: "node e2e/compte.mjs", url: `${COMPTE_URL}/api/demarrage`, env: compteEnv, reuseExistingServer: false, timeout: 60_000, stdout: "pipe" as const }]),
    { command: "node e2e/outil.mjs", url: `${OUTIL_URL}/sante`, env: { COMPTE_URL, OUTIL_SECRET, OUTIL_PORT: "3200" }, reuseExistingServer: false, timeout: 30_000 },
    {
      command: "node --experimental-strip-types exemples/outil-demo.ts",
      url: DEMO_URL,
      env: { COMPTE_URL, COMPTE_CLIENT_ID: "cairn", COMPTE_CLIENT_SECRET: DEMO_SECRET, APP_URL: DEMO_URL },
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});
