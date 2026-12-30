"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Credits } from "@/components/Credits";
import { ThemeTabs } from "@/components/Theme";
import { api, Card, Form, State, useApi } from "@/components/ui";

export default function Conta() {
  const { data, error, reload } = useApi("account");
  const [msg, setMsg] = useState("");
  useEffect(() => { setMsg(new URLSearchParams(location.search).get("discord") ?? ""); }, []);
  return <State data={data} error={error}>{() => (<>
    {msg && <Card><p role="status" className="text-sm">{msg}</p></Card>}
    <Card><h2 className="font-black">{data.username}</h2>
      {data.special.length > 0 && <p className="text-sm text-gold">Cargos: {data.special.join(", ")}</p>}
      <p className="text-sm">{data.verified ? "✅ Roblox verificado" : "⚠️ Nick ainda não verificado"}</p>
      {!data.verified && <Link href="/login?modo=roblox" className="text-sm text-sky-400">Verificar meu Roblox pela bio</Link>}
      <p className="mt-2 text-sm">{data.discord ? "✅ Discord verificado" : "⚠️ Discord não verificado"}</p>
      {!data.discord && (data.discordOn ? <a href="/api/auth/discord" className="text-sm text-sky-400">Verificar pelo servidor do Discord</a> : <p className="text-xs text-muted">A verificação automática ainda não foi configurada pelo Criador.</p>)}</Card>
    <Card><h2 className="mb-2 font-bold">Aparência</h2><ThemeTabs /></Card>
    <Card><h2 className="mb-2 font-bold">{data.email ? `Conta: ${data.email}` : "Criar e-mail e senha"}</h2>
      <Form submit="Salvar" success="Salvo!" onSubmit={async (v) => { await api("account", v, "PUT"); await reload(); }} fields={[
        { name: "email", label: "E-mail (Gmail ou outro)", initial: data.email ?? "" },
        ...(data.email ? [{ name: "current", label: "Senha atual" }] : []),
        { name: "password", label: "Nova senha (mín. 8)" }]} /></Card>
    <Credits />
  </>)}</State>;
}
