import "server-only";
import crypto from "node:crypto";
import { oauthProvider } from "@better-auth/oauth-provider";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { getMigrations } from "better-auth/db/migration";
import { nextCookies } from "better-auth/next-js";
import { admin, jwt, signJWT, twoFactor, type JwtOptions } from "better-auth/plugins";
import { APP_NAME } from "@/lib/brand";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/utils";
import { db, dataDir, forgetPerson, isTrustedAdmin, mayOpenTool } from "./db";
import { password } from "./password";
import { ACR_SUPPORTED, acrOf, AMR, askedLevel, canReach, type Level, moveEssentialAcr, proofOf, recordProof } from "./proof";
import { audit } from "./audit";
import { clientIp, limitKey } from "./ip";
import { clearLoginFailures, LOCKED_MESSAGE, reserveTry, settleTry } from "./limits";
import { authSecret } from "./secret";
import { adminSessionFresh, REAUTH_MESSAGE, REAUTH_REQUIRED, recentlyConfirmed } from "./stepup";
import { GRACE, ROTATION, signingKeysAdapter } from "./signing-keys";
import { tool, tools, type Tool } from "./tools";
import { dropOrphanToolTokens, dropToolTokens, ENDS_TOOL_TOKENS } from "./tool-tokens";

/** The public address of this service: the "issuer" every tool trusts. */
export const baseUrl = () => (process.env.COMPTE_URL ?? "http://localhost:3000").trim().replace(/\/+$/, "");

/** Where the OpenID Connect endpoints live, and the value of "iss" in every token. */
export const issuer = () => `${baseUrl()}/api/auth`;

const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");
const isLocal = (url: URL) => url.hostname === "localhost" || url.hostname === "127.0.0.1";

export const ADMIN_NEEDS_2FA = "Active la double authentification pour utiliser l'admin.";
export const ADMIN_SESSION_EXPIRED = "Reconnecte-toi avec ta double authentification pour continuer : ta session a plus de 12 heures, ou a été ouverte sans elle.";

/** Admin routes that change who can do what: they also need the code typed in the last minutes. */
const SENSITIVE_ADMIN_PATHS = new Set(["/admin/create-user", "/admin/update-user", "/admin/set-role", "/admin/remove-user", "/admin/set-user-password", "/admin/impersonate-user", "/admin/ban-user"]);

/**
 * The error a route answered with, if any. The OAuth provider throws its own copy of APIError (from
 * better-call), so `instanceof` misses it: look at the shape instead.
 */
function errorOf(returned: unknown): { statusCode: number; body?: unknown } | null {
  if (!returned || typeof returned !== "object" || !("statusCode" in returned)) return null;
  const statusCode = Number((returned as { statusCode: unknown }).statusCode);
  return statusCode >= 400 ? { statusCode, body: (returned as { body?: unknown }).body } : null;
}

/** The signing keys: encrypted at rest, rotated every 90 days, the next one published a week ahead (signing-keys.ts). */
const jwtOptions: JwtOptions = {
  disableSettingJwtHeader: true,
  jwks: { rotationInterval: ROTATION, gracePeriod: GRACE },
  adapter: signingKeysAdapter(() => jwtOptions),
};

/** Lifetime of a tool's access token and ID token. */
export const ACCESS_TOKEN_SECONDS = 600;

/**
 * Before the provider answers a refresh: is this refresh token one that was already used? The provider
 * stores tokens as the SHA-256 of their value (base64url), and marks a used one as revoked.
 */
