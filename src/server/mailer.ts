import "server-only";
import nodemailer from "nodemailer";

/**
 * The mails the account service sends itself (today: the sign-up link). One SMTP account, from the .env:
 *
 *   SMTP_HOST   e.g. mail.infomaniak.com
 *   SMTP_PORT   587 (STARTTLS) by default, 465 for TLS from the start
 *   SMTP_USER   SMTP_PASS   the account
 *   MAIL_FROM   the sender shown, e.g. "PostMelo <compte@postmelo.ch>"; the account itself when empty
 *
 * Without SMTP_HOST, nothing is sent and open sign-up stays closed (see signup-open.ts).
 */
type Smtp = { host: string; port: number; user: string; pass: string; from: string };

export function smtp(env: Record<string, string | undefined> = process.env): Smtp | null {
  const host = (env.SMTP_HOST ?? "").trim();
  const user = (env.SMTP_USER ?? "").trim();
  const from = (env.MAIL_FROM ?? "").trim() || user;
  const port = Number(env.SMTP_PORT || 587);
  if (!host || !from || !Number.isInteger(port) || port <= 0) return null;
  return { host, port, user, pass: env.SMTP_PASS ?? "", from };
}

export const mailReady = () => !!smtp();

export type Mail = { to: string; subject: string; text: string; html: string };

/** Mails sent while testing (MAIL_TRANSPORT=memory): the tests read them here, nothing leaves. */
export const sentMails: Mail[] = [];

export async function sendMail(mail: Mail) {
  if (process.env.MAIL_TRANSPORT === "memory") {
    sentMails.push(mail);
    return;
  }
  const s = smtp();
  if (!s) throw new Error("L'envoi de mails n'est pas configuré (SMTP_HOST).");
  const transport = nodemailer.createTransport({ host: s.host, port: s.port, secure: s.port === 465, auth: s.user ? { user: s.user, pass: s.pass } : undefined });
  await transport.sendMail({ from: s.from, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html });
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A plain mail: a greeting, a few lines, one button, a note at the bottom. */
export function simpleMail(input: { hello: string; lines: string[]; button?: { label: string; href: string }; note: string }) {
  const text = [input.hello, "", ...input.lines, ...(input.button ? ["", `${input.button.label} : ${input.button.href}`] : []), "", input.note].join("\n");
  const html = `<!doctype html><html><body style="margin:0;background:#f6f5f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#181715">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
<div style="background:#fff;border:1px solid #e7e5df;border-radius:16px;padding:28px">
<p style="margin:0 0 14px;font-size:15px">${escape(input.hello)}</p>
${input.lines.map((l) => `<p style="margin:0 0 12px;font-size:14px;line-height:1.55;color:#3d3b36">${escape(l)}</p>`).join("\n")}
${input.button ? `<p style="margin:22px 0 4px"><a href="${escape(input.button.href)}" style="display:inline-block;background:#12805c;color:#fff;text-decoration:none;font-size:14px;font-weight:600;padding:11px 18px;border-radius:10px">${escape(input.button.label)}</a></p>` : ""}
</div>
<p style="margin:16px 4px 0;font-size:12px;line-height:1.5;color:#8a877f">${escape(input.note)}</p>
</div></body></html>`;
  return { text, html };
}
