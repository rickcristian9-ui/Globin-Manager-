import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { DISCORD_INVITE, discordConfigured } from "@/lib/discord";
import { cookieOptions } from "@/lib/session";

/** Confirma que a conta está no servidor do Discord do Exército. */
export async function GET(req: NextRequest) {
  const app = (process.env.NEXT_PUBLIC_APP_URL || process.env.URL || "").replace(/\/+$/, "");
  const back = (msg: string) => NextResponse.redirect(new URL(`/conta?discord=${encodeURIComponent(msg)}`, req.url));
  if (!discordConfigured()) return back("A verificação do Discord ainda não foi configurada.");
  try {
    const { user } = await requireUser();
    const redirect = `${app}/api/auth/discord`;
    const code = req.nextUrl.searchParams.get("code");
    if (!code) {
      const state = randomBytes(16).toString("hex");
      const res = NextResponse.redirect(`https://discord.com/oauth2/authorize?${new URLSearchParams({ client_id: process.env.DISCORD_CLIENT_ID!, redirect_uri: redirect, response_type: "code", scope: "identify guilds", state })}`);
      res.cookies.set("gm_dstate", state, cookieOptions(600));
      return res;
    }
    if (req.nextUrl.searchParams.get("state") !== req.cookies.get("gm_dstate")?.value) return back("Sessão expirada, tente de novo.");
    const token = await fetch("https://discord.com/api/v10/oauth2/token", { method: "POST", body: new URLSearchParams({ client_id: process.env.DISCORD_CLIENT_ID!, client_secret: process.env.DISCORD_CLIENT_SECRET!, grant_type: "authorization_code", code, redirect_uri: redirect }) }).then((r) => r.json());
    const api = (path: string) => fetch(`https://discord.com/api/v10/${path}`, { headers: { authorization: `Bearer ${token.access_token}` } }).then((r) => r.json());
    const [me, guilds] = [await api("users/@me"), await api("users/@me/guilds")];
    const guildId = process.env.DISCORD_GUILD_ID || (await fetch(`https://discord.com/api/v10/invites/${DISCORD_INVITE.split("/").pop()}`).then((r) => r.json())).guild?.id;
    if (!me.id || !Array.isArray(guilds) || !guildId) return back("O Discord não respondeu como esperado.");
    if (!guilds.some((g: { id: string }) => g.id === guildId)) return back("Entre no servidor do Exército e verifique de novo.");
    await q(db().from("profiles").update({ discord_id: me.id }).eq("id", user.id));
    return back("Discord verificado!");
  } catch (e: any) {
    return back(e.status === 409 ? "Esse Discord já está em outra conta." : "Não foi possível verificar.");
  }
}
