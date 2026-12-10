import crypto from "node:crypto";
import * as oidc from "openid-client";
import { beforeAll, describe, expect, test } from "vitest";
import { Browser, freshEnv, ISSUER_ORIGIN, TOOL_SECRET, TOOL_URL } from "./helpers";

freshEnv();

type Auth = Awaited<ReturnType<typeof import("@/server/auth").getAuth>>;
let auth: Auth;
let config: oidc.Configuration;
let ids: { ada: string; bob: string; lea: string };
const PASSWORD = "un-bon-mot-de-passe";
const REDIRECT = `${TOOL_URL}/api/auth/compte/callback`;

beforeAll(async () => {
  const server = await import("@/server/auth");
  const { lamioHash } = await import("@/server/password");
  const { hashPassword } = await import("better-auth/crypto");
  auth = await server.getAuth();
  const hash = await hashPassword(PASSWORD);
  const ada = await server.addPerson(auth, { name: "Ada Admin", email: "ada@exemple.ch", role: "admin", passwordHash: hash });
  const bob = await server.addPerson(auth, { name: "Bob Membre", email: "bob@exemple.ch", role: "user", passwordHash: hash });
  // Léa comes from Lamio: same id, same scrypt hash as there.
  const salt = crypto.randomBytes(16).toString("hex");
  const lamio = crypto.scryptSync(PASSWORD, salt, 32).toString("hex");
  const lea = await server.addPerson(auth, { id: "lamio-lea-01", name: "Léa Lamio", email: "lea@exemple.ch", role: "user", passwordHash: lamioHash(salt, lamio) });
  ids = { ada: ada.id, bob: bob.id, lea: lea.id };

  // The tool's side: openid-client, the reference client library, talking to the handler directly.
  config = await oidc.discovery(new URL(server.issuer()), "cairn", undefined, oidc.ClientSecretBasic(TOOL_SECRET), {
    execute: [oidc.allowInsecureRequests],
    [oidc.customFetch]: (url, options) => auth.handler(new Request(url, options as RequestInit)),
  });
  config[oidc.customFetch] = (url, options) => auth.handler(new Request(url, options as RequestInit));
});

/** What a tool does to start a sign-in, then what the browser does on the login page. */
async function signIn(email: string, password = PASSWORD) {
  const browser = new Browser(auth.handler);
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
  });
  const toLogin = await browser.fetch(url.href);
  expect(toLogin.status).toBe(302);
  const login = new URL(toLogin.headers.get("location")!, ISSUER_ORIGIN);
  expect(login.pathname).toBe("/connexion");
  const res = await browser.post("/api/auth/sign-in/email", { email, password, oauth_query: login.search.slice(1) });
  const text = await res.text();
  if (process.env.DBG) console.log(res.status, [...res.headers], text);
  const body = (text ? JSON.parse(text) : {}) as { redirect?: boolean; url?: string; code?: string };
  return { browser, res, body, verifier, state, nonce, authorizeUrl: url.href };
}

