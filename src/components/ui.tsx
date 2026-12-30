"use client";
import { useCallback, useEffect, useState, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from "react";
import { subscribe } from "@/lib/realtime";

// qualquer alteração no site recarrega o que está na tela
function onSync(fn: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const off = subscribe("sync", () => { timer ??= setTimeout(() => { timer = undefined; if (!document.hidden) fn(); }, 1000 + Math.random() * 2000); });
  return () => { clearTimeout(timer); off(); };
}

export async function api<T = any>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const res = await fetch(`/api/${path}`, { method, headers: body === undefined ? undefined : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !location.pathname.startsWith("/login") && !location.pathname.startsWith("/criador") && !location.pathname.startsWith("/up")) location.href = "/login";
  if (!res.ok) throw new Error(data.error ?? "Falha na requisição.");
  return data as T;
}

export function useApi<T = any>(path: string, everyMs = 0) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const reload = useCallback(() => api<T>(path).then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message)), [path]);
  useEffect(() => {
    reload();
    const off = onSync(reload);
    if (!everyMs) return off;
    // não consulta com o app em segundo plano (economiza a cota da hospedagem)
    const tick = () => { if (!document.hidden) reload(); };
    const t = setInterval(tick, everyMs);
    document.addEventListener("visibilitychange", tick);
    return () => { off(); clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [reload, everyMs]);
  return { data, error, reload };
}

/** Executa uma ação mostrando carregamento e o resultado. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const run = async (fn: () => Promise<unknown>, success = "Feito!") => {
    setBusy(true); setMsg(undefined);
    try { await fn(); if (success) setMsg({ ok: true, text: success }); return true; }
    catch (e: any) { setMsg({ ok: false, text: e.message }); return false; }
    finally { setBusy(false); }
  };
  const feedback = msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-500" : "text-red-500"}`}>{msg.text}</p>;
  return { busy, run, feedback };
}

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) =>
  <section className={`rounded-2xl border border-purple-500/20 bg-card p-4 backdrop-blur-md ${className}`}>{children}</section>;

export const Button = ({ ghost, danger, className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { ghost?: boolean; danger?: boolean }) =>
  <button type="button" {...p} className={`rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50 ${danger ? "bg-red-500 text-white" : ghost ? "border border-purple-500/30 text-fg" : "bg-gradient-to-r from-gold to-gold2 text-ink"} ${className}`} />;

export const Avatar = ({ src, size = 36 }: { src?: string; size?: number }) =>
  // eslint-disable-next-line @next/next/no-img-element
  src ? <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full bg-purple-900" /> : <span style={{ width: size, height: size }} className="shrink-0 rounded-full bg-purple-900" />;

export const State = ({ data, error, children }: { data: unknown; error: string; children: () => ReactNode }) =>
  data ? <>{error && <p role="alert" className="text-center text-xs text-red-500">{error}</p>}{children()}</>
  : error ? <Card><p className="text-red-500">{error}</p></Card>
  : <div role="status" aria-label="Carregando" className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-card" />)}</div>;

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-6 text-center text-sm text-muted">{children}</p>;

export type Field = { name: string; label: string; type?: "text" | "textarea" | "number" | "datetime-local" | "select"; options?: [string, string][]; required?: boolean; initial?: string };

export function Form({ fields, submit, onSubmit, success }: { fields: Field[]; submit: string; onSubmit: (v: Record<string, string>) => Promise<unknown>; success?: string }) {
  const { busy, run, feedback } = useAction();
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (await run(() => onSubmit(values), success)) form.reset();
  };
  return (
    <form onSubmit={send} className="space-y-3">
      {fields.map((f) => {
        const p = { name: f.name, required: f.required !== false, defaultValue: f.initial, className: "field" };
        return (
          <label key={f.name} className="block text-xs text-muted">{f.label}
            {f.type === "textarea" ? <textarea {...p} rows={4} /> : f.type === "select"
              ? <select {...p}>{f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              : <input {...p} type={f.type ?? (/^(password|current|key)$/.test(f.name) ? "password" : f.name === "email" ? "email" : "text")} />}
          </label>
        );
      })}
      <Button type="submit" disabled={busy} className="w-full">{submit}</Button>
      {feedback}
    </form>
  );
}

export const when = (s: string) => new Date(s).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export const names = (s: string) => s.split(/[\s,;]+/).filter(Boolean);
