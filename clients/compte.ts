/**
 * "Se connecter avec ton compte", côté outil. Un seul fichier, sans dépendance : copie-le
 * dans l'outil (par exemple src/server/compte.ts) et branche deux routes dessus.
 *
 *   GET /api/auth/compte/start     → const { url, cookie } = await startSignIn(); pose le cookie, redirige vers url
 *   GET /api/auth/compte/callback  → const person = await finishSignIn(req.url, cookie); ouvre la session de l'outil
 *   POST /api/auth/compte/backchannel-logout (facultatif) → const ended = await readLogoutToken(await req.text());
 *        ferme les sessions de l'outil ouvertes avec ended.sessionId, puis répond 200. Côté compte :
 *        <OUTIL>_BACKCHANNEL_LOGOUT=1.
 *
 * Variables de l'outil :
 *   COMPTE_URL            adresse du service de compte, ex. https://compte.exemple.ch
 *   COMPTE_CLIENT_ID      identifiant de l'outil, ex. cairn
 *   COMPTE_CLIENT_SECRET  le secret partagé (le même que <OUTIL>_CLIENT_SECRET côté compte)
 *   APP_URL               adresse publique de l'outil, ex. https://cairn.exemple.ch
 *
 * Un outil sensible (un coffre, une admin) demande la double authentification avec
 * startSignIn({ twoFactors: true }), ou une connexion récente avec startSignIn({ maxAge: 300 }) :
 * finishSignIn vérifie que la réponse les respecte (person.level, person.authTime).
 *
 * C'est le parcours standard OpenID Connect "authorization code" avec PKCE : n'importe quelle
 * bibliothèque OpenID Connect (openid-client, Auth.js, AppAuth sur iOS…) fait la même chose.
 */

export const START_PATH = "/api/auth/compte/start";
export const CALLBACK_PATH = "/api/auth/compte/callback";
export const BACKCHANNEL_PATH = "/api/auth/compte/backchannel-logout";
/** Cookie that carries the pending sign-in between start and callback: httpOnly, SameSite=Lax, 10 minutes. */
export const PENDING_COOKIE = "compte_pending";
export const PENDING_MAX_AGE = 600;
/** The levels of proof of the account (acr in the ID token): the password alone, or two factors. */
export const ACR_1FA = "urn:postmelo:acr:1fa";
export const ACR_2FA = "urn:postmelo:acr:2fa";

export type Person = {
  /** Stable id of the person, the same in every tool. */
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  /** The account is protected by a second factor. */
  twoFactor: boolean;
  /** When the person last proved who they are, in seconds since 1970. */
  authTime: number;
  /**
   * How this sign-in was proved: 2 = two factors (password and code, or a passkey), 1 = the password
   * alone, 0 = unknown (a session older than these levels).
   */
  level: 0 | 1 | 2;
  /** The methods used (RFC 8176): pwd, otp, hwk or swk (passkey), user, mfa. */
  amr: string[];
  /** Keep it if the tool wants "sign out everywhere": see signOutUrl. */
  idToken: string;
  /** The account session this sign-in came from: a logout token names it when that session ends. */
  sessionId: string | null;
};

type Settings = { issuer: string; clientId: string; clientSecret: string; redirectUri: string };
type Endpoints = { authorization_endpoint: string; token_endpoint: string; end_session_endpoint?: string; jwks_uri?: string; issuer: string };

const trim = (value: string | undefined) => (value ?? "").trim().replace(/\/+$/, "");

/** Null when the variables are missing: the tool then keeps its own sign-in. */
export function settings(env: Record<string, string | undefined> = process.env): Settings | null {
  const url = trim(env.COMPTE_URL);
  const clientId = (env.COMPTE_CLIENT_ID ?? "").trim();
  const clientSecret = (env.COMPTE_CLIENT_SECRET ?? "").trim();
  const app = trim(env.APP_URL);
  if (!url || !clientId || clientSecret.length < 32 || !app) return null;
  return { issuer: `${url}/api/auth`, clientId, clientSecret, redirectUri: app + CALLBACK_PATH };
}

let discovered: { issuer: string; endpoints: Promise<Endpoints> } | null = null;

function endpoints(s: Settings): Promise<Endpoints> {
  if (discovered?.issuer !== s.issuer) {
    const endpoints = fetch(`${s.issuer}/.well-known/openid-configuration`, { signal: AbortSignal.timeout(8000) }).then(async (res) => {
      if (!res.ok) throw new Error(`Service de compte injoignable (${res.status})`);
      const meta = (await res.json()) as Endpoints;
      if (meta.issuer !== s.issuer) throw new Error("Le service de compte ne répond pas sous l'adresse attendue");
      return meta;
    });
    // A failed discovery is not kept: the next sign-in tries again.
    endpoints.catch(() => (discovered = null));
    discovered = { issuer: s.issuer, endpoints };
  }
  return discovered.endpoints;
}

const random = (bytes = 32) => Buffer.from(crypto.getRandomValues(new Uint8Array(bytes))).toString("base64url");
const sha256 = async (value: string) => Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))).toString("base64url");

