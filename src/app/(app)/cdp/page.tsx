"use client";
import { api, Card, Empty, Form, State, useApi } from "@/components/ui";
import { useMe } from "@/components/Shell";
import { can } from "@/lib/permissions";

export default function Cdp() {
  const { user, perms } = useMe();
  const { data, error, reload } = useApi("cdp");
  return (
    <State data={data} error={error}>{() => (<>
      {can(user.rank_number, "docs.edit", perms) && <Card><details><summary className="font-bold">+ Nova aula</summary><Form submit="Criar" fields={[{ name: "title", label: "Título" }, { name: "requirements", label: "Requisitos", type: "textarea" }]} onSubmit={async (v) => { await api("cdp", v); await reload(); }} /></details></Card>}
      {!data.lessons.length && <Empty>Nenhuma aula cadastrada.</Empty>}
      {data.lessons.map((l: any) => (
        <Card key={l.id}><h3 className="font-black">{l.title}</h3><p className="whitespace-pre-line text-sm text-muted">{l.requirements}</p>
          <p className="my-2 text-xs">Aprovados: {l.cdp_approvals.map((x: any) => x.user.username).join(", ") || "nenhum"}</p>
          {can(user.rank_number, "events.manage", perms) && <Form submit="Registrar aprovado" fields={[{ name: "username", label: "Nick" }]} onSubmit={async (v) => { await api("cdp", { lessonId: l.id, ...v }); await reload(); }} />}
        </Card>
      ))}
    </>)}</State>
  );
}
