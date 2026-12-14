import crypto from "node:crypto";
import * as oidc from "openid-client";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { Browser, freshEnv, ISSUER_ORIGIN, TOOL_SECRET } from "./helpers";

freshEnv();

type Auth = Awaited<ReturnType<typeof import("@/server/auth").getAuth>>;
let auth: Auth;
let config: oidc.Configuration;
let P: typeof import("@/server/proof");
let A: typeof import("@/server/audit");
let raw: () => import("better-sqlite3").Database;
const PASSWORD = "un-bon-mot-de-passe";
const ACR1 = "urn:postmelo:acr:1fa";
const ACR2 = "urn:postmelo:acr:2fa";
/** The base32 secret of the authenticator app of each person who switched the second factor on. */
const secrets = new Map<string, string>();

beforeAll(async () => {
  const server = await import("@/server/auth");
  const { hashPassword } = await import("better-auth/crypto");
  P = await import("@/server/proof");
  A = await import("@/server/audit");
  raw = (await import("@/server/db")).db;
  auth = await server.getAuth();
  const hash = await hashPassword(PASSWORD);
  for (const [name, email] of [
    ["Ada Admin", "ada@exemple.ch"],
    ["Chloé Admin", "chloe@exemple.ch"],
    ["Dan Admin", "dan@exemple.ch"],
    ["Éli Admin", "eli@exemple.ch"],
  ])
    await server.addPerson(auth, { name, email, role: "admin", passwordHash: hash });
  const fetcher = (url: URL | string, options: unknown) => auth.handler(new Request(url, options as RequestInit));
  config = await oidc.discovery(new URL(server.issuer()), "cairn", undefined, oidc.ClientSecretBasic(TOOL_SECRET), { execute: [oidc.allowInsecureRequests], [oidc.customFetch]: fetcher });
  config[oidc.customFetch] = fetcher;
  // Chloé and Éli switch the second factor on, as from the account page.
  for (const email of ["chloe@exemple.ch", "eli@exemple.ch"]) {
    const browser = new Browser(auth.handler);
    await browser.post("/api/auth/sign-in/email", { email, password: PASSWORD });
    const enabled = (await (await browser.post("/api/auth/two-factor/enable", { password: PASSWORD })).json()) as { totpURI: string };
    secrets.set(email, new URL(enabled.totpURI).searchParams.get("secret")!);
    expect((await browser.post("/api/auth/two-factor/verify-totp", { code: totp(email) })).status).toBe(200);
  }
});

afterEach(() => {
  delete process.env.CAIRN_TWO_FACTOR;
});

/** The code the app shows, for this period or the next (Better Auth accepts both): never the same code twice in a row. */
const lastCode = new Map<string, string>();
function totp(email: string) {
  for (const offset of [0, 1]) {
    const code = codeAt(secrets.get(email)!, Math.floor(Date.now() / 30000) + offset);
    if (lastCode.get(email) !== code) {
      lastCode.set(email, code);
      return code;
    }
  }
  throw new Error("no fresh code");
}
function codeAt(base32: string, step: number) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of base32.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", key).update(counter).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

const REDIRECT = "http://localhost:4000/api/auth/compte/callback";

/** What a tool sends to start a sign-in, with the extra parameters of the test. */
async function start(extra: Record<string, string> = {}) {
  const verifier = oidc.randomPKCECodeVerifier();
  const state = oidc.randomState();
  const nonce = oidc.randomNonce();
  const url = oidc.buildAuthorizationUrl(config, {
    redirect_uri: REDIRECT,
    scope: "openid profile email offline_access",
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: "S256",
    state,
    nonce,
    ...extra,
  });
  return { url: url.href, verifier, state, nonce };
}

type Started = Awaited<ReturnType<typeof start>>;

/** The tokens of a sign-in that came back to the tool. */
const finish = (s: Started, back: string) => oidc.authorizationCodeGrant(config, new URL(back), { pkceCodeVerifier: s.verifier, expectedState: s.state, expectedNonce: s.nonce });

