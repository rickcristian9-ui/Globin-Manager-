"use client";
import { useMe } from "./Shell";
import { can } from "@/lib/permissions";
import { api, Button, Card, Form, State, useAction, useApi, when } from "./ui";

export function Forms({ only }: { only?: string }) {
  const { data, error, reload } = useApi("forms");
  const a = useAction();
  const { user, perms } = useMe();
  const edit = !only && can(user.rank_number, "docs.edit", perms);
  return <State data={data} error={error}>{() => (<>
    {edit && <Card><details><summary className="font-bold">+ Novo formulário</summary>
      <Form submit="Criar" success="Formulário criado" fields={[{ name: "title", label: "Título" }, { name: "questions", label: "Perguntas (uma por linha, máx. 10)", type: "textarea" }]} onSubmit={async (v) => { await api("forms", v, "PUT"); await reload(); }} />
    </details></Card>}
    {data.forms.filter((f: any) => !only || f.slug === only).map((f: any) => (
      <Card key={f.id}><details open={!!only}><summary className="font-bold">{f.title}</summary><Form submit="Enviar" success="Enviado!" fields={f.fields} onSubmit={async (answers) => { await api("forms", { formId: f.id, answers }); await reload(); }} />
        {edit && !["transferencia", "bugs"].includes(f.slug) && <button className="mt-2 text-xs text-red-500" onClick={() => confirm(`Desativar "${f.title}"?`) && a.run(async () => { await api("forms", { id: f.id, active: false }, "PUT"); await reload(); })}>Desativar formulário</button>}</details></Card>
    ))}
    {data.submissions.filter((s: any) => !only || data.forms.find((f: any) => f.id === s.form_id)?.slug === only).map((s: any) => (
      <Card key={s.id}><b>{s.form.title}</b> · <span className="text-gold">{s.status}</span><p className="text-xs text-muted">{s.user.username} · {when(s.created_at)}</p>
        {Object.entries(s.answers).map(([k, v]) => <p key={k} className="break-words text-sm"><b>{k}:</b> {String(v)}</p>)}
        {data.reviewer && s.status === "Aberto" && <div className="mt-2 flex gap-2">{["Resolvido", "Recusado"].map((status) => <Button ghost key={status} onClick={() => a.run(async () => { await api("forms", { id: s.id, status }, "PATCH"); await reload(); })}>{status}</Button>)}</div>}
      </Card>
    ))}
    {a.feedback}
  </>)}</State>;
}
