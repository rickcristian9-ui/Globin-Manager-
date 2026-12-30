import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serviceKey, supabaseUrl } from "./env";

let client: SupabaseClient | undefined;
export function db(): SupabaseClient {
  client ??= createClient(supabaseUrl(), serviceKey(), {
    auth: { persistSession: false },
    global: { fetch: (u, i) => fetch(u, { ...i, cache: "no-store" }) },
  });
  return client;
}

/** Desembrulha { data, error } do Supabase. */
export async function q<T = any>(query: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) {
    if (error.code === "P0001") throw Object.assign(new Error(error.message), { status: 400 });
    if (error.code === "23505") throw Object.assign(new Error("Registro duplicado."), { status: 409 });
    throw new Error(error.message);
  }
  return data as T;
}

/** Sinal sem conteúdo: os clientes recarregam pela API autenticada. */
export async function ping(topic: string): Promise<void> {
  const k = serviceKey();
  await fetch(`${supabaseUrl()}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: { apikey: k, ...(k.startsWith("eyJ") ? { authorization: `Bearer ${k}` } : {}), "content-type": "application/json" },
    body: JSON.stringify({ messages: [{ topic, event: "ping", payload: {} }] }),
  }).catch(() => undefined);
}