function noteRefreshTokenReplay(body: Record<string, unknown> | undefined, headers: Headers | undefined) {
  if (body?.grant_type !== "refresh_token" || typeof body.refresh_token !== "string") return;
  const stored = crypto.createHash("sha256").update(body.refresh_token).digest("base64url");
  const row = db().prepare(`select "userId", "clientId", "revoked" from "oauthRefreshToken" where "token" = ?`).get(stored) as
    | { userId: string | null; clientId: string; revoked: string | number | null }
    | undefined;
  if (!row?.revoked || !row.userId) return;
  const person = db().prepare(`select "email" from "user" where "id" = ?`).get(row.userId) as { email: string } | undefined;
  audit({ action: "outil.jeton-rejoue", ok: false, actorId: row.userId, actorEmail: person?.email, target: row.clientId, detail: { suite: "tous les jetons de l'outil pour ce compte sont révoqués" }, headers });
}

const refusal = (toolId: string, reason?: "niveau") => `${baseUrl()}/refus?outil=${toolId}${reason ? `&raison=${reason}` : ""}`;

/** The level a tool always requires (<NOM>_TWO_FACTOR=1), whatever it asks. */
const toolLevel = (t: Tool | null): Level => (t?.twoFactor ? 2 : 0);

type AuthorizeQuery = Record<string, unknown> & { client_id?: unknown; redirect_uri?: unknown; state?: unknown; prompt?: unknown; acr_values?: unknown; claims?: unknown };

/** An error sent back to the tool (only to its own registered return address), with the issuer (RFC 9207). */
function errorToTool(t: Tool, query: AuthorizeQuery, error: string, description: string) {
  if (query.redirect_uri !== t.redirectUri) return refusal(t.id, "niveau");
  const url = new URL(t.redirectUri);
  url.searchParams.set("error", error);
  url.searchParams.set("error_description", description);
  if (typeof query.state === "string") url.searchParams.set("state", query.state);
  url.searchParams.set("iss", issuer());
  return url.href;
}

/**
 * The level of proof a sign-in needs (COMPTE-26): the tool's own rule (<NOM>_TWO_FACTOR=1), or what the
 * request asks (acr_values, or an essential "acr" claim, moved to acr_values: see proof.ts).
 * A session below it signs in again, unless the request forbids any page (prompt=none: the tool
 * gets "login_required"), the person just signed in, or cannot reach the level (no code, no passkey):
 * then the refusal page says what to do. Runs again when the sign-in resumes.
 */
async function levelGate(ctx: HookCtx, asked: Tool, session: { session: { id: string }; user: { id: string; email: string; twoFactorEnabled?: boolean | null } } | null) {
  const query = (ctx.query ?? {}) as AuthorizeQuery;
  const moved = moveEssentialAcr(query);
  const q = moved ?? query;
  const need = Math.max(toolLevel(asked), askedLevel(q)) as Level;
  if (session && proofOf(session.session.id).level < need) {
    const prompt = typeof q.prompt === "string" ? q.prompt.split(" ").filter(Boolean) : [];
    if (prompt.includes("none")) throw ctx.redirect(errorToTool(asked, q, "login_required", "a stronger sign-in is required"));
    const resumed = typeof (ctx.body as { oauth_query?: unknown } | undefined)?.oauth_query === "string";
    if (resumed || !canReach(session.user, need)) {
      audit({ action: "outil.niveau_insuffisant", ok: false, actorId: session.user.id, actorEmail: session.user.email, target: asked.id, detail: { demande: acrOf(need), obtenu: acrOf(proofOf(session.session.id).level) }, headers: ctx.headers });
      throw ctx.redirect(refusal(asked.id, "niveau"));
    }
    return { context: { query: { ...q, prompt: [...new Set([...prompt, "login"])].join(" ") } } };
  }
  if (moved) return { context: { query: moved } };
}

