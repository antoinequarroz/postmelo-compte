import "server-only";
import { SUITE } from "@/lib/suite-tools";

/**
 * The tools of the suite that sign people in with this account.
 *
 * A tool is switched on by two variables: <NOM>_URL (its public address) and
 * <NOM>_CLIENT_SECRET (32 characters at least, the same value goes in the tool).
 * Its OpenID Connect client id is its id below, and its return address is fixed:
 * <its URL>/api/auth/compte/callback.
 *
 * With <NOM>_BACKCHANNEL_LOGOUT=1, the tool is also told when a person's account session ends (sign-out,
 * another device signed out, an admin action): the account POSTs a signed logout token to
 * <its URL>/api/auth/compte/backchannel-logout (OpenID Connect Back-Channel Logout 1.0).
 *
 * With <NOM>_TWO_FACTOR=1, the tool opens only to a session proved with two factors (password and
 * code, or a passkey): a weaker session signs in again first (COMPTE-26, see proof.ts).
 */
export { SUITE };

export const CALLBACK_PATH = "/api/auth/compte/callback";
export const BACKCHANNEL_PATH = "/api/auth/compte/backchannel-logout";
export const MIN_SECRET = 32;

export type Tool = { id: string; name: string; description: string; url: string; secret: string; redirectUri: string; backchannelLogoutUri: string | null; twoFactor: boolean };

export function tools(): Tool[] {
  const list: Tool[] = [];
  for (const t of SUITE) {
    const key = t.id.toUpperCase();
    const url = (process.env[`${key}_URL`] ?? "").trim().replace(/\/+$/, "");
    const secret = (process.env[`${key}_CLIENT_SECRET`] ?? "").trim();
    if (!url || !secret) continue;
    if (secret.length < MIN_SECRET) throw new Error(`${key}_CLIENT_SECRET doit faire au moins ${MIN_SECRET} caractères.`);
    const backchannel = (process.env[`${key}_BACKCHANNEL_LOGOUT`] ?? "").trim() === "1";
    const twoFactor = (process.env[`${key}_TWO_FACTOR`] ?? "").trim() === "1";
    list.push({ ...t, url, secret, redirectUri: url + CALLBACK_PATH, backchannelLogoutUri: backchannel ? url + BACKCHANNEL_PATH : null, twoFactor });
  }
  return list;
}

export const tool = (id: string | null | undefined) => tools().find((t) => t.id === id) ?? null;
