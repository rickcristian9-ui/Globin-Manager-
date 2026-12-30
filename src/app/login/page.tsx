"use client";
import { useEffect, useState } from "react";
import { InstallApp } from "@/components/InstallApp";
import { Credits } from "@/components/Credits";
import { ThemeTabs, useTheme } from "@/components/Theme";
import { api, Avatar, Button, Card, Form, useAction } from "@/components/ui";

export default function Login() {
  const [session, setSession] = useState<any>();
  const [ref, setRef] = useState<string>();
  const [oauthError, setOauthError] = useState("");
  const a = useAction();
  useTheme();
  const [mode, setMode] = useState("entrar");
  useEffect(() => {
    fetch("/api/health").then((r) => r.json()).then((h) => { if (!h.itens.every((i: [string, boolean]) => i[1])) location.replace("/status"); }).catch(() => {});
    const p = new URLSearchParams(location.search);
    setRef(p.get("ref") ?? undefined);
    if (p.get("modo") === "roblox" || p.get("ref")) setMode("roblox"); setOauthError(p.get("erro") ?? "");
  }, []);
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-4 py-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.jpg" alt="Exército Brasileiro do Globin" width={1000} height={1000} className="h-auto w-full rounded-3xl ring-2 ring-violet-500" />
      <h1 className="text-center text-3xl font-black text-gold">GLOBIN MANAGER</h1>
      <p className="text-center text-sm text-muted">Exército Brasileiro do Globin</p>
      {oauthError && <p className="text-center text-sm text-red-500">{oauthError}</p>}
      <div className="flex justify-center gap-2">{[["entrar", "Entrar"], ["criar", "Criar conta"], ["roblox", "Roblox"]].map(([k, v]) => <Button key={k} ghost={mode !== k} onClick={() => setMode(k!)}>{v}</Button>)}</div>
      {mode === "entrar" && <Card><Form key="entrar" submit="Entrar" success="" fields={[{ name: "email", label: "E-mail" }, { name: "password", label: "Senha" }]} onSubmit={async (v) => { await api("auth/login", v); location.href = "/"; }} />
        <p className="mt-2 text-xs text-muted">Esqueceu a senha? Peça ao Criador para redefinir ou entre pelo Roblox.</p></Card>}
      {mode === "criar" && <Card><Form key="criar" submit="Criar conta" success="" fields={[{ name: "username", label: "Seu nick do Roblox" }, { name: "email", label: "E-mail (Gmail ou outro)" }, { name: "password", label: "Senha (mín. 8)" }]} onSubmit={async (v) => { await api("auth/register", v); location.href = "/"; }} /></Card>}
      {mode === "roblox" && <Card>
        {!session ? (
          <Form submit="Continuar" success="" fields={[{ name: "username", label: "Seu username do Roblox" }]} onSubmit={async (v) => setSession(await api("auth/start-verification", { ...v, ref }))} />
        ) : (
          <div className="space-y-3 text-center">
            <div className="flex justify-center"><Avatar src={session.avatar} size={96} /></div>
            <b>{session.displayName} (@{session.username})</b>
            <p className="text-sm">Cole este código na seção <b>Sobre</b> (About) do seu perfil no Roblox e clique em Verificar.</p>
            <button className="w-full select-all rounded-xl border border-dashed border-violet-500 p-3 font-mono text-lg text-gold" onClick={() => a.run(() => navigator.clipboard.writeText(session.code), "Código copiado")}>{session.code}</button>
            <a className="block text-sm text-sky-400" target="_blank" rel="noreferrer" href={`https://www.roblox.com/users/${session.userId}/profile`}>Abrir meu perfil</a>
            <Button className="w-full" disabled={a.busy} onClick={() => a.run(async () => { await api("auth/confirm-verification", {}); location.href = "/"; }, "")}>Verificar Agora</Button>
            <Button ghost onClick={() => setSession(undefined)}>Trocar usuário</Button>
            {a.feedback}
            <p className="text-xs text-muted">O código vale 10 minutos. Depois de entrar, pode apagar da bio.</p>
          </div>
        )}
      </Card>}
      {process.env.NEXT_PUBLIC_OAUTH_ENABLED === "true" && <a href="/api/auth/oauth" className="text-center text-sm text-sky-400">Entrar com Roblox (OAuth)</a>}
      <p className="text-center text-xs text-muted">Seu e-mail é usado só para entrar. O Criador pode vê-lo junto do seu nick.</p>
      <a href="/up" className="card text-center text-sm font-bold text-gold">🎖️ Resgatar UP por código (grupo do Roblox)</a>
      <InstallApp />
      <ThemeTabs />
      <Credits />
    </main>
  );
}
