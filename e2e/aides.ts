import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { type Browser, type BrowserContext, expect, type Page, test as base } from "@playwright/test";

/**
 * Each browser comes from its own address (X-Forwarded-For, as Caddy writes it): the limits on
 * sign-in tries stay on, as in production, without the tests of one file using up those of another.
 */
export const address = () => `198.51.${crypto.randomInt(0, 256)}.${crypto.randomInt(1, 255)}`;

export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => provide({ "x-forwarded-for": address() }),
});
export { expect };

/** Another browser (another device), from another address. */
export async function newDevice(browser: Browser, ip = address()): Promise<BrowserContext> {
  return browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": ip } });
}

// ---- What one file leaves to the next (the accounts made along the way)

type Person = { name: string; email: string; password: string; totpSecret?: string; backupCodes?: string[] };
type State = { admin?: Person; member?: Person; lastTotpStep?: Record<string, number> };

const STATE = path.join(__dirname, ".etat", "etat.json");

export function readState(): State {
  try {
    return JSON.parse(fs.readFileSync(STATE, "utf8")) as State;
  } catch {
    return {};
  }
}
export function saveState(change: Partial<State>) {
  fs.mkdirSync(path.dirname(STATE), { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify({ ...readState(), ...change }, null, 2));
}
export function resetState() {
  fs.rmSync(STATE, { force: true });
}
export function person(key: "admin" | "member"): Person {
  const p = readState()[key];
  if (!p) throw new Error(`Aucun compte « ${key} » : les fichiers précédents n'ont pas tourné.`);
  return p;
}

// ---- The authenticator app (RFC 6238, as 1Password or Google Authenticator compute it)

function base32(input: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of input.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export function totpAt(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", base32(secret)).update(counter).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/**
 * The code the app shows now. A code is never typed twice (the service refuses a code already
 * used): when this window's code was already used, this waits for the next one, as a person would.
 */
export async function freshCode(secret: string) {
  const used = readState().lastTotpStep ?? {};
  let step = Math.floor(Date.now() / 30_000);
  // Not in the last 2 seconds of a window: the code would expire on its way.
  if (Date.now() % 30_000 > 28_000) step += 1;
  if (used[secret] !== undefined && step <= used[secret]) step = used[secret] + 1;
  const wait = step * 30_000 + 500 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  saveState({ lastTotpStep: { ...used, [secret]: step } });
  return totpAt(secret, step);
}

/** A code that is surely wrong: none of the codes accepted around now. */
export function wrongCode(secret: string) {
  const now = Math.floor(Date.now() / 30_000);
  const near = new Set([-2, -1, 0, 1, 2].map((d) => totpAt(secret, now + d)));
  for (let n = 0; ; n++) {
    const code = String((123456 + n * 7919) % 1_000_000).padStart(6, "0");
    if (!near.has(code)) return code;
  }
}

// ---- The common steps of a person

/** The sign-in page, with its form ready (it first asks the server whether an account exists). */
export async function openSignIn(page: Page, url = "/connexion") {
  await page.goto(url);
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
}

/** Types the address and the password, and sends them. */
export async function typePassword(page: Page, email: string, password: string) {
  await page.getByPlaceholder("E-mail").fill(email);
  await page.getByPlaceholder("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

/** Signs in with the password, and the code of the app when the account has a second factor. */
export async function signIn(page: Page, who: Person) {
  await openSignIn(page);
  await typePassword(page, who.email, who.password);
  if (who.totpSecret) {
    await expect(page.getByRole("heading", { name: "Vérification" })).toBeVisible();
    await page.getByPlaceholder("123 456").fill(await freshCode(who.totpSecret));
    await page.getByRole("button", { name: "Vérifier" }).click();
  }
  await expect(page).toHaveURL(/\/compte$/);
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
}

/** The session cookie of the account in this browser, if any. */
export async function sessionCookie(context: BrowserContext) {
  return (await context.cookies()).find((c) => c.name.endsWith("compte.session_token"));
}

/**
 * A passkey on this device: a virtual authenticator, as Face ID, Touch ID or Windows Hello would
 * be (it keeps the key, and checks the person each time). It lives as long as the page.
 */
export async function addAuthenticator(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  return {
    credentials: async () => (await cdp.send("WebAuthn.getCredentials", { authenticatorId })).credentials,
    remove: () => cdp.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId }),
  };
}

// ---- The tools

export const OUTIL = "http://localhost:3200";
/** The tool built on clients/compte.ts, the client the tools of the suite copy (exemples/outil-demo.ts). */
export const DEMO = "http://localhost:3300";

/** In the pretend tool: "Se connecter avec Postmelo". */
export async function startFromTool(page: Page) {
  await page.goto(OUTIL);
  await page.getByRole("link", { name: "Se connecter avec Postmelo" }).click();
}

/** The admin opens or closes a tool for the member, from "Personnes et accès" (the admin signs in on this page). */
export async function setToolForMember(page: Page, tool: string, open: boolean) {
  await signIn(page, person("admin"));
  const row = page.getByRole("listitem").filter({ hasText: person("member").email });
  await row.locator(`[title="${open ? "Ouvrir" : "Fermer"} ${tool}"]`).click();
  await expect(row.locator(`[title="${open ? "Fermer" : "Ouvrir"} ${tool}"]`)).toHaveAttribute("aria-pressed", String(open));
}
