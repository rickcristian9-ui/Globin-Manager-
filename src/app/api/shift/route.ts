import { z } from "zod";
import { route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";

const MAX = 6 * 3_600_000; // turno esquecido aberto conta no máximo 6 h
type Shift = { user_id: string; started_at: string; ended_at: string | null; user?: { username: string } };
const length = (s: Shift) => Math.min((s.ended_at ? Date.parse(s.ended_at) : Date.now()) - Date.parse(s.started_at), MAX);

export const GET = route(null, async () => {
  const { user } = await requireUser();
  const rows = await q<Shift[]>(db().from("shifts").select("user_id,started_at,ended_at,user:profiles!shifts_user_id_fkey(username)").gt("started_at", new Date(Date.now() - 7 * 86_400_000).toISOString()).limit(5000));
  const open = await q<Shift | null>(db().from("shifts").select("user_id,started_at,ended_at").eq("user_id", user.id).is("ended_at", null).maybeSingle());
  const total = new Map<string, number>();
  for (const r of rows.filter((r) => r.ended_at)) total.set(r.user!.username, (total.get(r.user!.username) ?? 0) + length(r));
  const hours = (ms: number) => Math.round(ms / 360_000) / 10;
  return {
    open: open?.started_at ?? null,
    week: hours(total.get(user.username) ?? 0),
    top: [...total].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([username, ms]) => ({ username, hours: hours(ms) })),
  };
});

export const POST = route(z.object({ action: z.enum(["start", "stop"]) }), async ({ body }) => {
  const { user } = await requireUser();
  const open = await q<{ id: string; started_at: string } | null>(db().from("shifts").select("id,started_at").eq("user_id", user.id).is("ended_at", null).maybeSingle());
  if (body.action === "start") {
    if (open) throw new HttpError(409, "Você já está em serviço.");
    await q(db().from("shifts").insert({ user_id: user.id }));
  } else {
    if (!open) throw new HttpError(409, "Você não está em serviço.");
    await q(db().from("shifts").update({ ended_at: new Date(Math.min(Date.now(), Date.parse(open.started_at) + MAX)).toISOString() }).eq("id", open.id));
  }
});
