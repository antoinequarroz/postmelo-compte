import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { baseUrl, getAuth } from "./auth";
import { audit } from "./audit";
import { isTrustedAdmin } from "./db";
import { clientIp, limitKey } from "./ip";
import { hit } from "./limits";
import { adminSessionFresh, REAUTH_MESSAGE, REAUTH_REQUIRED, recentlyConfirmed } from "./stepup";

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function body(req: Request): Promise<Record<string, unknown>> {
  const data = await req.json().catch(() => null);
  return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
}

/** The signed-in person, or null. */
export async function currentSession() {
  const auth = await getAuth();
  return auth.api.getSession({ headers: await headers() });
}

/** Our own POST routes only answer pages of this site (the cookie is SameSite=Lax, this is the second lock). */
export function sameOrigin(req: Request, alsoSite = false) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  if (origin === new URL(baseUrl()).origin) return true;
  // The public site (postmelo.ch) serves the same landing page: its contact form may post here.
  const site = alsoSite ? siteUrl() : null;
  return !!site && origin === new URL(site).origin;
}

/** The address of the public site when it differs from the account service, e.g. https://postmelo.ch. */
export function siteUrl() {
  const raw = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  return raw && /^https?:\/\//.test(raw) ? raw : null;
}

/** The signed-in admin, or null: the CRM and its API are for admins protected by a second factor only. */
export async function adminSession() {
  const session = await currentSession();
  if (!session) return null;
  if (isTrustedAdmin(session.user) && adminSessionFresh(session)) return session;
  // A signed-in person knocking at the admin: worth a line in the journal.
  await refused(session);
  return null;
}

type Session = NonNullable<Awaited<ReturnType<typeof currentSession>>>;

/** One line in the journal for a signed-in person the admin refused, with the reason. */
async function refused(session: Session) {
  const h = await headers();
  const detail = isTrustedAdmin(session.user) ? { session: "plus de 12 h ou sans double authentification" } : { role: session.user.role ?? "user", twoFactor: session.user.twoFactorEnabled === true };
  audit({ action: "admin.refus", ok: false, actorId: session.user.id, actorEmail: session.user.email, target: h.get("x-pathname"), detail, headers: h });
}

/**
 * The gate of the admin pages (src/app/admin): the admin's session, or the way out.
 *
 * Every page calls it itself, before it reads anything. The layout alone protects nothing:
 * Next.js renders a page without its layout when a navigation only asks for the part that
 * changes, and anyone can send that request by hand, signed in or not. test/security.test.ts
 * calls every page that way, and fails for a page that forgets the gate.
 *
 * Answers once per request (the layout and the page both ask): a refusal is written once.
 */
export const requireAdmin = cache(async (): Promise<Session> => {
  const session = await currentSession();
  if (!session) redirect("/connexion");
  const trusted = isTrustedAdmin(session.user);
  if (trusted && adminSessionFresh(session)) return session;
  await refused(session);
  // An admin whose session is too old signs in again. An admin without a second factor first
  // protects the account, then comes back. A member goes back to the account.
  redirect(trusted ? "/compte?securite=reconnexion" : session.user.role === "admin" ? "/compte?securite=admin" : "/compte");
});

/**
 * For the sensitive actions (export, deletion, tool access): null when this session proved its
 * presence in the last minutes, else the answer that makes the page ask for the code again.
 */
export function confirmationNeeded(session: Parameters<typeof recentlyConfirmed>[0]) {
  return recentlyConfirmed(session) ? null : NextResponse.json({ error: REAUTH_MESSAGE, code: REAUTH_REQUIRED }, { status: 403 });
}

type Actor = { user: { id: string; email: string } };

/** Writes what an admin just did in the audit log, then hands back the answer unchanged. */
export function logged(res: Response, req: Request, session: Actor, action: string, target?: string | null, detail?: Record<string, unknown>) {
  audit({ action, ok: res.ok, actorId: session.user.id, actorEmail: session.user.email, target: target ?? null, detail: detail ?? null, headers: req.headers });
  return res;
}

/** A small limit per address, for the public forms: true when this request is one too many. Kept in the database. */
export async function tooMany(scope: string, max: number, windowMs: number) {
  return hit(`${scope}|${limitKey(clientIp(await headers()))}`, max, windowMs);
}
