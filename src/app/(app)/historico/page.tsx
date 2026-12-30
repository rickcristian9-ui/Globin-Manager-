"use client";
import { Card, Empty, State, useApi, when } from "@/components/ui";

export default function Historico() {
  const { data, error } = useApi("data/history");
  return <State data={data} error={error}>{() => data.list.length ? data.list.map((l: any) => (
    <Card key={l.id}><b className={l.action_type === "promocao" ? "text-green-500" : "text-red-500"}>{l.action_type === "promocao" ? "▲ Promoção" : "▼ Rebaixamento"}</b>
      <p className="text-sm">{l.metadata.role} (rank {l.old_rank} → {l.new_rank})</p><p className="text-xs text-muted">{l.reason} · {when(l.created_at)}</p></Card>
  )) : <Empty>Sem alterações registradas pelo painel.</Empty>}</State>;
}