type Pending = { state: string; nonce: string; verifier: string; next: string; twoFactors?: boolean; maxAge?: number; at?: number };

/**
 * Step 1. Returns the address to send the browser to, and the value of the pending cookie.
 * `maxAge` (seconds) asks for a recent sign-in: older sessions must sign in again.
 * `twoFactors` asks for two factors: a session opened with the password alone signs in again with the code
 * or a passkey (and a person who has neither is told to add one).
 */
export async function startSignIn(options: { maxAge?: number; twoFactors?: boolean; next?: string } = {}, s = settings()) {
  if (!s) throw new Error("Connexion par compte non configurée");
  const meta = await endpoints(s);
  const pending: Pending = { state: random(), nonce: random(), verifier: random(48), next: options.next ?? "", twoFactors: options.twoFactors === true, maxAge: options.maxAge, at: Math.floor(Date.now() / 1000) };
  const url = new URL(meta.authorization_endpoint);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: s.clientId,
    redirect_uri: s.redirectUri,
    scope: "openid profile email",
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: await sha256(pending.verifier),
    code_challenge_method: "S256",
    ...(options.maxAge !== undefined ? { max_age: String(options.maxAge) } : {}),
    ...(options.twoFactors ? { acr_values: ACR_2FA } : {}),
  }).toString();
  return { url: url.href, cookie: Buffer.from(JSON.stringify(pending)).toString("base64url") };
}

/**
 * Step 2. Trades the code of the callback for the person. Throws when anything is off:
 * the tool then shows its sign-in page again with the message.
 */
export async function finishSignIn(callbackUrl: string, cookie: string | undefined, s = settings()): Promise<Person & { next: string }> {
  if (!s) throw new Error("Connexion par compte non configurée");
  const params = new URL(callbackUrl).searchParams;
  let pending: Pending;
  try {
    pending = JSON.parse(Buffer.from(cookie ?? "", "base64url").toString());
  } catch {
    throw new Error("La connexion a expiré, recommence");
  }
  if (!pending?.state || params.get("state") !== pending.state) throw new Error("La connexion a expiré, recommence");
  // RFC 9207: the account always says who answered. A missing or different issuer is a mix-up attack.
  if (params.get("iss") !== s.issuer) throw new Error("Réponse d'un autre service");
  if (params.get("error")) throw new Error(params.get("error") === "access_denied" ? "Accès refusé" : params.get("error") === "login_required" ? "Reconnecte-toi pour continuer" : "La connexion a échoué");
  const code = params.get("code");
  if (!code) throw new Error("La connexion a échoué");

  const meta = await endpoints(s);
  const res = await fetch(meta.token_endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${encodeURIComponent(s.clientId)}:${encodeURIComponent(s.clientSecret)}`).toString("base64")}`,
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: s.redirectUri, code_verifier: pending.verifier }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(res.status === 403 ? "Cet outil n'est pas ouvert à ton compte" : "La connexion a échoué");
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) throw new Error("La connexion a échoué");

  // The ID token comes straight from the service, over TLS, in answer to our secret:
  // OpenID Connect (Core §3.1.3.7) then lets the client trust it without checking its signature.
  const claims = JSON.parse(Buffer.from(id_token.split(".")[1] ?? "", "base64url").toString()) as Record<string, unknown>;
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  const now = Math.floor(Date.now() / 1000);
  if (claims.iss !== s.issuer || !audience.includes(s.clientId) || claims.nonce !== pending.nonce || typeof claims.exp !== "number" || claims.exp < now - 60) throw new Error("Réponse du service de compte invalide");
  if (typeof claims.sub !== "string" || typeof claims.email !== "string") throw new Error("Réponse du service de compte invalide");
  // What was asked must be what came back (OpenID Connect Core §3.1.2.1 and §3.1.3.7, points 11 and 12).
  const level = claims.acr === ACR_2FA ? 2 : claims.acr === ACR_1FA ? 1 : 0;
  if (pending.twoFactors && level < 2) throw new Error("Cet outil demande une connexion avec la double authentification");
  const authTime = typeof claims.auth_time === "number" ? claims.auth_time : null;
  if (pending.maxAge !== undefined && (authTime === null || authTime < (pending.at ?? now) - pending.maxAge - 60)) throw new Error("Reconnecte-toi pour continuer");

  return {
    id: claims.sub,
    name: typeof claims.name === "string" ? claims.name : claims.email,
    email: claims.email,
    role: claims.role === "admin" ? "admin" : "member",
    twoFactor: claims.two_factor === true,
    authTime: authTime ?? now,
    level,
    amr: Array.isArray(claims.amr) ? claims.amr.filter((m): m is string => typeof m === "string") : [],
    idToken: id_token,
    sessionId: typeof claims.sid === "string" ? claims.sid : null,
    // Only a path of this tool, never another site.
    next: /^\/(?![/\\])/.test(pending.next) ? pending.next : "/",
  };
}

