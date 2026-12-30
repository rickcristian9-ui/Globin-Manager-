import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { oauth, pkce } from "@/lib/eb/core";
import { cookieOptions } from "@/lib/session";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const o = oauth();
  if (!o) return NextResponse.redirect(new URL(`/up?erro=${encodeURIComponent("Login OAuth ainda não configurado. Use o código na bio.")}`, req.url));
  const state = randomBytes(16).toString("hex");
  const { verifier, challenge } = pkce();
  const res = NextResponse.redirect(`https://apis.roblox.com/oauth/v1/authorize?${new URLSearchParams({ client_id: o.id, redirect_uri: o.redirect, scope: "openid profile", response_type: "code", state, code_challenge: challenge, code_challenge_method: "S256" })}`);
  res.cookies.set("gm_state", `${state}.${verifier}`, cookieOptions(600));
  return res;
}
