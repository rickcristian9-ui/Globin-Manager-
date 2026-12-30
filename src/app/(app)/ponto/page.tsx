"use client";
import { useEffect, useState } from "react";
import { api, Button, Card, Empty, State, useAction, useApi, when } from "@/components/ui";

function Clock({ since }: { since: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return <p className="font-mono text-4xl font-black text-gold">{new Date(Math.max(0, now - Date.parse(since))).toISOString().slice(11, 19)}</p>;
}

export default function Ponto() {
  const { data, error, reload } = useApi("shift");
  const a = useAction();
  return <State data={data} error={error}>{() => (<>
    <Card className="text-center">
      <p className="text-sm text-muted">{data.open ? `Em serviço desde ${when(data.open)}` : "Fora de serviço"}</p>
      {data.open && <Clock since={data.open} />}
      <Button className="mt-3 w-full py-4 text-lg" danger={!!data.open} disabled={a.busy} onClick={() => a.run(async () => { await api("shift", { action: data.open ? "stop" : "start" }); await reload(); }, "Ponto registrado")}>{data.open ? "Encerrar serviço" : "Iniciar serviço"}</Button>
      <p className="mt-2 text-xs text-muted">Sua semana: <b>{data.week}h</b>. Cada turno conta no máximo 6 h.</p>
      {a.feedback}
    </Card>
    <h2 className="font-bold">Mais ativos da semana</h2>
    {!data.top.length && <Empty>Nenhum turno encerrado ainda.</Empty>}
    {data.top.map((t: any, i: number) => <Card key={t.username} className="flex justify-between"><span>{["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`} {t.username}</span><b>{t.hours}h</b></Card>)}
  </>)}</State>;
}
