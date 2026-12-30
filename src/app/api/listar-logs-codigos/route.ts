import { bySigla, canTrain, EB_HIERARCHY } from "@/config/ebHierarchy";
import { route } from "@/lib/api";
import { db, q } from "@/lib/db";
import { requireIssuer } from "@/lib/eb/core";

export const dynamic = "force-dynamic";
export const GET = route(null, async ({ req }) => {
  const a = await requireIssuer(req);
  let codes = db().from("up_codes").select("*").order("created_at", { ascending: false }).limit(50);
  if (!a.free) codes = codes.eq("created_by_id", a.robloxId!);
  const list = await q<any[]>(codes);
  let reds = db().from("up_redemptions").select("*").order("created_at", { ascending: false }).limit(50);
  if (!a.free) reds = reds.in("code", list.length ? list.map((c) => c.code) : ["-"]);
  return {
    me: { name: a.name, free: a.free, full: a.full },
    ranks: EB_HIERARCHY.filter((r) => r.tierOrder > 0 && r.sigla !== "ADM" && (a.free || canTrain(a.me?.entry, bySigla(r.sigla)))).map((r) => ({ sigla: r.sigla, patente: r.patente })),
    codes: list,
    logs: await q(reds),
    wl: a.full ? await q(db().from("up_wl").select("*").order("username")) : null,
  };
});