/** The routes that open a session, and how the person proved who they are there (see proof.ts). */
function noteProof(ctx: HookCtx) {
  const returned = ctx.context.returned;
  const created = ctx.context.newSession;
  if (!created || errorOf(returned) || returned instanceof APIError) return;
  // A password that now waits for the code: no session yet.
  if (returned && typeof returned === "object" && "twoFactorRedirect" in returned) return;
  const id = created.session.id;
  switch (ctx.path) {
    case "/sign-in/email":
      // With a second factor on, Better Auth asks no code only on a device trusted after a code typed there.
      return recordProof(id, created.user.twoFactorEnabled === true ? AMR.trustedDevice : AMR.password);
    case "/two-factor/verify-totp":
    case "/two-factor/verify-backup-code":
      return recordProof(id, AMR.passwordAndCode);
    case "/passkey/verify-authentication": {
      const credential = (ctx.body as { response?: { id?: unknown } } | undefined)?.response?.id;
      const row = typeof credential === "string" ? (db().prepare('select "backedUp" from "passkey" where "credentialID" = ?').get(credential) as { backedUp: number | null } | undefined) : undefined;
      return recordProof(id, AMR.passkey(!!row?.backedUp));
    }
    default: {
      // A session renewed for the same person (a new password, for instance) keeps the proof of the one it replaces.
      // A session for someone else (an admin acting as a member) proves nothing about that person.
      const before = ctx.context.session;
      if (before && before.user.id === created.user.id && before.session.id !== id) {
        const { amr } = proofOf(before.session.id);
        if (amr.length) recordProof(id, amr);
      }
    }
  }
}

/** Reads the JSON payload and header of a token this service just signed. */
const jwtPart = (token: string, i: 0 | 1) => JSON.parse(Buffer.from(token.split(".")[i], "base64url").toString("utf8")) as Record<string, unknown>;

/**
 * The provider writes acr "0" and no amr in every ID token, and lets nobody else set them: the token is
 * signed again, with the same key, with how its session was proved (OpenID Connect Core §2).
 */
async function addProofToIdToken(ctx: HookCtx) {
  const returned = ctx.context.returned as { id_token?: unknown } | null | undefined;
  if (!returned || typeof returned !== "object" || errorOf(returned) || typeof returned.id_token !== "string") return;
  const header = jwtPart(returned.id_token, 0);
  const payload = jwtPart(returned.id_token, 1);
  const { amr, level } = proofOf(typeof payload.sid === "string" ? payload.sid : null);
  const { amr: _amr, ...rest } = payload;
  returned.id_token = await signJWT(ctx, {
    options: jwtOptions,
    payload: { ...rest, acr: acrOf(level), ...(amr.length ? { amr } : {}) },
    signingKeyId: typeof header.kid === "string" ? header.kid : undefined,
  });
}

/** A tool that requires two factors does not renew the tokens of a weaker session (for instance, one from before the rule). */
function refuseWeakRefresh(body: Record<string, unknown> | undefined) {
  if (body?.grant_type !== "refresh_token" || typeof body.refresh_token !== "string") return;
  const stored = crypto.createHash("sha256").update(body.refresh_token).digest("base64url");
  const row = db().prepare(`select "clientId", "sessionId" from "oauthRefreshToken" where "token" = ?`).get(stored) as { clientId: string; sessionId: string | null } | undefined;
  if (!row) return;
  if (proofOf(row.sessionId).level < toolLevel(tool(row.clientId)))
    throw new APIError("BAD_REQUEST", { error: "invalid_grant", error_description: "this tool requires a sign-in with two factors" });
}

