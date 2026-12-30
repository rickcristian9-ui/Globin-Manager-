"use client";
import Link from "next/link";
import { CalendarDays, Camera, Clock, Gift, MessageCircle, ShieldCheck, Trophy, Users } from "lucide-react";
import { Insignia } from "@/components/Insignia";
import { greeting, phraseOfDay } from "@/components/Daily";
import { useMe } from "@/components/Shell";
import { api, Avatar, Button, Card, State, useAction, useApi, when } from "@/components/ui";

export default function Inicio() {
  const { data, error, reload } = useApi("data/dashboard", 180_000);
  const a = useAction();
  const { user, next } = useMe();
  return (
    <State data={data} error={error}>{() => {
      const e = data.event;
      const going = e?.event_confirmations.some((c: any) => c.user_id === data.me);
      const today = e && new Date(e.starts_at).toDateString() === new Date().toDateString();
      const left = data.goal - (data.referrals % data.goal);
      return (<>
        <section className="hero !p-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="Exército Brasileiro do Globin: uma família, um exército" width={1000} height={1000} className="h-auto w-full" />
          <div className="p-4">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.25em] text-violet-300">Disciplina · União · Família</p>
          <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3">
            <Avatar src={user.avatar_url} size={44} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm">{greeting()}, <b>{user.username}</b></p>
              <p className="text-xs text-violet-300">[{user.role_tag}] {user.role_name}{next ? ` · próxima: ${next.name}` : ""}</p></div>
            <Link href="/patente" aria-label="Minha patente"><Insignia tag={user.role_tag} size={48} /></Link>
          </div>
          </div>
        </section>
        <Link href="/up" className="block rounded-2xl bg-gradient-to-r from-gold to-gold2 py-3 text-center font-black text-ink">🎖️ Resgatar UP por código</Link>
        <blockquote className="card border-l-4 !border-l-violet-500"><p className="section !mt-0">Ordem do dia</p><p className="text-sm italic">“{phraseOfDay()}”</p></blockquote>
        <Button ghost className="w-full" onClick={() => a.run(async () => {
          const url = `${location.origin}/login?ref=${data.code}`;
          if (navigator.share) await navigator.share({ title: "Exército Brasileiro do Globin", text: "Aliste-se no nosso Exército!", url }).catch(() => {});
          else await navigator.clipboard.writeText(url);
        }, "")}>📤 Chamar um amigo</Button>
        <Card><p className="mb-2 text-xs font-bold text-green-500">● Quartel agora</p>
          <div className="grid grid-cols-3 text-center text-xs text-muted">{([["online", data.live.online], ["em serviço", data.live.onDuty], ["efetivo", data.live.members]] as const).map(([label, n]) => <p key={label}><b className="block text-xl text-fg">{n}</b>{label}</p>)}</div></Card>
        <div className="grid grid-cols-4 gap-2">
          {([["Chat", "/chat", MessageCircle], ["Treinos", "/treinamento", Camera], ["Ponto", "/ponto", Clock], ["Efetivo", "/efetivo", Users], ["Agenda", "/agenda", CalendarDays], ["Códigos", "/codigos", Gift], ["Ranking", "/ranking", Trophy], ["Patente", "/patente", ShieldCheck]] as const).map(([label, href, Icon]) => (
            <Link key={href} href={href} className="flex flex-col items-center gap-1 rounded-2xl border border-purple-500/20 bg-card py-3 text-[11px] active:scale-95"><Icon size={22} className="text-gold" />{label}</Link>
          ))}
        </div>
        <Card className="on-accent !bg-gradient-to-br from-gold to-gold2 text-ink">
          <h2 className="text-lg font-black">Indique e Suba de Patente</h2>
          <progress className="my-2 w-full" value={data.referrals % data.goal} max={data.goal} aria-label="Progresso das indicações" />
          <p className="text-sm">{data.referrals >= data.goal * data.limit ? "Você atingiu o limite do programa." : `Faltam ${left} indicação(ões) para o próximo UP.`} Limite: {data.limit} UPs.</p>
          <button className="mt-3 rounded-xl bg-ink px-4 py-2 text-sm font-bold text-black" onClick={() => a.run(() => navigator.clipboard.writeText(`${location.origin}/login?ref=${data.code}`), "Link copiado!")}>Copiar meu link</button>
        </Card>
        <Card>
          <h2 className="mb-2 font-bold">Próximo na Agenda</h2>
          {e ? (<>
            <span className="rounded bg-sky-400 px-2 text-xs font-bold text-ink">{e.type.toUpperCase()}{today ? " HOJE" : ""}</span>
            <h3 className="mt-1 text-lg font-black">{e.title}</h3>
            <p className="text-sm text-muted">{when(e.starts_at)} · {e.duration_min} min · Instrutor: {e.host?.username ?? "—"} · {e.event_confirmations.length} confirmados</p>
            <Button className="mt-3" disabled={a.busy} onClick={() => a.run(async () => { await api(`events/${e.id}/confirm`, { going: !going }); await reload(); }, "")}>{going ? "Cancelar presença" : "Vou participar"}</Button>
          </>) : <p className="text-sm text-muted">Nenhum evento marcado.</p>}
        </Card>
        {a.feedback}
        <Card className="py-8 text-center"><p className="text-xs font-bold tracking-widest text-gold">GLOBIN MANAGER</p><h2 className="mt-2 text-2xl font-black">O quartel inteiro num painel só.</h2></Card>
      </>);
    }}</State>
  );
}
