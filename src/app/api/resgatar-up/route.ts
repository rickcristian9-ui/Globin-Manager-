import { z } from "zod";
import { bySigla } from "@/config/ebHierarchy";
import { clientIp, rateLimit, route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { canTrainCreator, fail, groupId, groupRole, logAction, militar, requireProof } from "@/lib/eb/core";
import { discordEmbed } from "@/lib/notify";
import { listRoles, setGroupRank } from "@/lib/roblox";
import { getSettings } from "@/lib/settings";
import { cleanRoleName, roleTag } from "@/lib/permissions";

export const POST = route(z.object({ code: z.string().trim().toUpperCase().regex(/^EB-[A-Z0-9]{10}$/, "Código inválido") }), async ({ req, body }) => {
  const proof = requireProof(req);
  const ip = clientIp(req);
  await rateLimit(`resgate-ip:${ip}`, 10, 600);
  await rateLimit(`resgate-id:${proof.robloxId}`, 6, 600);
  await rateLimit(`resgate-code:${body.code}`, 30, 600);
  const me = await militar(proof.robloxId);
  if (!me.member) throw fail(403, "Entre no grupo antes: https://www.roblox.com/share/g/1037152303");
  const c = await q<any>(db().from("up_codes").select("*").eq("code", body.code).maybeSingle());
  if (!c) throw fail(404, "Código inválido ou revogado.");
  const { entry, role } = await groupRole(c.sigla);
  if (me.rank >= role.rank) throw fail(409, "Você já tem essa patente ou uma superior. Rebaixamento não é permitido por código.");
  if (!c.free) {
    // sem patente livre: só o próximo cargo, e quem emitiu precisa continuar autorizado
    const next = (await listRoles(groupId())).filter((r) => r.rank > me.rank && r.rank > 1).sort((a, b) => a.rank - b.rank)[0];
    if (next?.id !== role.id) throw fail(409, `Não é permitido pular patentes. Seu próximo cargo é ${next?.name ?? "indisponível"}.`);
    if (!(await canTrainCreator(c.created_by_id, entry.sigla))) throw fail(403, "Quem emitiu este código não tem mais autorização.");
  }
  const id = await q<number>(db().rpc("up_claim", { p_code: body.code, p_roblox: me.id, p_username: me.username, p_old: me.entry?.sigla ?? me.roleName, p_cdp_hours: bySigla(entry.sigla)!.cdpHours, p_method: proof.method, p_ip: ip }));
  const settings = await getSettings();
  try {
    await setGroupRank(groupId(), me.id, role.id, settings.divisions.map((d) => d.roleId));
  } catch (e: any) {
    // devolve o uso do código
    await q(db().from("up_redemptions").update({ status: "falhou", detail: String(e.message).slice(0, 200) }).eq("id", id));
    await db().rpc("up_release", { p_code: c.code });
    throw e;
  }
  await q(db().from("up_redemptions").update({ status: "ok" }).eq("id", id));
  // reflete no painel do site, se o militar tiver conta verificada
  const local = settings.hierarchy.find((h) => roleTag(h.name) === entry.sigla);
  if (local) await db().from("profiles").update({ rank_number: local.rank, role_name: cleanRoleName(local.name), role_tag: entry.sigla }).eq("roblox_id", me.id);
  await logAction("up_por_codigo", { codigo: c.code, por: c.created_by, de: me.roleName, para: role.name, metodo: proof.method, ip }, me);
  await discordEmbed(settings.discord_webhook, "🎖️ UP por código", 0x8b5cf6, [["Militar", me.username], ["De", me.roleName], ["Para", role.name], ["Emitido por", c.created_by]], me.avatar);
  return { protocolo: `UP-${id}`, militar: me.username, de: me.roleName, para: role.name, emitidoPor: c.created_by, quando: new Date().toISOString() };
});
