import type { Metadata } from "next";
import { AdminNav } from "@/components/crm/nav";
import { ReauthDialog } from "@/components/reauth-dialog";
import { SUITE_NAME } from "@/lib/brand";
import { requireAdmin } from "@/server/http";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Admin — ${SUITE_NAME}` };

/**
 * The frame of the CRM of the suite. Admins only: others go back to their account.
 * This check covers the frame only: each page below asks requireAdmin() again for itself.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <div className="flex min-h-dvh max-md:flex-col">
      <AdminNav name={session.user.name} id={session.user.id} />
      <main className="min-w-0 flex-1">{children}</main>
      <ReauthDialog />
    </div>
  );
}
