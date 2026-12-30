import { z } from "zod";
import { route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";

export const POST = route(z.object({ going: z.boolean() }), async ({ body, params }) => {
  const { user } = await requireUser();
  const id = z.string().uuid().parse(params.id);
  const ev = await q<any>(db().from("events").select("starts_at,duration_min,max_slots").eq("id", id).single());
  if (Date.parse(ev.starts_at) + ev.duration_min * 60_000 < Date.now()) throw new HttpError(400, "Evento encerrado.");
  if (!body.going) return void (await q(db().from("event_confirmations").delete().eq("event_id", id).eq("user_id", user.id).eq("attended", false)));
  if (ev.max_slots) {
    const { count } = await db().from("event_confirmations").select("user_id", { count: "exact", head: true }).eq("event_id", id);
    if ((count ?? 0) >= ev.max_slots) throw new HttpError(409, "Vagas esgotadas.");
  }
  await q(db().from("event_confirmations").upsert({ event_id: id, user_id: user.id }, { onConflict: "event_id,user_id", ignoreDuplicates: true }));
});
