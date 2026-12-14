import Link from "next/link";
import { Logo } from "@/components/logo";
import { primaryClass, secondaryClass } from "@/lib/styles";
import { currentSession } from "@/server/http";
import { canReach } from "@/server/proof";
import { tool } from "@/server/tools";

export const dynamic = "force-dynamic";

/**
 * Shown when a member tries to enter a tool an admin has not opened to them, or (raison=niveau) when
 * the tool asks for two factors and this sign-in had only one (COMPTE-26).
 */
export default async function RefusalPage({ searchParams }: { searchParams: Promise<{ outil?: string; raison?: string }> }) {
  const params = await searchParams;
  const asked = tool(params.outil);
  const name = asked?.name ?? "Cet outil";
  if (params.raison === "niveau") {
    const session = await currentSession();
    // With a code or a passkey on the account, a new sign-in is enough; without, the account needs one first.
    const reachable = session ? canReach(session.user, 2) : true;
    return (
      <Card title="Connexion renforcée">
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">
          {name} demande une connexion avec deux preuves : ton mot de passe et le code de ton application d&apos;authentification, ou une clé d&apos;accès.
        </p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">
          {reachable
            ? "Reconnecte-toi avec le code de ton application ou ta clé d'accès, puis réessaie."
            : "Active la double authentification ou ajoute une clé d'accès dans ton compte, puis réessaie."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {asked && reachable && (
            <a href={asked.url} className={`press inline-flex h-9 items-center rounded-lg px-3.5 text-[13.5px] font-medium ${primaryClass}`}>
              Réessayer
            </a>
          )}
          <Link href="/compte" className={`press inline-flex h-9 items-center rounded-lg px-3.5 text-[13.5px] font-medium ${asked && reachable ? secondaryClass : primaryClass}`}>
            {reachable ? "Voir mon compte" : "Protéger mon compte"}
          </Link>
        </div>
      </Card>
    );
  }
  return (
    <Card title="Accès non ouvert">
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">
        {asked ? `${asked.name} n'est pas ouvert à ton compte.` : "Cet outil n'est pas ouvert à ton compte."} Demande à un administrateur de te l&apos;ouvrir, puis réessaie.
      </p>
      <Link href="/compte" className={`press mt-5 inline-flex h-9 items-center rounded-lg px-3.5 text-[13.5px] font-medium ${primaryClass}`}>
        Voir mon compte
      </Link>
    </Card>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="rise w-full max-w-[380px] rounded-2xl border border-line bg-surface/80 p-7 shadow-card backdrop-blur-xl">
        <Logo className="size-9" />
        <h1 className="mt-5 font-display text-[30px] leading-none">{title}</h1>
        {children}
      </div>
    </div>
  );
}
