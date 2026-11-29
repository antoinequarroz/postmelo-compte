import { PostListPage } from "@/server/admin-posts";
import { requireAdmin } from "@/server/http";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireAdmin();
  return <PostListPage kind="changelog" />;
}
