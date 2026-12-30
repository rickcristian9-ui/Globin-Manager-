import "server-only";
import type { Profile } from "./auth";
import { db, q } from "./db";
import { discordEmbed, notify } from "./notify";
import { cleanRoleName, roleTag } from "./permissions";
import { isInternal } from "./ranks";
import { setGroupRank, type GroupRole } from "./roblox";
import type { Settings } from "./settings";

interface Target { userId: number; username: string; currentRank: number; currentName?: string }

/** Único caminho que muda patente; só o painel do Criador chega aqui. Aplica no Roblox, grava log, atualiza o perfil, notifica e avisa o Discord. Valide ANTES de chamar. */
export async function applyRank(settings: Settings, actor: Profile | null, t: Target, role: GroupRole, reason: string, ip: string, label = "Criador") {
  if (!isInternal(settings)) await setGroupRank(settings.group_id, t.userId, role.id, settings.divisions.map((d) => d.roleId));
  const demotion = role.rank < t.currentRank;
  // o log vem primeiro: a alteração no Roblox já aconteceu
  await q(db().from("action_logs").insert({
    actor_id: actor?.id ?? null, target_roblox_id: t.userId, target_username: t.username,
    action_type: demotion ? "rebaixamento" : "promocao", old_rank: t.currentRank, new_rank: role.rank, reason,
    metadata: { ip, role: role.name, group_id: settings.group_id, por: actor?.username ?? label },
  }));
  const target = await q<Profile | null>(db().from("profiles").update({
    rank_number: role.rank, role_name: cleanRoleName(role.name), role_tag: roleTag(role.name),
  }).eq("roblox_id", t.userId).select().maybeSingle());
  if (target) await notify(target.id, demotion ? "Patente rebaixada" : "Você foi promovido!", `Nova patente: ${role.name}. Motivo: ${reason}`, "/historico");
  await discordEmbed(settings.discord_webhook, demotion ? "⬇️ Rebaixamento" : "🎖️ Promoção", demotion ? 0xef4444 : 0x22c55e, [
    ["Militar", t.username], ["De", t.currentName ?? "—"], ["Para", role.name],
    ["Por", actor ? `${actor.username} [${actor.role_tag}]` : label], ["Motivo", reason],
  ], target?.avatar_url);
  return { username: t.username, from: t.currentName, to: role.name };
}