/** Where to send the browser to close the account session too ("sign out everywhere"). */
export async function signOutUrl(idToken: string, s = settings()) {
  if (!s) return null;
  const meta = await endpoints(s);
  if (!meta.end_session_endpoint) return null;
  const url = new URL(meta.end_session_endpoint);
  url.search = new URLSearchParams({ id_token_hint: idToken, client_id: s.clientId, post_logout_redirect_uri: s.redirectUri.slice(0, -CALLBACK_PATH.length) }).toString();
  return url.href;
}

/** What a logout token says: this person's account session has ended, so the tool's sessions from it end too. */
export type EndedSession = { personId: string | null; sessionId: string | null };

const LOGOUT_EVENT = "http://schemas.openid.net/event/backchannel-logout";
const ALGORITHMS: Record<string, { import: AlgorithmIdentifier | EcKeyImportParams | RsaHashedImportParams; verify: AlgorithmIdentifier | EcdsaParams }> = {
  EdDSA: { import: { name: "Ed25519" }, verify: { name: "Ed25519" } },
  ES256: { import: { name: "ECDSA", namedCurve: "P-256" }, verify: { name: "ECDSA", hash: "SHA-256" } },
  RS256: { import: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, verify: { name: "RSASSA-PKCS1-v1_5" } },
};
let keys: { issuer: string; at: number; set: Promise<JsonWebKey[]> } | null = null;
const seen = new Map<string, number>();

async function signingKeys(s: Settings, fresh = false) {
  if (fresh || keys?.issuer !== s.issuer || Date.now() - keys.at > 3600_000) {
    const set = endpoints(s).then(async (meta) => {
      if (!meta.jwks_uri) throw new Error("Le service de compte ne publie pas ses clés");
      const res = await fetch(meta.jwks_uri, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`Clés du service de compte injoignables (${res.status})`);
      return ((await res.json()) as { keys?: JsonWebKey[] }).keys ?? [];
    });
    set.catch(() => (keys = null));
    keys = { issuer: s.issuer, at: Date.now(), set };
  }
  return keys.set;
}

/**
 * Back-channel logout: reads the body the account POSTs (logout_token=…) and checks it fully, since anyone
 * can call this route: signature by a key of the account, issuer, audience, age, event, no nonce, used once.
 * Throws when anything is off: answer 400 then. Otherwise end the tool's sessions it names and answer 200.
 */
export async function readLogoutToken(body: string, s = settings()): Promise<EndedSession> {
  if (!s) throw new Error("Connexion par compte non configurée");
  const token = new URLSearchParams(body).get("logout_token") ?? "";
  const [head, payload, signature] = token.split(".");
  if (!head || !payload || !signature) throw new Error("Jeton de déconnexion illisible");
  const header = JSON.parse(Buffer.from(head, "base64url").toString()) as { alg?: string; kid?: string };
  const algorithm = ALGORITHMS[header.alg ?? ""];
  if (!algorithm) throw new Error("Jeton de déconnexion : signature non prise en charge");

  // A key the tool has not seen yet (the account rotated its keys): fetch the set again, once.
  let jwk = (await signingKeys(s)).find((k) => (k as { kid?: string }).kid === header.kid);
  if (!jwk) jwk = (await signingKeys(s, true)).find((k) => (k as { kid?: string }).kid === header.kid);
  if (!jwk) throw new Error("Jeton de déconnexion signé par une clé inconnue");
  const key = await crypto.subtle.importKey("jwk", jwk, algorithm.import, false, ["verify"]);
  const valid = await crypto.subtle.verify(algorithm.verify, key, Buffer.from(signature, "base64url"), new TextEncoder().encode(`${head}.${payload}`));
  if (!valid) throw new Error("Jeton de déconnexion : signature invalide");

  const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as Record<string, unknown>;
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  const now = Math.floor(Date.now() / 1000);
  const events = claims.events as Record<string, unknown> | undefined;
  if (claims.iss !== s.issuer || !audience.includes(s.clientId)) throw new Error("Jeton de déconnexion d'un autre service");
  if (typeof claims.iat !== "number" || claims.iat > now + 60 || claims.iat < now - 300) throw new Error("Jeton de déconnexion trop ancien");
  if (typeof claims.exp === "number" && claims.exp < now - 60) throw new Error("Jeton de déconnexion expiré");
  if (!events || typeof events[LOGOUT_EVENT] !== "object" || "nonce" in claims) throw new Error("Ce n'est pas un jeton de déconnexion");
  if (typeof claims.sid !== "string" && typeof claims.sub !== "string") throw new Error("Jeton de déconnexion sans session");
  if (typeof claims.jti !== "string") throw new Error("Jeton de déconnexion sans identifiant");
  // Used once: a copy sent again is refused.
  for (const [jti, until] of seen) if (until < now) seen.delete(jti);
  if (seen.has(claims.jti)) throw new Error("Jeton de déconnexion déjà utilisé");
  seen.set(claims.jti, now + 600);

  return { personId: typeof claims.sub === "string" ? claims.sub : null, sessionId: typeof claims.sid === "string" ? claims.sid : null };
}
