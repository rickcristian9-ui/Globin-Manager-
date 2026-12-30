import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { anonKey, configured, serviceKey, supabaseNames, supabaseUrl } from "@/lib/env";

export const dynamic = "force-dynamic";
const VERSION = "7";

/** Diagnóstico da instalação: responde só "ok ou não", nunca valores. */
export async function GET() {
  let banco = false, atualizado = false, erro = "";
  if (configured()) {
    try {
      const check = async (table: string) => (await db().from(table).select("*").limit(1)).error;
      const e = await check("system_settings");
      banco = !e;
      if (e) erro = /api key|jwt|unauthorized/i.test(e.message) ? "O Supabase recusou a chave secreta. Confira se ela é do MESMO projeto da URL."
        : /does not exist|schema cache/i.test(e.message) ? "Falta criar o banco: rode o supabase/schema.sql no SQL Editor."
        : /permission denied/i.test(e.message) ? "Sem permissão no banco: rode o supabase/schema.sql inteiro de novo."
        : e.message.slice(0, 160);
      atualizado = banco && !(await check("sanctions")) && !(await check("shifts")) && !(await check("up_codes"));
    } catch { erro = "Não consegui falar com o Supabase. Confira a SUPABASE_URL e se o projeto não está pausado."; }
  }
  return NextResponse.json({
    erro,
    versao: VERSION,
    // só os NOMES, para achar variável escrita errado; valores nunca saem do servidor
    nomes: supabaseNames(),
    // só o UP por código depende destes; o resto do site funciona sem eles
    up: [
      ["ROBLOX_OPEN_CLOUD_KEY (aplica o cargo no grupo)", !!(process.env.ROBLOX_OPEN_CLOUD_KEY || process.env.ROBLOX_OPEN_CLOUD_API_KEY)],
      ["ADMIN_PANEL_SECRET (opcional, 16+ caracteres)", (process.env.ADMIN_PANEL_SECRET?.length ?? 0) >= 16],
      ["OAuth do Roblox (opcional)", !!(process.env.ROBLOX_OAUTH_CLIENT_ID && process.env.ROBLOX_OAUTH_CLIENT_SECRET)],
    ],
    itens: [
      ["Endereço do Supabase (SUPABASE_URL)", !!supabaseUrl()],
      ["Chave secreta (sb_secret_ ou service_role)", !!serviceKey()],
      ["Chave pública (sb_publishable_ ou anon)", !!anonKey()],
      ["Banco criado (schema.sql)", banco],
      ["Banco atualizado para esta versão", atualizado],
    ],
  }, { headers: { "Cache-Control": "no-store" } });
}
