import { beforeAll, describe, expect, test, vi } from "vitest";
import { freshEnv, ISSUER_ORIGIN } from "./helpers";

freshEnv();
// The per-address limit of the form is tested in limits.test.ts: here, many requests come from one address.
process.env.RATE_LIMIT = "off";
process.env.MAIL_TRANSPORT = "memory";

let current = new Headers();
vi.mock("next/headers", () => ({
  headers: async () => current,
  cookies: async () => ({ get: () => undefined }),
}));

const PASSWORD = "un-bon-mot-de-passe";

async function call(route: string, body: unknown) {
  const mod = (await import(`@/app/api/${route}/route`)) as Record<string, (req: Request) => Promise<Response>>;
  const h = new Headers({ "content-type": "application/json", origin: ISSUER_ORIGIN, "x-forwarded-for": "203.0.113.30" });
  current = h;
  return mod.POST(new Request(`${ISSUER_ORIGIN}/api/${route}`, { method: "POST", headers: h, body: JSON.stringify(body) }));
}

const askLink = (body: Record<string, unknown>) => call("inscription/lien", { name: "Léa", ...body });
const mails = async () => (await import("@/server/mailer")).sentMails;
const tokenOf = (text: string) => new URL(text.match(/https?:\/\/\S+\/inscription\?\S+/)![0]).searchParams.get("invitation")!;

beforeAll(async () => {
  const server = await import("@/server/auth");
  const { hashPassword } = await import("better-auth/crypto");
  await server.addPerson(await server.getAuth(), { name: "Ada", email: "ada@exemple.ch", role: "admin", passwordHash: await hashPassword(PASSWORD) });
});

describe("open sign-up", () => {
  test("stays closed without INSCRIPTION_OUVERTE, or without a mail account", async () => {
    delete process.env.INSCRIPTION_OUVERTE;
    process.env.SMTP_HOST = "smtp.exemple.ch";
    process.env.MAIL_FROM = "PostMelo <compte@exemple.ch>";
    expect((await askLink({ email: "lea@exemple.ch" })).status).toBe(403);
    process.env.INSCRIPTION_OUVERTE = "1";
    delete process.env.SMTP_HOST;
    expect((await askLink({ email: "lea@exemple.ch" })).status).toBe(403);
    expect(await mails()).toHaveLength(0);
    process.env.SMTP_HOST = "smtp.exemple.ch";
  });

  test("mails a link to the address typed, and that link creates the account there", async () => {
    const res = await askLink({ email: "Lea@Exemple.ch", formule: "metricove-creer", app: "metricove", periode: "mois" });
    expect(res.status).toBe(200);
    const sent = (await mails()).at(-1)!;
    expect(sent.to).toBe("lea@exemple.ch");
    expect(sent.subject).toBe("Crée ton compte PostMelo");
    const link = new URL(sent.text.match(/https?:\/\/\S+\/inscription\?\S+/)![0]);
    expect(link.searchParams.get("formule")).toBe("metricove-creer");
    expect(link.searchParams.get("app")).toBe("metricove");
    const made = await call("inscription", { name: "Léa", password: PASSWORD, invitation: tokenOf(sent.text) });
    expect(made.status).toBe(200);
    expect(await made.json()).toMatchObject({ email: "lea@exemple.ch" });
  });

  test("an address with an account gets a 'sign in' mail, and the visitor sees the same answer", async () => {
    const before = (await mails()).length;
    const res = await askLink({ email: "ada@exemple.ch" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const sent = (await mails()).slice(before);
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toBe("Ton compte PostMelo existe déjà");
    expect(sent[0].text).not.toContain("/inscription?");
  });

  test("one address gets at most 3 mails an hour, and an admin's invitation stays valid", async () => {
    const { createInvite, findInvite } = await import("@/server/invites");
    const fromAdmin = createInvite({ email: "flood@exemple.ch", createdBy: "admin-id" });
    const before = (await mails()).length;
    for (let i = 0; i < 5; i++) expect((await askLink({ email: "flood@exemple.ch" })).status).toBe(200);
    expect((await mails()).length - before).toBe(3);
    expect(findInvite(fromAdmin.token)).not.toBeNull();
  });

  test("robots and bad addresses send nothing", async () => {
    const before = (await mails()).length;
    expect((await askLink({ email: "robot@exemple.ch", website: "spam" })).status).toBe(200);
    expect((await askLink({ email: "pas-une-adresse" })).status).toBe(400);
    expect((await mails()).length).toBe(before);
  });
});
