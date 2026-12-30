import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { findProfileByName, isInternal } from "@/lib/ranks";
import { cookieOptions, SESSION_COOKIE, signJwt } from "@/lib/session";
import { getSettings } from "@/lib/settings";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(120), password: z.string().min(8, "mínimo 8 caracteres").max(100), username: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, "nick inválido") });
export const POST = route(schema, async ({ req, body }) => {
  await rateLimit(`register:${clientIp(req)}`, 5, 3600);
  if (!isInternal(await getSettings())) throw new HttpError(403, "Entre pelo Roblox e depois crie a senha em Minha Conta.");
  if (await findProfileByName(body.username)) throw new HttpError(409, "Esse nick já tem conta. Se é seu, entre pela verificação do Roblox.");
  if (await q(db().from("accounts").select("email").eq("email", body.email).maybeSingle())) throw new HttpError(409, "E-mail já cadastrado.");
  // roblox_id negativo = nick ainda não verificado
  const p = await q<{ id: string }>(db().from("profiles").insert({
    roblox_id: -randomInt(1, 2 ** 47), username: body.username, display_name: body.username,
    referral_code: `${body.username.toLowerCase()}_${randomInt(1000, 9999)}`, rank_number: 1, role_name: "Civil", role_tag: "C",
  }).select("id").single());
  await q(db().from("accounts").insert({ profile_id: p.id, email: body.email, pass_hash: hashPassword(body.password) }));
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, signJwt(p.id, 7 * 86_400), cookieOptions(7 * 86_400));
  return res;
});