describe("OpenID Connect, from the tool's side", () => {
  test("discovery announces the standard endpoints", () => {
    const meta = config.serverMetadata();
    expect(meta.issuer).toBe(`${ISSUER_ORIGIN}/api/auth`);
    expect(meta.code_challenge_methods_supported).toEqual(["S256"]);
    expect(meta.end_session_endpoint).toBeTruthy();
    expect(meta.jwks_uri).toBeTruthy();
  });

  test("an admin signs in and the tool gets a verified identity", async () => {
    const { body, verifier, state, nonce } = await signIn("ada@exemple.ch");
    expect(body.redirect).toBe(true);
    const back = new URL(body.url!);
    expect(back.origin + back.pathname).toBe(REDIRECT);

    const tokens = await oidc.authorizationCodeGrant(config, back, { pkceCodeVerifier: verifier, expectedState: state, expectedNonce: nonce });
    const claims = tokens.claims()!;
    expect(claims.sub).toBe(ids.ada);
    expect(claims.aud).toBe("cairn");
    expect(claims).toMatchObject({ name: "Ada Admin", email: "ada@exemple.ch", role: "admin", two_factor: false });
    expect(typeof claims.auth_time).toBe("number");

    const info = await oidc.fetchUserInfo(config, tokens.access_token, claims.sub);
    expect(info).toMatchObject({ sub: ids.ada, email: "ada@exemple.ch", role: "admin" });

    // The refresh token rotates and still answers for the same person.
    expect(tokens.refresh_token).toBeTruthy();
    const again = await oidc.refreshTokenGrant(config, tokens.refresh_token!);
    expect(again.claims()?.sub).toBe(ids.ada);

    // A code works once.
    await expect(oidc.authorizationCodeGrant(config, back, { pkceCodeVerifier: verifier, expectedState: state, expectedNonce: nonce })).rejects.toThrow();
  });

  test("an already signed-in browser goes straight back to the tool", async () => {
    const { browser, authorizeUrl } = await signIn("ada@exemple.ch");
    const res = await browser.fetch(authorizeUrl);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain(`${REDIRECT}?code=`);
  });

  test("a wrong PKCE verifier, a wrong secret or another return address are refused", async () => {
    const { body, state, nonce } = await signIn("ada@exemple.ch");
    await expect(oidc.authorizationCodeGrant(config, new URL(body.url!), { pkceCodeVerifier: oidc.randomPKCECodeVerifier(), expectedState: state, expectedNonce: nonce })).rejects.toThrow();

    const second = await signIn("ada@exemple.ch");
    const impostor = await oidc.discovery(new URL(config.serverMetadata().issuer), "cairn", undefined, oidc.ClientSecretBasic("x".repeat(40)), {
      execute: [oidc.allowInsecureRequests],
      [oidc.customFetch]: (url, options) => auth.handler(new Request(url, options as RequestInit)),
    });
    impostor[oidc.customFetch] = (url, options) => auth.handler(new Request(url, options as RequestInit));
    await expect(oidc.authorizationCodeGrant(impostor, new URL(second.body.url!), { pkceCodeVerifier: second.verifier, expectedState: second.state, expectedNonce: second.nonce })).rejects.toThrow();

    const browser = new Browser(auth.handler);
    const evil = new URL(second.authorizeUrl);
    evil.searchParams.set("redirect_uri", "https://ailleurs.exemple/voler");
    const res = await browser.fetch(evil.href);
    expect(res.headers.get("location") ?? "").not.toContain("ailleurs.exemple/voler?code");
  });

  test("a wrong password opens nothing", async () => {
    const { res, body } = await signIn("ada@exemple.ch", "pas-le-bon-mot-de-passe");
    expect(res.status).toBe(401);
    expect(body.url).toBeUndefined();
  });
});

