/** Regras do treinamento. Só acima de Aspirante a Oficial (rank 10) instrui, e sempre para baixo. */
export const INSTRUCTOR_MIN_RANK = 11;

export function denyTraining(t: { instructorId: string; instructorRank: number; traineeId: string; current: number; next: number; ranks: number[]; maxSteps: number }): string | null {
  if (t.instructorRank < INSTRUCTOR_MIN_RANK) return "Só quem está acima de Aspirante a Oficial pode dar treinamento.";
  if (t.instructorId === t.traineeId) return "Você não pode treinar a si mesmo.";
  if (t.current >= t.instructorRank) return "Só é possível treinar patentes abaixo da sua.";
  if (t.next >= t.instructorRank) return "A nova patente precisa ser abaixo da sua.";
  if (t.next <= t.current) return "A nova patente precisa ser superior à atual.";
  const steps = t.ranks.filter((r) => r > t.current && r <= t.next).length;
  if (!t.ranks.includes(t.next) || steps > t.maxSteps) return `Um treinamento sobe no máximo ${t.maxSteps} patente(s).`;
  return null;
}
