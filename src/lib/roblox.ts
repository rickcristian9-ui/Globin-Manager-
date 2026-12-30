/** Somente servidor: APIs públicas do Roblox + Open Cloud, com cache em memória. */
const CLOUD = "https://apis.roblox.com/cloud/v2";

export class RobloxError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  if (cache.size > 2000) cache.clear();
  cache.set(key, { at: Date.now(), value });
  return value;
}

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (res.status === 429) throw new RobloxError("Roblox limitou as requisições. Tente em 1 minuto.", 429);
  if (!res.ok) {
    console.warn(`Roblox ${res.status} ${url}: ${(await res.text()).slice(0, 300)}`);
    throw new RobloxError(`O Roblox recusou a operação (${res.status}).`);
  }
  return (await res.json()) as T;
}

export interface RobloxUser { id: number; name: string; displayName: string }
export interface GroupRole { id: string; name: string; rank: number }

export async function findUsers(usernames: string[]): Promise<Map<string, RobloxUser>> {
  const out = new Map<string, RobloxUser>();
  for (let i = 0; i < usernames.length; i += 100) {
    const r = await call<{ data: (RobloxUser & { requestedUsername: string })[] }>("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ usernames: usernames.slice(i, i + 100), excludeBannedUsers: true }),
    });
    for (const u of r.data) out.set(u.requestedUsername.toLowerCase(), { id: u.id, name: u.name, displayName: u.displayName });
  }
  return out;
}

export const getUser = (id: number) =>
  call<RobloxUser & { description: string }>(`https://users.roblox.com/v1/users/${id}`);

export const getAvatar = (id: number) =>
  cached(`av:${id}`, 600_000, async () => {
    const r = await call<{ data: { imageUrl: string | null }[] }>(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=150x150&format=Png&isCircular=false`,
    );
    return r.data[0]?.imageUrl ?? "";
  });

/** Maior cargo do usuário no grupo, ou null se não for membro. */
export async function getGroupRole(userId: number, groupId: number): Promise<{ name: string; rank: number } | null> {
  const r = await call<{ data: { group: { id: number }; role: { name: string; rank: number } }[] }>(
    `https://groups.roblox.com/v2/users/${userId}/groups/roles`,
  );
  const mine = r.data.filter((d) => d.group.id === groupId).sort((a, b) => b.role.rank - a.role.rank);
  return mine[0]?.role ?? null;
}

function key(): string {
  const k = process.env.ROBLOX_OPEN_CLOUD_KEY || process.env.ROBLOX_OPEN_CLOUD_API_KEY;
  if (!k) throw new RobloxError("ROBLOX_OPEN_CLOUD_KEY não configurada.", 503);
  return k;
}

export const listRoles = (groupId: number): Promise<GroupRole[]> =>
  cached(`roles:${groupId}`, 300_000, async () => {
    const r = await call<{ roles: GroupRole[] }>(`https://groups.roblox.com/v1/groups/${groupId}/roles`).then((x) => x.roles);
    return r.filter((x) => x.rank > 0).map((x) => ({ id: String(x.id), name: x.name, rank: x.rank })).sort((a, b) => a.rank - b.rank);
  });

interface Membership { path: string; role?: string; roles?: string[] }

/**
 * Define a patente no grupo. Com vários cargos por membro, atribui o novo e
 * remove apenas os outros cargos de patente (divisões/VIP em `keep` ficam).
 */
export async function setGroupRank(groupId: number, userId: number, roleId: string, keep: string[] = []): Promise<void> {
  const headers = { "x-api-key": key(), "content-type": "application/json" };
  const filter = encodeURIComponent(`user == 'users/${userId}'`);
  const list = await call<{ groupMemberships?: Membership[] }>(`${CLOUD}/groups/${groupId}/memberships?filter=${filter}`, { headers });
  const member = list.groupMemberships?.[0];
  if (!member) throw new RobloxError("O usuário não está no grupo.", 409);
  const membershipId = member.path.split("/").pop()!;
  const current = (member.roles ?? (member.role ? [member.role] : [])).map((p) => p.split("/").pop()!);
  const patentIds = new Set((await listRoles(groupId)).filter((r) => r.rank > 1 && r.rank < 255 && !keep.includes(r.id)).map((r) => r.id));
  const change = (verb: "assignRole" | "unassignRole", id: string) =>
    call(`${CLOUD}/groups/${groupId}/memberships/${membershipId}:${verb}`, {
      method: "POST", headers, body: JSON.stringify({ role: `groups/${groupId}/roles/${id}` }),
    });
  // o cargo base "Membro" (rank 1) não pode ser atribuído manualmente
  if (!current.includes(roleId) && patentIds.has(roleId)) await change("assignRole", roleId);
  for (const id of current) if (id !== roleId && patentIds.has(id)) await change("unassignRole", id);
}

/** Atribui um cargo adicional (divisão/VIP) sem remover patentes. */
export async function addRole(groupId: number, userId: number, roleId: string): Promise<void> {
  const headers = { "x-api-key": key(), "content-type": "application/json" };
  const filter = encodeURIComponent(`user == 'users/${userId}'`);
  const list = await call<{ groupMemberships?: Membership[] }>(`${CLOUD}/groups/${groupId}/memberships?filter=${filter}`, { headers });
  const id = list.groupMemberships?.[0]?.path.split("/").pop();
  if (!id) throw new RobloxError("O usuário não está no grupo da divisão.", 409);
  await call(`${CLOUD}/groups/${groupId}/memberships/${id}:assignRole`, {
    method: "POST", headers, body: JSON.stringify({ role: `groups/${groupId}/roles/${roleId}` }),
  });
}
