"use client";
import Link from "next/link";
import { useEffect } from "react";
import { api, Card, Empty, State, useApi, when } from "@/components/ui";

export default function Notificacoes() {
  const { data, error } = useApi("notifications", 120_000);
  useEffect(() => { if (data?.items.some((n: any) => !n.is_read)) api("notifications", {}).catch(() => {}); }, [data]);
  return <State data={data} error={error}>{() => data.items.length ? data.items.map((n: any) => (
    <Link key={n.id} href={n.link ?? "#"} className="block"><Card className={n.is_read ? "opacity-60" : ""}><b>{n.title}</b><p className="text-sm">{n.body}</p><p className="text-xs text-muted">{when(n.created_at)}</p></Card></Link>
  )) : <Empty>Sem notificações.</Empty>}</State>;
}
