import { z } from "zod";
import { route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { isCreator } from "@/lib/creator";
import { db, q } from "@/lib/db";
import { notify } from "@/lib/notify";
import { SANCTIONS } from "@/lib/sanctions";

/** Corregedoria (CGEX): punições disciplinares. */
async function access() {
  const creator = await isCreator();
  const { user } = await requireUser();
  if (!creator && !user.special.includes("CGEX")) throw new HttpError(403, "Somente a Corregedoria (CGEX).");
  return { user, creator };
}
export const GET = route(null, async () => {
  const { user } = await access();
  return {
    list: await q(db().from("sanctions").select("*,user:profiles!sanctions_user_id_fkey(username,role_name),issuer:profiles!sanctions_issued_by_fkey(username)").order("created_at", { ascending: false }).limit(100)),
    members: await q(db().from("profiles").select("id,username,role_name").neq("id", user.id).order("username").limit(1000)),
  };
});
export const POST = route(z.object({ userId: z.string().uuid(), type: z.enum(SANCTIONS), reason: z.string().trim().min(5).max(500) }), async ({ body }) => {
  const { user, creator } = await access();
  if (body.userId === user.id) throw new HttpError(403, "Você não pode punir a si mesmo.");
  const t = await q<{ username: string; rank_number: number }>(db().from("profiles").select("username,rank_number").eq("id", body.userId).single());
  if (!creator && t.rank_number >= 250) throw new HttpError(403, "O Supremo Comando responde apenas ao Criador.");
  await q(db().from("sanctions").insert({ user_id: body.userId, type: body.type, reason: body.reason, issued_by: user.id }));
  await q(db().from("action_logs").insert({ actor_id: user.id, target_username: t.username, action_type: "punicao", reason: `${body.type}: ${body.reason}` }));
  await notify(body.userId, `Corregedoria: ${body.type}`, body.reason, "/carteira");
});
export const PATCH = route(z.object({ id: z.string().uuid() }), async ({ body }) => {
  const { user } = await access();
  const s = await q<{ user_id: string }>(db().from("sanctions").update({ revoked: true }).eq("id", body.id).neq("user_id", user.id).select("user_id").single());
  await q(db().from("action_logs").insert({ actor_id: user.id, action_type: "punicao_revogada" }));
  await notify(s.user_id, "Corregedoria", "Uma punição sua foi revogada.", "/carteira");
});
