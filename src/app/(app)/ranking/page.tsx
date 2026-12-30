"use client";
import { useState } from "react";
import { Avatar, Button, Card, Empty, State, useApi } from "@/components/ui";

const tabs = [["pontos", "Pontos"], ["treinos", "Treinos"], ["indicacoes", "Indicações"], ["presencas", "Presença"]] as const;
export default function Ranking() {
  const { data, error } = useApi("data/ranking");
  const [by, setBy] = useState<string>("pontos");
  return <State data={data} error={error}>{() => (<>
    <div className="flex gap-1">{tabs.map(([k, l]) => <Button key={k} ghost={by !== k} onClick={() => setBy(k)}>{l}</Button>)}</div>
    {!data.list.length && <Empty>Sem dados.</Empty>}
    {data.list.length >= 3 && <section className="hero grid grid-cols-3 items-end gap-2 text-center">
      {[1, 0, 2].map((i) => { const m = [...data.list].sort((a: any, b: any) => b[by] - a[by])[i]; return (
        <div key={m.id} className={`flex flex-col items-center gap-1 ${i === 0 ? "pb-4" : ""}`}>
          <span className="text-2xl">{["🥇", "🥈", "🥉"][i]}</span><Avatar src={m.avatar_url} size={i === 0 ? 64 : 48} />
          <b className="w-full truncate text-xs">{m.username}</b><span className="text-sm font-black text-violet-300">{m[by]}</span>
        </div>); })}
    </section>}
    {[...data.list].sort((a: any, b: any) => b[by] - a[by]).map((m: any, i: number) => (
      <Card key={m.id} className="flex items-center gap-3"><b className="w-6 text-gold">{["🥇", "🥈", "🥉"][i] ?? i + 1}</b><Avatar src={m.avatar_url} /><div className="flex-1"><b>{m.username}</b><p className="text-xs text-muted">[{m.role_tag}] {m.role_name}</p></div><b>{m[by]}</b></Card>
    ))}
  </>)}</State>;
}
