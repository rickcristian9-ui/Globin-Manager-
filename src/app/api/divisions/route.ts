import { z } from "zod";
import { route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { isCreator } from "@/lib/creator";
import { db, q } from "@/lib/db";
import { canManage, DIVISION_IDS, DIVISIONS } from "@/lib/divisions";
import { notify } from "@/lib/notify";

export const GET = route(null, async () => {
  const { user } = await requireUser();
  const members = await q(db().from("division_members").select("division,level,user:profiles!division_members_profile_id_fkey(id,username,role_tag,rank_number)").order("level", { ascending: false }).limit(2000));
  return { members, me: user.id, all: user.special.includes("WL") || (await isCreator()) };
});

const division = z.enum(DIVISION_IDS);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("join"), division }),
  z.object({ action: z.literal("leave"), division }),
  z.object({ action: z.literal("set"), division, userId: z.string().uuid(), level: z.number().int().min(0).max(7) }),
]);
export const POST = route(schema, async ({ body }) => {
  const { user } = await requireUser("app.access", true);
  const level = async (id: string) => (await q<{ level: number } | null>(db().from("division_members").select("level").eq("profile_id", id).eq("division", body.division).maybeSingle()))?.level;
  if (body.action === "join") {
    if ((await level(user.id)) !== undefined) throw new HttpError(409, "Você já pediu ou já faz parte.");
    await q(db().from("division_members").insert({ profile_id: user.id, division: body.division, level: 0 }));
    const chiefs = await q<{ profile_id: string }[]>(db().from("division_members").select("profile_id").eq("division", body.division).gte("level", 5));
    await Promise.all(chiefs.map((c) => notify(c.profile_id, `Pedido para ${body.division}`, `${user.username} quer entrar.`, "/divisoes")));
    return;
  }
  if (body.action === "leave") return void (await q(db().from("division_members").delete().eq("profile_id", user.id).eq("division", body.division)));
  const all = user.special.includes("WL") || (await isCreator());
  const current = await level(body.userId);
  if (current === undefined) throw new HttpError(404, "Militar não pediu para entrar.");
  if (!all && !canManage((await level(user.id)) ?? 0, current, body.level)) throw new HttpError(403, "Só a chefia altera funções abaixo da própria.");
  const t = await q<{ username: string; rank_number: number }>(db().from("profiles").select("username,rank_number").eq("id", body.userId).single());
  const role = DIVISIONS.find((d) => d.id === body.division)!.roles[body.level - 1];
  if (role && t.rank_number < role.minRank) throw new HttpError(403, `${role.title} exige patente mais alta (rank ${role.minRank}).`);
  const where = db().from("division_members");
  await q(body.level === 0 ? where.delete().eq("profile_id", body.userId).eq("division", body.division) : where.update({ level: body.level }).eq("profile_id", body.userId).eq("division", body.division));
  await q(db().from("action_logs").insert({ actor_id: user.id, target_username: t.username, action_type: "divisao", reason: role ? `${body.division}: ${role.title}` : `removido de ${body.division}` }));
  await notify(body.userId, body.division, role ? `Sua função: ${role.title}` : "Você saiu da divisão.", "/divisoes");
});
