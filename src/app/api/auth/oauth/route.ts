import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { loginRoblox } from "@/lib/login";
import { cookieOptions } from "@/lib/session";

/** OAuth 2.0 opcional. Sem ?code inicia o fluxo; com ?code conclui. */
export async function GET(req: NextRequest) {
  const { ROBLOX_OAUTH_CLIENT_ID: id, ROBLOX_OAUTH_CLIENT_SECRET: secret, NEXT_PUBLIC_APP_URL: app } = process.env;
  const fail = (m: string) => NextResponse.redirect(new URL(`/login?erro=${encodeURIComponent(m)}`, req.url));
  if (!id || !secret || !app) return fail("Login OAuth não configurado.");
  const redirect = `${app}/api/auth/oauth`;
  const code = req.nextUrl.searchParams.get("code");
  if (!code) {
    const state = randomBytes(16).toString("hex");
    const res = NextResponse.redirect(`https://apis.roblox.com/oauth/v1/authorize?${new URLSearchParams({ client_id: id, redirect_uri: redirect, scope: "openid profile", response_type: "code", state })}`);
    res.cookies.set("gm_state", state, cookieOptions(600));
    return res;
  }
  try {
    if (req.nextUrl.searchParams.get("state") !== req.cookies.get("gm_state")?.value) return fail("Sessão OAuth inválida.");
    const t = await fetch("https://apis.roblox.com/oauth/v1/token", { method: "POST", body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: "authorization_code", code, redirect_uri: redirect }) }).then((r) => r.json());
    const info = await fetch("https://apis.roblox.com/oauth/v1/userinfo", { headers: { authorization: `Bearer ${t.access_token}` } }).then((r) => r.json());
    if (!info.sub) return fail("O Roblox não confirmou a conta.");
    const done = await loginRoblox(Number(info.sub));
    const res = NextResponse.redirect(new URL("/", app));
    for (const c of done.cookies.getAll()) res.cookies.set(c);
    return res;
  } catch (e: any) { return fail(e.message); }
}
