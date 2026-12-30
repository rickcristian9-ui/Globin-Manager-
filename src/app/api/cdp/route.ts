import { z } from "zod";
import { route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { notifyMany } from "@/lib/notify";

export const GET = route(null, async () => {
  await requireUser("cdp.view");
  return { lessons: await q(db().from("cdp_lessons").select("*,cdp_approvals(created_at,user:profiles!cdp_approvals_user_id_fkey(username))").order("position")) };
});
const schema = z.union([
  z.object({ title: z.string().min(3).max(100), requirements: z.string().min(3).max(2000) }),
  z.object({ lessonId: z.string().uuid(), username: z.string().regex(/^[A-Za-z0-9_]{3,20}$/) }),
]);
export const POST = route(schema, async ({ body }) => {
  const { user, perms } = await requireUser("events.manage", true);
  if ("title" in body) {
    if (user.rank_number < perms["docs.edit"]) throw new HttpError(403, "Somente o Alto Comando cria aulas.");
    return void (await q(db().from("cdp_lessons").insert(body)));
  }
  const t = await q<any>(db().from("profiles").select("id,username,rank_number").ilike("username", body.username.replace(/_/g, "\\_")).maybeSingle());
  if (!t) throw new HttpError(404, "Militar ainda não entrou no painel.");
  if (t.rank_number >= user.rank_number) throw new HttpError(403, "Só é possível aprovar patentes inferiores.");
  await q(db().from("cdp_approvals").insert({ lesson_id: body.lessonId, user_id: t.id, approved_by: user.id }));
  await q(db().from("action_logs").insert({ actor_id: user.id, target_username: t.username, action_type: "cdp_aprovacao", metadata: { lesson: body.lessonId } }));
  const bosses = await q<{ id: string }[]>(db().from("profiles").select("id").gte("rank_number", perms["logs.view"]).limit(100));
  await notifyMany(bosses.map((b) => b.id), "Relatório CDP", `${t.username} aprovado por ${user.username}.`, "/logs");
});
