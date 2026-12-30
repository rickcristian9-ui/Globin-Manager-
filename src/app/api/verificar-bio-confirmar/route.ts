import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { BIO_COOKIE, fail, setProof, verifyMode } from "@/lib/eb/core";
import { getUser } from "@/lib/roblox";

export const POST = route(z.object({}), async ({ req }) => {
  if (verifyMode() !== "bio_or_oauth") throw fail(403, "A verificação pela bio está desativada.");
  await rateLimit(`upbioc:${clientIp(req)}`, 15, 600);
  const id = req.cookies.get(BIO_COOKIE)?.value;
  const s = id && z.string().uuid().safeParse(id).success
    ? await q<any>(db().from("verification_sessions").select("*").eq("id", id).eq("verified", false).gt("expires_at", new Date().toISOString()).maybeSingle())
    : null;
  if (!s) throw fail(410, "Código expirado. Gere um novo.");
  const user = await getUser(Number(s.roblox_id));
  if (!user.description.includes(s.code)) throw fail(422, "Código não encontrado na seção Sobre. Salve o perfil e tente novamente.");
  await q(db().from("verification_sessions").update({ verified: true }).eq("id", s.id));
  const res = setProof(NextResponse.json({ ok: true }), "bio", user.id);
  res.cookies.delete(BIO_COOKIE);
  return res;
});
