import "server-only";
import { db, ping, q } from "./db";

export async function notify(userId: string, title: string, body: string, link?: string) {
  await q(db().from("notifications").insert({ user_id: userId, title, body, link }));
  await ping(`user:${userId}`);
}

/** Um único insert para vários destinatários. */
export async function notifyMany(userIds: string[], title: string, body: string, link?: string) {
  if (!userIds.length) return;
  await q(db().from("notifications").insert(userIds.map((user_id) => ({ user_id, title, body, link }))));
  await Promise.all(userIds.map((id) => ping(`user:${id}`)));
}

export async function discordEmbed(webhook: string, title: string, color: number, fields: [string, string][], thumbnail?: string) {
  if (!webhook) return;
  const res = await fetch(webhook, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      username: "GLOBIN MANAGER",
      allowed_mentions: { parse: [] },
      embeds: [{
        title, color, timestamp: new Date().toISOString(),
        thumbnail: thumbnail ? { url: thumbnail } : undefined,
        fields: fields.map(([name, value]) => ({ name, value: value.slice(0, 1000) || "—", inline: name !== "Motivo" })),
        footer: { text: "Exército Brasileiro do Globin" },
      }],
    }),
    signal: AbortSignal.timeout(8000),
  }).catch((e) => console.warn("Discord:", e));
  if (res && !res.ok) console.warn("Discord respondeu", res.status);
}
