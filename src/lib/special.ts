import type { Permission, PermissionMap } from "./permissions";

/** Cargos especiais: só o painel do Criador atribui. */
export const SPECIAL_ROLES = [
  { id: "WL", name: "WL", about: "Dá qualquer patente e os cargos CGEX e CDE." },
  { id: "CGEX", name: "CGEX", about: "Corregedoria do Exército Brasileiro: disciplina, punições, registros e fiscalização." },
  { id: "CDE", name: "CDE", about: "Ensino: agenda, relatórios, aulas CDP e documentos." },
] as const;
export type SpecialId = (typeof SPECIAL_ROLES)[number]["id"];

const GRANTS: Record<string, Permission[]> = {
  CGEX: ["chat.moderate", "logs.view", "stats.view"],
  CDE: ["cdp.view", "events.manage", "reports.create", "docs.edit"],
};
export function grantSpecial(map: PermissionMap, special: string[] = []): PermissionMap {
  const out = { ...map };
  for (const s of special) for (const p of GRANTS[s] ?? []) out[p] = 0;
  return out;
}
