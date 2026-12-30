/** Divisões com a estrutura de funções inspirada no Exército Brasileiro. minRank = patente mínima para a função. */
const MIN = [1, 3, 5, 11, 13, 14, 15];
const make = (id: string, name: string, about: string, titles: string[], top?: number) => ({
  id, name, about, roles: titles.map((title, i) => ({ level: i + 1, title, minRank: i === 6 && top ? top : MIN[i]! })),
});
export const DIVISIONS = [
  make("BAC", "Batalhão de Ações de Comandos", "Tropa de operações especiais.", ["Estagiário de Comandos", "Comandos", "Sargento Chefe de Equipe", "Comandante de Destacamento", "Comandante de Companhia", "Subcomandante do Batalhão", "Comandante do Batalhão"]),
  make("BPE", "Batalhão de Polícia do Exército", "Polícia e segurança militar.", ["Estagiário PE", "Policial do Exército", "Sargento de Patrulha", "Comandante de Pelotão", "Comandante de Companhia", "Subcomandante do Batalhão", "Comandante do Batalhão"]),
  make("BIP", "Batalhão de Infantaria Paraquedista", "Infantaria aeroterrestre.", ["Aluno Paraquedista", "Paraquedista", "Mestre de Salto", "Comandante de Pelotão", "Comandante de Companhia", "Subcomandante do Batalhão", "Comandante do Batalhão"]),
  make("CIE", "Centro de Inteligência do Exército", "Inteligência e contrainteligência.", ["Estagiário de Inteligência", "Agente", "Analista", "Chefe de Seção", "Chefe de Divisão", "Subchefe do Centro", "Chefe do CIE"], 20),
  make("CIGS", "Centro de Instrução de Guerra na Selva", "Formação de guerreiros de selva.", ["Aluno do Curso de Selva", "Guerreiro de Selva", "Monitor", "Instrutor", "Chefe da Divisão de Ensino", "Subcomandante do Centro", "Comandante do Centro"], 16),
];
export const DIVISION_IDS = ["BAC", "BPE", "BIP", "CIE", "CIGS"] as const;

/** Chefia (nível 5+) gerencia funções abaixo da própria. */
export const canManage = (myLevel: number, targetLevel: number, newLevel: number) => myLevel >= 5 && targetLevel < myLevel && newLevel < myLevel;
