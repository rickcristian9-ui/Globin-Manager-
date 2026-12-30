import { z } from "zod";
import { route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, ping, q } from "@/lib/db";
import { can } from "@/lib/permissions";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("delete") }),
  z.object({ action: z.literal("pin"), value: z.boolean() }),
  z.object({ action: z.literal("react"), emoji: z.enum(["👍", "🫡", "🔥", "😂", "❤️"]) }),
  z.object({ action: z.literal("mute"), minutes: z.number().int().min(0).max(10080) }),
]);
export const PATCH = route(schema, async ({ body, params }) => {
  const { user, perms } = await requireUser();
  const id = z.string().uuid().parse(params.id);
  const msg = await q<any>(db().from("messages").select("id,author_id,author:profiles!messages_author_id_fkey(rank_number,username)").eq("id", id).single());
  const mod = can(user.rank_number, "chat.moderate", perms);
  const above = user.rank_number > msg.author.rank_number;
  if (body.action === "react") {
    const key = { message_id: id, user_id: user.id, emoji: body.emoji };
    const has = await q<unknown | null>(db().from("reactions").select("emoji").match(key).maybeSingle());
    await q(has ? db().from("reactions").delete().match(key) : db().from("reactions").insert(key));
  } else {
    const own = msg.author_id === user.id && body.action === "delete";
    if (!own && !(mod && (body.action === "pin" || above))) throw new HttpError(403, "Sem permissão de moderação sobre esta mensagem.");
    if (body.action === "delete") await q(db().from("messages").update({ is_deleted: true }).eq("id", id));
    if (body.action === "pin") await q(db().from("messages").update({ is_pinned: body.value }).eq("id", id));
    if (body.action === "mute") await q(db().from("profiles").update({ is_muted_until: new Date(Date.now() + body.minutes * 60_000).toISOString() }).eq("id", msg.author_id));
    if (!own) await q(db().from("action_logs").insert({ actor_id: user.id, target_username: msg.author.username, action_type: `chat_${body.action}`, metadata: { message_id: id } }));
  }
  await ping("chat");
});
