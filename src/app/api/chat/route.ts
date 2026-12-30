import { z } from "zod";
import { rateLimit, route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, ping, q } from "@/lib/db";

const author = "author:profiles!messages_author_id_fkey(id,username,avatar_url,role_name,role_tag,rank_number)";
export const GET = route(null, async ({ req }) => {
  const { user } = await requireUser();
  const since = req.nextUrl.searchParams.get("since");
  if (since) {
    const { count } = await db().from("messages").select("id", { count: "exact", head: true }).gt("created_at", new Date(Number(since) || 0).toISOString()).neq("author_id", user.id).eq("is_deleted", false);
    return { unread: count ?? 0 };
  }
  await q(db().from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", user.id).lt("last_seen_at", new Date(Date.now() - 60_000).toISOString()));
  const select = `id,content,created_at,is_pinned,reply_to_id,${author},reactions(emoji,user_id)`;
  const messages = await q<any[]>(db().from("messages").select(select).eq("is_deleted", false).order("created_at", { ascending: false }).limit(150));
  const pinned = await q<any[]>(db().from("messages").select(select).eq("is_deleted", false).eq("is_pinned", true).limit(20));
  const online = await q<any[]>(db().from("profiles").select("id,username,avatar_url,role_tag,rank_number").gt("last_seen_at", new Date(Date.now() - 150_000).toISOString()).order("rank_number", { ascending: false }));
  return { messages: messages.reverse(), pinned, online };
});

export const POST = route(z.object({ content: z.string().trim().min(1).max(500), replyTo: z.string().uuid().nullish() }), async ({ body }) => {
  const { user } = await requireUser();
  if (user.is_muted_until && Date.parse(user.is_muted_until) > Date.now()) throw new HttpError(403, `Você está silenciado até ${new Date(user.is_muted_until).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}.`);
  await rateLimit(`chat:${user.id}`, 6, 10);
  // remove caracteres de controle; o React escapa o HTML na exibição
  const content = body.content.replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E]/g, "").trim();
  if (!content || /(.)\1{14,}/.test(content)) throw new HttpError(400, "Mensagem bloqueada pelo filtro anti-spam.");
  const last = await q<{ content: string } | null>(db().from("messages").select("content").eq("author_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle());
  if (last?.content === content) throw new HttpError(400, "Não repita a mesma mensagem.");
  await q(db().from("messages").insert({ author_id: user.id, content, reply_to_id: body.replyTo ?? null }));
  await ping("chat");
});
