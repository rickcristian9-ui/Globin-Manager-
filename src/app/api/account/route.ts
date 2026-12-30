import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit, route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/password";
import { cookieOptions, SESSION_COOKIE, signJwt } from "@/lib/session";
import { discordConfigured } from "@/lib/discord";

const find = (id: string) => q<{ email: string; pass_hash: string } | null>(db().from("accounts").select("email,pass_hash").eq("profile_id", id).maybeSingle());
export const GET = route(null, async () => {
  const { user } = await requireUser();
  return { email: (await find(user.id))?.email ?? null, username: user.username, verified: user.roblox_id > 0, discord: !!user.discord_id, discordOn: discordConfigured(), special: user.special.filter((s) => s !== "PAINEL") };
});
export const PUT = route(z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(8).max(100), current: z.string().max(100).default("") }), async ({ body }) => {
  const { user } = await requireUser();
  await rateLimit(`account:${user.id}`, 5, 900);
  const acc = await find(user.id);
  if (acc && !checkPassword(body.current, acc.pass_hash)) throw new HttpError(403, "Senha atual incorreta.");
  await q(db().from("accounts").upsert({ profile_id: user.id, email: body.email, pass_hash: hashPassword(body.password) }, { onConflict: "profile_id" }));
  // trocar a senha derruba as sessões em outros aparelhos
  await q(db().from("profiles").update({ sessions_after: new Date().toISOString() }).eq("id", user.id));
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, signJwt(user.id, 7 * 86_400), cookieOptions(7 * 86_400));
  return res;
});
