import { addAuthenticator, expect, newDevice, openSignIn, person, saveState, signIn, signOut, test } from "./aides";

/**
 * A member arrives: the admin makes an invitation link, the member opens it, creates the account
 * (the address is the invitation's), adds a passkey and then signs in with it alone.
 */
const member = { name: "Bruno Membre", email: "bruno@exemple.ch", password: "le-mot-de-passe-de-bruno" };

test.describe.configure({ mode: "serial" });

let link = "";

test("l'admin crée un lien d'invitation", async ({ page }) => {
  await signIn(page, person("admin"));
  await page.getByRole("button", { name: "Inviter", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Inviter une personne" });
  await dialog.getByLabel("Nom").fill(member.name);
  await dialog.getByLabel("E-mail").fill(member.email);
  await dialog.getByRole("button", { name: "Créer le lien d'invitation" }).click();

  const ready = page.getByRole("dialog", { name: "Invitation prête" });
  await expect(ready).toBeVisible();
  link = await ready.getByRole("textbox").inputValue();
  expect(link).toMatch(/\/inscription\?invitation=[\w-]{20,}$/);
  await ready.getByRole("button", { name: "Fermer" }).click();
  await expect(page.getByText("Invitations en attente")).toBeVisible();
  await expect(page.getByText(`${member.name} · ${member.email}`)).toBeVisible();
});

test("un lien inventé n'ouvre aucun compte", async ({ page, request }) => {
  const answer = await page.goto("/inscription?invitation=un-jeton-invente-qui-n-existe-pas");
  expect(answer?.status()).toBe(200);
  // The page to ask for access, that says the link is not valid.
  await expect(page.getByRole("heading", { name: "Demander un accès" })).toBeVisible();
  await expect(page.getByText("Ce lien d'invitation n'est plus valable")).toBeVisible();
  await expect(page.getByLabel("Mot de passe")).toHaveCount(0);
  // And the route that creates accounts refuses it too.
  const created = await request.post("/api/inscription", {
    data: { name: "Intrus", password: "un-mot-de-passe-intrus", invitation: "un-jeton-invente-qui-n-existe-pas" },
    headers: { origin: new URL(page.url()).origin },
  });
  expect(created.status()).toBeGreaterThanOrEqual(400);
  expect(created.status()).toBeLessThan(500);
});

test("la personne invitée crée son compte, à l'adresse de l'invitation", async ({ browser }) => {
  const device = await newDevice(browser);
  const page = await device.newPage();
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Crée ton compte" })).toBeVisible();
  // The address comes from the invitation and cannot be changed.
  const email = page.getByLabel("E-mail");
  await expect(email).toHaveValue(member.email);
  await expect(email).toHaveAttribute("readonly", "");
  await expect(page.getByLabel("Ton nom")).toHaveValue(member.name);

  await page.getByLabel("Mot de passe").fill(member.password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();

  await expect(page).toHaveURL(/\/compte\?bienvenue=1$/);
  await expect(page.getByRole("heading", { name: "Bienvenue !" })).toBeVisible();
  await expect(page.getByText(member.email)).toBeVisible();
  saveState({ member });
  await device.close();
});

test("le lien ne sert qu'une fois", async ({ page }) => {
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Ton compte existe déjà." })).toBeVisible();
  await expect(page.getByLabel("Mot de passe")).toHaveCount(0);
});

test("un membre n'entre pas dans l'admin", async ({ page }) => {
  await signIn(page, person("member"));
  await expect(page.getByRole("heading", { name: "Personnes et accès" })).toHaveCount(0);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/compte$/);
  const answer = await page.request.get("/api/admin/invitations");
  expect(answer.status()).toBe(403);
});

test("une clé d'accès remplace le mot de passe", async ({ page }) => {
  const authenticator = await addAuthenticator(page);
  await signIn(page, person("member"));

  await page.getByRole("button", { name: "Ajouter une clé d'accès" }).click();
  await expect(page.getByText("Clé d'accès ajoutée")).toBeVisible();
  await expect(page.getByText(/^Ajoutée le/)).toHaveCount(1);
  expect(await authenticator.credentials()).toHaveLength(1);
  await signOut(page);

  // No address, no password: the passkey alone.
  await openSignIn(page);
  await page.getByRole("button", { name: "Utiliser une clé d'accès" }).click();
  await expect(page).toHaveURL(/\/compte$/);
  await expect(page.getByText(person("member").email)).toBeVisible();
});

test("une clé d'accès retirée n'ouvre plus le compte", async ({ page }) => {
  const authenticator = await addAuthenticator(page);
  await signIn(page, person("member"));
  await page.getByRole("button", { name: "Ajouter une clé d'accès" }).click();
  await expect(page.getByText("Clé d'accès ajoutée")).toBeVisible();

  // Both keys of the account are listed (the one of the test above, and this one): remove them all.
  const removeButtons = page.getByRole("button", { name: "Retirer cette clé" });
  await expect(removeButtons).toHaveCount(2);
  await removeButtons.first().click();
  await expect(removeButtons).toHaveCount(1);
  await removeButtons.first().click();
  await expect(removeButtons).toHaveCount(0);
  await signOut(page);

  // The device still holds its key, but the account no longer knows it.
  expect(await authenticator.credentials()).toHaveLength(1);
  await openSignIn(page);
  await page.getByRole("button", { name: "Utiliser une clé d'accès" }).click();
  await expect(page.locator("p.text-danger")).toBeVisible();
  await page.goto("/compte");
  await expect(page).toHaveURL(/\/connexion$/);
});
