import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { findUsers, getAvatar } from "@/lib/roblox";
import { cookieOptions, verificationCode, VERIFY_COOKIE } from "@/lib/session";

const username = z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, "Username inválido");
export const POST = route(z.object({ username, ref: username.optional() }), async ({ req, body }) => {
  await rateLimit(`start:${clientIp(req)}`, 8, 600);
  const user = (await findUsers([body.username])).get(body.username.toLowerCase());
  if (!user) throw Object.assign(new Error("Esse usuário não existe no Roblox."), { status: 404 });
  const code = verificationCode();
  const session = await q<{ id: string }>(db().from("verification_sessions").insert({
    roblox_id: user.id, username: user.name, code, ref: body.ref, expires_at: new Date(Date.now() + 600_000).toISOString(),
  }).select("id").single());
  const res = NextResponse.json({ userId: user.id, username: user.name, displayName: user.displayName, avatar: await getAvatar(user.id), code });
  // o código só pode ser confirmado pelo mesmo navegador que o pediu
  res.cookies.set(VERIFY_COOKIE, session.id, cookieOptions(600));
  return res;
});
