import { route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { can, resolvePermissions } from "@/lib/permissions";
import { nextRole } from "@/lib/orders";
import { getRoles } from "@/lib/ranks";

export const GET = route(null, async ({ params }) => {
  const { user, settings, perms } = await requireUser();
  const count = async (table: string, col: string, val: string) => (await db().from(table).select("*", { count: "exact", head: true }).eq(col, val)).count ?? 0;
  switch (params.view) {
    case "me": {
      const next = user.rank_number > 0 ? await nextRole(settings, user.rank_number).catch(() => undefined) : undefined;
      const unread = (await db().from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("is_read", false)).count ?? 0;
      return { user, perms, base: resolvePermissions(settings.permissions), unread, pending: await count("rank_requests", "user_id", user.id), next: next ? { name: next.name, rank: next.rank } : null, links: { discord: settings.discord_invite, official: settings.official_channel } };
    }
    case "dashboard": {
      const event = await q(db().from("events").select("*,host:profiles!events_host_id_fkey(username),event_confirmations(user_id)")
        .gte("starts_at", new Date(Date.now() - 3_600_000).toISOString()).order("starts_at").limit(1).maybeSingle());
      const exact = { count: "exact" as const, head: true };
      const live = {
        online: (await db().from("profiles").select("id", exact).gt("last_seen_at", new Date(Date.now() - 150_000).toISOString())).count ?? 0,
        onDuty: (await db().from("shifts").select("id", exact).is("ended_at", null).gt("started_at", new Date(Date.now() - 6 * 3_600_000).toISOString())).count ?? 0,
        members: (await db().from("profiles").select("id", exact).eq("blocked", false)).count ?? 0,
      };
      return { live, event, me: user.id, referrals: await count("profiles", "referred_by", user.id), goal: settings.referral_goal, limit: settings.referral_limit, code: user.referral_code };
    }
    case "referrals":
      return { list: await q(db().from("profiles").select("username,role_name,created_at").eq("referred_by", user.id).order("created_at", { ascending: false })), goal: settings.referral_goal, limit: settings.referral_limit, code: user.referral_code };
    case "history":
      return { list: await q(db().from("action_logs").select("*").eq("target_roblox_id", user.roblox_id).in("action_type", ["promocao", "rebaixamento"]).order("created_at", { ascending: false })) };
    case "ranking":
      return { list: await q(db().from("ranking").select("*").gt("rank_number", 0).order("pontos", { ascending: false }).limit(50)) };
    case "hierarchy":
      return { roles: (await getRoles(settings)).reverse(), divisions: settings.divisions.map((d) => ({ name: d.name })) };
    case "logs":
      if (!can(user.rank_number, "logs.view", perms)) throw new HttpError(403, "Sem acesso aos registros.");
      return { list: await q(db().from("action_logs").select("*,actor:profiles!action_logs_actor_id_fkey(username)").order("created_at", { ascending: false }).limit(500)) };
    case "stats": {
      if (!can(user.rank_number, "stats.view", perms)) throw new HttpError(403, "Sem acesso às estatísticas.");
      const since = new Date(Date.now() - 56 * 86_400_000).toISOString();
      const dates = async (table: string, col: string, extra?: [string, string]) => {
        let query = db().from(table).select(col).gte(col, since).limit(10000);
        if (extra) query = query.eq(extra[0], extra[1]);
        return (await q<Record<string, string>[]>(query)).map((r) => Date.parse(r[col]!)).filter((t) => t <= Date.now());
      };
      const sets = {
        promocoes: await dates("action_logs", "created_at", ["action_type", "promocao"]),
        recrutas: await dates("profiles", "created_at"),
        mensagens: await dates("messages", "created_at"),
        treinos: await dates("events", "starts_at", ["type", "treino"]),
      };
      const weeks = Array.from({ length: 8 }, (_, i) => {
        const end = Date.now() - (7 - i) * 7 * 86_400_000, start = end - 7 * 86_400_000;
        const n = (a: number[]) => a.filter((t) => t > start && t <= end).length;
        return { semana: new Date(end).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), promocoes: n(sets.promocoes), recrutas: n(sets.recrutas), mensagens: n(sets.mensagens), treinos: n(sets.treinos) };
      });
      return { weeks };
    }
    default: throw new HttpError(404, "Não encontrado.");
  }
});
