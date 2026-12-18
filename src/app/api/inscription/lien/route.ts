import { NextResponse } from "next/server";
import { audit } from "@/server/audit";
import { body, fail, sameOrigin, tooMany } from "@/server/http";
import { mailSignupLink, signupOpen } from "@/server/signup-open";

export const dynamic = "force-dynamic";

/**
 * Open sign-up (INSCRIPTION_OUVERTE=1): mails a link to create the account to the address typed.
 * { name, email, formule?, app?, periode? } → always { ok: true } once the address is valid, whether it
 * already had an account or not, so the form tells nobody which addresses are taken.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Demande refusée", 403);
  if (!signupOpen()) return fail("L'inscription se fait sur invitation pour l'instant.", 403);
  if (await tooMany("inscription-lien", 5, 15 * 60 * 1000)) return fail("Trop de demandes. Réessaie dans un moment.", 429);
  const data = await body(req);
  // A field hidden to people: robots fill it in, and get a polite answer that does nothing.
  if (typeof data.website === "string" && data.website.trim()) return NextResponse.json({ ok: true });
  const email = typeof data.email === "string" ? data.email : "";
  try {
    const result = await mailSignupLink({
      email,
      name: typeof data.name === "string" ? data.name : "",
      wanted: { formule: data.formule as string, app: data.app as string, periode: data.periode as string },
    });
    audit({ action: "inscription.lien", ok: result !== "throttled", actorEmail: email.trim().toLowerCase(), detail: { resultat: result }, headers: req.headers });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = (e as Error).message;
    if (message.includes("pas valide")) return fail(message);
    console.error(e);
    return fail("Le mail n'a pas pu partir. Réessaie dans un moment.", 502);
  }
}
