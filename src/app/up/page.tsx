"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { EB_GROUP_LINK } from "@/config/ebHierarchy";
import { Insignia } from "@/components/Insignia";
import { useTheme } from "@/components/Theme";
import { api, Avatar, Button, Card, Form, useAction, when } from "@/components/ui";

function Ficha({ m }: { m: any }) {
  return (
    <Card className="!border-violet-500">
      <div className="flex items-center gap-3"><Avatar src={m.avatar} size={64} />
        <div className="min-w-0 flex-1"><h2 className="truncate text-lg font-black">{m.displayName}</h2><p className="text-xs text-muted">@{m.username}</p>
          <p className="text-sm font-bold text-gold">{m.roleName}</p></div>{m.entry && <Insignia tag={m.entry.sigla ?? "C"} size={52} />}</div>
      {m.entry && <p className="mt-2 text-xs text-muted">{m.entry.categoria} · Escalão {m.entry.escalao}</p>}
      {!m.member && <a className="mt-2 block text-sm text-red-500" href={EB_GROUP_LINK} target="_blank" rel="noreferrer">Fora do grupo. Toque para entrar.</a>}
      {m.free && <p className="mt-2 text-sm">⭐ Patente livre (WL, Criador ou REB)</p>}
      {m.next && <p className="mt-2 text-sm">Próxima: <b>[{m.next.sigla}] {m.next.patente}</b></p>}
      {m.cdpUntil && <p className="text-sm text-red-500">CDP: liberado em {when(m.cdpUntil)}</p>}
    </Card>
  );
}

export default function Up() {
  useTheme();
  const [s, setS] = useState<any>();
  const [tab, setTab] = useState("bio");
  const [bio, setBio] = useState<any>();
  const [found, setFound] = useState<any>();
  const [receipt, setReceipt] = useState<any>();
  const [error, setError] = useState("");
  const a = useAction();
  const load = useCallback(() => api("auth-roblox-session").then((d) => { setS(d); if (d.proof) api("consultar-militar", { username: d.proof.username, preview: true }).then(setFound).catch(() => {}); }).catch((e) => setError(e.message)), []);
  useEffect(() => { setError(new URLSearchParams(location.search).get("erro") ?? ""); load(); }, [load]);
  const proof = s?.proof;
  const tabs = [["oauth", "Login Roblox"], ...(s?.mode === "bio_or_oauth" ? [["bio", "Código na bio"]] : []), ["consulta", "Só consultar"]];
  return (
    <main className="mx-auto max-w-md space-y-4 p-4 py-6">
      <header className="hero text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.jpg" alt="Exército Brasileiro" width={96} height={96} className="mx-auto rounded-full ring-2 ring-violet-500" />
        <h1 className="mt-3 text-2xl font-black">UP por Código</h1>
        <p className="text-sm text-violet-200">Exército Brasileiro · grupo oficial</p>
        <a className="mt-2 inline-block text-sm font-bold underline" href={EB_GROUP_LINK} target="_blank" rel="noreferrer">Abrir o grupo no Roblox</a>
      </header>
      {error && <p role="alert" className="card text-sm text-red-500">{error}</p>}
      {!s && !error && <p className="text-center text-muted">Carregando…</p>}
      {s && !proof && <>
        <div className="flex gap-2">{tabs.map(([k, v]) => <Button key={k} ghost={tab !== k} className="flex-1 !px-2" onClick={() => { setTab(k!); setFound(undefined); }}>{v}</Button>)}</div>
        {tab === "oauth" && <Card>{s.oauth ? <a className="block rounded-xl bg-gold py-3 text-center font-bold text-ink" href="/api/auth-roblox-start">Entrar com o Roblox</a> : <p className="text-sm text-muted">O login oficial ainda não foi configurado pelo dono.</p>}</Card>}
        {tab === "bio" && s.mode === "bio_or_oauth" && <Card>
          {!bio ? <Form submit="Gerar código" success="" fields={[{ name: "username", label: "Seu username do Roblox" }]} onSubmit={async (v) => setBio(await api("verificar-bio-start", v))} />
            : <div className="space-y-3 text-center">
              <b>{bio.displayName} (@{bio.username})</b>
              <p className="text-sm">Cole este código na seção <b>Sobre</b> do seu perfil e salve.</p>
              <button type="button" className="w-full select-all rounded-xl border border-dashed border-violet-500 p-3 font-mono text-lg text-gold" onClick={() => a.run(() => navigator.clipboard.writeText(bio.code), "Copiado")}>{bio.code}</button>
              <a className="block text-sm underline" target="_blank" rel="noreferrer" href={`https://www.roblox.com/users/${bio.userId}/profile`}>Abrir meu perfil</a>
              <Button className="w-full" disabled={a.busy} onClick={() => a.run(async () => { await api("verificar-bio-confirmar", {}); setBio(undefined); await load(); }, "")}>Verificar agora</Button>
              <Button ghost onClick={() => setBio(undefined)}>Trocar usuário</Button>
              {a.feedback}
            </div>}
        </Card>}
        {tab === "consulta" && <Card><Form submit="Consultar" success="" fields={[{ name: "username", label: "Username do Roblox" }]} onSubmit={async (v) => setFound(await api("consultar-militar", { ...v, preview: true }))} /></Card>}
      </>}
      {proof && <p className="text-center text-sm text-green-500">✅ Conta verificada por {proof.method === "oauth" ? "login Roblox" : "código na bio"}</p>}
      {(found || proof) && <Ficha m={found ?? proof} />}
      {proof && s.mode !== "group_check_only" && <Card>
        <h2 className="mb-2 font-bold">Resgatar UP</h2>
        <Form submit="Resgatar" success="UP aplicado!" fields={[{ name: "code", label: "Código (EB-…)" }]} onSubmit={async (v) => { setReceipt(await api("resgatar-up", v)); await load(); }} />
      </Card>}
      {receipt && <Card className="!border-green-500">
        <h2 className="font-black">Comprovante {receipt.protocolo}</h2>
        <p className="text-sm">{receipt.militar}: {receipt.de} → <b>{receipt.para}</b></p>
        <p className="text-xs text-muted">Emitido por {receipt.emitidoPor} · {when(receipt.quando)}</p>
      </Card>}
      {proof && <Button ghost className="w-full" onClick={async () => { await api("auth-roblox-session", {}, "DELETE"); setFound(undefined); setReceipt(undefined); await load(); }}>Trocar conta</Button>}
      <div className="flex justify-center gap-4 text-sm"><Link href="/up/admin" className="underline">Painel de códigos</Link><Link href="/" className="underline">Ir ao quartel</Link></div>
    </main>
  );
}
