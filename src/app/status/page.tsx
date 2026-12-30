"use client";
import { useCallback, useEffect, useState } from "react";

const STEPS = [
  ["1. Supabase", "Crie um projeto grátis em supabase.com. Abra SQL Editor, cole TODO o arquivo supabase/schema.sql e clique em Run."],
  ["2. Copie 3 valores", "No Supabase, em Project Settings → API: o endereço do projeto (URL), a chave anon/publishable e a chave service_role/secret."],
  ["3. Netlify", "Project configuration → Environment variables: crie SUPABASE_URL (endereço), SUPABASE_KEY (secreta) e SUPABASE_KEY_PUBLISH (pública)."],
  ["4. Publicar de novo", "Deploys → Trigger deploy → Deploy project. Sem isso as variáveis não valem."],
];

export default function Status() {
  const [data, setData] = useState<{ itens: [string, boolean][]; up: [string, boolean][]; erro: string; versao: string; nomes: string[] }>();
  const [error, setError] = useState("");
  const load = useCallback(() => { setData(undefined); setError(""); fetch("/api/health", { cache: "no-store" }).then((r) => r.json()).then(setData).catch(() => setError("Não consegui falar com o servidor.")); }, []);
  useEffect(load, [load]);
  const ready = data?.itens.every(([, ok]) => ok);
  return (
    <main className="mx-auto max-w-md space-y-3 p-5 py-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.jpg" alt="" width={120} height={120} className="mx-auto rounded-full" />
      <h1 className="text-center text-2xl font-black">{ready ? "Tudo pronto!" : "Ligar o sistema"}</h1>
      {error && <p className="text-center text-red-500">{error}</p>}
      {!data && !error && <p className="text-center text-muted">Verificando…</p>}
      {data?.itens.map(([k, ok]) => <p key={k} className="card text-sm">{ok ? "✅" : "❌"} {k}</p>)}
      {ready && data?.up && <><h2 className="pt-2 font-bold">UP por código no grupo</h2>{data.up.map(([k, ok]) => <p key={k} className="card text-sm">{ok ? "✅" : "⬜"} {k}</p>)}</>}
      {data?.erro && <p className="card text-xs text-red-500">{data.erro}</p>}
      {data && <p className="text-center text-xs text-muted">Versão {data.versao} · variáveis encontradas: {data.nomes?.join(", ") || "nenhuma"}</p>}
      {data && !ready && <p className="card text-sm">⚠️ Mudou uma variável no Netlify? O botão abaixo só confere de novo: a mudança vale depois de <b>Deploys → Trigger deploy</b>.</p>}
      {data && !ready && STEPS.map(([t, d]) => <div key={t} className="card"><b className="text-gold">{t}</b><p className="text-sm text-muted">{d}</p></div>)}
      <button type="button" onClick={load} className="w-full rounded-xl border border-violet-500 py-2 text-sm font-bold">Verificar de novo</button>
      {ready && <a href="/login" className="block rounded-xl bg-gold py-3 text-center font-bold text-ink">Criar conta / Entrar</a>}
    </main>
  );
}
