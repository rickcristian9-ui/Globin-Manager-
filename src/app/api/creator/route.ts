import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { CREATOR_COOKIE, isCreatorPassword, requirePanel, type Panel } from "@/lib/creator";
import { db, ping, q } from "@/lib/db";
import { discordEmbed, notify } from "@/lib/notify";
import { hashPassword } from "@/lib/password";
import { MEDALS } from "@/lib/medals";
import { deliverOrder, RANK_ORDERS, type Order } from "@/lib/orders";
import { applyRank } from "@/lib/promote";
import { getMemberRole, getRoles } from "@/lib/ranks";
import { cookieOptions, signJwt } from "@/lib/session";

export const GET = route(null, async () => {
  const { creator, settings } = await requirePanel();
  const members = await q<any[]>(db().from("profiles").select("id,roblox_id,username,rank_number,role_name,role_tag,special,blocked,last_seen_at,created_at").order("rank_number", { ascending: false }).limit(1000));
  const requests = await q(db().from("rank_requests").select("*,user:profiles!rank_requests_user_id_fkey(id,username,role_name,roblox_id)").eq("status", "Pendente").order("created_at").limit(100));
  // e-mails só para quem entrou com a senha; senhas nunca saem do banco
  const accounts = creator ? await q(db().from("accounts").select("email,created_at,user:profiles!accounts_profile_id_fkey(id,username)").order("created_at", { ascending: false }).limit(1000)) : [];
  const trainings = await q<any[]>(db().from("training_reports").select("*,instructor:profiles!training_reports_instructor_id_fkey(username),trainee:profiles!training_reports_trainee_id_fkey(username)").eq("status", "Pendente").order("created_at").limit(50));
  const signed = trainings.length ? (await db().storage.from("treinos").createSignedUrls(trainings.map((t) => t.photo_path), 3600)).data ?? [] : [];
  trainings.forEach((t, i) => { t.photo = signed[i]?.signedUrl ?? ""; });
  const orders = await q(db().from("orders").select("*,user:profiles!orders_user_id_fkey(username,role_name)").in("item_type", RANK_ORDERS).in("status", ["Pendente", "Aprovado"]).order("created_at").limit(50));
  return { creator, members, requests, trainings, orders, accounts, roles: (await getRoles(settings)).reverse() };
});

const id = z.string().uuid();
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("login"), password: z.string().max(100) }),
  z.object({ action: z.literal("logout") }),
  z.object({ action: z.literal("announce"), text: z.string().trim().max(300), discord: z.boolean() }),
  z.object({ action: z.literal("rank"), userId: id, rank: z.number().int().min(1).max(255), reason: z.string().trim().min(3).max(300) }),
  z.object({ action: z.literal("special"), userId: id, role: z.enum(["WL", "CGEX", "CDE"]), on: z.boolean() }),
  z.object({ action: z.literal("request"), requestId: id, approve: z.boolean() }),
  z.object({ action: z.literal("training"), trainingId: id, approve: z.boolean() }),
  z.object({ action: z.literal("order"), orderId: id, approve: z.boolean() }),
  z.object({ action: z.literal("medal"), userId: id, medal: z.enum(MEDALS), reason: z.string().trim().min(3).max(200) }),
  z.object({ action: z.literal("block"), userId: id, on: z.boolean() }),
  z.object({ action: z.literal("password"), userId: id, password: z.string().min(8).max(100) }),
]);

async function give(panel: Panel, userId: string, rank: number, reason: string, ip: string) {
  if (panel.actor?.id === userId) throw new HttpError(403, "Você não pode alterar a própria patente.");
  const p = await q<{ roblox_id: number; username: string }>(db().from("profiles").select("roblox_id,username").eq("id", userId).single());
  const role = (await getRoles(panel.settings)).find((r) => r.rank === rank);
  if (!role) throw new HttpError(400, "Patente não existe na hierarquia.");
  const current = await getMemberRole(panel.settings, p.roblox_id);
  await applyRank(panel.settings, panel.actor, { userId: p.roblox_id, username: p.username, currentRank: current?.rank ?? 0, currentName: current?.name }, role, reason, ip, "Criador");
}

