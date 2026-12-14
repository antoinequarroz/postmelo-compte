import "server-only";
import { db } from "./db";

/**
 * How each account session was proved (COMPTE-26), and the level of proof a tool asks for.
 *
 * Each sign-in writes how the person proved who they are, as the "amr" values of RFC 8176:
 * - pwd: the password;
 * - otp: a one-time code (the authenticator app, or a backup code);
 * - hwk / swk: a passkey kept on one device (hwk) or synced between devices (swk), with "user":
 *   the device checked the person (fingerprint, face or PIN);
 * - mfa: two different factors.
 *
 * A tool reads the level in the ID token ("acr"):
 * - urn:postmelo:acr:2fa: two factors (password and code, a passkey, or a device the person
 *   trusted after typing a code on it, for 30 days at most);
 * - urn:postmelo:acr:1fa: the password alone;
 * - "0": unknown (a session opened before COMPTE-26, or an admin acting as someone else).
 *
 * A tool may ask for a level with acr_values or an essential "acr" claim, and an admin may require
 * one for a tool with <NOM>_TWO_FACTOR=1. The session that falls short signs in again
 * (see levelGate in auth.ts), or is told why it cannot.
 */

export const ACR_1FA = "urn:postmelo:acr:1fa";
export const ACR_2FA = "urn:postmelo:acr:2fa";
export const ACR_SUPPORTED = [ACR_1FA, ACR_2FA];

export type Level = 0 | 1 | 2;
const ACR_OF_LEVEL = ["0", ACR_1FA, ACR_2FA] as const;
const LEVEL_OF_ACR: Record<string, Level> = { [ACR_1FA]: 1, [ACR_2FA]: 2 };

export const acrOf = (level: Level) => ACR_OF_LEVEL[level];
export const levelOfAmr = (amr: readonly string[]): Level => (amr.includes("mfa") ? 2 : amr.length ? 1 : 0);

export const AMR = {
  password: ["pwd"],
  /** Password on a device trusted after a code typed there: Better Auth then skips the code. */
  trustedDevice: ["pwd", "mfa"],
  passwordAndCode: ["pwd", "otp", "mfa"],
  passkey: (syncedKey: boolean) => [syncedKey ? "swk" : "hwk", "user", "mfa"],
} as const;

let ready = false;
function conn() {
  const c = db();
  if (!ready) {
    // One row per account session; the row goes when its session goes (see recordProof).
    c.exec("create table if not exists session_proof (session_id text primary key, amr text not null, at integer not null)");
    ready = true;
  }
  return c;
}

/** Notes how this session was proved. Rows of sessions that no longer exist are dropped on the way. */
export function recordProof(sessionId: string, amr: readonly string[], now = Date.now()) {
  const c = conn();
  c.transaction(() => {
    c.prepare('delete from session_proof where session_id not in (select id from "session")').run();
    c.prepare("insert into session_proof (session_id, amr, at) values (?, ?, ?) on conflict(session_id) do update set amr = excluded.amr, at = excluded.at").run(sessionId, JSON.stringify(amr), now);
  })();
}

/** How this session was proved, and its level. An unknown session has no proof: level 0. */
export function proofOf(sessionId: string | null | undefined): { amr: string[]; level: Level } {
  if (!sessionId) return { amr: [], level: 0 };
  const row = conn().prepare("select amr from session_proof where session_id = ?").get(sessionId) as { amr: string } | undefined;
  const amr = row ? (JSON.parse(row.amr) as string[]) : [];
  return { amr, level: levelOfAmr(amr) };
}

/** Whether this person can reach the level at all: two factors need the app's code or a passkey. */
export function canReach(user: { id: string; twoFactorEnabled?: boolean | null }, level: Level) {
  if (level < 2) return true;
  if (user.twoFactorEnabled === true) return true;
  return !!db().prepare('select 1 from "passkey" where "userId" = ? limit 1').get(user.id);
}

/**
 * The level a sign-in request asks for: the lowest level among the acr_values it accepts (the
 * person reaches the easiest one that suits the tool), or among the values of an essential "acr"
 * claim. Unknown values are ignored, as OpenID Connect allows.
 */
export function askedLevel(query: { acr_values?: unknown; claims?: unknown }): Level {
  const values = [...splitAcr(query.acr_values), ...essentialAcr(query.claims)].map((v) => LEVEL_OF_ACR[v]).filter((l): l is Level => l !== undefined);
  return values.length ? (Math.min(...values) as Level) : 0;
}

const splitAcr = (value: unknown) => (typeof value === "string" ? value.split(" ").filter(Boolean) : []);

function claimsObject(claims: unknown): Record<string, unknown> | null {
  if (claims && typeof claims === "object") return claims as Record<string, unknown>;
  if (typeof claims !== "string") return null;
  try {
    const parsed = JSON.parse(claims) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function essentialAcr(claims: unknown): string[] {
  const acr = (claimsObject(claims)?.id_token as Record<string, unknown> | undefined)?.acr as { essential?: unknown; value?: unknown; values?: unknown } | null | undefined;
  if (!acr || acr.essential !== true) return [];
  const values = Array.isArray(acr.values) ? acr.values : acr.value !== undefined ? [acr.value] : [];
  return values.filter((v): v is string => typeof v === "string");
}

/**
 * The provider only knows the level "0" and refuses any other essential "acr": the request is
 * rewritten with that level in acr_values (which the provider leaves to us) and without the
 * essential "acr" claim. The rewritten request is the one signed for the sign-in page, so the
 * level is still asked when the sign-in resumes. null when nothing needs rewriting.
 */
export function moveEssentialAcr<Q extends { acr_values?: unknown; claims?: unknown }>(query: Q): Q | null {
  const values = essentialAcr(query.claims);
  // Only the levels of this service: an essential value it does not know is refused by the provider.
  if (!values.some((v) => v in LEVEL_OF_ACR)) return null;
  const claims = claimsObject(query.claims)!;
  const { acr: _acr, ...idToken } = claims.id_token as Record<string, unknown>;
  const rest = { ...claims, id_token: idToken };
  if (!Object.keys(idToken).length) delete (rest as Record<string, unknown>).id_token;
  const acrValues = [...new Set([...splitAcr(query.acr_values), ...values])].join(" ");
  const next: Q = { ...query, acr_values: acrValues };
  if (Object.keys(rest).length) next.claims = typeof query.claims === "string" ? JSON.stringify(rest) : rest;
  else delete next.claims;
  return next;
}
