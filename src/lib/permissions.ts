/** RBAC por rank do grupo. Fonte única usada pelo front e pelo back. */
export const DEFAULT_PERMISSIONS = {
  "app.access": 1,
  "cdp.view": 10,
  "events.manage": 11,
  "reports.create": 11,
  "chat.moderate": 20,
  "codes.manage": 20,
  "orders.approve": 20,
  "stats.view": 20,
  "logs.view": 20,
  "docs.edit": 20,
  "settings.manage": 254,
} as const;

export type Permission = keyof typeof DEFAULT_PERMISSIONS;
export type PermissionMap = Record<Permission, number>;

export function resolvePermissions(overrides?: Partial<Record<string, number>>): PermissionMap {
  const out: PermissionMap = { ...DEFAULT_PERMISSIONS };
  for (const key of Object.keys(out) as Permission[]) {
    const v = overrides?.[key];
    if (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 255) out[key] = v;
  }
  out["settings.manage"] = 254; // nunca pode ser rebaixada
  return out;
}

export function can(rank: number, p: Permission, map: PermissionMap = DEFAULT_PERMISSIONS): boolean {
  return rank >= map[p];
}

export function roleTag(name: string): string {
  const m = name.match(/^\s*[[({]([^\])}]{1,8})[\])}]/);
  if (m?.[1]) return m[1].toUpperCase();
  const words = name.split(/[\s-]+/).filter((w) => w.length > 2 || /^\d/.test(w));
  if (words.length > 1) return words.map((w) => w[0]).join("").slice(0, 4).toUpperCase();
  return name.slice(0, 3).toUpperCase();
}

export const cleanRoleName = (name: string): string => name.replace(/^\s*[[({][^\])}]{1,8}[\])}]\s*/, "");
