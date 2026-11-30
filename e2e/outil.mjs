// A pretend tool of the suite, for the end-to-end tests only: it signs people in with the
// account exactly as a real tool does (OpenID Connect, code + PKCE, secret sent in the
// Authorization header), with the openid-client library, and shows what it received.
//
// usage: node e2e/outil.mjs   (OUTIL_PORT, COMPTE_URL, OUTIL_SECRET from the environment)
import crypto from "node:crypto";
import http from "node:http";
import * as oidc from "openid-client";

const PORT = Number(process.env.OUTIL_PORT ?? 3200);
const HERE = `http://localhost:${PORT}`;
const COMPTE = (process.env.COMPTE_URL ?? "http://localhost:3100").replace(/\/+$/, "");
const SECRET = process.env.OUTIL_SECRET ?? "";
const CLIENT_ID = "lamio";
const CALLBACK = `${HERE}/api/auth/compte/callback`;
if (SECRET.length < 32) throw new Error("OUTIL_SECRET : 32 caractères au moins");

/** Discovery waits for the account to answer: both servers start together. */
let config = null;
async function server() {
  config ??= await oidc.discovery(new URL(`${COMPTE}/api/auth`), CLIENT_ID, undefined, oidc.ClientSecretBasic(SECRET), {
    // The account runs on http://localhost in the tests.
    execute: [oidc.allowInsecureRequests],
  });
  return config;
}

/** Sessions of this tool, in memory: id → { pending login | signed-in claims and tokens }. */
const sessions = new Map();
const COOKIE = "outil_session";

function sessionOf(req) {
  const id = /(?:^|;\s*)outil_session=([\w-]+)/.exec(req.headers.cookie ?? "")?.[1];
  return id && sessions.has(id) ? { id, data: sessions.get(id) } : null;
}
function newSession(res, data) {
  const id = crypto.randomUUID();
  sessions.set(id, data);
  res.setHeader("set-cookie", `${COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax`);
  return id;
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function page(res, status, body) {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Outil d'essai</title><body><h1>Outil d'essai</h1>${body}</body></html>`);
}
function redirect(res, to) {
  res.writeHead(302, { location: to });
  res.end();
}

async function handle(req, res) {
  const url = new URL(req.url, HERE);
  const current = sessionOf(req);

  if (url.pathname === "/sante") return page(res, 200, "ok");

  if (url.pathname === "/") {
    const user = current?.data.claims;
    if (!user) return page(res, 200, `<p>Personne n'est connecté.</p><a href="/login">Se connecter avec Postmelo</a>`);
    const info = current.data.userinfo;
    return page(
      res,
      200,
      `<p data-testid="connecte">Connecté</p>
       <dl>
         <dt>Nom</dt><dd data-testid="nom">${escape(user.name)}</dd>
         <dt>E-mail</dt><dd data-testid="email">${escape(user.email)}</dd>
         <dt>Rôle</dt><dd data-testid="role">${escape(user.role)}</dd>
         <dt>Double authentification</dt><dd data-testid="deux-facteurs">${user.two_factor ? "oui" : "non"}</dd>
         <dt>Émetteur</dt><dd data-testid="emetteur">${escape(user.iss)}</dd>
         <dt>Userinfo</dt><dd data-testid="userinfo">${escape(info.email)} · ${escape(info.role)}</dd>
         <dt>Jeton de renouvellement</dt><dd data-testid="renouvellement">${current.data.refresh ? "oui" : "non"}</dd>
       </dl>
       <a href="/rafraichir">Renouveler les jetons</a>
       <a href="/deconnexion">Se déconnecter partout</a>`,
    );
  }

  if (url.pathname === "/login") {
    const cfg = await server();
    const verifier = oidc.randomPKCECodeVerifier();
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    newSession(res, { pending: { verifier, state, nonce } });
    const to = oidc.buildAuthorizationUrl(cfg, {
      redirect_uri: CALLBACK,
      scope: "openid profile email offline_access",
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
      code_challenge_method: "S256",
      state,
      nonce,
    });
    return redirect(res, to.href);
  }

  if (url.pathname === "/api/auth/compte/callback") {
    const pending = current?.data.pending;
    if (!pending) return page(res, 400, `<p data-testid="erreur">Aucune connexion en cours.</p>`);
    try {
      const cfg = await server();
      const tokens = await oidc.authorizationCodeGrant(cfg, url, { pkceCodeVerifier: pending.verifier, expectedState: pending.state, expectedNonce: pending.nonce, idTokenExpected: true });
      const claims = tokens.claims();
      const userinfo = await oidc.fetchUserInfo(cfg, tokens.access_token, claims.sub);
      sessions.set(current.id, { claims, userinfo, idToken: tokens.id_token, access: tokens.access_token, refresh: tokens.refresh_token ?? null });
      return redirect(res, "/");
    } catch (err) {
      return page(res, 400, `<p data-testid="erreur">${escape(err.error ?? err.code ?? "erreur")} : ${escape(err.error_description ?? err.message)}</p>`);
    }
  }

  // Renews the tokens. The refresh token used is kept, so that /rejouer can try it a second time.
  if (url.pathname === "/rafraichir" || url.pathname === "/rejouer") {
    const data = current?.data;
    const token = url.pathname === "/rejouer" ? data?.previous : data?.refresh;
    if (!token) return page(res, 400, `<p data-testid="erreur">Pas de jeton de renouvellement.</p>`);
    try {
      const cfg = await server();
      const tokens = await oidc.refreshTokenGrant(cfg, token);
      const changed = !!tokens.refresh_token && tokens.refresh_token !== token;
      sessions.set(current.id, { ...data, access: tokens.access_token, refresh: tokens.refresh_token ?? token, previous: token });
      return page(res, 200, `<p data-testid="rafraichi">Jetons renouvelés${changed ? ", nouveau jeton de renouvellement" : ", même jeton de renouvellement"}</p>`);
    } catch (err) {
      // The account answered no (an OAuth error, or a refusal status): "refus", with what it said.
      // Anything else (network, a bug here) stays "erreur", so that a test cannot mistake one for the other.
      if (err instanceof oidc.ResponseBodyError) return page(res, 400, `<p data-testid="refus">${err.status} ${escape(err.error)}</p>`);
      const status = err.cause instanceof Response ? ` (${err.cause.status})` : "";
      return page(res, 500, `<p data-testid="erreur">${escape(err.code ?? "erreur")}${status} : ${escape(err.message)}</p>`);
    }
  }

  if (url.pathname === "/deconnexion") {
    const data = current?.data;
    if (current) sessions.delete(current.id);
    if (!data?.idToken) return redirect(res, "/");
    const cfg = await server();
    return redirect(res, oidc.buildEndSessionUrl(cfg, { id_token_hint: data.idToken, post_logout_redirect_uri: HERE }).href);
  }

  page(res, 404, "<p>Introuvable</p>");
}

http
  .createServer((req, res) => {
    handle(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) page(res, 500, `<p data-testid="erreur">${escape(err.message)}</p>`);
    });
  })
  .listen(PORT, () => console.log(`Outil d'essai sur ${HERE}`));
