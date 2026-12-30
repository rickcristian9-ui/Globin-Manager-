/**
 * Hierarquia do grupo Roblox "Exército Brasileiro" usada no UP por código.
 * O cargo real (rank e roleId) é lido do grupo e casado pela SIGLA do nome, ex.: "[CB] Cabo".
 * `rank` é o número de referência. `roleId` só precisa ser preenchido se a sigla do grupo for diferente.
 * `cdpHours` é a carência desde o último UP para RECEBER a patente (ajuste à vontade).
 */
export const EB_GROUP_ID = 1037152303;
export const EB_GROUP_LINK = "https://www.roblox.com/share/g/1037152303";

/** tier: posição do escalão (XIII = 1 ... I = 13). */
const block = (categoria, escalao, tier, cdpHours, list) =>
  list.map(([rank, sigla, patente]) => ({ rank, sigla, patente, categoria, escalao, tierOrder: tier, cdpHours, roleId: "" }));

export const EB_HIERARCHY = [
  ...block("CIVIL", "XIII", 0, 0, [[1, "C", "Civil"]]),
  ...block("PRAÇAS", "XIII", 1, 12, [[2, "REC", "Recruta"], [4, "SD", "Soldado"], [6, "CB", "Cabo"]]),
  ...block("GRADUADOS", "XII", 2, 24, [[9, "3 SGT", "Terceiro-Sargento"], [11, "2 SGT", "Segundo-Sargento"], [13, "1 SGT", "Primeiro-Sargento"], [15, "ST", "Subtenente"]]),
  ...block("PRAÇAS ESPECIAIS", "XI", 3, 48, [[16, "CD", "Cadete"]]),
  ...block("FORMAÇÃO DE OFICIAIS", "X", 4, 48, [[18, "AAO", "Aspirante a Oficial"]]),
  ...block("OFICIAIS SUBALTERNOS", "IX", 5, 72, [[20, "2 TEN", "Segundo-Tenente"], [22, "1 TEN", "Primeiro-Tenente"], [24, "CP", "Capitão"]]),
  ...block("OFICIAIS SUPERIORES", "VIII", 6, 96, [[26, "MJ", "Major"], [28, "TC", "Tenente-Coronel"], [30, "CL", "Coronel"]]),
  ...block("GENERALATO", "VII", 7, 168, [[32, "GDB", "General de Brigada"], [34, "GDD", "General de Divisão"], [36, "GDE", "General de Exército"]]),
  ...block("COMANDO GERAL", "VI", 8, 168, [[37, "SCMDT", "Subcomandante"], [38, "CMDT", "Comandante"]]),
  ...block("ALTO ESCALÃO", "V", 9, 168, [[40, "SM", "Sub-Marechal"], [42, "M", "Marechal"], [44, "MG", "Marechal de Guerra"]]),
  ...block("COMANDO SUPREMO MILITAR", "IV", 10, 168, [[46, "SGG", "Subgeneral de Guerra"], [47, "GG", "General de Guerra"], [48, "CG", "Comandante-Geral"]]),
  ...block("ALTO OFICIALATO", "III", 11, 168, [[50, "T-I", "Staff I"], [52, "T-II", "Staff II"], [54, "T-III", "Staff III"]]),
  ...block("ALTO COMANDO ADMINISTRATIVO", "II", 12, 0, [[56, "DEV", "Desenvolvedor"], [58, "ADM-T", "Administrador em Teste"], [60, "MGR", "Manager"], [62, "ADM-C", "Administrador-Chefe"], [63, "CRE", "Comandante-Responsável pelo Exército"]]),
  ...block("SUPREMO COMANDO", "I", 13, 0, [[64, "VP", "Vice-Presidente"], [66, "PRES", "Presidente"], [68, "REB", "Responsável pelo Exército Brasileiro"]]),
  ...block("CRIADORES DO EB", "I", 13, 0, [[70, "SCR", "Sub-Criador"], [72, "CR", "Criador do Exército"]]),
  ...block("SUPREMO COMANDO", "I", 13, 0, [[254, "ADM", "Administrador(a)"]]),
];

const clean = (s) => String(s).toUpperCase().replace(/[º°ª.]/g, "").replace(/\s+/g, " ").trim();
export const bySigla = (sigla) => EB_HIERARCHY.find((r) => r.sigla === clean(sigla));

/** Casa o cargo do grupo com a tabela: primeiro pela sigla "[XX]", depois pelo número exato. */
export function matchRole(role) {
  if (!role) return undefined;
  const fixed = EB_HIERARCHY.find((r) => r.roleId && r.roleId === String(role.id ?? ""));
  if (fixed) return fixed;
  const tag = /[[(]([^\])]{1,8})[\])]/.exec(role.name ?? "")?.[1];
  if (tag) return bySigla(tag);
  return EB_HIERARCHY.find((r) => r.rank === role.rank);
}

/** Criadores (CR, SCR) e REB têm patente livre. */
export const isFreeSigla = (sigla) => ["CR", "SCR", "REB"].includes(sigla);

/**
 * Pode conceder `target` sem ser patente livre?
 * Praças: AAO ou acima. Demais: 2 escalões acima. Supremo Comando, Criadores e Alto Comando Administrativo: nunca.
 */
export function canTrain(issuer, target) {
  if (!issuer || !target || target.tierOrder === 0 || target.tierOrder >= 12) return false;
  if (target.tierOrder === 1) return issuer.tierOrder >= 4;
  return issuer.tierOrder >= target.tierOrder + 2;
}

/** Horas que ainda faltam da carência (0 = liberado). */
export function cdpRemainingMs(lastPromotionAt, cdpHours, now = Date.now()) {
  return lastPromotionAt ? Math.max(0, Date.parse(lastPromotionAt) + cdpHours * 3_600_000 - now) : 0;
}
