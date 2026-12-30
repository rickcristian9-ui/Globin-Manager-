import { NextResponse, type NextRequest } from "next/server";
import { oauth, setProof } from "@/lib/eb/core";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const o = oauth();
  const back = (erro?: string) => {
    const res = NextResponse.redirect(new URL(erro ? `/up?erro=${encodeURIComponent(erro)}` : "/up", o?.app ?? req.url));
    res.cookies.delete("gm_state");
    return res;
  };
  if (!o) return back("Login OAuth não configurado.");
  const [state, verifier] = (req.cookies.get("gm_state")?.value ?? "").split(".");
  const code = req.nextUrl.searchParams.get("code");
  if (!code || !state || req.nextUrl.searchParams.get("state") !== state) return back("Sessão OAuth inválida. Tente de novo.");
  try {
    const t = await fetch("https://apis.roblox.com/oauth/v1/token", { method: "POST", cache: "no-store", body: new URLSearchParams({ client_id: o.id, client_secret: o.secret, grant_type: "authorization_code", code, redirect_uri: o.redirect, code_verifier: verifier! }) }).then((r) => r.json());
    const info = await fetch("https://apis.roblox.com/oauth/v1/userinfo", { cache: "no-store", headers: { authorization: `Bearer ${t.access_token}` } }).then((r) => r.json());
    if (!/^\d+$/.test(info.sub ?? "")) return back("O Roblox não confirmou a conta.");
    return setProof(back(), "oauth", Number(info.sub));
  } catch (e) {
    console.error(e);
    return back("Falha ao falar com o Roblox.");
  }
}
