"use client";
import { useState } from "react";
import { Card, Empty, State, useApi } from "@/components/ui";

export default function Logs() {
  const { data, error } = useApi("data/logs");
  const [f, setF] = useState("");
  return <State data={data} error={error}>{() => {
    const list = data.list.filter((l: any) => `${l.actor?.username} ${l.target_username} ${l.action_type} ${l.reason}`.toLowerCase().includes(f.toLowerCase()));
    return (<>
      <input className="field" placeholder="Filtrar por autor, alvo, ação ou motivo" value={f} onChange={(e) => setF(e.target.value)} />
      {!list.length && <Empty>Nada encontrado.</Empty>}
      {list.map((l: any) => <Card key={l.id}><b>{l.action_type}</b> <span className="text-sm">{l.actor?.username ?? "sistema"}{l.target_username && ` → ${l.target_username}`}</span>
        <p className="text-xs">{l.old_rank != null && `rank ${l.old_rank} → ${l.new_rank} · `}{l.reason}</p>
        <p className="text-[10px] text-muted">{new Date(l.created_at).toLocaleString("pt-BR")}{l.metadata.ip && ` · IP ${l.metadata.ip}`}</p></Card>)}
    </>);
  }}</State>;
}
