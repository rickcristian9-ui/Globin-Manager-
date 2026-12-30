"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/Theme";
import { Button, Card, Empty, Form, useAction, when } from "@/components/ui";

export default function UpAdmin() {
  useTheme();
  const key = useRef("");
  const [data, setData] = useState<any>();
  const [error, setError] = useState("");
  const [made, setMade] = useState("");
  const a = useAction();
  const call = useCallback(async (path: string, body?: unknown) => {
    const res = await fetch(`/api/${path}`, { method: body ? "POST" : "GET", headers: { ...(body ? { "content-type": "application/json" } : {}), ...(key.current ? { "x-admin-key": key.current } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "Falha na requisição.");
    return json;
  }, []);
  const load = useCallback(() => call("listar-logs-codigos").then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message)), [call]);
  useEffect(() => { load(); }, [load]);
  return (
    <main className="mx-auto max-w-md space-y-4 p-4 py-6">
      <h1 className="hero text-center text-2xl font-black">Painel de Códigos de UP</h1>
      {!data && <>
        {error && <p className="card text-sm text-red-500">{error}</p>}
        <Card><p className="mb-2 text-sm text-muted">Entre com a chave admin, ou <Link href="/criador" className="underline">com a senha do Criador</Link>, ou <Link href="/up" className="underline">verifique sua conta</Link> (Aspirante+).</p>
          <Form submit="Entrar com a chave" success="" fields={[{ name: "key", label: "Chave admin" }]} onSubmit={async (v) => { key.current = v.key!; await load(); }} /></Card>
      </>}
      {data && <>
        <p className="text-center text-sm">{data.me.name}{data.me.free ? " · patente livre" : ""}</p>
        <Card><h2 className="mb-2 font-bold">Gerar código</h2>
          <Form submit="Gerar" success="" fields={[
            { name: "sigla", label: "Patente", type: "select", options: data.ranks.map((r: any) => [r.sigla, `[${r.sigla}] ${r.patente}`]) },
            { name: "username", label: data.me.free ? "Para quem (vazio = qualquer um)" : "Para quem", required: !data.me.free },
            { name: "maxUses", label: "Quantos usos", type: "number", initial: "1" },
            { name: "hours", label: "Validade em horas", type: "number", initial: "24" },
          ]} onSubmit={async (v) => { const r = await call("gerar-codigo-up", { ...v, maxUses: Number(v.maxUses), hours: Number(v.hours) }); setMade(r.code); await load(); }} />
          {made && <button type="button" className="mt-3 w-full select-all rounded-xl border border-dashed border-violet-500 p-3 font-mono text-lg text-gold" onClick={() => a.run(() => navigator.clipboard.writeText(made), "Copiado")}>{made} 📋</button>}
          {a.feedback}
        </Card>
        {data.wl && <Card><h2 className="mb-2 font-bold">WL da CGEX</h2>
          {data.wl.map((w: any) => <p key={w.roblox_id} className="flex items-center justify-between py-1 text-sm">{w.username}<Button danger onClick={() => a.run(async () => { await call("gerenciar-wl-cgex", { action: "remove", username: w.username }); await load(); }, "Removido")}>Remover</Button></p>)}
          <Form submit="Adicionar à WL" success="Adicionado" fields={[{ name: "username", label: "Username do Roblox" }]} onSubmit={async (v) => { await call("gerenciar-wl-cgex", { action: "add", username: v.username }); await load(); }} />
        </Card>}
        <Card><h2 className="mb-2 font-bold">Códigos</h2>
          {!data.codes.length && <Empty>Nenhum código.</Empty>}
          {data.codes.map((c: any) => {
            const dead = c.revoked || c.uses >= c.max_uses || Date.parse(c.expires_at) < Date.now();
            return <div key={c.code} className="flex items-center justify-between gap-2 border-b border-violet-500/20 py-2 text-xs">
              <p className={dead ? "text-muted line-through" : ""}><b className="font-mono">{c.code}</b> [{c.sigla}]<br />{c.uses}/{c.max_uses} · até {when(c.expires_at)} · {c.created_by}</p>
              {!dead && <Button danger onClick={() => a.run(async () => { await call("revogar-codigo", { code: c.code }); await load(); }, "Revogado")}>Revogar</Button>}
            </div>;
          })}
        </Card>
        <Card><h2 className="mb-2 font-bold">Histórico (CDP)</h2>
          {!data.logs.length && <Empty>Nenhum UP ainda.</Empty>}
          {data.logs.map((l: any) => <p key={l.id} className="py-1 text-xs">{l.status === "ok" ? "✅" : l.status === "falhou" ? "❌" : "⏳"} {when(l.created_at)} · <b>{l.username}</b>: {l.old_rank} → {l.new_rank} {l.detail}</p>)}
        </Card>
      </>}
      <Link href="/up" className="block text-center text-sm underline">Voltar</Link>
    </main>
  );
}
