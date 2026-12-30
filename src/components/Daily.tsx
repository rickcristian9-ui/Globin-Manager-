const PHRASES = ["Braço forte, mão amiga.", "Disciplina é liberdade.", "Treino duro, combate fácil.", "Ninguém fica para trás.", "Selva!", "Honra, lealdade e respeito.", "A missão vem primeiro, a tropa sempre."];
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; };
export const phraseOfDay = () => PHRASES[Math.floor(Date.now() / 86_400_000) % PHRASES.length]!;
