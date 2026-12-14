import "server-only";
import type { GenericEndpointContext } from "better-auth";
import { createJwk, type Jwk, type JwtOptions } from "better-auth/plugins";
import { db } from "./db";

/**
 * The keys that sign the tools' ID tokens and logout tokens (published at /api/auth/jwks).
 *
 * - The private keys are encrypted at rest with AUTH_SECRET (the JWT plugin's default, never turned off).
 * - Each key signs for 90 days (ROTATION).
 * - Its successor is made and published in the key set PUBLISH_AHEAD before it starts signing. A tool that
 *   cached the set therefore already knows the new key on the day it is used.
 * - A key that stopped signing stays published for GRACE (tokens it signed live 10 minutes), then it is removed.
 *
 * A key made "for later" carries its start date as createdAt: the plugin signs with the newest live key, so it
 * must not see a key before that date. Only the published set (/jwks) shows it early.
 *
 * In case of a leak: scripts/cle-de-signature-urgence.mjs (see docs/CLES-DE-SIGNATURE.md).
 */
export const ROTATION = 90 * 24 * 3600;
export const PUBLISH_AHEAD = 7 * 24 * 3600;
export const GRACE = 24 * 3600;

type Row = { id: string; publicKey: string; privateKey: string; createdAt: string; expiresAt: string | null; alg: string | null; crv: string | null };
type Key = Jwk;

const toKey = (r: Row): Key => ({
  id: r.id,
  publicKey: r.publicKey,
  privateKey: r.privateKey,
  createdAt: new Date(r.createdAt),
  ...(r.expiresAt ? { expiresAt: new Date(r.expiresAt) } : {}),
  ...(r.alg ? { alg: r.alg as Jwk["alg"] } : {}),
  ...(r.crv ? { crv: r.crv as Jwk["crv"] } : {}),
});

const rows = () => db().prepare(`select "id", "publicKey", "privateKey", "createdAt", "expiresAt", "alg", "crv" from "jwks"`).all() as Row[];
const setDates = (id: string, createdAt: Date, expiresAt: Date) =>
  db().prepare(`update "jwks" set "createdAt" = ?, "expiresAt" = ? where "id" = ?`).run(createdAt.toISOString(), expiresAt.toISOString(), id);

let pending: Promise<void> | null = null;

/** Brings the key set up to the rules above. Runs at most once at a time. */
export function keepSigningKeysFresh(ctx: GenericEndpointContext, options: JwtOptions, now = new Date()) {
  pending ??= maintain(ctx, options, now).finally(() => (pending = null));
  return pending;
}

async function maintain(ctx: GenericEndpointContext, options: JwtOptions, now: Date) {
  const c = db();
  const at = now.getTime();
  // Keys that stopped signing more than GRACE ago: removed.
  c.prepare(`delete from "jwks" where "expiresAt" is not null and "expiresAt" < ?`).run(new Date(at - GRACE * 1000).toISOString());

  const keys = rows().map(toKey);
  const signing = keys
    .filter((k) => k.createdAt.getTime() <= at && (!k.expiresAt || k.expiresAt.getTime() > at))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  // No key yet: the plugin makes the first one when it first signs or publishes.
  if (!signing) return;
  // A key from before rotation (no end date): it ends after its 90 days, and at least PUBLISH_AHEAD from now,
  // so that its successor is published a full week before it is used.
  if (!signing.expiresAt) {
    signing.expiresAt = new Date(Math.max(signing.createdAt.getTime() + ROTATION * 1000, at + PUBLISH_AHEAD * 1000));
    setDates(signing.id, signing.createdAt, signing.expiresAt);
  }
  const end = signing.expiresAt.getTime();
  if (end - at > PUBLISH_AHEAD * 1000) return;
  if (keys.some((k) => k.createdAt.getTime() > at)) return;
  // Time to publish the successor: made now, signing from the end of the current key.
  const next = (await createJwk(ctx, options)) as { id: string };
  setDates(next.id, new Date(end), new Date(end + ROTATION * 1000));
}

/**
 * The JWT plugin's view of the keys. The published set (/jwks) sees every key, the next one included.
 * Signing and checking see only the keys already started.
 */
export function signingKeysAdapter(options: () => JwtOptions) {
  return {
    getJwks: async (ctx: GenericEndpointContext) => {
      const now = new Date();
      await keepSigningKeysFresh(ctx, options(), now);
      const keys = rows().map(toKey);
      return ctx.path === "/jwks" ? keys : keys.filter((k) => k.createdAt.getTime() <= now.getTime());
    },
  };
}
