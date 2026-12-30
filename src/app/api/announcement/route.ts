import { route } from "@/lib/api";
import { db, q } from "@/lib/db";

export const dynamic = "force-dynamic";
export const GET = route(null, async () => {
  const row = await q<{ value: unknown } | null>(db().from("system_settings").select("value").eq("key", "announcement").maybeSingle());
  return { announcement: row?.value ?? null };
});
