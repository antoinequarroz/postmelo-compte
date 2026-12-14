import type { Page } from "@playwright/test";
import { COMPTE_URL } from "../playwright.config";
import { DEMO, expect, freshCode, newDevice, OUTIL, person, setToolForMember, signIn, startFromTool, test, typePassword } from "./aides";

/**
 * Opening a tool of the suite with the account (OpenID Connect). Two tools stand in for the
 * real ones: Lamio, a pretend tool on openid-client that shows everything it received
 * (e2e/outil.mjs), and Cairn, the demo tool built on clients/compte.ts, the client the tools copy.
 */
test.describe.configure({ mode: "serial" });

const CALLBACK = `${OUTIL}/api/auth/compte/callback`;

test("un outil fermé à un membre est refusé, avant tout code", async ({ page }) => {
  await signIn(page, person("member"));
  await expect(page.getByText("Pas ouvert à ton compte").first()).toBeVisible();

  await startFromTool(page);
  await expect(page).toHaveURL(/\/refus\?outil=lamio$/);
  await expect(page.getByText("Lamio n'est pas ouvert à ton compte.")).toBeVisible();
});

test("l'admin ouvre l'outil au membre", async ({ page }) => {
  await setToolForMember(page, "Lamio", true);
});

let memberTool: { page: Page; close: () => Promise<void> } | null = null;

test("depuis l'outil : connexion au compte, puis retour dans l'outil", async ({ browser }) => {
  const device = await newDevice(browser);
  const page = await device.newPage();
  await startFromTool(page);

  // The sign-in page of the account, that knows a tool asked.
  await expect(page).toHaveURL(/\/connexion\?/);
  await expect(page.getByText("Connecte-toi pour continuer vers ton outil.")).toBeVisible();
  const member = person("member");
  await typePassword(page, member.email, member.password);

  // Back in the tool, signed in, with what an ID token and /userinfo say.
  await expect(page).toHaveURL(`${OUTIL}/`);
  await expect(page.getByTestId("nom")).toHaveText(member.name);
  await expect(page.getByTestId("email")).toHaveText(member.email);
  await expect(page.getByTestId("role")).toHaveText("member");
  await expect(page.getByTestId("deux-facteurs")).toHaveText("non");
  await expect(page.getByTestId("emetteur")).toHaveText(`${COMPTE_URL}/api/auth`);
  await expect(page.getByTestId("userinfo")).toHaveText(`${member.email} · member`);
  await expect(page.getByTestId("renouvellement")).toHaveText("oui");

  // The tokens renew, with a new refresh token each time.
  await page.getByRole("link", { name: "Renouveler les jetons" }).click();
  await expect(page.getByTestId("rafraichi")).toHaveText("Jetons renouvelés, nouveau jeton de renouvellement");
  await page.goto(`${OUTIL}/rafraichir`);
  await expect(page.getByTestId("rafraichi")).toHaveText("Jetons renouvelés, nouveau jeton de renouvellement");

  // Kept for the test where the tool is closed again.
  memberTool = { page, close: () => device.close() };
});

test("déjà connecté au compte : l'outil s'ouvre sans rien redemander", async ({ page }) => {
  await signIn(page, person("member"));
  const visited: string[] = [];
  page.on("framenavigated", (frame) => frame === page.mainFrame() && visited.push(frame.url()));

  // "Mes outils" leads to the tool.
  await page.getByRole("link", { name: /Lamio/ }).click();
  await expect(page).toHaveURL(`${OUTIL}/`);
  await page.getByRole("link", { name: "Se connecter avec Postmelo" }).click();
  await expect(page.getByTestId("connecte")).toBeVisible();
  await expect(page.getByTestId("email")).toHaveText(person("member").email);
  expect(visited.some((u) => u.includes("/connexion"))).toBe(false);
});

test("un admin arrive dans l'outil avec son rôle et sa double authentification", async ({ page }) => {
  await startFromTool(page);
  const admin = person("admin");
  await typePassword(page, admin.email, admin.password);
  await expect(page.getByRole("heading", { name: "Vérification" })).toBeVisible();
  await page.getByPlaceholder("123 456").fill(await freshCode(admin.totpSecret!));
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page).toHaveURL(`${OUTIL}/`);
  await expect(page.getByTestId("role")).toHaveText("admin");
  await expect(page.getByTestId("deux-facteurs")).toHaveText("oui");
});

test("se déconnecter depuis l'outil ferme aussi la session du compte", async ({ page }) => {
  await startFromTool(page);
  const member = person("member");
  await typePassword(page, member.email, member.password);
  await expect(page.getByTestId("connecte")).toBeVisible();

  await page.getByRole("link", { name: "Se déconnecter partout" }).click();
  await expect(page).toHaveURL(`${OUTIL}/`);
  await expect(page.getByText("Personne n'est connecté.")).toBeVisible();
  await page.goto("/compte");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("le client que copient les outils (clients/compte.ts) : refus, connexion, déconnexion partout", async ({ page }) => {
  // Cairn is not open to the member: refused by the account.
  await signIn(page, person("member"));
  await page.goto(DEMO);
  await page.getByRole("link", { name: "Se connecter avec mon compte" }).click();
  await expect(page).toHaveURL(/\/refus\?outil=cairn$/);
  await page.goto("/compte");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);

  // The admin: from the tool to the account, the code, and back.
  await page.goto(DEMO);
  await page.getByRole("link", { name: "Se connecter avec mon compte" }).click();
  const admin = person("admin");
  await typePassword(page, admin.email, admin.password);
  await page.getByPlaceholder("123 456").fill(await freshCode(admin.totpSecret!));
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page).toHaveURL(`${DEMO}/`);
  await expect(page.getByRole("heading", { name: `Bonjour ${admin.name}` })).toBeVisible();
  await expect(page.locator("#identite")).toHaveText(`${admin.email} · admin · double authentification : oui`);

  await page.getByRole("link", { name: "Se déconnecter partout" }).click();
  await expect(page).toHaveURL(`${DEMO}/`);
  await expect(page.getByRole("link", { name: "Se connecter avec mon compte" })).toBeVisible();
  await page.goto("/compte");
  await expect(page).toHaveURL(/\/connexion$/);
});

