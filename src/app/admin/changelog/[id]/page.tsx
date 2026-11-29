import { PostEditPage } from "@/server/admin-posts";
import { requireAdmin } from "@/server/http";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page(props: Props) {
  await requireAdmin();
  return <PostEditPage kind="changelog" {...props} />;
}
