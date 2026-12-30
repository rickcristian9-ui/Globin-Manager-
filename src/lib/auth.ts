import "server-only";
import { cookies } from "next/headers";
import { db, q } from "./db";
import { isInternal } from "./ranks";
import { grantSpecial } from "./special";
import { can, resolvePermissions, roleTag, cleanRoleName, type Permission, type PermissionMap } from "./permissions";
import { getAvatar, getGroupRole } from "./roblox";
import { readJwt, SESSION_COOKIE } from "./session";
import { getSettings, type Settings } from "./settings";

export interface Profile {
  id: string; roblox_id: number; username: string; display_name: string; avatar_url: string;
  rank_number: number; role_name: string; role_tag: string; globincoins: number; referral_code: string;
  referred_by: string | null; special: string[]; discord_id: string | null; blocked: boolean; sessions_after: string | null; is_muted_until: string | null; vip_until: string | null; synced_at: string;
}

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

export async function syncProfile(p: Profile, settings: Settings): Promise<Profile> {
  // sem comunidade, a patente só muda pelos painéis do site
  const role = isInternal(settings) || p.roblox_id < 0 ? null : await getGroupRole(p.roblox_id, settings.group_id);
  if (isInternal(settings)) {
    const avatar_url = p.roblox_id > 0 ? (await getAvatar(p.roblox_id).catch(() => "")) || p.avatar_url : p.avatar_url;
    return q<Profile>(db().from("profiles").update({ avatar_url, synced_at: new Date().toISOString() }).eq("id", p.id).select().single());
  }
  const patch = {
    rank_number: role?.rank ?? 0,
    role_name: role ? cleanRoleName(role.name) : "Fora do grupo",
    role_tag: role ? roleTag(role.name) : "--",
    avatar_url: (await getAvatar(p.roblox_id).catch(() => "")) || p.avatar_url,
    synced_at: new Date().toISOString(),
  };
  return q<Profile>(db().from("profiles").update(patch).eq("id", p.id).select().single());
}

export interface Ctx { user: Profile; settings: Settings; perms: PermissionMap }

/**
 * A patente vem sempre do banco (nunca do cookie) e é ressincronizada se tiver
 * mais de 5 min. Ações sensíveis usam `fresh` e falham se o Roblox não responder.
 */
export async function requireUser(permission: Permission = "app.access", fresh = false): Promise<Ctx> {
  const session = readJwt((await cookies()).get(SESSION_COOKIE)?.value);
  const id = session?.sub;
  if (!id) throw new HttpError(401, "Faça login novamente.");
  let user = await q<Profile | null>(db().from("profiles").select("*").eq("id", id).maybeSingle());
  if (!user) throw new HttpError(401, "Conta não encontrada.");
  if (user.blocked) throw new HttpError(403, "Sua conta está bloqueada. Fale com o Comando no Discord.");
  if (user.sessions_after && session!.iat < Date.parse(user.sessions_after)) throw new HttpError(401, "Sessão encerrada. Entre novamente.");
  const settings = await getSettings();
  if (fresh || Date.now() - Date.parse(user.synced_at) > 300_000) {
    try { user = await syncProfile(user, settings); }
    catch (e) { if (fresh) throw e; }
  }
  // presença: no máximo uma escrita por minuto por militar
  await db().from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", user.id).lt("last_seen_at", new Date(Date.now() - 60_000).toISOString());
  const perms = grantSpecial(resolvePermissions(settings.permissions), user.special);
  if (!can(user.rank_number, permission, perms)) throw new HttpError(403, "Sua patente não tem acesso a esta função.");
  return { user, settings, perms };
}