test("se déconnecter du compte ferme aussi la session de l'outil (back-channel logout)", async ({ page }) => {
  // The admin signs in to Cairn, then signs out of the account, not of the tool.
  await page.goto(DEMO);
  await page.getByRole("link", { name: "Se connecter avec mon compte" }).click();
  const admin = person("admin");
  await typePassword(page, admin.email, admin.password);
  await page.getByPlaceholder("123 456").fill(await freshCode(admin.totpSecret!));
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page.getByRole("heading", { name: `Bonjour ${admin.name}` })).toBeVisible();

  await page.goto("/compte");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  // The account told Cairn: its session is gone, without the tool doing anything.
  await expect(async () => {
    await page.goto(DEMO);
    await expect(page.getByRole("link", { name: "Se connecter avec mon compte" })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
});

test("un outil sensible demande deux preuves, ou une connexion faite à l'instant (COMPTE-26)", async ({ page }) => {
  const admin = person("admin");
  // Signed in with the code: two proofs, the vault opens without asking anything more.
  await signIn(page, admin);
  await page.goto(DEMO);
  await page.getByRole("link", { name: "Se connecter avec mon compte" }).click();
  await expect(page.locator("#preuve")).toHaveText("preuve 2 · pwd otp mfa");
  await page.getByRole("link", { name: "Ouvrir le coffre (deux preuves)" }).click();
  await expect(page).toHaveURL(`${DEMO}/`);
  await expect(page.locator("#preuve")).toHaveText("preuve 2 · pwd otp mfa");

  // Before a sensitive action, the tool asks for a sign-in made now: the account says why, then goes back.
  await page.getByRole("link", { name: "Confirmer que c'est moi" }).click();
  await expect(page).toHaveURL(/\/connexion\?/);
  await expect(page.getByText("Cairn te demande de confirmer que c'est bien toi.")).toBeVisible();
  await typePassword(page, admin.email, admin.password);
  await page.getByPlaceholder("123 456").fill(await freshCode(admin.totpSecret!));
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page).toHaveURL(`${DEMO}/`);
  await expect(page.getByRole("heading", { name: `Bonjour ${admin.name}` })).toBeVisible();
  await expect(page.locator("#preuve")).toHaveText("preuve 2 · pwd otp mfa");
});

test("l'outil refermé : plus de connexion, et ses jetons ne se renouvellent plus", async ({ page }) => {
  await setToolForMember(page, "Lamio", false);

  // The member's tool session from above: the account refuses its refresh token now.
  expect(memberTool).not.toBeNull();
  const tool = memberTool!.page;
  await tool.goto(`${OUTIL}/rafraichir`);
  await expect(tool.getByTestId("refus")).toHaveText("403 invalid_grant");
  // And a new sign-in to the tool is refused (the account session of this browser is still open).
  await tool.goto(`${OUTIL}/login`);
  await expect(tool).toHaveURL(/\/refus\?outil=lamio$/);
  await memberTool!.close();
});

test("le protocole refuse une demande sans PKCE et une adresse de retour inconnue", async ({ page }) => {
  // With an account session open to Lamio: only the protocol stands between the request and a code.
  await signIn(page, person("admin"));
  const authorize = (params: Record<string, string>) =>
    page.request.get(`/api/auth/oauth2/authorize?${new URLSearchParams({ client_id: "lamio", response_type: "code", scope: "openid", state: "etat-de-test", ...params })}`, { maxRedirects: 0 });
  const challenge = { code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM", code_challenge_method: "S256" };

  // The control: the same request with PKCE gets a code.
  const good = await authorize({ redirect_uri: CALLBACK, ...challenge });
  expect(good.headers()["location"] ?? "").toMatch(new RegExp(`^${CALLBACK}\\?.*\\bcode=`));

  // Without PKCE: an error sent back to the tool, never a code.
  const noPkce = new URL((await authorize({ redirect_uri: CALLBACK })).headers()["location"] ?? "", COMPTE_URL);
  expect(noPkce.href.startsWith(CALLBACK)).toBe(true);
  expect(noPkce.searchParams.get("error")).toBe("invalid_request");
  expect(noPkce.searchParams.has("code")).toBe(false);

  // Another return address: never sent there, and no code anywhere.
  const elsewhere = await authorize({ redirect_uri: "https://pirate.example/api/auth/compte/callback", ...challenge });
  expect(elsewhere.headers()["location"] ?? "").not.toContain("pirate.example");
  expect(elsewhere.headers()["location"] ?? "").not.toMatch(/[?&]code=/);
});

test("un jeton de renouvellement déjà utilisé est refusé", async ({ page }) => {
  // With the admin's account: a replay ends every Lamio token of the account (RFC 9700), and the
  // member's tokens above must stay untouched for the next test.
  await startFromTool(page);
  const admin = person("admin");
  await typePassword(page, admin.email, admin.password);
  await page.getByPlaceholder("123 456").fill(await freshCode(admin.totpSecret!));
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page.getByTestId("connecte")).toBeVisible();
  await page.goto(`${OUTIL}/rafraichir`);
  await expect(page.getByTestId("rafraichi")).toBeVisible();
  await page.goto(`${OUTIL}/rejouer`);
  await expect(page.getByTestId("refus")).toHaveText(/^4\d\d invalid_grant$/);
});
