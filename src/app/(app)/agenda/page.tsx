"use client";
import { api, Button, Card, Empty, Form, State, useAction, useApi, when } from "@/components/ui";
import { useMe } from "@/components/Shell";
import { can } from "@/lib/permissions";

export default function Agenda() {
  const { user, perms } = useMe();
  const { data, error, reload } = useApi("events", 180_000);
  const a = useAction();
  const manage = can(user.rank_number, "events.manage", perms);
  return (
    <State data={data} error={error}>{() => (<>
      {manage && <Card><details><summary className="font-bold">+ Novo evento</summary>
        <Form submit="Criar" fields={[{ name: "title", label: "Título" }, { name: "type", label: "Tipo", type: "select", options: [["treino", "Treino"], ["recrutamento", "Recrutamento"], ["evento", "Evento"], ["cdp", "Aula CDP"]] }, { name: "starts_at", label: "Início", type: "datetime-local" }, { name: "duration_min", label: "Duração (min)", type: "number", initial: "60" }, { name: "max_slots", label: "Vagas (opcional)", type: "number", required: false }, { name: "description", label: "Descrição", type: "textarea", required: false }]}
          onSubmit={async (v) => { await api("events", { ...v, starts_at: new Date(v.starts_at!).toISOString(), duration_min: Number(v.duration_min), max_slots: v.max_slots ? Number(v.max_slots) : null }); await reload(); }} />
      </details></Card>}
      {!data.events.length && <Empty>Sem eventos.</Empty>}
      {data.events.map((e: any) => {
        const going = e.event_confirmations.some((c: any) => c.user_id === data.me);
        const over = Date.parse(e.starts_at) + e.duration_min * 60_000 < Date.now();
        const boss = manage && (e.host_id === user.id || can(user.rank_number, "chat.moderate", perms));
        return (
          <Card key={e.id} className={over ? "opacity-70" : ""}>
            <p className="text-xs uppercase text-sky-400">{e.type} · {when(e.starts_at)} · {e.duration_min} min</p>
            <h3 className="font-black">{e.title}</h3><p className="text-sm text-muted">{e.description}</p>
            <p className="text-xs">Instrutor: {e.host?.username} · {e.event_confirmations.length}{e.max_slots ? `/${e.max_slots}` : ""} confirmados</p>
            {!over && <Button className="mt-2 mr-2" disabled={a.busy} onClick={() => a.run(async () => { await api(`events/${e.id}/confirm`, { going: !going }); await reload(); }, "")}>{going ? "Cancelar presença" : "Vou participar"}</Button>}
            {boss && <Button ghost onClick={() => confirm("Excluir evento?") && a.run(async () => { await api(`events/${e.id}`, {}, "DELETE"); await reload(); })}>Excluir</Button>}
            {boss && Date.parse(e.starts_at) < Date.now() && (
              <details className="mt-2"><summary className="text-sm">Relatório de presença</summary>
                <Form submit="Enviar relatório" fields={[{ name: "report", label: "Resumo", type: "textarea" }, ...e.event_confirmations.map((c: any) => ({ name: c.user_id, label: `${c.user.username} compareceu?`, type: "select" as const, options: [["sim", "Sim"], ["nao", "Não"]] as [string, string][], initial: c.attended ? "sim" : "nao" }))]}
                  onSubmit={async ({ report, ...rest }) => { await api(`events/${e.id}`, { report, attended: Object.keys(rest).filter((k) => rest[k] === "sim") }, "PATCH"); await reload(); }} />
              </details>
            )}
          </Card>
        );
      })}
      {a.feedback}
    </>)}</State>
  );
}
