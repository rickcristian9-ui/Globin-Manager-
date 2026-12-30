import { z } from "zod";
import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";

const eventSchema = z.object({
  title: z.string().trim().min(3).max(80), type: z.enum(["treino", "recrutamento", "evento", "cdp"]),
  starts_at: z.string().datetime({ offset: true }), duration_min: z.number().int().min(5).max(600),
  description: z.string().max(1000).default(""), max_slots: z.number().int().positive().nullable().default(null),
});
export const GET = route(null, async () => {
  const { user } = await requireUser();
  const rows = await q<any[]>(db().from("events").select("*,host:profiles!events_host_id_fkey(username,role_tag),event_confirmations(user_id,attended,user:profiles!event_confirmations_user_id_fkey(username))")
    .gte("starts_at", new Date(Date.now() - 7 * 86_400_000).toISOString()).order("starts_at").limit(60));
  return { events: rows, me: user.id };
});
export const POST = route(eventSchema, async ({ body }) => {
  const { user } = await requireUser("events.manage", true);
  await q(db().from("events").insert({ ...body, host_id: user.id }));
});
