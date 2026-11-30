// Starts the account for the end-to-end tests: the production build (pnpm build), with an empty
// database in a temporary folder, as the Docker image runs it. In the CI the image itself is tested
// instead (E2E_COMPTE_URL, see .github/workflows/image.yml).
//
// usage: node e2e/compte.mjs   (after pnpm build)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const standalone = path.join(root, ".next/standalone");
if (!fs.existsSync(path.join(standalone, "server.js"))) {
  console.error("Lance d'abord pnpm build : les tests passent par la version de production.");
  process.exit(1);
}
// As in the Dockerfile: the standalone server serves the static files placed next to it.
fs.cpSync(path.join(root, ".next/static"), path.join(standalone, ".next/static"), { recursive: true });
fs.cpSync(path.join(root, "public"), path.join(standalone, "public"), { recursive: true });

const data = fs.mkdtempSync(path.join(os.tmpdir(), "compte-e2e-"));
const port = new URL(process.env.COMPTE_URL).port;
const child = spawn(process.execPath, ["server.js"], {
  cwd: standalone,
  stdio: "inherit",
  env: { ...process.env, NODE_ENV: "production", PORT: port, DATA_DIR: data },
});
const stop = () => {
  child.kill();
  fs.rmSync(data, { recursive: true, force: true });
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
child.on("exit", (code) => {
  fs.rmSync(data, { recursive: true, force: true });
  process.exit(code ?? 0);
});
