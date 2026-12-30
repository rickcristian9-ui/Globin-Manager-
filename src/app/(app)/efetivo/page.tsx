"use client";
import { useState } from "react";
import { IdCard } from "@/components/IdCard";
import { Avatar, Card, Empty, State, useApi } from "@/components/ui";

export default function Efetivo() {
  const { data, error } = useApi("members");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState("");
  return <State data={data} error={error}>{() => {
    const list = data.members.filter((m: any) => `${m.username} ${m.role_name}`.toLowerCase().includes(search.toLowerCase()));
    return (<>
      <input className="field" placeholder="Buscar por nick ou patente" value={search} onChange={(e: any) => setSearch(e.target.value)} />
      <p className="text-xs text-muted">{list.length} militar(es)</p>
      {!list.length && <Empty>Ninguém encontrado.</Empty>}
      {list.slice(0, 100).map((m: any) => (
        <div key={m.id}>
          <button type="button" className="w-full text-left" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? "" : m.id)}>
            <Card className="flex items-center gap-3"><Avatar src={m.avatar_url} /><span><b>{m.username}</b><span className="block text-xs text-muted">[{m.role_tag}] {m.role_name}</span></span></Card>
          </button>
          {open === m.id && <IdCard m={m} />}
        </div>
      ))}
    </>);
  }}</State>;
}
