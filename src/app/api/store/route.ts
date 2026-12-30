import { z } from "zod";
import { rateLimit, route } from "@/lib/api";
import { HttpError, requireUser, type Ctx } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { can } from "@/lib/permissions";
import { discountNow, nextRole, type Order } from "@/lib/orders";

async function catalog(ctx: Ctx) {
  const { user, settings } = ctx;
  const off = discountNow(settings);
  const items: { type: "patente" | "divisao" | "vip"; ref: string; name: string; full: number; price: number }[] = [];
  const next = user.rank_number > 0 ? await nextRole(settings, user.rank_number) : undefined;
  for (const d of settings.divisions) if (d.price > 0) items.push({ type: "divisao", ref: d.roleId, name: d.name, full: d.price, price: d.price });
  if (settings.vip_price > 0) items.push({ type: "vip", ref: "vip", name: `Passe VIP (${settings.vip_days} dias)`, full: settings.vip_price, price: settings.vip_price });
  return { items, next, off };
}

export const GET = route(null, async () => {
  const ctx = await requireUser();
  const c = await catalog(ctx);
  const orders = await q(db().from("orders").select("*").eq("user_id", ctx.user.id).order("created_at", { ascending: false }).limit(50));
  const queue = can(ctx.user.rank_number, "orders.approve", ctx.perms)
    ? await q(db().from("orders").select("*,user:profiles!orders_user_id_fkey(username,role_name)").in("status", ["Pendente", "Aprovado"]).order("created_at").limit(100))
    : [];
  const recent = await q(db().from("action_logs").select("target_username,metadata,created_at").eq("action_type", "promocao").order("created_at", { ascending: false }).limit(5));
  return { items: c.items, nextName: c.next?.name ?? null, discount: c.off, discountUntil: ctx.settings.discount_until, coins: ctx.user.globincoins, vipUntil: ctx.user.vip_until, orders, queue, recent };
});

export const POST = route(z.object({ type: z.enum(["patente", "divisao", "vip"]), ref: z.string().max(30), code: z.string().max(30).default("") }), async ({ body }) => {
  const ctx = await requireUser("app.access", true);
  await rateLimit(`buy:${ctx.user.id}`, 5, 60);
  const item = (await catalog(ctx)).items.find((i) => i.type === body.type && i.ref === body.ref);
  if (!item) throw new HttpError(409, "Item indisponível para você.");
  const order = await q<Order>(db().rpc("place_order", { p_user: ctx.user.id, p_type: item.type, p_name: item.name, p_ref: item.ref, p_price: item.price, p_code: body.code }));
  return { message: "Pedido registrado e aguardando aprovação." };
});
