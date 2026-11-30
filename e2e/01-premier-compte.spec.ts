import { expect, freshCode, newDevice, openSignIn, readState, resetState, saveState, signIn, signOut, test, typePassword, wrongCode } from "./aides";

/**
 * The first start of the service: the first account is the admin's. Its admin stays locked until
 * the second factor is on; then every sign-in asks for the code, or for a backup code.
 */
const admin = { name: "Ada Admin", email: "ada@exemple.ch", password: "un-mot-de-passe-solide" };

test.describe.configure({ mode: "serial" });

test.beforeAll(() => resetState());

test("le tout premier compte est celui de l'administrateur", async ({ page }) => {
  await page.goto("/connexion");
  await expect(page.getByText("Bienvenue. Crée ton compte : ce sera celui de l'administrateur.")).toBeVisible();
  const create = page.getByRole("button", { name: "Créer mon compte" });

  await page.getByPlaceholder("Ton nom").fill(admin.name);
  await page.getByPlaceholder("E-mail").fill(admin.email);
  // Too short: the button stays off.
  await page.getByPlaceholder("Mot de passe").fill("court");
  await expect(create).toBeDisabled();
  await page.getByPlaceholder("Mot de passe").fill(admin.password);
  await create.click();

  await expect(page).toHaveURL(/\/compte$/);
  await expect(page.getByText(admin.email)).toBeVisible();
  saveState({ admin });
});

test("une fois le premier compte créé, le formulaire d'installation est fermé", async ({ page, request }) => {
  await openSignIn(page);
  await expect(page.getByPlaceholder("Ton nom")).toHaveCount(0);
  const answer = await request.post("/api/demarrage", { data: { name: "Intrus", email: "intrus@exemple.ch", password: "un-autre-mot-de-passe" }, headers: { origin: new URL(page.url()).origin } });
  expect(answer.status()).toBe(409);
});

test("sans double authentification, l'admin reste fermé", async ({ page }) => {
  await signIn(page, admin);
  await expect(page.getByRole("heading", { name: "L'admin est verrouillé" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Personnes et accès" })).toHaveCount(0);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/compte\?securite=admin$/);
});

test("activer la double authentification depuis le compte", async ({ page }) => {
  await signIn(page, admin);
  await expect(page.getByText("Désactivée", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Activer", exact: true }).click();

  // The password first.
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Ton mot de passe").fill(admin.password);
  await dialog.getByRole("button", { name: "Continuer" }).click();

  // The QR code, and the secret written under it (what the app would read from the QR code).
  await expect(dialog.getByRole("img", { name: "Code QR à scanner" })).toBeVisible();
  const secret = (await dialog.locator("p.font-mono").textContent())?.trim() ?? "";
  expect(secret).toMatch(/^[A-Z2-7]{16,}$/);

  // A wrong code does not switch it on.
  await dialog.getByPlaceholder("123 456").fill(wrongCode(secret));
  await dialog.getByRole("button", { name: "Vérifier et activer" }).click();
  await expect(dialog.getByText("Code incorrect.")).toBeVisible();

  await dialog.getByPlaceholder("123 456").fill(await freshCode(secret));
  await dialog.getByRole("button", { name: "Vérifier et activer" }).click();

  // The backup codes, shown once.
  await expect(dialog.getByText("Garde ces codes de secours en lieu sûr")).toBeVisible();
  const backupCodes = (await dialog.locator("ul li").allTextContents()).map((c) => c.trim());
  expect(backupCodes.length).toBeGreaterThanOrEqual(8);
  saveState({ admin: { ...admin, totpSecret: secret, backupCodes } });

  await dialog.getByRole("button", { name: "Fermer" }).click();
  await expect(page.getByText("Activée", { exact: true })).toBeVisible();
});

test("chaque connexion demande ensuite le code, et un mauvais code n'ouvre rien", async ({ page, context }) => {
  const { admin: withCode } = readState();
  await openSignIn(page);
  await typePassword(page, withCode!.email, withCode!.password);
  await expect(page.getByRole("heading", { name: "Vérification" })).toBeVisible();
  // No session before the code.
  expect((await context.cookies()).some((c) => c.name.endsWith("session_token"))).toBe(false);

  await page.getByPlaceholder("123 456").fill(wrongCode(withCode!.totpSecret!));
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page.getByText("Code incorrect.")).toBeVisible();
  await page.goto("/compte");
  await expect(page).toHaveURL(/\/connexion$/);

  await signIn(page, withCode!);
  // The admin opens now.
  await expect(page.getByRole("heading", { name: "Personnes et accès" })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/compte");
  await signOut(page);
});

test("un code de secours ouvre le compte une seule fois", async ({ page }) => {
  const { admin: withCode } = readState();
  const code = withCode!.backupCodes![0];

  const useBackup = async () => {
    await openSignIn(page);
    await typePassword(page, withCode!.email, withCode!.password);
    await page.getByRole("button", { name: "Utiliser un code de secours" }).click();
    await page.getByPlaceholder("Code de secours").fill(code);
    await page.getByRole("button", { name: "Vérifier" }).click();
  };

  await useBackup();
  await expect(page).toHaveURL(/\/compte$/);
  await signOut(page);

  await useBackup();
  await expect(page.getByText("Code de secours incorrect.")).toBeVisible();
  await expect(page).toHaveURL(/\/connexion$/);
  saveState({ admin: { ...withCode!, backupCodes: withCode!.backupCodes!.slice(1) } });
});

test("« ne plus demander sur cet appareil » : seul cet appareil passe sans code", async ({ page, context, browser }) => {
  const admin = readState().admin!;
  await openSignIn(page);
  await typePassword(page, admin.email, admin.password);
  await page.getByLabel("Ne plus demander sur cet appareil pendant 30 jours").check();
  await page.getByPlaceholder("123 456").fill(await freshCode(admin.totpSecret!));
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page).toHaveURL(/\/compte$/);

  // The mark of the trusted device: out of reach of the page's scripts.
  const trust = (await context.cookies()).filter((c) => /trust/i.test(c.name));
  expect(trust.length).toBeGreaterThan(0);
  for (const c of trust) expect(c.httpOnly).toBe(true);

  // This browser: the password is enough.
  await signOut(page);
  await openSignIn(page);
  await typePassword(page, admin.email, admin.password);
  await expect(page).toHaveURL(/\/compte$/);
  await signOut(page);

  // Another browser: the code is asked.
  const other = await newDevice(browser);
  const elsewhere = await other.newPage();
  await openSignIn(elsewhere);
  await typePassword(elsewhere, admin.email, admin.password);
  await expect(elsewhere.getByRole("heading", { name: "Vérification" })).toBeVisible();
  await other.close();
});
