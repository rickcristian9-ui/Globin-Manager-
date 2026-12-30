import { z } from "zod";
import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";

export const GET = route(null, async () => {
  const { user } = await requireUser();
  return { items: await q(db().from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(40)) };
});
export const POST = route(z.object({}), async () => {
  const { user } = await requireUser();
  await q(db().from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false));
});