/** What each route of Better Auth means in the audit log (routes not listed are not logged). */
const AUTH_EVENTS: Record<string, string> = {
  "/sign-in/email": "connexion",
  "/passkey/verify-authentication": "connexion",
  "/two-factor/verify-totp": "connexion",
  "/two-factor/verify-backup-code": "connexion",
  "/sign-out": "deconnexion",
  "/two-factor/enable": "2fa.demarree",
  "/two-factor/disable": "2fa.desactivee",
  "/two-factor/generate-backup-codes": "2fa.codes_renouveles",
  "/passkey/verify-registration": "passkey.ajoutee",
  "/passkey/delete-passkey": "passkey.supprimee",
  "/change-password": "mot_de_passe.change",
  "/update-user": "profil.modifie",
  "/revoke-session": "session.revoquee",
  "/revoke-sessions": "session.toutes_revoquees",
  "/revoke-other-sessions": "session.autres_revoquees",
  "/admin/create-user": "admin.compte_cree",
  "/admin/update-user": "admin.compte_modifie",
  "/admin/set-role": "admin.role_change",
  "/admin/remove-user": "admin.compte_supprime",
  "/admin/ban-user": "admin.compte_bloque",
  "/admin/unban-user": "admin.compte_debloque",
  "/admin/revoke-user-session": "admin.session_revoquee",
  "/admin/revoke-user-sessions": "admin.sessions_revoquees",
  "/admin/set-user-password": "admin.mot_de_passe_defini",
  "/admin/impersonate-user": "admin.usurpation",
  "/admin/stop-impersonating": "admin.usurpation_fin",
  "/oauth2/consent": "oauth.consentement",
};

const SIGN_IN_METHOD: Record<string, string> = {
  "/sign-in/email": "mot de passe",
  "/passkey/verify-authentication": "passkey",
  "/two-factor/verify-totp": "code 2FA",
  "/two-factor/verify-backup-code": "code de secours",
};

type HookCtx = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

/** One line in the audit log for each sign-in, security change or admin action, refused or done. */
function auditAuthEvent(ctx: HookCtx) {
  const event = AUTH_EVENTS[ctx.path];
  if (!event) return;
  const returned = ctx.context.returned;
  const failed = returned instanceof APIError;
  const body = (ctx.body ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : null);
  const before = ctx.context.session?.user;
  const actor = ctx.context.newSession?.user ?? before;
  const error = failed ? { erreur: (returned as APIError).body?.code ?? (returned as APIError).message } : {};
  let action = event;
  let detail: Record<string, unknown> = { ...error };
  let target: string | null = str(body.userId);

  if (event === "connexion") {
    // Confirming the first code while signed in switches the second factor on: that is not a sign-in.
    // (it also renews the session, so "newSession" is set either way: what tells them apart is an existing session).
    if (ctx.path === "/two-factor/verify-totp" && before) action = failed ? "2fa.activation_echouee" : "2fa.activee";
    else if (failed) action = "connexion.echouee";
    else if (returned && typeof returned === "object" && "twoFactorRedirect" in returned) action = "connexion.2fa_demandee";
    else action = "connexion.reussie";
    detail = { ...detail, methode: SIGN_IN_METHOD[ctx.path] };
  }
  if (ctx.path === "/admin/set-role") detail = { ...detail, role: body.role };
  if (ctx.path === "/admin/create-user") {
    target = str(body.email);
    detail = { ...detail, role: body.role };
  }
  if (ctx.path === "/oauth2/consent") detail = { ...detail, accepte: body.accept };

  audit({
    action,
    ok: !failed,
    actorId: actor?.id ?? null,
    actorEmail: actor?.email ?? (event === "connexion" ? str(body.email) : null),
    target,
    detail: Object.keys(detail).length ? detail : null,
    headers: ctx.headers ?? ctx.request?.headers ?? null,
  });
}

/** The tries reserved before the password check, settled once its answer is known. */
const pendingTries = new WeakMap<Request, number>();

/** Settles the try reserved for this sign-in: a wrong password stays counted, a right one clears the count. */
function settlePasswordTry(ctx: HookCtx) {
  const email = (ctx.body as { email?: unknown } | undefined)?.email;
  const id = ctx.request ? pendingTries.get(ctx.request) : undefined;
  if (typeof email !== "string") return;
  if (ctx.request) pendingTries.delete(ctx.request);
  const returned = ctx.context.returned;
  if (!(returned instanceof APIError)) return id ? settleTry(email, id, "right") : clearLoginFailures(email);
  if (id) settleTry(email, id, returned.statusCode === 401 ? "wrong" : "other");
}

