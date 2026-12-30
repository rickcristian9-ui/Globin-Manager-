import { rateLimit, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const POST = route(null, async () => {
  const { user } = await requireUser();
  await rateLimit(`sync:${user.id}`, 6, 60);
  const fresh = await requireUser("app.access", true);
  return { rank: fresh.user.rank_number, role: fresh.user.role_name };
});
