import { z } from "zod";
import { clientIp, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { notify } from "@/lib/notify";
import { deliverOrder, type Order } from "@/lib/orders";

export const PATCH = route(z.object({ action: z.enum(["aprovar", "entregar", "recusar"]) }), async ({ req, body, params }) => {
  const ctx = await requireUser("orders.approve", true);
  const order = await q<Order>(db().from("orders").select("*").eq("id", z.string().uuid().parse(params.id)).single());
  if (body.action === "entregar") await deliverOrder(order, ctx.settings, ctx.user, clientIp(req));
  else {
    if (body.action === "aprovar") await q(db().from("orders").update({ status: "Aprovado" }).eq("id", order.id).eq("status", "Pendente"));
    else await q(db().rpc("refund_order", { p_order: order.id }));
    await notify(order.user_id, `Pedido ${body.action === "aprovar" ? "aprovado" : "recusado"}`, order.item_name, "/compras");
  }
  await q(db().from("action_logs").insert({ actor_id: ctx.user.id, action_type: `pedido_${body.action}`, metadata: { order: order.id, item: order.item_name } }));
});
