import "server-only";
import { HttpError, type Profile } from "./auth";
import { db, q } from "./db";
import { notify } from "./notify";
import { applyRank } from "./promote";
import { getMemberRole, getRoles, isInternal } from "./ranks";
import { addRole, type GroupRole } from "./roblox";
import type { Settings } from "./settings";

export interface Order { id: string; user_id: string; item_type: string; item_name: string; item_ref: string | null; status: string }

export async function nextRole(settings: Settings, rank: number): Promise<GroupRole | undefined> {
  return (await getRoles(settings)).find((r) => r.rank > rank && r.rank < 254);
}

export const discountNow = (s: Settings) => (s.discount_until && Date.parse(s.discount_until) > Date.now() ? s.discount_percent : 0);

export const RANK_ORDERS = ["patente", "up_codigo", "up_indicacao"];

/** Pedidos que mudam patente só podem ser entregues pelo painel do Criador (byPanel). */
export async function deliverOrder(order: Order, settings: Settings, approver: Profile | null, ip: string, byPanel = false) {
  if (!["Pendente", "Aprovado"].includes(order.status)) throw new HttpError(409, "Pedido já finalizado.");
  const buyer = await q<Profile>(db().from("profiles").select("*").eq("id", order.user_id).single());
  if (approver && approver.id === buyer.id) throw new HttpError(403, "Você não pode aprovar o próprio pedido.");

  if (RANK_ORDERS.includes(order.item_type)) {
    if (!byPanel) throw new HttpError(403, "Patentes são aprovadas no painel do Criador.");
    const current = await getMemberRole(settings, buyer.roblox_id);
    if (!current) throw new HttpError(409, "O militar não está no grupo.");
    const next = await nextRole(settings, current.rank);
    if (!next || next.rank >= 250) throw new HttpError(409, "Não há próxima patente automática.");
    await applyRank(settings, approver, { userId: buyer.roblox_id, username: buyer.username, currentRank: current.rank, currentName: current.name }, next, order.item_name, ip);
  } else if (order.item_type === "divisao") {
    const d = settings.divisions.find((x) => x.roleId === order.item_ref);
    if (!d) throw new HttpError(409, "Divisão removida das configurações.");
    if (isInternal(settings)) throw new HttpError(409, "Divisões precisam da comunidade no Roblox.");
    await addRole(d.groupId, buyer.roblox_id, d.roleId);
  } else if (order.item_type === "vip") {
    const from = Math.max(Date.now(), Date.parse(buyer.vip_until ?? "") || 0);
    await q(db().from("profiles").update({ vip_until: new Date(from + settings.vip_days * 86_400_000).toISOString() }).eq("id", buyer.id));
  }
  await q(db().from("orders").update({ status: "Entregue" }).eq("id", order.id));
  await notify(buyer.id, "Pedido entregue", order.item_name, "/compras");
}
