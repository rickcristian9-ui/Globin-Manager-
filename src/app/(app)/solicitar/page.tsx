"use client";
import Link from "next/link";
import { api, Card, Form, State, useApi, when } from "@/components/ui";

export default function Solicitar() {
  const { data, error, reload } = useApi("requests");
  return <State data={data} error={error}>{() => {
    const pending = data.mine.some((r: any) => r.status === "Pendente");
    return (<>
      {data.needsDiscord && <Card><p className="text-sm">Antes, verifique o seu Discord.</p><Link href="/conta" className="text-sm text-sky-400">Ir para Minha Conta</Link></Card>}
      {pending ? <Card><p className="text-sm">⏳ Sua solicitação está em análise. Você recebe uma notificação com a resposta.</p></Card>
        : <Card><h2 className="mb-2 font-bold">Solicitar patente</h2><Form submit="Enviar solicitação" success="Enviada!" fields={[
          { name: "rank", label: "Patente", type: "select", options: data.roles.map((r: any) => [String(r.rank), r.name]) },
          { name: "reason", label: "Por que você deve receber essa patente?", type: "textarea" }]}
          onSubmit={async (v) => { await api("requests", { rank: Number(v.rank), reason: v.reason }); await reload(); }} /></Card>}
      {data.mine.map((r: any) => <Card key={r.id}><b>{r.status}</b><p className="text-sm">{r.reason}</p><p className="text-xs text-muted">{when(r.created_at)}</p></Card>)}
    </>);
  }}</State>;
}
