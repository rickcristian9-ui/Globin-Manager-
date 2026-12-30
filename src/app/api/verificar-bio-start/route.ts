import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { BIO_COOKIE, fail, verifyMode } from "@/lib/eb/core";
import { findUsers, getAvatar } from "@/lib/roblox";
import { cookieOptions, verificationCode } from "@/lib/session";

export const POST = route(z.object({ username: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, "Username inválido") }), async ({ req, body }) => {
  if (verifyMode() !== "bio_or_oauth") throw fail(403, "A verificação pela bio está desativada.");
  await rateLimit(`upbio:${clientIp(req)}`, 8, 600);
  const user = (await findUsers([body.username])).get(body.username.toLowerCase());
  if (!user) throw fail(404, "Esse usuário não existe no Roblox.");
  const code = verificationCode();
  const s = await q<{ id: string }>(db().from("verification_sessions").insert({ roblox_id: user.id, username: user.name, code, expires_at: new Date(Date.now() + 600_000).toISOString() }).select("id").single());
  const res = NextResponse.json({ userId: user.id, username: user.name, displayName: user.displayName, avatar: await getAvatar(user.id).catch(() => ""), code });
  res.cookies.set(BIO_COOKIE, s.id, cookieOptions(600));
  return res;
});
