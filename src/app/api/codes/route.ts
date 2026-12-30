import { z } from "zod";
import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";

export const GET = route(null, async () => {
  await requireUser("codes.manage");
  return { codes: await q(db().from("redeem_codes").select("*").order("code")) };
});
const schema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{6,30}$/, "6 a 30 letras, números ou hífen"),
  reward_type: z.enum(["up_rank", "globincoin", "desconto"]), reward_value: z.number().int().min(1).max(100000),
  max_uses: z.number().int().min(1).max(10000), expires_at: z.string().datetime({ offset: true }).nullable(),
});
export const POST = route(schema, async ({ body }) => {
  const { user } = await requireUser("codes.manage", true);
  await q(db().from("redeem_codes").insert({ ...body, created_by: user.id }));
  await q(db().from("action_logs").insert({ actor_id: user.id, action_type: "codigo_criado", metadata: body }));
});