describe("OAuth 2.1, strictly (COMPTE-23)", () => {
  /** The authorization request of a signed-in browser, with some parameters changed (null removes one). */
  async function authorize(changes: Record<string, string | null>) {
    const { browser, authorizeUrl } = await signIn("ada@exemple.ch");
    const url = new URL(authorizeUrl);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    const res = await browser.fetch(url.href);
    return res.headers.get("location") ?? "";
  }
  const issuer = () => config.serverMetadata().issuer;
  const basic = `Basic ${Buffer.from(`cairn:${TOOL_SECRET}`).toString("base64")}`;
  const token = (body: Record<string, string>, headers: Record<string, string> = { authorization: basic }) =>
    auth.handler(
      new Request(config.serverMetadata().token_endpoint!, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", ...headers },
        body: new URLSearchParams(body),
      }),
    );

  test("discovery announces only what is allowed: a code with S256, refresh tokens, the secret in the header", () => {
    const meta = config.serverMetadata();
    expect(meta.response_types_supported).toEqual(["code"]);
    expect(meta.grant_types_supported).toEqual(["authorization_code", "refresh_token"]);
    expect(meta.code_challenge_methods_supported).toEqual(["S256"]);
    expect(meta.token_endpoint_auth_methods_supported).toEqual(["client_secret_basic"]);
    expect(meta.authorization_response_iss_parameter_supported).toBe(true);
  });

  test("the code comes back with the issuer (RFC 9207)", async () => {
    const back = new URL(await authorize({}));
    expect(back.origin + back.pathname).toBe(REDIRECT);
    expect(back.searchParams.get("code")).toBeTruthy();
    expect(back.searchParams.get("iss")).toBe(issuer());
  });

  test("no code without PKCE, nor with the plain method; the error says who answered", async () => {
    const without: Record<string, string | null>[] = [{ code_challenge: null, code_challenge_method: null }, { code_challenge_method: "plain" }, { code_challenge_method: null }];
    for (const changes of without) {
      const back = new URL(await authorize(changes), ISSUER_ORIGIN);
      expect(back.origin + back.pathname).toBe(REDIRECT);
      expect(back.searchParams.get("error")).toBe("invalid_request");
      expect(back.searchParams.get("iss")).toBe(issuer());
      expect(back.searchParams.has("code")).toBe(false);
    }
  });

  test("no implicit or hybrid flow: never a token or a code in the answer", async () => {
    for (const response_type of ["token", "id_token", "code id_token", "code token"]) {
      const location = await authorize({ response_type });
      expect(location).not.toMatch(/[?&#](code|access_token|id_token)=/);
      expect(location).toMatch(/[?&#]error=unsupported_response_type/);
    }
  });

  test("the return address must match exactly: no extra slash, query, fragment, suffix or other scheme", async () => {
    const near = [`${REDIRECT}/`, `${REDIRECT}?suite=1`, `${REDIRECT}#fin`, `${REDIRECT}x`, `${REDIRECT}/../callback`, REDIRECT.replace("http://", "https://")];
    for (const redirect_uri of near) {
      const location = await authorize({ redirect_uri });
      expect(location).not.toMatch(/[?&]code=/);
      expect(location.startsWith(redirect_uri)).toBe(false);
    }
  });

  test("the token endpoint refuses the password grant, client_credentials and a secret sent in the body", async () => {
    for (const grant_type of ["password", "client_credentials", "implicit"]) {
      const res = await token({ grant_type, username: "ada@exemple.ch", password: PASSWORD, scope: "openid" });
      expect(res.status).toBe(400);
      expect(((await res.json()) as { error: string }).error).toBe("unsupported_grant_type");
    }
    // A real code, but the secret in the body (client_secret_post) instead of the header the tool registered.
    const { body, verifier } = await signIn("ada@exemple.ch");
    const code = new URL(body.url!).searchParams.get("code")!;
    const res = await token({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: REDIRECT, client_id: "cairn", client_secret: TOOL_SECRET }, {});
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toBe("invalid_client");
  });

  test("the client the tools copy (clients/compte.ts) refuses an answer without the issuer, or from another one", async () => {
    const { finishSignIn } = await import("../clients/compte");
    const s = { issuer: issuer(), clientId: "cairn", clientSecret: TOOL_SECRET, redirectUri: REDIRECT };
    const cookie = Buffer.from(JSON.stringify({ state: "etat", nonce: "n", verifier: "v", next: "/" })).toString("base64url");
    for (const iss of [null, "https://pirate.exemple/api/auth"]) {
      const url = new URL(REDIRECT);
      url.searchParams.set("code", "un-code");
      url.searchParams.set("state", "etat");
      if (iss) url.searchParams.set("iss", iss);
      await expect(finishSignIn(url.href, cookie, s)).rejects.toThrow("Réponse d'un autre service");
    }
  });
});

describe("Who may open which tool", () => {
  test("a member without access is sent to the refusal page, and no token is ever issued", async () => {
    const { body, res: answer, browser, authorizeUrl } = await signIn("bob@exemple.ch");
    expect(body.url ?? answer.headers.get("location")).toBe(`${ISSUER_ORIGIN}/refus?outil=cairn`);
    // Signed in now: asking again is refused before any code exists.
    const res = await browser.fetch(authorizeUrl);
    expect(res.headers.get("location")).toBe(`${ISSUER_ORIGIN}/refus?outil=cairn`);
  });

  test("once the admin ticks the tool, the member gets in, with the role of a member", async () => {
    const { setToolAccess } = await import("@/server/db");
    setToolAccess("cairn", ids.bob, true);
    const { body, verifier, state, nonce } = await signIn("bob@exemple.ch");
    const tokens = await oidc.authorizationCodeGrant(config, new URL(body.url!), { pkceCodeVerifier: verifier, expectedState: state, expectedNonce: nonce });
    expect(tokens.claims()).toMatchObject({ sub: ids.bob, role: "member" });

    // Access withdrawn: the refresh token stops giving identities.
    setToolAccess("cairn", ids.bob, false);
    // An OAuth error the tool's library understands, with the 403 clients/compte.ts turns into "not open to your account".
    await expect(oidc.refreshTokenGrant(config, tokens.refresh_token!)).rejects.toMatchObject({ status: 403, error: "invalid_grant" });
  });
});

describe("Accounts imported from Lamio", () => {
  test("keep their id and their password", async () => {
    const { setToolAccess } = await import("@/server/db");
    setToolAccess("cairn", ids.lea, true);
    const { body, verifier, state, nonce } = await signIn("lea@exemple.ch");
    const tokens = await oidc.authorizationCodeGrant(config, new URL(body.url!), { pkceCodeVerifier: verifier, expectedState: state, expectedNonce: nonce });
    expect(tokens.claims()?.sub).toBe("lamio-lea-01");
    const wrong = await signIn("lea@exemple.ch", "autre-mot-de-passe");
    expect(wrong.res.status).toBe(401);
  });
});

describe("Closed doors", () => {
  test("nobody can sign up on their own", async () => {
    const browser = new Browser(auth.handler);
    const res = await browser.post("/api/auth/sign-up/email", { name: "Intrus", email: "intrus@exemple.ch", password: PASSWORD });
    expect(res.ok).toBe(false);
  });

  test("a signed-in member cannot register a tool of their own", async () => {
    const { browser } = await signIn("bob@exemple.ch");
    const res = await browser.post("/api/auth/oauth2/create-client", { redirect_uris: ["https://ailleurs.exemple/cb"] });
    expect(res.ok).toBe(false);
  });
});

describe("A tool's tokens do not outlive the account session", () => {
  /** Léa signs in to the tool (she may open it): her browser, and the tool's tokens. */
  async function toolSession() {
    const { setToolAccess } = await import("@/server/db");
    setToolAccess("cairn", ids.lea, true);
    const { browser, body, verifier, state, nonce } = await signIn("lea@exemple.ch");
    const tokens = await oidc.authorizationCodeGrant(config, new URL(body.url!), { pkceCodeVerifier: verifier, expectedState: state, expectedNonce: nonce });
    expect(tokens.refresh_token).toBeTruthy();
    return { browser, tokens };
  }

  test("signing out ends the tokens of that session, and only of that one", async () => {
    const here = await toolSession();
    const elsewhere = await toolSession();
    const res = await here.browser.post("/api/auth/sign-out", {});
    expect(res.ok).toBe(true);
    await expect(oidc.refreshTokenGrant(config, here.tokens.refresh_token!)).rejects.toThrow();
    // The other device, still signed in: its tool goes on.
    const renewed = await oidc.refreshTokenGrant(config, elsewhere.tokens.refresh_token!);
    expect(renewed.claims()?.sub).toBe(ids.lea);
    await elsewhere.browser.post("/api/auth/sign-out", {});
  });

  test("« sign out the other devices » ends their tools' tokens, not this device's", async () => {
    const here = await toolSession();
    const other = await toolSession();
    const res = await here.browser.post("/api/auth/revoke-other-sessions", {});
    expect(res.ok).toBe(true);
    await expect(oidc.refreshTokenGrant(config, other.tokens.refresh_token!)).rejects.toThrow();
    const renewed = await oidc.refreshTokenGrant(config, here.tokens.refresh_token!);
    expect(renewed.claims()?.sub).toBe(ids.lea);
  });

  test("a new password ends every tool token of the account", async () => {
    const here = await toolSession();
    const other = await toolSession();
    const next = "un-autre-bon-mot-de-passe";
    const res = await here.browser.post("/api/auth/change-password", { currentPassword: PASSWORD, newPassword: next, revokeOtherSessions: true });
    expect(res.ok).toBe(true);
    await expect(oidc.refreshTokenGrant(config, other.tokens.refresh_token!)).rejects.toThrow();
    await expect(oidc.refreshTokenGrant(config, here.tokens.refresh_token!)).rejects.toThrow();
    // Back to the usual password for the other tests.
    const back = await here.browser.post("/api/auth/change-password", { currentPassword: next, newPassword: PASSWORD });
    expect(back.ok).toBe(true);
  });

  test("an admin action on the account ends them all; tokens without a person are left alone", async () => {
    const { dropToolTokens, dropOrphanToolTokens } = await import("@/server/tool-tokens");
    const one = await toolSession();
    const two = await toolSession();
    expect(dropOrphanToolTokens()).toBe(0);
    expect(dropToolTokens(ids.lea, "all")).toBeGreaterThan(0);
    await expect(oidc.refreshTokenGrant(config, one.tokens.refresh_token!)).rejects.toThrow();
    await expect(oidc.refreshTokenGrant(config, two.tokens.refresh_token!)).rejects.toThrow();
  });
});