const json = async (res: Response) => (await res.json()) as { redirect?: boolean; url?: string; twoFactorRedirect?: boolean };

/** Signs in on the login page the tool's request led to: the password, then the code if the account has one. */
async function signInThere(browser: Browser, loginLocation: string, email: string) {
  const login = new URL(loginLocation, ISSUER_ORIGIN);
  expect(login.pathname).toBe("/connexion");
  const oauth_query = login.search.slice(1);
  const res = await browser.post("/api/auth/sign-in/email", { email, password: PASSWORD, oauth_query });
  if (res.status === 302) return res.headers.get("location")!;
  const first = await json(res);
  if (!first.twoFactorRedirect) return first.url!;
  const second = await browser.post("/api/auth/two-factor/verify-totp", { code: totp(email), oauth_query });
  if (second.status === 302) return second.headers.get("location")!;
  return (await json(second)).url!;
}

/** A browser already signed in to the account, the way the person did it. */
async function signedIn(email: string) {
  const browser = new Browser(auth.handler);
  const first = await browser.post("/api/auth/sign-in/email", { email, password: PASSWORD });
  if ((await json(first)).twoFactorRedirect) expect((await browser.post("/api/auth/two-factor/verify-totp", { code: totp(email) })).status).toBe(200);
  return browser;
}

const sessionIdOf = async (browser: Browser) => ((await (await browser.fetch("/api/auth/get-session")).json()) as { session: { id: string } }).session.id;

describe("Levels of proof in the ID token (COMPTE-26)", () => {
  test("discovery announces the two levels, and the acr and amr claims", () => {
    const meta = config.serverMetadata();
    expect(meta.acr_values_supported).toEqual([ACR1, ACR2]);
    expect(meta.claims_supported).toEqual(expect.arrayContaining(["acr", "amr", "auth_time"]));
  });

  test("a password alone: level 1fa, amr pwd, kept when the tokens are renewed", async () => {
    const s = await start();
    const browser = new Browser(auth.handler);
    const back = await signInThere(browser, (await browser.fetch(s.url)).headers.get("location")!, "ada@exemple.ch");
    const tokens = await finish(s, back);
    expect(tokens.claims()).toMatchObject({ acr: ACR1, amr: ["pwd"] });
    expect(typeof tokens.claims()!.auth_time).toBe("number");
    const again = await oidc.refreshTokenGrant(config, tokens.refresh_token!);
    expect(again.claims()).toMatchObject({ acr: ACR1, amr: ["pwd"], sub: tokens.claims()!.sub });
  });

  test("password and code: level 2fa, amr pwd otp mfa; the token is still signed by the published key", async () => {
    const s = await start();
    const browser = new Browser(auth.handler);
    const back = await signInThere(browser, (await browser.fetch(s.url)).headers.get("location")!, "chloe@exemple.ch");
    const tokens = await finish(s, back);
    // openid-client checked the signature against the JWKS, the nonce, the issuer and the audience.
    expect(tokens.claims()).toMatchObject({ acr: ACR2, amr: ["pwd", "otp", "mfa"], aud: "cairn" });
  });

  test("a session nobody knows how it was opened (before COMPTE-26) has level 0 and no amr", async () => {
    const browser = await signedIn("ada@exemple.ch");
    raw().prepare("delete from session_proof where session_id = ?").run(await sessionIdOf(browser));
    const s = await start();
    const back = (await browser.fetch(s.url)).headers.get("location")!;
    const claims = (await finish(s, back)).claims()!;
    expect(claims.acr).toBe("0");
    expect(claims.amr).toBeUndefined();
  });

  test("the rules of proof.ts", () => {
    expect(P.levelOfAmr([])).toBe(0);
    expect(P.levelOfAmr(["pwd"])).toBe(1);
    expect(P.levelOfAmr(["pwd", "mfa"])).toBe(2);
    expect(P.levelOfAmr(P.AMR.passkey(true))).toBe(2);
    expect(P.AMR.passkey(false)).toEqual(["hwk", "user", "mfa"]);
    // The lowest level the tool accepts; unknown values ignored.
    expect(P.askedLevel({ acr_values: `urn:ailleurs ${ACR2} ${ACR1}` })).toBe(1);
    expect(P.askedLevel({ acr_values: "urn:ailleurs" })).toBe(0);
    expect(P.askedLevel({ claims: JSON.stringify({ id_token: { acr: { essential: true, values: [ACR2] } } }) })).toBe(2);
    expect(P.askedLevel({ claims: { id_token: { acr: { essential: false, value: ACR2 } } } })).toBe(0);
    expect(P.moveEssentialAcr({ claims: JSON.stringify({ id_token: { acr: { essential: true, value: ACR2 } }, userinfo: { email: null } }) })).toEqual({
      acr_values: ACR2,
      claims: JSON.stringify({ userinfo: { email: null } }),
    });
    expect(P.moveEssentialAcr({ claims: JSON.stringify({ id_token: { acr: { essential: true, value: "urn:ailleurs" } } }) })).toBeNull();
  });
});