/** A passkey sign-in, or an admin who sets a password or unblocks an account, lifts the locks on that address. */
async function liftLocks(ctx: HookCtx) {
  if (ctx.context.returned instanceof APIError) return;
  if (ctx.path === "/passkey/verify-authentication") {
    const email = ctx.context.newSession?.user.email;
    if (email) clearLoginFailures(email);
    return;
  }
  const userId = (ctx.body as { userId?: unknown } | undefined)?.userId;
  if (typeof userId !== "string") return;
  const row = db().prepare('select email from "user" where id = ?').get(userId) as { email: string } | undefined;
  if (row) clearLoginFailures(row.email);
}

/**
 * After a sign-out, a revoked session, a new password or an admin action: the tools lose the
 * tokens that should not outlive it (see tool-tokens.ts). A redirect is a success too.
 */
function endToolTokens(ctx: HookCtx) {
  const returned = ctx.context.returned;
  if (returned instanceof APIError && Number(returned.statusCode) >= 400) return;
  if (ENDS_TOOL_TOKENS[ctx.path] === "all") {
    const target = ctx.path.startsWith("/admin/") ? (ctx.body as { userId?: unknown } | undefined)?.userId : ctx.context.session?.user.id;
    if (typeof target === "string") dropToolTokens(target, "all");
  }
  dropOrphanToolTokens();
}

const LIFTS_LOCKS = new Set(["/passkey/verify-authentication", "/admin/set-user-password", "/admin/unban-user"]);

/** The role the tools know: "admin" or "member", as in Lamio. */
const suiteRole = (user: Record<string, unknown>) => (user.role === "admin" ? "admin" : "member");

/**
 * The provider announces the single level "0" in its discovery document, whatever it is told: the
 * document is corrected on its way out with the levels this service gives (proof.ts).
 */
function announceLevels<A extends { handler: (req: Request) => Promise<Response> }>(auth: A): A {
  const handler = auth.handler;
  auth.handler = async (req: Request) => {
    const res = await handler(req);
    if (!res.ok || !new URL(req.url).pathname.endsWith("/.well-known/openid-configuration")) return res;
    const doc = (await res.json()) as Record<string, unknown>;
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    return new Response(JSON.stringify({ ...doc, acr_values_supported: ACR_SUPPORTED }), { status: res.status, headers });
  };
  return auth;
}

