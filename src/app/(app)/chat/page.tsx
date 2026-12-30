"use client";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { api, Avatar, Button, Card, State, useAction, useApi } from "@/components/ui";
import { useMe } from "@/components/Shell";
import { subscribe } from "@/lib/realtime";
import { can } from "@/lib/permissions";

const day = (s: string) => {
  const d = new Date(s).toDateString();
  return d === new Date().toDateString() ? "Hoje" : d === new Date(Date.now() - 86_400_000).toDateString() ? "Ontem" : new Date(s).toLocaleDateString("pt-BR");
};
const color = (rank: number) => (rank >= 254 ? "text-gold" : rank >= 20 ? "text-red-400" : rank >= 10 ? "text-sky-400" : "text-fg");

export default function Chat() {
  const { user, perms } = useMe();
  const { data, error, reload } = useApi("chat", 60_000);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<any>();
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState("");
  const [atEnd, setAtEnd] = useState(true);
  const [readAt] = useState(() => { try { return Number(localStorage.getItem("chatRead") ?? Date.now()); } catch { return Date.now(); } });
  const end = useRef<HTMLDivElement>(null);
  const a = useAction();
  const mod = can(user.rank_number, "chat.moderate", perms);
  const down = () => end.current?.scrollIntoView({ behavior: "smooth", block: "end" });

  useEffect(() => subscribe("chat", () => reload()), [reload]);
  useEffect(() => {
    const o = new IntersectionObserver(([x]) => setAtEnd(!!x?.isIntersecting), { rootMargin: "120px" });
    if (end.current) o.observe(end.current);
    return () => o.disconnect();
  }, [data]);
  const last = data?.messages.at(-1)?.id;
  useEffect(() => { if (atEnd) down(); try { localStorage.setItem("chatRead", String(Date.now())); } catch {} }, [last]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (await a.run(() => api("chat", { content: text, replyTo: reply?.id }), "")) { setText(""); setReply(undefined); await reload(); down(); }
  };
  const act = (id: string, body: object) => a.run(async () => { await api(`chat/${id}`, body, "PATCH"); await reload(); setMenu(""); }, "");

  return (
    <State data={data} error={error}>{() => {
      const list = data.messages.filter((m: any) => `${m.author.username} ${m.content}`.toLowerCase().includes(search.toLowerCase()));
      const firstNew = list.find((m: any) => Date.parse(m.created_at) > readAt && m.author.id !== user.id)?.id;
      return (<>
        <Card>
          <div className="flex justify-between"><b># Chat Geral</b><span className="text-xs text-green-500">● {data.online.length} online</span></div>
          <p className="text-xs text-muted">Moderado • 12+</p>
          <input className="field" placeholder="Buscar mensagens" value={search} onChange={(e) => setSearch(e.target.value)} />
          <details className="mt-2 text-xs"><summary>Membros online</summary>{data.online.map((o: any) => <p key={o.id} className="mt-1 flex items-center gap-2"><Avatar src={o.avatar_url} size={20} />[{o.role_tag}] {o.username}</p>)}</details>
          {data.pinned.length > 0 && <details className="mt-1 text-xs"><summary>📌 Fixadas ({data.pinned.length})</summary>{data.pinned.map((m: any) => <p key={m.id} className="mt-1"><b>{m.author.username}:</b> {m.content}</p>)}</details>}
        </Card>
        {list.map((m: any, i: number) => {
          const parent = m.reply_to_id && data.messages.find((x: any) => x.id === m.reply_to_id);
          const counts: Record<string, number> = {};
          for (const r of m.reactions) counts[r.emoji] = (counts[r.emoji] ?? 0) + 1;
          return (<Fragment key={m.id}>
            {(i === 0 || day(list[i - 1].created_at) !== day(m.created_at)) && <p className="text-center text-xs text-muted">{day(m.created_at)}</p>}
            {m.id === firstNew && <p className="rounded bg-red-500 text-center text-xs font-bold text-white">NOVAS MENSAGENS</p>}
            <div className="flex gap-2">
              <Avatar src={m.author.avatar_url} />
              <div className="min-w-0 flex-1">
                <p className="text-xs"><b className={color(m.author.rank_number)}>{m.author.username}</b> <span className="rounded bg-purple-500/20 px-1">[{m.author.role_tag}] {m.author.role_name}</span> <span className="text-muted">{new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span></p>
                {m.reply_to_id && <p className="truncate border-l-2 border-gold pl-2 text-xs text-muted">{parent ? `${parent.author.username}: ${parent.content}` : "mensagem indisponível"}</p>}
                <p className="break-words text-sm" onClick={() => setMenu(menu === m.id ? "" : m.id)}>{m.content}</p>
                {Object.entries(counts).map(([e, n]) => <button key={e} className="mr-1 rounded-full border border-purple-500/30 px-2 text-xs" onClick={() => act(m.id, { action: "react", emoji: e })}>{e} {n}</button>)}
                {menu === m.id && (
                  <div className="mt-1 flex flex-wrap gap-2 text-xs">
                    {["👍", "🫡", "🔥", "😂", "❤️"].map((e) => <button key={e} onClick={() => act(m.id, { action: "react", emoji: e })}>{e}</button>)}
                    <button onClick={() => { setReply(m); setMenu(""); }}>Responder</button>
                    {(m.author.id === user.id || (mod && user.rank_number > m.author.rank_number)) && <button className="text-red-500" onClick={() => act(m.id, { action: "delete" })}>Apagar</button>}
                    {mod && <button onClick={() => act(m.id, { action: "pin", value: !m.is_pinned })}>{m.is_pinned ? "Desafixar" : "Fixar"}</button>}
                    {mod && user.rank_number > m.author.rank_number && <button className="text-red-500" onClick={() => act(m.id, { action: "mute", minutes: 15 })}>Mutar 15 min</button>}
                    {mod && user.rank_number > m.author.rank_number && <button onClick={() => act(m.id, { action: "mute", minutes: 0 })}>Desmutar</button>}
                  </div>
                )}
              </div>
            </div>
          </Fragment>);
        })}
        <div ref={end} />
        {!atEnd && <Button className="fixed bottom-40 right-4 z-10" onClick={down}>Novas mensagens ↓</Button>}
        <form onSubmit={send} className="sticky bottom-24 rounded-2xl bg-drawer p-2">
          {reply && <p className="truncate text-xs text-muted">Respondendo {reply.author.username} <button type="button" onClick={() => setReply(undefined)}>✕</button></p>}
          {a.feedback}
          {text.length > 400 && <p className="text-right text-[10px] text-muted">{text.length}/500</p>}
          <div className="flex gap-2"><input className="field !mt-0" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Mensagem" /><Button type="submit" disabled={a.busy || !text.trim()}>Enviar</Button></div>
        </form>
      </>);
    }}</State>
  );
}
