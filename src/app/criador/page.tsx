"use client";
import { useState } from "react";
import { ConfigPanel } from "@/components/ConfigPanel";
import { Credits } from "@/components/Credits";
import { api, Button, Card, Empty, Form, State, useAction, useApi, when } from "@/components/ui";
import { MEDALS } from "@/lib/medals";
import { SPECIAL_ROLES } from "@/lib/special";

const post = (body: object) => api("creator", body);

function Members({ data, reload }: { data: any; reload: () => unknown }) {
  const [search, setSearch] = useState("");
  const a = useAction();
  const run = (body: object) => a.run(async () => { await post(body); await reload(); });
  return (<>
    <input className="field" placeholder="Buscar pelo nome de usuário" value={search} onChange={(e: any) => setSearch(e.target.value)} />
    {a.feedback}
    {data.members.filter((m: any) => m.username.toLowerCase().includes(search.toLowerCase())).slice(0, 40).map((m: any) => (
      <Card key={m.id}>
        <p><b>{m.username}</b> <span className="text-xs text-muted">{m.role_name}{m.roblox_id < 0 ? " · nick não verificado" : ""}</span></p>
        <select className="field" aria-label={`Patente de ${m.username}`} value="" disabled={a.busy} onChange={(e: any) => { const r = data.roles.find((x: any) => x.rank === Number(e.target.value)); if (r && confirm(`${m.username} → ${r.name}?`)) run({ action: "rank", userId: m.id, rank: r.rank, reason: "Painel do Criador" }); }}>
          <option value="">Dar patente…</option>{data.roles.map((r: any) => <option key={r.rank} value={r.rank}>{r.name}</option>)}
        </select>
        <div className="mt-2 flex gap-2">{SPECIAL_ROLES.map((s) => {
          const on = m.special.includes(s.id);
          return <Button key={s.id} ghost={!on} disabled={a.busy || (s.id === "WL" && !data.creator)} title={s.about} aria-pressed={on} onClick={() => run({ action: "special", userId: m.id, role: s.id, on: !on })}>{on ? "✓ " : ""}{s.name}</Button>;
        })}</div>
        <select className="field" aria-label={`Condecorar ${m.username}`} value="" disabled={a.busy} onChange={(e: any) => { const medal = e.target.value; if (medal && confirm(`Dar "${medal}" a ${m.username}?`)) run({ action: "medal", userId: m.id, medal, reason: "Concedida pelo Comando" }); }}>
          <option value="">Condecorar…</option>{MEDALS.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        {data.creator && <Button ghost className="mt-2" disabled={a.busy} onClick={() => confirm(`${m.blocked ? "Desbloquear" : "Bloquear"} ${m.username}?`) && run({ action: "block", userId: m.id, on: !m.blocked })}>{m.blocked ? "🔓 Desbloquear" : "🚫 Bloquear conta"}</Button>}
      </Card>
    ))}
  </>);
}

function Active({ data }: { data: any }) {
  const email = new Map<string, string>(data.accounts.map((c: any) => [c.user.id, c.email]));
  const online = (m: any) => Date.now() - Date.parse(m.last_seen_at) < 150_000;
  const list = [...data.members].sort((a: any, b: any) => Date.parse(b.last_seen_at) - Date.parse(a.last_seen_at));
  return (<>
    <div className="grid grid-cols-3 gap-2 text-center text-xs">{([["online", list.filter(online).length], ["contas", list.length], ["bloqueadas", list.filter((m: any) => m.blocked).length]] as const).map(([l, n]) => <Card key={l}><b className="block text-2xl">{n}</b>{l}</Card>)}</div>
    {list.map((m: any) => <Card key={m.id}><p><span className={online(m) ? "text-green-500" : "text-muted"}>●</span> <b>{m.username}</b> <span className="text-xs text-muted">{m.role_name}{m.blocked ? " · bloqueada" : ""}</span></p>
      {email.has(m.id) && <p className="break-all text-xs">{email.get(m.id)}</p>}<p className="text-xs text-muted">{online(m) ? "Online agora" : `Visto em ${when(m.last_seen_at)}`} · entrou em {when(m.created_at)}</p></Card>)}
  </>);
}

function Panel({ data, reload, exit }: { data: any; reload: () => unknown; exit: () => void }) {
  const [tab, setTab] = useState("pedidos");
  const a = useAction();
  const decide = (question: string, body: object) => confirm(question) && a.run(async () => { await post(body); await reload(); });
  const tabs = [["pedidos", `Solicitações (${data.requests.length})`], ["treinos", `Treinos (${data.trainings.length + data.orders.length})`], ["membros", "Patentes e cargos"], ["ativos", "Contas ativas"], ...(data.creator ? [["anuncio", "Anunciar"], ["config", "Configurar"], ["contas", "Contas"]] : [])];
  return (<>
    <p className="text-center text-xs text-muted">{data.creator ? "Acesso de Criador" : "Acesso WL"}</p>
    <div className="flex flex-wrap justify-center gap-2">{tabs.map(([k, l]) => <Button key={k} ghost={tab !== k} onClick={() => setTab(k!)}>{l}</Button>)}{data.creator && <Button danger onClick={exit}>Sair</Button>}</div>
    {tab === "pedidos" && (<>{a.feedback}{!data.requests.length && <Empty>Nenhuma solicitação pendente.</Empty>}
      {data.requests.map((r: any) => <Card key={r.id}><p><b>{r.user.username}</b> <span className="text-xs text-muted">{r.user.role_name} → {data.roles.find((x: any) => x.rank === r.rank)?.name}{r.user.roblox_id < 0 ? " · nick não verificado" : ""}</span></p><p className="text-sm">{r.reason}</p><p className="text-xs text-muted">{when(r.created_at)}</p>
        <div className="mt-2 flex gap-2">{([["Aprovar", true], ["Recusar", false]] as const).map(([l, approve]) => <Button key={l} danger={!approve} disabled={a.busy} onClick={() => confirm(`${l} o pedido de ${r.user.username}?`) && a.run(async () => { await post({ action: "request", requestId: r.id, approve }); await reload(); })}>{l}</Button>)}</div></Card>)}
    </>)}
    {tab === "treinos" && (<>{a.feedback}{!data.trainings.length && !data.orders.length && <Empty>Nada aguardando aprovação.</Empty>}
      {data.trainings.map((t: any) => <Card key={t.id}><p><b>{t.trainee.username}</b> <span className="text-xs text-muted">{data.roles.find((x: any) => x.rank === t.old_rank)?.name} → {data.roles.find((x: any) => x.rank === t.new_rank)?.name} · por {t.instructor?.username ?? "—"}</span></p><p className="text-sm">{t.notes}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t.photo && <a href={t.photo} target="_blank" rel="noreferrer"><img src={t.photo} alt="Foto do treinamento" loading="lazy" className="mt-2 max-h-56 rounded-xl" /></a>}
        <div className="mt-2 flex gap-2">{([["Aprovar", true], ["Recusar", false]] as const).map(([l, approve]) => <Button key={l} danger={!approve} disabled={a.busy} onClick={() => decide(`${l} o treinamento de ${t.trainee.username}?`, { action: "training", trainingId: t.id, approve })}>{l}</Button>)}</div></Card>)}
      {data.orders.map((o: any) => <Card key={o.id}><p><b>{o.user.username}</b> <span className="text-xs text-muted">{o.user.role_name}</span></p><p className="text-sm">{o.item_name} (sobe uma patente)</p>
        <div className="mt-2 flex gap-2">{([["Aprovar", true], ["Recusar", false]] as const).map(([l, approve]) => <Button key={l} danger={!approve} disabled={a.busy} onClick={() => decide(`${l} este UP?`, { action: "order", orderId: o.id, approve })}>{l}</Button>)}</div></Card>)}
    </>)}
    {tab === "ativos" && <Active data={data} />}
    {tab === "membros" && <Members data={data} reload={reload} />}
    {tab === "anuncio" && <Card><h2 className="mb-2 font-bold">Anúncio em tempo real</h2>
      <Form submit="Publicar para todos" success="Publicado!" fields={[{ name: "text", label: "Mensagem (vazio remove o anúncio)", type: "textarea", required: false }, { name: "discord", label: "Enviar ao Discord", type: "select", options: [["nao", "Não"], ["sim", "Sim"]] }]}
        onSubmit={(v) => post({ action: "announce", text: v.text, discord: v.discord === "sim" })} /></Card>}
    {tab === "config" && <ConfigPanel />}
    {tab === "contas" && (<>{!data.accounts.length && <Empty>Nenhuma conta com e-mail ainda.</Empty>}
      {data.accounts.map((c: any) => <Card key={c.user.id}><b>{c.user.username}</b><p className="break-all text-sm">{c.email}</p>
        <details><summary className="text-xs text-muted">Redefinir senha</summary><Form submit="Trocar senha" success="Senha trocada" fields={[{ name: "password", label: "Nova senha (mín. 8)" }]} onSubmit={(v) => post({ action: "password", userId: c.user.id, password: v.password })} /></details></Card>)}
    </>)}
  </>);
}

export default function Criador() {
  const { data, error, reload } = useApi("creator");
  // erro = sem sessão de criador nem cargo WL
  const inside = data && !error;
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 pb-10">
      <h1 className="text-center text-2xl font-black text-gold">Painel do Criador</h1>
      {inside ? <Panel data={data} reload={reload} exit={async () => { await post({ action: "logout" }); location.reload(); }} />
        : <State data={error || data} error="">{() => <Card>
          <Form submit="Entrar" success="" fields={[{ name: "password", label: "Senha do criador" }]} onSubmit={async (v) => { await post({ action: "login", password: v.password }); await reload(); }} /></Card>}</State>}
      <a href="/" className="block text-center text-sm text-sky-400">Ir para o app</a>
      <Credits />
    </main>
  );
}
