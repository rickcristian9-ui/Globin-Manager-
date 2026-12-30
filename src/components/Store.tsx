"use client";
import { useEffect, useState } from "react";
import { api, Button, Card, Empty, State, useAction, useApi, when } from "./ui";

export function Countdown({ until }: { until: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((Date.parse(until) - now) / 1000));
  return <span>{Math.floor(s / 86400)}d {new Date((s % 86400) * 1000).toISOString().slice(11, 19)}</span>;
}

export function Store({ only }: { only?: "patente" | "vip" }) {
  const { data, error, reload } = useApi("store", 180_000);
  const [code, setCode] = useState("");
  const a = useAction();
  return (
    <State data={data} error={error}>{() => {
      const items = data.items.filter((i: any) => !only || i.type === only);
      return (<>
        <p className="text-sm">Saldo: <b className="text-gold">{data.coins} GC</b></p>
        <input className="field" placeholder="Código de desconto (resgate antes em Códigos)" value={code} onChange={(e) => setCode(e.target.value)} />
        {items.map((i: any) => (
          <Card key={i.type + i.ref}>
            <p className="text-xs uppercase text-muted">{i.type}</p><h3 className="font-black">{i.name}</h3>
            <p>{i.price < i.full && <><s className="text-muted">{i.full} GC</s> <span className="rounded bg-red-500 px-1 text-xs text-white">-{data.discount}%</span> </>}<b className="text-xl text-gold">{i.price} GC</b></p>
            {i.price < i.full && <p className="text-xs">Termina em <Countdown until={data.discountUntil} /></p>}
            <Button className="mt-2" disabled={a.busy || data.coins < i.price * (code ? 0 : 1)} onClick={() => confirm(`Comprar ${i.name}?`) && a.run(async () => { await api("store", { type: i.type, ref: i.ref, code }); await reload(); }, "Pedido registrado. Veja em Minhas Compras.")}>Comprar</Button>
          </Card>
        ))}
        {!items.length && <Empty>Nada disponível para você agora.</Empty>}
        {a.feedback}
        {only === "patente" && data.recent.length > 0 && <Card><h3 className="font-bold">Promoções recentes</h3>{data.recent.map((r: any) => <p key={r.created_at} className="text-xs text-muted">{r.target_username} → {r.metadata.role} · {when(r.created_at)}</p>)}</Card>}
      </>);
    }}</State>
  );
}

export function Orders({ queueOnly }: { queueOnly?: boolean }) {
  const { data, error, reload } = useApi("store", 180_000);
  const a = useAction();
  const act = (id: string, action: string) => a.run(async () => { await api(`orders/${id}`, { action }, "PATCH"); await reload(); });
  return (
    <State data={data} error={error}>{() => (<>
      {!queueOnly && (data.orders.length ? data.orders.map((o: any) => <Card key={o.id}><b>{o.item_name}</b><p className="text-xs text-muted">{o.price_globin} GC · {when(o.created_at)} · <span className="text-gold">{o.status}</span></p></Card>) : <Empty>Nenhum pedido ainda.</Empty>)}
      {data.queue.length > 0 && <h2 className="font-bold">Fila de aprovação</h2>}
      {data.queue.filter((o: any) => !queueOnly || o.item_type === "vip").map((o: any) => (
        <Card key={o.id}><b>{o.user.username}</b> — {o.item_name}<p className="text-xs text-muted">{o.status}</p>
          {["patente", "up_codigo", "up_indicacao"].includes(o.item_type) ? <p className="text-xs">Aguarda aprovação no painel do Criador.</p> : <div className="mt-2 flex gap-2">{o.status === "Pendente" && <Button ghost onClick={() => act(o.id, "aprovar")}>Aprovar</Button>}<Button disabled={a.busy} onClick={() => act(o.id, "entregar")}>Entregar</Button><Button danger onClick={() => act(o.id, "recusar")}>Recusar</Button></div>}
        </Card>
      ))}
      {a.feedback}
    </>)}</State>
  );
}
