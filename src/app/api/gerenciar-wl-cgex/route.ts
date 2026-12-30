import { z } from "zod";
import { route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { fail, logAction, requireIssuer } from "@/lib/eb/core";
import { findUsers } from "@/lib/roblox";

export const POST = route(z.object({ action: z.enum(["add", "remove"]), username: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, "Username inválido") }), async ({ req, body }) => {
  const a = await requireIssuer(req);
  if (!a.full) throw fail(403, "Só o painel do Criador ou a chave admin gerenciam a WL.");
  const user = (await findUsers([body.username])).get(body.username.toLowerCase());
  if (!user) throw fail(404, "Esse usuário não existe no Roblox.");
  if (body.action === "add") await q(db().from("up_wl").upsert({ roblox_id: user.id, username: user.name }));
  else await q(db().from("up_wl").delete().eq("roblox_id", user.id));
  await logAction(`up_wl_${body.action}`, { por: a.name }, { id: user.id, username: user.name });
});
