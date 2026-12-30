import { route } from "@/lib/api";
import { requireOwner } from "@/lib/creator";
import { db, q } from "@/lib/db";
import { clearSettingsCache, settingsSchema } from "@/lib/settings";

export const GET = route(null, async () => {
  const { settings } = await requireOwner();
  // segredos nunca voltam ao navegador
  return {
    settings: { ...settings, discord_webhook: "" },
    status: { webhook: !!settings.discord_webhook, openCloud: !!(process.env.ROBLOX_OPEN_CLOUD_KEY || process.env.ROBLOX_OPEN_CLOUD_API_KEY), oauth: !!process.env.ROBLOX_OAUTH_CLIENT_ID },
  };
});
export const PUT = route(settingsSchema.partial().strict(), async ({ body }) => {
  const { actorId } = await requireOwner();
  const patch = { ...body };
  if (!patch.discord_webhook) delete patch.discord_webhook;
  const rows = Object.entries(patch).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
  if (rows.length) await q(db().from("system_settings").upsert(rows));
  clearSettingsCache();
  await q(db().from("action_logs").insert({ actor_id: actorId, action_type: "configuracoes", metadata: { chaves: Object.keys(patch) } }));
});
