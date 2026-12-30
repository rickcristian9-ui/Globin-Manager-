"use client";
import { Markdown } from "./Markdown";
import { useMe } from "./Shell";
import { api, Card, Empty, Form, State, useApi, type Field } from "./ui";
import { can } from "@/lib/permissions";

export function Docs({ category }: { category: "regra" | "novidade" | "ajuda" }) {
  const { user, perms } = useMe();
  const { data, error, reload } = useApi(`documents?category=${category}`);
  const edit = can(user.rank_number, "docs.edit", perms);
  const fields = (d?: any): Field[] => [{ name: "title", label: "Título", initial: d?.title }, { name: "body", label: "Markdown", type: "textarea", initial: d?.body }];
  const save = (id?: string) => async (v: Record<string, string>) => { await api("documents", { id, category, ...v }, "PUT"); await reload(); };
  return <State data={data} error={error}>{() => (<>
    {edit && <Card><details><summary className="font-bold">+ Novo documento</summary><Form submit="Publicar" fields={fields()} onSubmit={save()} /></details></Card>}
    {!data.docs.length && <Empty>Nada publicado ainda.</Empty>}
    {data.docs.map((d: any) => <Card key={d.id}><h2 className="mb-2 text-lg font-black">{d.title}</h2><Markdown text={d.body} />
      {edit && <details className="mt-3"><summary className="text-xs text-muted">Editar</summary><Form submit="Salvar" success="Salvo" fields={fields(d)} onSubmit={save(d.id)} /></details>}</Card>)}
  </>)}</State>;
}
