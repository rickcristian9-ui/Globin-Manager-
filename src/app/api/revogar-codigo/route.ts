import { z } from "zod";
import { route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { fail, logAction, requireIssuer } from "@/lib/eb/core";

export const POST = route(z.object({ code: z.string().min(5).max(30) }), async ({ req, body }) => {
  const a = await requireIssuer(req);
  let query = db().from("up_codes").update({ revoked: true }).eq("code", body.code);
  if (!a.free) query = query.eq("created_by_id", a.robloxId!);
  if (!(await q<unknown[]>(query.select("code"))).length) throw fail(404, "Código não encontrado entre os que você pode revogar.");
  await logAction("up_codigo_revogado", { por: a.name, codigo: body.code });
});