function build() {
  const secure = baseUrl().startsWith("https://");
  return announceLevels(betterAuth({
    appName: APP_NAME,
    baseURL: baseUrl(),
    secret: authSecret(),
    database: db(),
    // The JWT plugin's own /token route hands session JWTs to the browser: tools get theirs from /oauth2/token.
    disabledPaths: ["/token"],
    emailAndPassword: {
      enabled: true,
      // No open sign-up: an admin creates each account.
      disableSignUp: true,
      minPasswordLength: MIN_PASSWORD,
      maxPasswordLength: MAX_PASSWORD,
      password,
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: (process.env.NODE_ENV === "production" || process.env.RATE_LIMIT === "on") && process.env.RATE_LIMIT !== "off",
      // In the database, not in memory: a restart does not hand an attacker fresh tries.
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/passkey/verify-authentication": { window: 60, max: 10 },
        "/two-factor/verify-totp": { window: 60, max: 5 },
        "/two-factor/verify-backup-code": { window: 60, max: 5 },
      },
    },
    advanced: {
      cookiePrefix: "compte",
      useSecureCookies: secure,
      // Caddy replaces X-Forwarded-For with the address it saw: that single value is the person (see ip.ts).
      ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
    },
    hooks: {
      // A member who may not open a tool is told so here, before any code is issued.
      // The same rule is enforced again when tokens are made (customIdTokenClaims below).
      before: createAuthMiddleware(async (ctx) => {
        // Too many wrong passwords for this address: password sign-in waits (a passkey still works).
        // The try is counted here, before the password is checked, so parallel requests cannot all get through.
        if (ctx.path === "/sign-in/email") {
          const email = (ctx.body as { email?: unknown } | undefined)?.email;
          if (typeof email !== "string") return;
          const reserved = reserveTry(email, limitKey(clientIp(ctx.headers)), ctx.headers);
          if (!reserved.ok) {
            audit({ action: "connexion.echouee", ok: false, actorEmail: email, detail: { methode: "mot de passe", erreur: "ACCOUNT_LOCKED" }, headers: ctx.headers });
            throw new APIError("TOO_MANY_REQUESTS", { message: LOCKED_MESSAGE, code: "ACCOUNT_LOCKED" });
          }
          if (ctx.request) pendingTries.set(ctx.request, reserved.id);
          return;
        }
        // A refresh token used a second time: someone holds a copy. The provider then ends every token of
        // that tool for the person (RFC 9700 §4.14.2); this records it, so that the admin sees it and the
        // person can be told (COMPTE-11).
        if (ctx.path === "/oauth2/token") {
          noteRefreshTokenReplay(ctx.body as Record<string, unknown> | undefined, ctx.headers);
          refuseWeakRefresh(ctx.body as Record<string, unknown> | undefined);
          return;
        }
        // The admin plugin's routes (people, roles, sessions of others) need an admin protected by a second factor.
        if (ctx.path.startsWith("/admin/")) {
          const session = await getSessionFromCtx(ctx);
          if (!session || !isTrustedAdmin(session.user)) {
            if (session) audit({ action: "admin.refus", ok: false, actorId: session.user.id, actorEmail: session.user.email, target: ctx.path, headers: ctx.headers });
            throw new APIError("FORBIDDEN", { message: ADMIN_NEEDS_2FA });
          }
          if (!adminSessionFresh(session)) {
            audit({ action: "admin.refus", ok: false, actorId: session.user.id, actorEmail: session.user.email, target: ctx.path, detail: { session: "plus de 12 h ou sans double authentification" }, headers: ctx.headers });
            throw new APIError("FORBIDDEN", { message: ADMIN_SESSION_EXPIRED, code: "ADMIN_SESSION_EXPIRED" });
          }
          if (SENSITIVE_ADMIN_PATHS.has(ctx.path) && !recentlyConfirmed(session)) throw new APIError("FORBIDDEN", { message: REAUTH_MESSAGE, code: REAUTH_REQUIRED });
          return;
        }
        if (ctx.path !== "/oauth2/authorize") return;
        const asked = tool(ctx.query?.client_id as string | undefined);
        if (!asked) return;
        const session = await getSessionFromCtx(ctx);
        if (session && !mayOpenTool(asked.id, session.user)) throw ctx.redirect(refusal(asked.id));
        return levelGate(ctx, asked, session);
      }),
      // Same answer when the request resumes right after signing in (password, code or passkey).
      after: createAuthMiddleware(async (ctx) => {
        const query = (ctx.body as { oauth_query?: unknown } | undefined)?.oauth_query;
        if (typeof query !== "string") return;
        const asked = tool(new URLSearchParams(query).get("client_id"));
        const user = ctx.context.newSession?.user ?? ctx.context.session?.user;
        if (asked && user && !mayOpenTool(asked.id, user)) return ctx.json({ redirect: true, url: refusal(asked.id) });
      }),
    },
    databaseHooks: { user: { delete: { after: async (user) => void forgetPerson(user.id) } } },
    plugins: [
      admin(),
      twoFactor({ issuer: APP_NAME }),
      // The device checks the person (fingerprint, face or PIN) every time: a passkey is then two factors.
      passkey({ rpName: APP_NAME, authenticatorSelection: { userVerification: "required" } }),
      // After the second factor (it may turn a password sign-in into "code demandé") and before the
      // provider resumes a tool's sign-in: how each new session was proved (proof.ts).
      { id: "session-proof", hooks: { after: [{ matcher: (ctx) => !!ctx.context.newSession, handler: createAuthMiddleware(async (ctx) => noteProof(ctx)) }] } },
      jwt(jwtOptions),
      oauthProvider({
        loginPage: "/connexion",
        consentPage: "/autoriser",
        scopes: ["openid", "profile", "email", "offline_access"],
        // Short-lived tokens: a stolen access token is worth 10 minutes. The tool renews it with its refresh
        // token, which works once only: each renewal gives a new one, and the old one is revoked.
        accessTokenExpiresIn: ACCESS_TOKEN_SECONDS,
        idTokenExpiresIn: ACCESS_TOKEN_SECONDS,
        // OAuth 2.1: a code with PKCE (S256 only, required by every tool below), then refresh tokens.
        // No implicit flow and no password grant exist in the provider; client_credentials is turned off
        // too, since no tool signs in without a person.
        grantTypes: ["authorization_code", "refresh_token"],
        // The tools come from the environment (src/server/tools.ts), never from the API.
        clientPrivileges: () => false,
        cachedTrustedClients: new Set(tools().map((t) => t.id)),
        storeClientSecret: { hash: sha256 },
        // http is accepted for a tool on this machine only (development).
        allowInsecureRedirectUri: isLocal,
        // The tools call these routes from their server, and they all share the address of the VPS: the
        // limits per address of the provider (20 tokens a minute) would be shared by every person of every
        // tool. These calls carry the tool's secret (32 characters or more) or a token: nothing to guess.
        rateLimit: { token: { window: 60, max: 600 }, userinfo: { window: 60, max: 600 } },
        advertisedMetadata: {
          // Every tool sends its secret in the Authorization header (see prepare() below).
          token_endpoint_auth_methods_supported: ["client_secret_basic"],
          claims_supported: ["sub", "iss", "aud", "exp", "iat", "sid", "scope", "azp", "auth_time", "acr", "amr", "name", "email", "email_verified", "role", "two_factor"],
        },
        customIdTokenClaims: ({ user, metadata }) => {
          const asked = typeof metadata?.tool === "string" ? metadata.tool : null;
          if (asked && !mayOpenTool(asked, user as { id: string; role?: string })) throw new APIError("FORBIDDEN", { error: "invalid_grant", error_description: "Cet outil n'est pas ouvert à ce compte.", message: "Cet outil n'est pas ouvert à ce compte." });
          return {
            name: user.name,
            email: user.email,
            email_verified: user.emailVerified,
            role: suiteRole(user),
            // True when the account is protected by a second factor: no session exists without it.
            two_factor: user.twoFactorEnabled === true,
          };
        },
        customUserInfoClaims: ({ user }) => ({ role: suiteRole(user), two_factor: user.twoFactorEnabled === true }),
      }),
      // After the other plugins: it sees each answer as they left it (a password sign-in turned into "code 2FA demandé").
      {
        id: "audit-log",
        hooks: {
          after: [
            { matcher: (ctx) => ctx.path === "/sign-in/email", handler: createAuthMiddleware(async (ctx) => settlePasswordTry(ctx)) },
            { matcher: (ctx) => !!ctx.path && LIFTS_LOCKS.has(ctx.path), handler: createAuthMiddleware(async (ctx) => liftLocks(ctx)) },
            { matcher: (ctx) => !!ctx.path && ctx.path in AUTH_EVENTS, handler: createAuthMiddleware(async (ctx) => auditAuthEvent(ctx)) },
            { matcher: (ctx) => !!ctx.path && ctx.path in ENDS_TOOL_TOKENS, handler: createAuthMiddleware(async (ctx) => endToolTokens(ctx)) },
            { matcher: (ctx) => ctx.path === "/oauth2/token", handler: createAuthMiddleware(async (ctx) => addProofToIdToken(ctx)) },
            // RFC 7009 §2.2: revoking a token that is unknown, already revoked or already expired is a success
            // (the provider answers 400). The tool must not learn which tokens exist, and its sign-out goes on.
            {
              matcher: (ctx) => ctx.path === "/oauth2/revoke",
              handler: createAuthMiddleware(async (ctx) => {
                const returned = errorOf(ctx.context.returned);
                if (returned?.statusCode !== 400) return;
                const body = returned.body as { error?: string; error_description?: string } | undefined;
                if (body?.error === "invalid_request" && /\b(not found|revoked|expired)\b/.test(body.error_description ?? ""))
                  // A Response, since an object answer would keep the error's status.
                  return new Response("{}", { status: 200, headers: { "content-type": "application/json", "cache-control": "no-store" } });
              }),
            },
          ],
        },
      },
      // Last, so that server actions and pages can set cookies.
      nextCookies(),
    ],
  }));
}

