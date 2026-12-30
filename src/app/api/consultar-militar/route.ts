import { z } from "zod";
import { bySigla, cdpRemainingMs, EB_HIERARCHY } from "@/config/ebHierarchy";
import { clientIp, rateLimit, route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { fail, militar } from "@/lib/eb/core";
import { findUsers } from "@/lib/roblox";

/** Consulta pública (somente leitura): não serve como verificação. */
export const POST = route(z.object({ username: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, "Username inválido"), preview: z.boolean().optional() }), async ({ req, body }) => {
  await rateLimit(`consulta:${clientIp(req)}`, 20, 600);
  const user = (await findUsers([body.username])).get(body.username.toLowerCase());
  if (!user) throw fail(404, "Esse usuário não existe no Roblox.");
  const m = await militar(user.id);
  const last = await q<{ created_at: string } | null>(db().from("up_redemptions").select("created_at").eq("roblox_id", user.id).eq("status", "ok").order("created_at", { ascending: false }).limit(1).maybeSingle());
  const next = EB_HIERARCHY.filter((r) => r.rank > m.rank && r.tierOrder > 0).sort((a, b) => a.rank - b.rank)[0];
  const entry = m.entry ?? bySigla("C");
  const wait = next ? cdpRemainingMs(last?.created_at, next.cdpHours) : 0;
  return { ...m, entry, next: next ?? null, cdpUntil: wait ? new Date(Date.now() + wait).toISOString() : null };
});
