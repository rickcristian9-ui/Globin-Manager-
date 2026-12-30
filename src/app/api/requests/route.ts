import { z } from "zod";
import { rateLimit, route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { discordConfigured } from "@/lib/discord";
import { discordEmbed, notifyMany } from "@/lib/notify";
import { getRoles } from "@/lib/ranks";

export const GET = route(null, async () => {
  const { user, settings } = await requireUser();
  return {
    roles: (await getRoles(settings)).filter((r) => r.rank > user.rank_number),
    mine: await q(db().from("rank_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10)),
    needsDiscord: discordConfigured() && !user.discord_id,
  };
});
export const POST = route(z.object({ rank: z.number().int().min(1).max(255), reason: z.string().trim().min(5).max(500) }), async ({ body }) => {
  const { user, settings } = await requireUser();
  await rateLimit(`request:${user.id}`, 3, 3600);
  if (discordConfigured() && !user.discord_id) throw new HttpError(403, "Verifique o seu Discord em Minha Conta antes de solicitar.");
  const role = (await getRoles(settings)).find((r) => r.rank === body.rank && r.rank > user.rank_number);
  if (!role) throw new HttpError(400, "Escolha uma patente acima da sua.");
  if (await q(db().from("rank_requests").select("id").eq("user_id", user.id).eq("status", "Pendente").maybeSingle())) throw new HttpError(409, "Você já tem uma solicitação pendente.");
  await q(db().from("rank_requests").insert({ user_id: user.id, rank: body.rank, reason: body.reason }));
  const staff = await q<{ id: string }[]>(db().from("profiles").select("id").overlaps("special", ["WL", "PAINEL"]).limit(100));
  await notifyMany(staff.map((s) => s.id), "Nova solicitação de patente", `${user.username} pede ${role.name}.`, "/criador");
  await discordEmbed(settings.discord_webhook, "📨 Solicitação de patente", 0x38bdf8, [["Militar", user.username], ["Pede", role.name], ["Motivo", body.reason]]);
});
