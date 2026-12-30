"use client";
import { Button, Card, Empty, State, useAction, useApi, when } from "@/components/ui";

export default function Indique() {
  const { data, error } = useApi("data/referrals");
  const a = useAction();
  return (
    <State data={data} error={error}>{() => (<>
      <Card><p className="text-sm">Cada {data.goal} indicados verificados valem 1 UP (máx. {data.limit}).</p>
        <progress className="my-2 w-full" value={data.list.length % data.goal} max={data.goal} />
        <Button onClick={() => a.run(() => navigator.clipboard.writeText(`${location.origin}/login?ref=${data.code}`), "Link copiado!")}>Copiar meu link</Button>{a.feedback}</Card>
      {data.list.length ? data.list.map((r: any) => <Card key={r.username}><b>{r.username}</b><p className="text-xs text-muted">{r.role_name} · {when(r.created_at)}</p></Card>) : <Empty>Ninguém indicado ainda.</Empty>}
    </>)}</State>
  );
}
