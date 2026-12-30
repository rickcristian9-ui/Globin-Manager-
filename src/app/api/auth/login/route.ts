import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/password";
import { cookieOptions, SESSION_COOKIE, signJwt } from "@/lib/session";

export const POST = route(z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().max(100) }), async ({ req, body }) => {
  await rateLimit(`login:${clientIp(req)}`, 15, 900);
  await rateLimit(`login:${body.email}`, 8, 900);
  const acc = await q<{ profile_id: string; pass_hash: string } | null>(db().from("accounts").select("profile_id,pass_hash").eq("email", body.email).maybeSingle());
  // mesmo custo e mesma mensagem exista ou não a conta
  const ok = checkPassword(body.password, acc?.pass_hash ?? hashPassword("x"));
  if (!acc || !ok) throw new HttpError(401, "E-mail ou senha incorretos.");
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, signJwt(acc.profile_id, 7 * 86_400), cookieOptions(7 * 86_400));
  return res;
});
