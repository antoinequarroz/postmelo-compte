import "server-only";
import { getAuth, baseUrl } from "./auth";
import { createInvite, invitesSince, normalEmail, revokeInvite, validEmail } from "./invites";
import { mailReady, sendMail, simpleMail } from "./mailer";

/**
 * Open sign-up: anyone can create an account, without waiting for an admin.
 *
 * The address must still be proved, as with an invitation: the visitor types it, the service mails a
 * sign-up link there (an invitation made by "site"), and the account is created from that link only.
 * So nobody can take an address that is not theirs, and the rest of sign-up (formula, trial, payment,
 * the tools that follow the licences) is the same as for an invited person.
 *
 * On only with INSCRIPTION_OUVERTE=1 in the .env AND a working SMTP account (mailer.ts).
 */
export const SITE = "site";
/** Mails one address can get in an hour, so the form cannot be used to flood someone's inbox. */
export const MAX_LINKS_PER_HOUR = 3;

export const signupOpen = () => process.env.INSCRIPTION_OUVERTE === "1" && mailReady();

/** What the visitor picked on /tarifs, carried in the link so they land on the same formula. */
export type Wanted = { formule?: string; app?: string; periode?: string };

const param = (v: unknown) => (typeof v === "string" && /^[a-z0-9_-]{1,60}$/i.test(v) ? v : undefined);

export function signupLink(token: string, wanted: Wanted) {
  const q = new URLSearchParams({ invitation: token });
  for (const key of ["formule", "app", "periode"] as const) {
    const v = param(wanted[key]);
    if (v) q.set(key, v);
  }
  return `${baseUrl()}/inscription?${q.toString()}`;
}

export type LinkResult = "sent" | "exists" | "throttled";

/**
 * Mails a sign-up link to that address. The answer to the visitor is the same in every case (they are
 * told to look at their inbox), so the form never says whether an address already has an account:
 * an existing account gets a mail that says "sign in" instead.
 */
export async function mailSignupLink(input: { email: string; name?: string; wanted?: Wanted }, now = Date.now()): Promise<LinkResult> {
  const email = normalEmail(input.email);
  if (!validEmail(email)) throw new Error("Cette adresse e-mail n'est pas valide.");
  if (invitesSince(email, SITE, now - 3600_000) >= MAX_LINKS_PER_HOUR) return "throttled";
  const name = (input.name ?? "").trim().slice(0, 80);
  const hello = name ? `Bonjour ${name},` : "Bonjour,";
  const note = "Tu reçois ce mail parce que quelqu'un a demandé un compte PostMelo avec cette adresse. Si ce n'est pas toi, ignore-le : rien ne se passe.";

  const ctx = await (await getAuth()).$context;
  if (await ctx.internalAdapter.findUserByEmail(email)) {
    // Counted like a link (then withdrawn at once), so this mail cannot flood an inbox either.
    revokeInvite(createInvite({ email, name, createdBy: SITE, keepOthers: true }, now).id, now);
    const { text, html } = simpleMail({ hello, lines: ["Tu as déjà un compte PostMelo avec cette adresse : connecte-toi simplement.", "Mot de passe perdu ? Écris-nous en répondant à ce mail."], button: { label: "Me connecter", href: `${baseUrl()}/connexion` }, note });
    await sendMail({ to: email, subject: "Ton compte PostMelo existe déjà", text, html });
    return "exists";
  }

  const invite = createInvite({ email, name, createdBy: SITE, keepOthers: true }, now);
  const link = signupLink(invite.token, input.wanted ?? {});
  const { text, html } = simpleMail({
    hello,
    lines: ["Voici ton lien pour créer ton compte PostMelo. Il marche une seule fois, pendant 7 jours.", "Tu y choisis ton mot de passe, puis tu entres directement."],
    button: { label: "Créer mon compte", href: link },
    note,
  });
  await sendMail({ to: email, subject: "Crée ton compte PostMelo", text, html });
  return "sent";
}
