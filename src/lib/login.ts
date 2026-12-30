import "server-only";
import { NextResponse } from "next/server";
import { syncProfile, HttpError, type Profile } from "./auth";
import { db, q } from "./db";
import { findProfileByName, isInternal } from "./ranks";
import { notify } from "./notify";
import { getGroupRole, getUser } from "./roblox";
import { cookieOptions, SESSION_COOKIE, signJwt } from "./session";
import { getSettings } from "./settings";

/** Chamado somente depois de provada a posse da conta (bio ou OAuth). */
export async function loginRoblox(robloxId: number, ref?: string | null, linkProfileId?: string | null) {
  const settings = await getSettings();
  if (!isInternal(settings) && !(await getGroupRole(robloxId, settings.group_id))) throw new HttpError(403, `Você não está no grupo oficial. Entre em https://www.roblox.com/communities/${settings.group_id} e tente de novo.`);
  const u = await getUser(robloxId);
  let p = await q<Profile | null>(db().from("profiles").select("*").eq("roblox_id", robloxId).maybeSingle());
  // conta criada por e-mail confirmando o nick: mantém patente e histórico
  if (linkProfileId) {
    const mine = await q<Profile | null>(db().from("profiles").select("*").eq("id", linkProfileId).maybeSingle());
    if (mine && mine.roblox_id < 0) {
      if (p) throw new HttpError(409, "Esse Roblox já tem outra conta. Saia e entre por ele.");
      p = await q<Profile>(db().from("profiles").update({ roblox_id: robloxId }).eq("id", mine.id).select().single());
    }
  }
  // o dono verdadeiro do nick tem prioridade sobre quem só o digitou
  const squatter = await findProfileByName(u.name);
  if (squatter && squatter.roblox_id < 0 && squatter.id !== p?.id) await q(db().from("profiles").update({ username: `${u.name}_naoverificado${-squatter.roblox_id % 10000}` }).eq("id", squatter.id));
  const isNew = !p;
  const referrer = isNew && ref ? await q<Profile | null>(db().from("profiles").select("*").eq("referral_code", ref.toLowerCase()).maybeSingle()) : null;
  const names = { username: u.name, display_name: u.displayName };
  // código de indicação = username; sufixo se um nome antigo já o ocupa
  const taken = isNew && (await q<unknown | null>(db().from("profiles").select("id").eq("referral_code", u.name.toLowerCase()).maybeSingle()));
  p = await q<Profile>(isNew
    ? db().from("profiles").insert({ ...names, ...(isInternal(settings) ? { rank_number: 1, role_name: "Civil", role_tag: "C" } : {}), roblox_id: robloxId, referral_code: u.name.toLowerCase() + (taken ? `_${robloxId}` : ""), referred_by: referrer?.id }).select().single()
    : db().from("profiles").update(names).eq("id", p!.id).select().single());
  p = await syncProfile(p, settings);
  if (referrer) await rewardReferral(referrer.id, settings.referral_goal, settings.referral_limit);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, signJwt(p.id, 7 * 86_400), cookieOptions(7 * 86_400));
  return res;
}

async function rewardReferral(userId: string, goal: number, limit: number) {
  const { count } = await db().from("profiles").select("id", { count: "exact", head: true }).eq("referred_by", userId);
  const n = (count ?? 0) / goal;
  if (!count || !Number.isInteger(n) || n > limit) return;
  await q(db().from("orders").insert({ user_id: userId, item_type: "up_indicacao", item_name: `UP por indicação #${n}`, item_ref: String(n) }));
  await notify(userId, "Meta de indicações atingida", "Seu UP aguarda aprovação do Alto Comando.", "/compras");
}
