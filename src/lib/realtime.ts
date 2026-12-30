"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Uma única conexão em tempo real; a configuração pública vem do servidor. */
let client: Promise<SupabaseClient | null> | undefined;
const topics = new Map<string, Set<() => void>>();

const connect = () => (client ??= fetch("/api/config", { cache: "no-store" })
  .then((r) => r.json())
  .then((c) => (c.url && c.key ? createClient(c.url, c.key, { auth: { persistSession: false } }) : null))
  .catch(() => { client = undefined; return null; }));

export function subscribe(topic: string, fn: () => void): () => void {
  let set = topics.get(topic);
  if (!set) {
    const listeners = (set = new Set());
    topics.set(topic, listeners);
    connect().then((sb) => sb?.channel(topic).on("broadcast", { event: "ping" }, () => listeners.forEach((l) => l())).subscribe());
  }
  set.add(fn);
  return () => { set!.delete(fn); };
}
