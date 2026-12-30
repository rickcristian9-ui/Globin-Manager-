import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";

/** Efetivo: nunca inclui e-mail nem dados de login. */
export const GET = route(null, async () => {
  const { user } = await requireUser();
  const members = await q<any[]>(db().from("profiles").select("id,username,avatar_url,rank_number,role_name,role_tag,special,medals(medal),sanctions:sanctions!sanctions_user_id_fkey(type,revoked),divisions:division_members!division_members_profile_id_fkey(division,level)").eq("blocked", false).order("rank_number", { ascending: false }).limit(500));
  const stats = await q<{ id: string; presencas: number }[]>(db().from("ranking").select("id,presencas").limit(1000));
  const shifts = await q<{ user_id: string; started_at: string; ended_at: string }[]>(db().from("shifts").select("user_id,started_at,ended_at").not("ended_at", "is", null).order("started_at", { ascending: false }).limit(5000));
  for (const m of members) {
    m.presences = stats.find((s) => s.id === m.id)?.presencas ?? 0;
    m.hours = Math.round(shifts.filter((s) => s.user_id === m.id).reduce((t, s) => t + Date.parse(s.ended_at) - Date.parse(s.started_at), 0) / 3_600_000);
    // punições são visíveis só para o próprio militar
    m.sanctions = m.id === user.id ? m.sanctions.filter((s: any) => !s.revoked) : [];
    m.special = m.special.filter((s: string) => s !== "PAINEL");
  }
  return { members, me: user.id };
});
