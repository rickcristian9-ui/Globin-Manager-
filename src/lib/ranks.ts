import "server-only";
import { db, q } from "./db";
import { getGroupRole, listRoles, type GroupRole } from "./roblox";
import type { Settings } from "./settings";

/** Sem ID de grupo, o próprio site é a fonte das patentes. */
export const isInternal = (s: Settings) => !s.group_id;

export async function getRoles(s: Settings): Promise<GroupRole[]> {
  if (!isInternal(s)) return listRoles(s.group_id);
  return [...s.hierarchy].sort((a, b) => a.rank - b.rank).map((r) => ({ id: String(r.rank), name: r.name, rank: r.rank }));
}

export async function getMemberRole(s: Settings, robloxId: number): Promise<{ name: string; rank: number } | null> {
  if (!isInternal(s)) return robloxId > 0 ? getGroupRole(robloxId, s.group_id) : null;
  const p = await q<{ rank_number: number; role_name: string; role_tag: string } | null>(db().from("profiles").select("rank_number,role_name,role_tag").eq("roblox_id", robloxId).maybeSingle());
  return p && p.rank_number > 0 ? { name: `[${p.role_tag}] ${p.role_name}`, rank: p.rank_number } : null;
}

/** ilike sem curingas: "_" faz parte de nicks. */
export const findProfileByName = (username: string) =>
  q<{ id: string; roblox_id: number; username: string } | null>(db().from("profiles").select("id,roblox_id,username").ilike("username", username.replace(/_/g, "\\_")).limit(1).maybeSingle());
