import { z } from "zod";
import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";

export const GET = route(null, async ({ req }) => {
  await requireUser();
  const cat = z.enum(["regra", "novidade", "ajuda"]).parse(req.nextUrl.searchParams.get("category"));
  return { docs: await q(db().from("documents").select("*").eq("category", cat).order("updated_at", { ascending: false })) };
});
export const PUT = route(z.object({ id: z.string().uuid().optional(), category: z.enum(["regra", "novidade", "ajuda"]), title: z.string().min(2).max(100), body: z.string().min(1).max(20000) }), async ({ body }) => {
  const { user } = await requireUser("docs.edit", true);
  await q(db().from("documents").upsert({ ...body, updated_at: new Date().toISOString() }));
  await q(db().from("action_logs").insert({ actor_id: user.id, action_type: "documento_editado", metadata: { title: body.title } }));
});
