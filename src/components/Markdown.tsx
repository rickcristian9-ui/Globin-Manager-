import type { ReactNode } from "react";

/** Subconjunto seguro de Markdown: gera elementos React, nunca HTML cru. */
const inline = (s: string): ReactNode[] =>
  s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p));

export function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-2 text-sm">
      {text.split("\n").map((l, i) =>
        l.startsWith("## ") ? <h3 key={i} className="pt-2 text-base font-bold text-gold">{inline(l.slice(3))}</h3>
        : l.startsWith("# ") ? <h2 key={i} className="text-lg font-black">{inline(l.slice(2))}</h2>
        : l.startsWith("- ") ? <p key={i} className="pl-3">• {inline(l.slice(2))}</p>
        : l.trim() ? <p key={i}>{inline(l)}</p> : null)}
    </div>
  );
}
