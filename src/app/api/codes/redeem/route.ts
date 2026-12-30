import { z } from "zod";
import { clientIp, rateLimit, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";

export const POST = route(z.object({ code: z.string().trim().min(3).max(30) }), async ({ req, body }) => {
  const { user } = await requireUser();
  await rateLimit(`redeem:${user.id}`, 6, 600);
  await rateLimit(`redeemip:${clientIp(req)}`, 20, 600);
  return q(db().rpc("redeem", { p_user: user.id, p_code: body.code }));
});