export const POST = route(schema, async ({ req, body }) => {
  if (body.action === "login") {
    await rateLimit(`creator:${clientIp(req)}`, 5, 900);
    await rateLimit("creator:global", 30, 900);
    if (!isCreatorPassword(body.password)) throw new HttpError(401, "Senha incorreta.");
    // se estiver logado numa conta, ela passa a receber as notificações do painel
    const me = await requireUser().catch(() => null);
    if (me && !me.user.special.includes("PAINEL")) await q(db().from("profiles").update({ special: [...me.user.special, "PAINEL"] }).eq("id", me.user.id));
    await q(db().from("action_logs").insert({ actor_id: me?.user.id ?? null, action_type: "criador_login", metadata: { ip: clientIp(req) } }));
    const res = NextResponse.json({ ok: true });
    res.cookies.set(CREATOR_COOKIE, signJwt("creator", 7200), { ...cookieOptions(7200), sameSite: "strict" });
    return res;
  }
  if (body.action === "logout") {
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(CREATOR_COOKIE);
    return res;
  }
  const panel = await requirePanel();
  const log = (action_type: string, extra: object = {}) => q(db().from("action_logs").insert({ actor_id: panel.actor?.id ?? null, action_type, ...extra }));
  switch (body.action) {
    case "rank":
      return void (await give(panel, body.userId, body.rank, body.reason, clientIp(req)));
    case "special": {
      if (body.role === "WL" && !panel.creator) throw new HttpError(403, "Só a senha do Criador dá ou retira WL.");
      const p = await q<{ username: string; special: string[] }>(db().from("profiles").select("username,special").eq("id", body.userId).single());
      const special = body.on ? [...new Set([...p.special, body.role])] : p.special.filter((s) => s !== body.role);
      await q(db().from("profiles").update({ special }).eq("id", body.userId));
      await log("cargo_especial", { target_username: p.username, reason: `${body.on ? "recebeu" : "perdeu"} ${body.role}` });
      await notify(body.userId, "Cargo atualizado", `Você ${body.on ? "recebeu" : "perdeu"} o cargo ${body.role}.`, "/conta");
      return;
    }
    case "request": {
      const r = await q<{ user_id: string; rank: number } | null>(db().from("rank_requests").select("user_id,rank").eq("id", body.requestId).eq("status", "Pendente").maybeSingle());
      if (!r) throw new HttpError(409, "Essa solicitação já foi respondida.");
      if (panel.actor?.id === r.user_id) throw new HttpError(403, "Outra pessoa precisa analisar o seu pedido.");
      if (body.approve) await give(panel, r.user_id, r.rank, "Solicitação aprovada", clientIp(req));
      await q(db().from("rank_requests").update({ status: body.approve ? "Aprovada" : "Recusada" }).eq("id", body.requestId));
      if (!body.approve) await notify(r.user_id, "Solicitação recusada", "Fale com o Comando no Discord.", "/solicitar");
      return;
    }
  }
  if (body.action === "training") {
    const t = await q<any>(db().from("training_reports").select("*").eq("id", body.trainingId).eq("status", "Pendente").maybeSingle());
    if (!t) throw new HttpError(409, "Esse treinamento já foi analisado.");
    if (panel.actor && [t.trainee_id, t.instructor_id].includes(panel.actor.id)) throw new HttpError(403, "Outra pessoa precisa aprovar este treinamento.");
    if (body.approve) {
      const p = await q<{ roblox_id: number }>(db().from("profiles").select("roblox_id").eq("id", t.trainee_id).single());
      if ((await getMemberRole(panel.settings, p.roblox_id))?.rank !== t.old_rank) throw new HttpError(409, "A patente do militar mudou desde o treino. Recuse e peça um novo.");
      await give(panel, t.trainee_id, t.new_rank, `Treinamento aprovado: ${t.notes}`, clientIp(req));
    }
    await q(db().from("training_reports").update({ status: body.approve ? "Aprovado" : "Recusado" }).eq("id", t.id));
    await log(body.approve ? "treino_aprovado" : "treino_recusado", { reason: t.notes });
    if (t.instructor_id) await notify(t.instructor_id, `Treinamento ${body.approve ? "aprovado" : "recusado"}`, t.notes, "/treinamento");
    return;
  }
  if (body.action === "order") {
    const order = await q<Order | null>(db().from("orders").select("*").eq("id", body.orderId).maybeSingle());
    if (!order || !RANK_ORDERS.includes(order.item_type)) throw new HttpError(404, "Pedido não encontrado.");
    if (body.approve) await deliverOrder(order, panel.settings, panel.actor, clientIp(req), true);
    else await q(db().rpc("refund_order", { p_order: order.id }));
    return;
  }
  if (body.action === "medal") {
    if (panel.actor?.id === body.userId) throw new HttpError(403, "Você não pode condecorar a si mesmo.");
    await q(db().from("medals").upsert({ user_id: body.userId, medal: body.medal, reason: body.reason }, { onConflict: "user_id,medal" }));
    await notify(body.userId, "Condecoração recebida 🎖️", body.medal, "/carteira");
    return log("medalha", { reason: `${body.medal}: ${body.reason}` }).then(() => undefined);
  }
  if (!panel.creator) throw new HttpError(403, "Só com a senha do Criador.");
  if (body.action === "announce") {
    const value = body.text ? { text: body.text, at: new Date().toISOString() } : {};
    await q(db().from("system_settings").upsert({ key: "announcement", value }));
    await log("anuncio", { reason: body.text || "(removido)" });
    await ping("announce");
    if (body.text && body.discord) await discordEmbed(panel.settings.discord_webhook, "📢 Anúncio", 0xf5c518, [["Comunicado", body.text]]);
  } else if (body.action === "block") {
    const p = await q<{ username: string }>(db().from("profiles").update({ blocked: body.on, sessions_after: new Date().toISOString() }).eq("id", body.userId).select("username").single());
    await log(body.on ? "conta_bloqueada" : "conta_desbloqueada", { target_username: p.username });
  } else {
    await q(db().from("profiles").update({ sessions_after: new Date().toISOString() }).eq("id", body.userId));
    await q(db().from("accounts").update({ pass_hash: hashPassword(body.password) }).eq("profile_id", body.userId).select("profile_id").single());
    await log("senha_redefinida");
  }
});
