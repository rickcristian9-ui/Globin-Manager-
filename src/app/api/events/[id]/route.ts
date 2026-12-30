import { z } from "zod";
import { route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { notifyMany } from "@/lib/notify";
import { can } from "@/lib/permissions";

async function load(id: string) {
  const ctx = await requireUser("events.manage", true);
  const ev = await q<any>(db().from("events").select("*").eq("id", z.string().uuid().parse(id)).single());
  if (ev.host_id !== ctx.user.id && !can(ctx.user.rank_number, "chat.moderate", ctx.perms)) throw new HttpError(403, "Só o instrutor ou o Alto Comando.");
  return { ...ctx, ev };
}
export const DELETE = route(null, async ({ params }) => {
  const { ev } = await load(params.id!);
  await q(db().from("events").delete().eq("id", ev.id));
});
/** Relatório de treino: marca presença, paga a recompensa uma única vez e avisa o Alto Comando. */
export const PATCH = route(z.object({ attended: z.array(z.string().uuid()).max(200), report: z.string().trim().min(3).max(1000) }), async ({ body, params }) => {
  const { user, ev, settings, perms } = await load(params.id!);
  if (Date.parse(ev.starts_at) > Date.now()) throw new HttpError(400, "O evento ainda não começou.");
  const marked = await q<{ user_id: string }[]>(db().from("event_confirmations").update({ attended: true }).eq("event_id", ev.id).eq("attended", false)
    .in("user_id", body.attended.filter((u) => u !== user.id)).select("user_id"));
  if (marked.length) await q(db().rpc("add_coins", { p_users: marked.map((m) => m.user_id), p_amount: settings.attendance_reward }));
  await q(db().from("action_logs").insert({ actor_id: user.id, action_type: "relatorio_treino", reason: body.report, metadata: { event: ev.title, presentes: marked.length } }));
  const bosses = await q<{ id: string }[]>(db().from("profiles").select("id").gte("rank_number", perms["logs.view"]).limit(100));
  await notifyMany(bosses.map((b) => b.id), `Relatório: ${ev.title}`, `${marked.length} presentes. ${body.report}`, "/logs");
});
