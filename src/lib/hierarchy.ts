/** Hierarquia oficial. A ordem define o poder; os números são editáveis no painel do Criador. */
export const DEFAULT_HIERARCHY = ([
  // I. Supremo Comando
  [255, "[CR] Criador do Exército"], [254, "[SCR] Sub-Criador"], [252, "[REB] Responsável pelo Exército Brasileiro"], [251, "[PRES] Presidente"], [250, "[VP] Vice-Presidente"],
  // II. Alto Comando Administrativo
  [200, "[CRE] Comandante-Responsável pelo Exército"], [180, "[ADM-C] Administrador-Chefe"], [170, "[MGR] Manager"], [160, "[ADM-T] Administrador em Teste"], [150, "[DEV] Desenvolvedor"],
  // Administração (funções fictícias)
  [190, "[SEC] Secretário-Geral"], [185, "[CORR] Corregedor-Geral"], [175, "[INSP] Inspetor-Geral"], [165, "[RH] Diretor de Pessoal"], [155, "[REL] Relações Públicas"],
  // III. Alto Oficialato
  [102, "[T-III] Staff III"], [101, "[T-II] Staff II"], [100, "[T-I] Staff I"],
  // IV. Comando Supremo Militar
  [52, "[CG] Comandante-Geral"], [51, "[GG] General de Guerra"], [50, "[SGG] Subgeneral de Guerra"],
  // V. Alto Escalão
  [42, "[MG] Marechal de Guerra"], [41, "[M] Marechal"], [40, "[SM] Sub-Marechal"],
  // VI. Comando Geral
  [31, "[CMDT] Comandante"], [30, "[SCMDT] Subcomandante"],
  // VII. Generalato
  [22, "[GDE] General de Exército"], [21, "[GDD] General de Divisão"], [20, "[GDB] General de Brigada"],
  // VIII e IX. Oficiais
  [16, "[CL] Coronel"], [15, "[TC] Tenente-Coronel"], [14, "[MJ] Major"], [13, "[CP] Capitão"], [12, "[1 TEN] Primeiro-Tenente"], [11, "[2 TEN] Segundo-Tenente"],
  // X a XIII. Aspirante, Cadete, Graduados e Praças
  [10, "[AAO] Aspirante a Oficial"], [9, "[CD] Cadete"], [8, "[ST] Subtenente"], [7, "[1 SGT] Primeiro-Sargento"], [6, "[2 SGT] Segundo-Sargento"], [5, "[3 SGT] Terceiro-Sargento"],
  [4, "[CB] Cabo"], [3, "[SD] Soldado"], [2, "[REC] Recruta"], [1, "[C] Civil"],
] as const).map(([rank, name]) => ({ rank: rank as number, name: name as string })).sort((a, b) => b.rank - a.rank);
