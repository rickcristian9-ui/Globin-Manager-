"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, DollarSign, Home, Menu, MessageCircle, RefreshCw, Shield, X } from "lucide-react";
import { subscribe } from "@/lib/realtime";
import { api, Avatar, useApi, useAction } from "./ui";
import { Announcement } from "./Announcement";
import { InstallApp } from "./InstallApp";
import { Extras } from "./Extras";
import { Insignia } from "./Insignia";
import { Credits } from "./Credits";
import { applyTheme, ThemeTabs, useTheme } from "./Theme";
import { can, type Permission, type PermissionMap } from "@/lib/permissions";

export interface Me {
  user: { id: string; username: string; avatar_url: string; rank_number: number; role_name: string; role_tag: string; special: string[] };
  pending: number; base?: PermissionMap;
  perms: PermissionMap; unread: number; next: { name: string; rank: number } | null; links: { discord: string; official: string };
}
const MeContext = createContext<Me | null>(null);
export const useMe = () => useContext(MeContext)!;

type Item = [label: string, href: string, perm?: Permission, badge?: string];
const groups = (l: Me["links"]): [string, Item[]][] => [
  ["Início", [["Início", "/"]]],
  ["Minha Carreira", [["Carteira Militar", "/carteira"], ["Indique e Suba", "/indique"], ["Códigos", "/codigos"], ["Loja GLOBINCOIN", "/loja"], ["Minhas Compras", "/compras"], ["Capacitação (CDP)", "/cdp", "cdp.view"], ["Histórico de Patentes", "/historico"], ["Transferir Patente", "/transferir"]]],
  ["Quartel", [["UP por Código", "/up", undefined, "NOVO"], ["Chat Geral", "/chat"], ["Treinamentos", "/treinamento"], ["Bater Ponto", "/ponto"], ["Efetivo", "/efetivo"], ["Divisões", "/divisoes"], ["Direitos por Patente", "/direitos"], ["Solicitar Patente", "/solicitar"], ["Agenda", "/agenda"], ...(l.official ? [["Canal Oficial", l.official] as Item] : []), ...(l.discord ? [["Nosso Discord", l.discord] as Item] : []), ["Hierarquia", "/hierarquia"], ["Ranking", "/ranking"], ["Estatísticas", "/estatisticas", "stats.view"], ["Registro de Ações", "/logs", "logs.view"], ["Regras e Documentos", "/regras"], ["Formulários", "/formularios"]]],
  ["Comando", [["Painel do Criador / WL", "/criador"], ["Painel de Códigos de UP", "/up/admin"], ["Passe VIP", "/vip", "orders.approve"], ["Configurações (Dono)", "/configuracoes", "settings.manage"]]],
  ["Ajuda", [["Minha Conta", "/conta"], ["Como Usar o Painel", "/ajuda"], ["Novidades", "/novidades"], ["Bugs e Ideias", "/bugs"]]],
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const me = useApi<Me>("data/me", 120_000);
  const [since, setSince] = useState("0");
  const chat = useApi<{ unread: number }>(`chat?since=${since}`, 180_000);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const theme = useTheme();
  const sync = useAction();

  useEffect(() => { navigator.serviceWorker?.register("/sw.js").catch(() => {}); }, []);
  useEffect(() => {
    setOpen(false);
    try {
      if (path === "/chat") localStorage.setItem("chatRead", String(Date.now()));
      setSince(localStorage.getItem("chatRead") ?? "0");
    } catch {}
  }, [path]);
  const userId = me.data?.user.id;
  const reloadMe = me.reload;
  const reloadChat = chat.reload;
  useEffect(() => {
    if (!userId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const a = subscribe(`user:${userId}`, () => reloadMe());
    const b = subscribe("chat", () => { if (path !== "/chat") timer ??= setTimeout(() => { timer = undefined; reloadChat(); }, 3000); });
    return () => { clearTimeout(timer); a(); b(); };
  }, [userId, reloadMe, reloadChat, path]);

  if (!me.data) return (
    <div className="space-y-3 p-10 text-center text-muted">
      <p>{me.error || "Carregando quartel…"}</p>
      {me.error && <div className="flex justify-center gap-2">
        <button className="rounded-xl bg-gold px-4 py-2 text-sm font-bold text-ink" onClick={me.reload}>Tentar de novo</button>
        <button className="rounded-xl border border-purple-500/30 px-4 py-2 text-sm" onClick={async () => { await api("auth/logout", {}); location.href = "/login"; }}>Sair</button>
        <a className="px-4 py-2 text-sm text-sky-400" href="/login">Verificar Roblox</a>
      </div>}
    </div>
  );
  const { user, perms, next, unread, links } = me.data;
  const special: [string, Item[]][] = user.special.filter((x) => x === "CGEX" || x === "CDE").map((x) => [x === "CGEX" ? "Corregedoria (CGEX)" : `Área ${x}`, [[x === "CGEX" ? "Corregedoria (CGEX)" : `Área ${x}`, `/${x.toLowerCase()}`], ...(x === "CGEX" ? [["Punições", "/corregedoria"] as Item] : [])]]);
  const all = [...groups(links), ...special].map(([g, items]) => [g, items.filter(([label, , p]) => (!p || can(user.rank_number, p, perms)) && label.toLowerCase().includes(search.toLowerCase()))] as const).filter(([, i]) => i.length);
  const title = [...groups(links), ...special].flatMap(([, i]) => i).find(([, h]) => h === path)?.[0] ?? (path === "/patente" ? "Patente" : path === "/notificacoes" ? "Notificações" : "GLOBIN MANAGER");
  const tab = (href: string, label: string, Icon: typeof Home, badge = 0) => (
    <Link href={href} className={`relative flex flex-col items-center gap-0.5 text-[10px] ${path === href ? "font-bold text-gold" : "text-muted"}`}>
      <span className={`rounded-full px-4 py-1 ${path === href ? "bg-violet-500/25" : ""}`}><Icon size={20} /></span>{label}
      {badge > 0 && <span className="absolute -top-1 right-2 rounded-full bg-red-500 px-1.5 text-white">{badge > 99 ? "99+" : badge}</span>}
    </Link>
  );

  return (
    <MeContext.Provider value={me.data}>
      <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center justify-between border-b border-purple-500/20 bg-card px-4 backdrop-blur-md">
        <button aria-label="Abrir menu" onClick={() => setOpen(true)}><Menu /></button>
        <h1 className="flex min-w-0 items-center gap-2 px-2 font-black uppercase tracking-wide">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/icons/favicon.png" alt="" width={28} height={28} className="rounded-full ring-1 ring-violet-500" /><span className="truncate text-sm">{title}</span></h1>
        <div className="flex items-center gap-4">
        <button aria-label="Alternar tema claro e escuro" onClick={() => applyTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? "🌙" : "☀️"}</button>
        <Link href="/notificacoes" aria-label="Notificações" className="relative"><Bell />
          {unread > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1.5 text-[10px] text-white">{unread}</span>}
        </Link>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 px-4 pb-28 pt-20">
        <Extras userId={user.id} rank={user.rank_number} roleName={user.role_name} unread={unread} />
        <Announcement />
        {user.rank_number <= 2 && !me.data.pending && path !== "/solicitar" && <Link href="/solicitar" className="block rounded-2xl border-2 border-violet-500 bg-card p-4 text-center"><b className="text-gold">Novo por aqui?</b><span className="block text-sm">Toque para solicitar sua patente</span></Link>}
        {children}
        {path === "/" && <><InstallApp /><Credits /></>}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-end border-t border-purple-500/20 bg-card pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md">
        {tab("/", "Início", Home)}
        {tab("/chat", "CHAT", MessageCircle, path === "/chat" ? 0 : chat.data?.unread)}
        <Link href="/loja" className="flex flex-col items-center text-[10px] text-gold">
          <span className="-mt-8 mb-1 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-gold to-gold2 text-ink shadow-lg"><DollarSign size={28} /></span>LOJA
        </Link>
        {tab("/patente", "Patente", Shield)}
        <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-1 text-[10px] text-muted"><Menu size={20} />Menu</button>
      </nav>
      <AnimatePresence>
        {open && (<>
          <motion.div key="bg" className="fixed inset-0 z-30 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside key="drawer" className="fixed inset-y-0 left-0 z-40 flex w-[85%] max-w-sm flex-col gap-3 overflow-y-auto bg-drawer p-4" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "tween" }}>
            <div className="flex items-center justify-between font-black text-gold"><span className="flex items-center gap-2"><img src="/icons/favicon.png" alt="" width={32} height={32} className="rounded-full" />GLOBIN MANAGER</span><button aria-label="Fechar" onClick={() => setOpen(false)}><X /></button></div>
            <div className="rounded-2xl border border-purple-500/20 p-3">
              <div className="flex items-center gap-3"><Avatar src={user.avatar_url} size={48} /><div className="min-w-0 flex-1"><b>{user.username}</b><p className="text-xs text-muted">[{user.role_tag}] {user.role_name}</p></div><Insignia tag={user.role_tag} /></div>
              {next && <Link href="/patente" className="mt-3 block rounded-xl bg-gold p-2 text-center text-xs font-bold text-ink">Subir de patente – Sua próxima: {next.name}</Link>}
            </div>
            <input className="field" placeholder="Para onde vamos?" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {([["Códigos", "/codigos"], ["Treinar", "/treinamento"], ["Chat", "/chat"], ["CDP", "/cdp", "cdp.view"]] as Item[])
                .filter(([, , p]) => !p || can(user.rank_number, p, perms))
                .map(([l, h]) => <Link key={h} href={h} className="rounded-xl border border-purple-500/30 py-3">{l}</Link>)}
            </div>
            {all.map(([group, items]) => (
              <details key={group + search} open={!!search || items.some(([, h]) => h === path)}>
                <summary className="cursor-pointer py-2 text-sm font-bold">{group}</summary>
                {items.map(([label, href, , badge]) => (
                  <Link key={href} href={href} target={href.startsWith("http") ? "_blank" : undefined} className={`flex justify-between rounded-lg px-3 py-2 text-sm ${path === href ? "bg-gold text-ink" : "text-muted"}`}>
                    {label}{badge && <span className="rounded bg-gold px-1 text-[10px] text-ink">{badge}</span>}
                  </Link>
                ))}
              </details>
            ))}
            <div className="mt-auto space-y-2 border-t border-purple-500/20 pt-3 text-sm">
              <Link href="/notificacoes" className="block">Notificações</Link>
              <button className="flex gap-2" disabled={sync.busy} onClick={() => sync.run(async () => { await api("auth/sync", {}); await me.reload(); }, "Patente sincronizada")}><RefreshCw size={16} />Sincronizar Patente Roblox</button>
              {sync.feedback}
              <ThemeTabs />
              <button className="block text-red-500" onClick={async () => { await api("auth/logout", {}); location.href = "/login"; }}>Sair</button>
            </div>
          </motion.aside>
        </>)}
      </AnimatePresence>
    </MeContext.Provider>
  );
}