describe("A tool that asks for two factors", () => {
  test("a weaker session signs in again, with the code this time, and comes back at the right level", async () => {
    const browser = await signedIn("chloe@exemple.ch");
    // As if this session had been opened with the password alone (a device trusted before, say).
    P.recordProof(await sessionIdOf(browser), ["pwd"]);
    const s = await start({ acr_values: ACR2 });
    const res = await browser.fetch(s.url);
    expect(res.status).toBe(302);
    const login = new URL(res.headers.get("location")!, ISSUER_ORIGIN);
    expect(login.pathname).toBe("/connexion");
    expect(login.searchParams.get("prompt")).toBe("login");
    const back = await signInThere(browser, login.href, "chloe@exemple.ch");
    expect(back.startsWith(`${REDIRECT}?code=`)).toBe(true);
    expect((await finish(s, back)).claims()).toMatchObject({ acr: ACR2 });
  });

  test("a session already at the level goes straight through", async () => {
    const browser = await signedIn("eli@exemple.ch");
    const s = await start({ acr_values: ACR2 });
    const back = (await browser.fetch(s.url)).headers.get("location")!;
    expect(back.startsWith(`${REDIRECT}?code=`)).toBe(true);
    expect((await finish(s, back)).claims()).toMatchObject({ acr: ACR2, amr: ["pwd", "otp", "mfa"] });
  });

  test("an essential acr claim works like acr_values", async () => {
    const browser = await signedIn("ada@exemple.ch");
    const s = await start({ claims: JSON.stringify({ id_token: { acr: { essential: true, values: [ACR2] } } }) });
    const res = await browser.fetch(s.url);
    // Ada has neither code nor passkey: she is told how to get there, and no code is issued.
    expect(res.headers.get("location")).toBe(`${ISSUER_ORIGIN}/refus?outil=cairn&raison=niveau`);
  });

  test("an essential acr this service does not give is refused by the provider", async () => {
    const browser = await signedIn("ada@exemple.ch");
    const s = await start({ claims: JSON.stringify({ id_token: { acr: { essential: true, value: "urn:ailleurs:fort" } } }) });
    const location = (await browser.fetch(s.url)).headers.get("location")!;
    expect(location).toContain("error=access_denied");
    expect(location).not.toContain("code=");
  });

  test("without code nor passkey: the refusal page says why, and the audit log keeps it", async () => {
    const browser = await signedIn("dan@exemple.ch");
    const s = await start({ acr_values: ACR2 });
    expect((await browser.fetch(s.url)).headers.get("location")).toBe(`${ISSUER_ORIGIN}/refus?outil=cairn&raison=niveau`);
    expect(A.listAudit({ limit: 1 })[0]).toMatchObject({ action: "outil.niveau_insuffisant", ok: false, actorEmail: "dan@exemple.ch", target: "cairn", detail: { demande: ACR2, obtenu: ACR1 } });
  });

  test("with prompt=none, the tool gets login_required, from this issuer, with its state", async () => {
    const browser = await signedIn("ada@exemple.ch");
    const s = await start({ acr_values: ACR2, prompt: "none" });
    const back = new URL((await browser.fetch(s.url)).headers.get("location")!);
    expect(back.origin + back.pathname).toBe(REDIRECT);
    expect(back.searchParams.get("error")).toBe("login_required");
    expect(back.searchParams.get("state")).toBe(s.state);
    expect(back.searchParams.get("iss")).toBe(`${ISSUER_ORIGIN}/api/auth`);
    expect(back.searchParams.get("code")).toBeNull();
  });
});

