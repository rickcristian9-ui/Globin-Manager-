/** Insígnias próprias do painel, desenhadas pela sigla da patente. */
type Spec = { chevrons?: number; stars?: number; bar?: boolean; wreath?: boolean; crown?: boolean; shield?: string };
const SPEC: Record<string, Spec> = {
  C: {}, REC: { chevrons: 0, bar: true }, SD: { chevrons: 1 }, CB: { chevrons: 2 }, "3 SGT": { chevrons: 3 }, "2 SGT": { chevrons: 3, bar: true }, "1 SGT": { chevrons: 3, stars: 1 }, ST: { chevrons: 3, stars: 2 },
  CD: { shield: "CD" }, AAO: { shield: "AO" }, "2 TEN": { stars: 1 }, "1 TEN": { stars: 2 }, CP: { stars: 3 },
  MJ: { stars: 1, bar: true }, TC: { stars: 2, bar: true }, CL: { stars: 3, bar: true },
  GDB: { stars: 2, wreath: true }, GDD: { stars: 3, wreath: true }, GDE: { stars: 4, wreath: true },
  SCMDT: { stars: 3, wreath: true, bar: true }, CMDT: { stars: 4, wreath: true, bar: true }, SM: { stars: 3, crown: true }, M: { stars: 4, crown: true }, MG: { stars: 5, crown: true },
  SGG: { stars: 3, crown: true, wreath: true }, GG: { stars: 4, crown: true, wreath: true }, CG: { stars: 5, crown: true, wreath: true },
  VP: { stars: 4, crown: true, wreath: true }, PRES: { stars: 5, crown: true, wreath: true }, REB: { stars: 5, crown: true, wreath: true },
  CRE: { stars: 3, crown: true }, SCR: { stars: 5, crown: true, wreath: true }, CR: { stars: 5, crown: true, wreath: true },
};
const star = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.42 : r; return `${(x + d * Math.cos(a)).toFixed(1)},${(y + d * Math.sin(a)).toFixed(1)}`; }).join(" ");
const PLACES: Record<number, [number, number, number][]> = {
  1: [[24, 24, 9]], 2: [[17, 24, 6.5], [31, 24, 6.5]], 3: [[24, 17, 6], [16, 29, 6], [32, 29, 6]],
  4: [[24, 15, 5.5], [15, 24, 5.5], [33, 24, 5.5], [24, 33, 5.5]], 5: [[24, 14, 5], [14, 22, 5], [34, 22, 5], [18, 33, 5], [30, 33, 5]],
};

export function Insignia({ tag, size = 44 }: { tag: string; size?: number }) {
  const s = SPEC[tag] ?? { shield: tag.slice(0, 3) };
  const top = ["SCR", "CR", "REB"].includes(tag), ink = top ? "#fde68a" : "#e9ddff";
  const onlyStars = s.chevrons === undefined && s.stars;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={`Insígnia ${tag}`} className="shrink-0">
      <path d="M24 1.5 44 8v17c0 11-8.500 18-20 21.500C12.500 43 4 36 4 25V8Z" fill="#140d26" stroke={top ? "#fbbf24" : "#8b5cf6"} strokeWidth="2" />
      {s.wreath && <path d="M11 17c-3 9 1 18 11 22M37 17c3 9-1 18-11 22" fill="none" stroke="#8b5cf6" strokeWidth="2.500" strokeDasharray="3 2" />}
      {s.crown && <path d="m17 11-1-6 4.500 3L24 4l3.500 4L32 5l-1 6Z" fill="#fbbf24" />}
      <g fill={ink} transform={s.crown ? "translate(4.800 8) scale(.8)" : undefined}>
        {onlyStars && (PLACES[s.stars!] ?? []).map(([x, y, r], i) => <polygon key={i} points={star(x, s.bar ? y - 4 : y, r)} />)}
      </g>
      {s.chevrons !== undefined && Array.from({ length: s.chevrons }, (_, i) => <path key={i} d={`M13 ${22 + i * 7}l11-6 11 6`} fill="none" stroke={ink} strokeWidth="3.200" />)}
      {s.chevrons !== undefined && s.stars && Array.from({ length: s.stars }, (_, i) => <polygon key={i} fill={ink} points={star(s.stars === 1 ? 24 : 18 + i * 12, 10, 4)} />)}
      {s.bar && <rect x="14" y={s.chevrons === 0 ? 22 : 37} width="20" height="3.500" rx="1.500" fill="#8b5cf6" />}
      {s.shield && <text x="24" y="28" textAnchor="middle" fontSize="12" fontWeight="900" fill={ink}>{s.shield}</text>}
      {tag === "C" && <circle cx="24" cy="23" r="5" fill="none" stroke={ink} strokeWidth="2" />}
    </svg>
  );
}

export const TIERS: [string, string[]][] = [
  ["Supremo Comando", ["CR", "SCR", "REB", "PRES", "VP"]], ["Alto Comando Administrativo", ["CRE", "SEC", "CORR", "ADM-C", "INSP", "MGR", "RH", "ADM-T", "REL", "DEV"]],
  ["Alto Oficialato", ["T-III", "T-II", "T-I"]], ["Comando Supremo Militar", ["CG", "GG", "SGG"]], ["Alto Escalão", ["MG", "M", "SM"]], ["Comando Geral", ["CMDT", "SCMDT"]],
  ["Generalato", ["GDE", "GDD", "GDB"]], ["Oficiais Superiores", ["CL", "TC", "MJ"]], ["Oficiais Subalternos", ["CP", "1 TEN", "2 TEN"]],
  ["Formação de Oficiais", ["AAO", "CD"]], ["Graduados", ["ST", "1 SGT", "2 SGT", "3 SGT"]], ["Praças", ["CB", "SD", "REC"]], ["Civil", ["C"]],
];
