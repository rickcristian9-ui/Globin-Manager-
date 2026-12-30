import { NextResponse } from "next/server";
import { anonKey, isSecretKey, supabaseUrl } from "@/lib/env";

export const dynamic = "force-dynamic";
/** Só valores públicos (a chave anon não lê nada: o RLS bloqueia). */
export async function GET() {
  const key = anonKey();
  return NextResponse.json({ url: supabaseUrl(), key: isSecretKey(key) ? "" : key }, { headers: { "Cache-Control": "no-store" } });
}
