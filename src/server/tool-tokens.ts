import "server-only";
import { db } from "./db";

/**
 * The tokens a tool holds for a person (OpenID Connect access and refresh tokens).
 *
 * A refresh token asked with `offline_access` does not die with the session it came from (that is
 * the provider's rule): without this, a tool could keep renewing its access after the person
 * signed out, changed their password, or was signed out or deleted by an admin. The rule here:
 *
 * - a tool's tokens live no longer than the account session they came from ("orphans");
 * - a new password, or an admin action on the account, ends all of them.
 *
 * The tool then sends the person back through the sign-in page, which asks again or lets them in
 * at once if their account session is still open on that device.
 */
export function dropToolTokens(userId: string, which: "all" | "orphans"): number {
  const mine = which === "all" ? `"userId" = ?` : `"userId" = ? and ${ORPHAN}`;
  return drop(mine, [userId]);
}

/** The tokens of every session that no longer exists, whoever they belong to. */
export function dropOrphanToolTokens(): number {
  return drop(ORPHAN, []);
}

// Once a session is deleted, its tokens keep a null sessionId (the provider's foreign key).
const ORPHAN = `("userId" is not null and ("sessionId" is null or "sessionId" not in (select "id" from "session")))`;

function drop(where: string, params: string[]) {
  const c = db();
  return c.transaction(() => {
    // The access tokens first: some point at the refresh tokens.
    const access = c.prepare(`delete from "oauthAccessToken" where ${where} or "refreshId" in (select "id" from "oauthRefreshToken" where ${where})`).run(...params, ...params);
    const refresh = c.prepare(`delete from "oauthRefreshToken" where ${where}`).run(...params);
    return access.changes + refresh.changes;
  })();
}

/** The routes after which a person's tool tokens are cleaned up, and how. */
export const ENDS_TOOL_TOKENS: Record<string, "all" | "orphans"> = {
  // The person ends sessions: the tokens of the sessions that are gone go with them.
  "/sign-out": "orphans",
  "/revoke-session": "orphans",
  "/revoke-sessions": "orphans",
  "/revoke-other-sessions": "orphans",
  "/oauth2/end-session": "orphans",
  // A new password: a tool must not outlive the old one.
  "/change-password": "all",
  // An admin acts on the account.
  "/admin/set-user-password": "all",
  "/admin/revoke-user-session": "all",
  "/admin/revoke-user-sessions": "all",
  "/admin/ban-user": "all",
  "/admin/remove-user": "all",
  "/admin/set-role": "all",
};
