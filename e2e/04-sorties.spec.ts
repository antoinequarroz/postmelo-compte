import type { Browser, BrowserContext, Page } from "@playwright/test";
import { address, expect, newDevice, openSignIn, OUTIL, person, saveState, sessionCookie, setToolForMember, signIn, signOut, startFromTool, test, typePassword } from "./aides";

/**
 * The ways out: sign-out, other devices signed out from the account page, a new password, the
 * limits on wrong passwords, and an account deleted by the admin. Each time, a tool the member
 * signed in to (with a refresh token) must lose its access too, not only the account page.
 */
test.describe.configure({ mode: "serial" });

type Device = { device: BrowserContext; page: Page; ip: string };

/** A device of the member, signed in to the account; with `tool`, also signed in to Lamio. */
async function signedInDevice(browser: Browser, options: { tool?: boolean } = {}): Promise<Device> {
  const ip = address();
  const device = await newDevice(browser, ip);
  const page = await device.newPage();
  await signIn(page, person("member"));
  if (options.tool) {
    await startFromTool(page);
    await expect(page.getByTestId("connecte")).toBeVisible();
    await page.goto(`${OUTIL}/rafraichir`);
    await expect(page.getByTestId("rafraichi")).toBeVisible();
  }
  return { device, page, ip };
}

/** The tool of this device can no longer renew its tokens: the account refused them. */
async function expectToolCutOff(page: Page) {
  await page.goto(`${OUTIL}/rafraichir`);
  await expect(page.getByTestId("refus")).toHaveText(/^4\d\d /);
}

test("Lamio est rouvert au membre pour les essais qui suivent", async ({ page }) => {
  await setToolForMember(page, "Lamio", true);
});

async function expectSignedOut(page: Page) {
  await page.goto("/compte");
  await expect(page).toHaveURL(/\/connexion$/);
}

test("le cookie de session est protégé, et la déconnexion l'efface", async ({ page, context }) => {
  await signIn(page, person("member"));
  const cookie = await sessionCookie(context);
  expect(cookie).toBeDefined();
  expect(cookie!.httpOnly).toBe(true);
  expect(cookie!.sameSite).toBe("Lax");
  expect(cookie!.path).toBe("/");

  await signOut(page);
  expect(await sessionCookie(context)).toBeUndefined();
  await expectSignedOut(page);
});

test("« Déconnecter tous les autres » ferme les autres appareils et leurs outils, pas celui-ci", async ({ browser }) => {
  const a = await signedInDevice(browser, { tool: true });
  const b = await signedInDevice(browser, { tool: true });
  await a.page.goto("/compte");

  await a.page.reload();
  await expect(a.page.getByText("Cet appareil")).toBeVisible();
  await a.page.getByRole("button", { name: "Déconnecter tous les autres" }).click();
  await expect(a.page.getByText("Les autres appareils sont déconnectés")).toBeVisible();

  await expectSignedOut(b.page);
  await expectToolCutOff(b.page);
  await a.page.reload();
  await expect(a.page).toHaveURL(/\/compte$/);
  // This device's tool goes on.
  await a.page.goto(`${OUTIL}/rafraichir`);
  await expect(a.page.getByTestId("rafraichi")).toBeVisible();
  await a.device.close();
  await b.device.close();
});

test("un appareil précis se déconnecte depuis la liste, et lui seul", async ({ browser }) => {
  const a = await signedInDevice(browser);
  const b = await signedInDevice(browser, { tool: true });
  const c = await signedInDevice(browser, { tool: true });
  await a.page.goto("/compte");

  // B's line, found by its address.
  await a.page.reload();
  const line = a.page.getByRole("listitem").filter({ hasText: b.ip });
  await expect(line).toHaveCount(1);
  await line.getByRole("button", { name: "Déconnecter", exact: true }).click();
  await expect(line).toHaveCount(0);

  await expectSignedOut(b.page);
  await expectToolCutOff(b.page);
  await c.page.goto(`${OUTIL}/rafraichir`);
  await expect(c.page.getByTestId("rafraichi")).toBeVisible();
  for (const still of [a, c]) {
    await still.page.goto("/compte");
    await expect(still.page).toHaveURL(/\/compte$/);
  }
  for (const d of [a, b, c]) await d.device.close();
});

test("un nouveau mot de passe déconnecte les autres appareils, et l'ancien ne marche plus", async ({ browser }) => {
  const member = person("member");
  const next = "un-nouveau-mot-de-passe-pour-bruno";
  const a = await signedInDevice(browser);
  const b = await signedInDevice(browser, { tool: true });

  await a.page.getByLabel("Mot de passe actuel").fill(member.password);
  await a.page.getByLabel("Nouveau mot de passe").fill(next);
  await a.page.getByRole("button", { name: "Changer le mot de passe" }).click();
  await expect(a.page.getByText("Mot de passe changé. Les autres appareils sont déconnectés.")).toBeVisible();
  saveState({ member: { ...member, password: next } });

  await expectSignedOut(b.page);
  await expectToolCutOff(b.page);
  await a.page.reload();
  await expect(a.page).toHaveURL(/\/compte$/);

  // The old password no longer opens the account, the new one does.
  await openSignIn(b.page);
  await typePassword(b.page, member.email, member.password);
  await expect(b.page.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();
  await signIn(b.page, person("member"));
  await a.device.close();
  await b.device.close();
});

test("trop de mots de passe faux : la connexion attend", async ({ page }) => {
  await openSignIn(page);
  const tries = page.getByRole("button", { name: "Se connecter" });
  // 5 tries a minute from one address; the 6th waits.
  for (let i = 0; i < 5; i++) {
    await typePassword(page, "personne@exemple.ch", `pas-le-bon-mot-de-passe-${i}`);
    await expect(page.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();
    await expect(tries).toBeEnabled();
  }
  await typePassword(page, "personne@exemple.ch", "pas-le-bon-mot-de-passe-6");
  await expect(page.getByText(/Trop d'essais/)).toBeVisible();
});

test("mot de passe oublié : l'admin en donne un provisoire, et les appareils du membre sont déconnectés", async ({ browser, page }) => {
  const member = await signedInDevice(browser, { tool: true });
  const temporary = "provisoire-donne-par-l-admin";

  await signIn(page, person("admin"));
  const row = page.getByRole("listitem").filter({ hasText: person("member").email });
  await row.getByRole("button", { name: "Gérer" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nouveau mot de passe provisoire").fill(temporary);
  await dialog.getByRole("button", { name: "Remplacer le mot de passe" }).click();
  await expect(page.getByText("Mot de passe remplacé, ses appareils sont déconnectés")).toBeVisible();

  await expectSignedOut(member.page);
  await expectToolCutOff(member.page);
  saveState({ member: { ...person("member"), password: temporary } });
  await signIn(member.page, person("member"));
  await member.device.close();
});

test("un compte supprimé par l'admin est fermé partout, tout de suite", async ({ browser, page }) => {
  const member = await signedInDevice(browser, { tool: true });

  await signIn(page, person("admin"));
  const row = page.getByRole("listitem").filter({ hasText: person("member").email });
  await row.getByRole("button", { name: "Gérer" }).click();
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("dialog").getByRole("button", { name: /Supprimer/ }).click();
  await expect(page.getByRole("listitem").filter({ hasText: person("member").email })).toHaveCount(0);

  await expectSignedOut(member.page);
  await expectToolCutOff(member.page);
  await openSignIn(member.page);
  await typePassword(member.page, person("member").email, person("member").password);
  await expect(member.page.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();
  await member.device.close();
});
