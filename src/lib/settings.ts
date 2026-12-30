import "server-only";
import { z } from "zod";
import { db, q } from "./db";
import { DISCORD_INVITE } from "./discord";
import { DEFAULT_HIERARCHY } from "./hierarchy";

const roleRef = z.object({ name: z.string().min(1).max(60), groupId: z.number().int().positive(), roleId: z.string().regex(/^\d+$/), price: z.number().int().min(0) });
const url = z.union([z.literal(""), z.string().url().startsWith("https://")]);

export const settingsSchema = z.object({
  group_id: z.number().int().min(0),
  training_max_steps: z.number().int().min(1).max(5),
  hierarchy: z.array(z.object({ rank: z.number().int().min(1).max(255), name: z.string().min(1).max(60) })).min(1).max(100)
    .refine((h) => new Set(h.map((r) => r.rank)).size === h.length, "ranks repetidos"),
  discord_webhook: z.union([z.literal(""), z.string().regex(/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//)]),
  discord_invite: url,
  official_channel: url,
  permissions: z.record(z.number().int().min(1).max(255)),
  discount_percent: z.number().int().min(0).max(90),
  discount_until: z.string(),
  divisions: z.array(roleRef).max(50),
  vip_price: z.number().int().min(0),
  vip_days: z.number().int().min(1).max(365),
  attendance_reward: z.number().int().min(0).max(10000),
  referral_goal: z.number().int().min(1).max(100),
  referral_limit: z.number().int().min(0).max(100),
});
export type Settings = z.infer<typeof settingsSchema>;

// cache curto: evita uma consulta a cada requisição
let memo: { at: number; rows: { key: string; value: unknown }[] } | undefined;
export const clearSettingsCache = () => { memo = undefined; };

export async function getSettings(): Promise<Settings> {
  if (!memo || Date.now() - memo.at > 10_000) memo = { at: Date.now(), rows: await q(db().from("system_settings").select("key,value")) };
  const rows = memo.rows;
  const defaults: Settings = {
    group_id: Number(process.env.ROBLOX_GROUP_ID ?? 0), discord_webhook: process.env.DISCORD_WEBHOOK_URL ?? "",
    discord_invite: DISCORD_INVITE, official_channel: "", permissions: {}, discount_percent: 0, discount_until: "",
    divisions: [], vip_price: 500, vip_days: 30,
    attendance_reward: 10, referral_goal: 5, referral_limit: 3, hierarchy: DEFAULT_HIERARCHY, training_max_steps: 1,
  };
  return { ...defaults, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) } as Settings;
}
