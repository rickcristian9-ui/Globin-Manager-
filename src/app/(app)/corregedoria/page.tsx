"use client";
import { api, Button, Card, Empty, Form, State, useAction, useApi, when } from "@/components/ui";
import { SANCTIONS } from "@/lib/sanctions";

export default function Corregedoria() {
  const { data, error, reload } = useApi("sanctions");
  const a = useAction();
  return <State data={data} error={error}>{() => (<>
    <Card><h2 className="mb-2 font-bold">Aplicar punição disciplinar</h2>
      <Form submit="Registrar" success="Punição registrada" fields={[
        { name: "userId", label: "Militar", type: "select", options: data.members.map((m: any) => [m.id, `${m.username} — ${m.role_name}`]) },
        { name: "type", label: "Tipo", type: "select", options: SANCTIONS.map((s) => [s, s]) },
        { name: "reason", label: "Motivo", type: "textarea" }]}
        onSubmit={async (v) => { if (!confirm("Confirmar a punição?")) throw new Error("Cancelado."); await api("sanctions", v); await reload(); }} /></Card>
    {a.feedback}
    {!data.list.length && <Empty>Nenhuma punição registrada.</Empty>}
    {data.list.map((s: any) => <Card key={s.id} className={s.revoked ? "opacity-50" : ""}><b>{s.type}</b> — {s.user.username}<p className="text-sm">{s.reason}</p><p className="text-xs text-muted">por {s.issuer?.username ?? "—"} · {when(s.created_at)}{s.revoked ? " · revogada" : ""}</p>
      {!s.revoked && <Button ghost className="mt-2" disabled={a.busy} onClick={() => confirm("Revogar esta punição?") && a.run(async () => { await api("sanctions", { id: s.id }, "PATCH"); await reload(); })}>Revogar</Button>}</Card>)}
  </>)}</State>;
}