export type Auth = ReturnType<typeof build>;

const globalForAuth = globalThis as unknown as { __compteAuth?: { key: string; ready: Promise<Auth> } };

/** Creates the missing tables, then writes the tools of the environment as OpenID Connect clients. */
async function prepare(auth: Auth) {
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
  const { adapter } = await auth.$context;
  for (const t of tools()) {
    const row = {
      clientId: t.id,
      clientSecret: sha256(t.secret),
      name: t.name,
      uri: t.url,
      redirectUris: [t.redirectUri],
      postLogoutRedirectUris: [t.url, `${t.url}/login`],
      tokenEndpointAuthMethod: "client_secret_basic",
      grantTypes: ["authorization_code", "refresh_token"],
      responseTypes: ["code"],
      scopes: ["openid", "profile", "email", "offline_access"],
      applicationType: "web",
      disabled: false,
      // First-party tools: no "allow this app" screen, and they may end the session on sign-out.
      skipConsent: true,
      enableEndSession: true,
      requirePKCE: true,
      // Back-channel logout, for the tools that listen (see tools.ts). The token then always carries the sid.
      backchannelLogoutUri: t.backchannelLogoutUri,
      backchannelLogoutSessionRequired: t.backchannelLogoutUri !== null,
      metadata: JSON.stringify({ tool: t.id }),
      updatedAt: new Date(),
    };
    const where = [{ field: "clientId", value: t.id }];
    const existing = await adapter.findOne({ model: "oauthClient", where });
    if (existing) await adapter.update({ model: "oauthClient", where, update: row });
    else await adapter.create({ model: "oauthClient", data: { ...row, createdAt: new Date() } });
  }
  return auth;
}

/** Adds a person with a password. Used for the first account, by the import and by the tests; admins go through the admin API. */
export async function addPerson(auth: Auth, person: { id?: string; name: string; email: string; role: "admin" | "user"; passwordHash: string; createdAt?: Date }) {
  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.createUser({
    ...(person.id ? { id: person.id } : {}),
    name: person.name,
    email: person.email.toLowerCase(),
    emailVerified: true,
    role: person.role,
    ...(person.createdAt ? { createdAt: person.createdAt } : {}),
  }, { method: "admin" });
  await ctx.internalAdapter.linkAccount({ userId: user.id, providerId: "credential", accountId: user.id, password: person.passwordHash });
  return user;
}

export async function countPeople(auth: Auth) {
  return (await auth.$context).internalAdapter.countTotalUsers();
}

/** The auth server, ready to answer. Built once per process (and per data directory, for the tests). */
export function getAuth(): Promise<Auth> {
  const key = `${dataDir()}|${baseUrl()}|${tools().map((t) => `${t.id}=${t.url}=${sha256(t.secret)}`).join(",")}`;
  if (globalForAuth.__compteAuth?.key !== key) globalForAuth.__compteAuth = { key, ready: prepare(build()) };
  return globalForAuth.__compteAuth.ready;
}
