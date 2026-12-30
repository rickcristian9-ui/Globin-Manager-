import { randomBytes } from "node:crypto";
import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { fail, groupRole, logAction, mayIssue, requireIssuer } from "@/lib/eb/core";
import { findUsers } from "@/lib/roblox";

const schema = z.object({
  sigla: z.string().min(1).max(8), username: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/).or(z.literal("")).optional(),
  maxUses: z.number().int().min(1).max(500), hours: z.number().int().min(1).max(720),
});
export const POST = route(schema, async ({ req, body }) => {
  const a = await requireIssuer(req);
  await rateLimit(`gerar:${a.robloxId ?? clientIp(req)}`, 30, 600);
  const { entry } = await groupRole(body.sigla);
  if (!mayIssue(a, entry.sigla)) throw fail(403, "Sua patente não pode emitir UP para essa patente.");
  let target: number | null = null;
  if (body.username) {
    target = (await findUsers([body.username])).get(body.username.toLowerCase())?.id ?? null;
    if (!target) throw fail(404, "Esse usuário não existe no Roblox.");
    if (target === a.robloxId && !a.free) throw fail(403, "Você não pode emitir UP para si mesmo.");
  }
  // código de vários usos só para quem tem patente livre
  if (!a.free && (body.maxUses !== 1 || !target)) throw fail(403, "Seu código precisa ser de uso único e para um militar específico.");
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code = `EB-${[...randomBytes(10)].map((b) => abc[b % abc.length]).join("")}`;
  const expires_at = new Date(Date.now() + body.hours * 3_600_000).toISOString();
  await q(db().from("up_codes").insert({ code, sigla: entry.sigla, target_roblox_id: target, max_uses: body.maxUses, free: a.free, created_by: a.name, created_by_id: a.robloxId, expires_at }));
  await logAction("up_codigo_gerado", { por: a.name, sigla: entry.sigla, livre: a.free, para: body.username || "qualquer" });
  return { code, sigla: entry.sigla, expires_at };
});
