import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { loginRoblox } from "@/lib/login";
import { getUser } from "@/lib/roblox";
import { SESSION_COOKIE, verifyJwt, VERIFY_COOKIE } from "@/lib/session";

export const POST = route(z.object({}), async ({ req }) => {
  await rateLimit(`confirm:${clientIp(req)}`, 15, 600);
  const id = req.cookies.get(VERIFY_COOKIE)?.value;
  const s = id && z.string().uuid().safeParse(id).success
    ? await q<any>(db().from("verification_sessions").select("*").eq("id", id).eq("verified", false).gt("expires_at", new Date().toISOString()).maybeSingle())
    : null;
  if (!s) throw Object.assign(new Error("Código expirado. Gere um novo."), { status: 410 });
  const user = await getUser(Number(s.roblox_id));
  if (!user.description.includes(s.code)) throw Object.assign(new Error("Código não encontrado na seção Sobre. Salve o perfil e tente novamente."), { status: 422 });
  const res = await loginRoblox(user.id, s.ref, verifyJwt(req.cookies.get(SESSION_COOKIE)?.value));
  await q(db().from("verification_sessions").update({ verified: true }).eq("id", s.id));
  res.cookies.delete(VERIFY_COOKIE);
  return res;
});
