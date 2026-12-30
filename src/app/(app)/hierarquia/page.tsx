"use client";
import { useState } from "react";
import { Insignia, TIERS } from "@/components/Insignia";
import { useMe } from "@/components/Shell";
import { Card, Empty, State, useApi } from "@/components/ui";
import { cleanRoleName, roleTag } from "@/lib/permissions";

export default function Hierarquia() {
  const { data, error } = useApi("data/hierarchy");
  const { user } = useMe();
  const [find, setFind] = useState("");
  return <State data={data} error={error}>{() => {
    const roles = data.roles.filter((r: any) => r.name.toLowerCase().includes(find.toLowerCase())).map((r: any) => ({ ...r, tag: roleTag(r.name) }));
    const known = TIERS.flatMap(([, t]) => t);
    const groups: [string, any[]][] = [...TIERS.map(([title, tags]) => [title, roles.filter((r: any) => tags.includes(r.tag))] as [string, any[]]), ["Outros cargos", roles.filter((r: any) => !known.includes(r.tag))]];
    return (<>
      <input className="field" placeholder="Buscar patente…" value={find} onChange={(e) => setFind(e.target.value)} />
      {!roles.length && <Empty>Nenhuma patente encontrada.</Empty>}
      {groups.filter(([, list]) => list.length).map(([title, list]) => (
        <section key={title} className="space-y-2">
          <h2 className="section">{title}</h2>
          {list.map((r) => <Card key={r.id} className={`flex items-center gap-3 !p-3 ${r.rank === user.rank_number ? "!border-violet-400 ring-2 ring-violet-500" : ""}`}>
            <Insignia tag={r.tag} />
            <div className="min-w-0 flex-1"><b className="block truncate">{cleanRoleName(r.name)}</b><span className="text-xs text-muted">[{r.tag}]</span></div>
            {r.rank === user.rank_number && <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">VOCÊ</span>}
          </Card>)}
        </section>
      ))}
      {data.divisions.length > 0 && <Card><h2 className="font-bold">Divisões</h2>{data.divisions.map((d: any) => <p key={d.name}>{d.name}</p>)}</Card>}
    </>);
  }}</State>;
}
