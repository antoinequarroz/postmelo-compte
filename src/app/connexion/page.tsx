import { askedLevel } from "@/server/proof";
import { signupOpen } from "@/server/signup-open";
import { tool } from "@/server/tools";
import LoginForm from "./login-form";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;

/**
 * The sign-in page. When a tool's request brought the person here, it may ask for more than a
 * session (COMPTE-26): two factors, or a sign-in made again now. The page then says so, in the
 * tool's name. Only words change here: the rules themselves are enforced by the server (auth.ts).
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);
  const asked = tool(one("client_id"));
  let notice: string | null = null;
  if (asked) {
    const twoFactors = asked.twoFactor || askedLevel({ acr_values: one("acr_values"), claims: one("claims") }) === 2;
    const again = (one("prompt") ?? "").split(" ").includes("login") || one("max_age") !== undefined;
    if (twoFactors) notice = `${asked.name} demande une connexion renforcée : ton mot de passe et le code de ton application, ou une clé d'accès.`;
    else if (again) notice = `${asked.name} te demande de confirmer que c'est bien toi.`;
  }
  return <LoginForm notice={notice} signup={signupOpen()} />;
}