describe("A tool that always requires two factors (<NOM>_TWO_FACTOR=1)", () => {
  test("a password sign-in from the tool ends on the refusal page, never with a code", async () => {
    process.env.CAIRN_TWO_FACTOR = "1";
    const s = await start();
    const browser = new Browser(auth.handler);
    const res = await browser.post("/api/auth/sign-in/email", { email: "dan@exemple.ch", password: PASSWORD, oauth_query: new URL((await browser.fetch(s.url)).headers.get("location")!, ISSUER_ORIGIN).search.slice(1) });
    expect(res.headers.get("location") ?? (await json(res)).url).toBe(`${ISSUER_ORIGIN}/refus?outil=cairn&raison=niveau`);
  });

  test("password and code get in", async () => {
    process.env.CAIRN_TWO_FACTOR = "1";
    const s = await start();
    const browser = new Browser(auth.handler);
    const back = await signInThere(browser, (await browser.fetch(s.url)).headers.get("location")!, "eli@exemple.ch");
    expect((await finish(s, back)).claims()).toMatchObject({ acr: ACR2 });
  });

  test("the tokens of a weaker session, given before the rule, are not renewed", async () => {
    const s = await start();
    const browser = new Browser(auth.handler);
    const tokens = await finish(s, await signInThere(browser, (await browser.fetch(s.url)).headers.get("location")!, "ada@exemple.ch"));
    process.env.CAIRN_TWO_FACTOR = "1";
    await expect(oidc.refreshTokenGrant(config, tokens.refresh_token!)).rejects.toMatchObject({ error: "invalid_grant" });
  });
});

describe("Re-authentication on demand", () => {
  test("max_age: a session older than asked signs in again, and auth_time is the new sign-in", async () => {
    const browser = await signedIn("ada@exemple.ch");
    raw().prepare('update "session" set "createdAt" = ? where "id" = ?').run(new Date(Date.now() - 3600_000).toISOString(), await sessionIdOf(browser));
    const s = await start({ max_age: "600" });
    const res = await browser.fetch(s.url);
    expect(new URL(res.headers.get("location")!, ISSUER_ORIGIN).pathname).toBe("/connexion");
    const before = Math.floor(Date.now() / 1000);
    const claims = (await finish(s, await signInThere(browser, res.headers.get("location")!, "ada@exemple.ch"))).claims()!;
    expect(claims.auth_time).toBeGreaterThanOrEqual(before - 1);
  });

  test("prompt=login asks again even for a fresh session", async () => {
    const browser = await signedIn("ada@exemple.ch");
    const s = await start({ prompt: "login" });
    const res = await browser.fetch(s.url);
    expect(new URL(res.headers.get("location")!, ISSUER_ORIGIN).pathname).toBe("/connexion");
  });
});

describe("The admin needs two factors", () => {
  test("a session opened before the second factor was switched on does not open the admin; a sign-in with the code does", async () => {
    // Dan signs in with his password, then switches the second factor on elsewhere (here: in the database).
    const old = await signedIn("dan@exemple.ch");
    raw().prepare('update "user" set "twoFactorEnabled" = 1 where email = ?').run("dan@exemple.ch");
    const refused = await old.fetch("/api/auth/admin/list-users");
    expect(refused.status).toBe(403);
    expect(((await refused.json()) as { code: string }).code).toBe("ADMIN_SESSION_EXPIRED");
    raw().prepare('update "user" set "twoFactorEnabled" = 0 where email = ?').run("dan@exemple.ch");

    const chloe = await signedIn("chloe@exemple.ch");
    expect((await chloe.fetch("/api/auth/admin/list-users")).status).toBe(200);
  });
});
