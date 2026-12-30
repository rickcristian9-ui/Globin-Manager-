import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { bySigla, canTrain, EB_GROUP_ID, isFreeSigla, matchRole } from "@/config/ebHierarchy";
import { clientIp, rateLimit } from "../api";
import { db, q } from "../db";
import { isCreator } from "../creator";
import { sameSecret } from "../password";
import { getAvatar, getGroupRole, getUser, listRoles } from "../roblox";
import { cookieOptions, signJwt, verifyJwt } from "../session";

export const PROOF_COOKIE = "gm_proof";
export const BIO_COOKIE = "gm_upbio";
export const groupId = () => Number(process.env.EB_GROUP_ID) || EB_GROUP_ID;
export const verifyMode = () => {
  const m = process.env.VERIFY_MODE;
  return m === "oauth_strict" || m === "group_check_only" ? m : "bio_or_oauth";
};
export const oauth = () => {
  const id = process.env.ROBLOX_OAUTH_CLIENT_ID, secret = process.env.ROBLOX_OAUTH_CLIENT_SECRET;
  const app = (process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || process.env.URL || "").replace(/\/+$/, "");
  return id && secret && app ? { id, secret, app, redirect: `${app}/api/auth-roblox-callback` } : null;
};
export const pkce = () => {
  const verifier = randomBytes(32).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
};
export const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

export type Method = "oauth" | "bio";
export function setProof(res: NextResponse, method: Method, robloxId: number) {
  res.cookies.set(PROOF_COOKIE, signJwt(`${method}:${robloxId}`, 1800), cookieOptions(1800));
  return res;
}
/** Identidade provada no servidor; nunca vem do que o navegador digitou. */
export function readProof(req: NextRequest): { method: Method; robloxId: number } | null {
  const m = /^(oauth|bio):(\d+)$/.exec(verifyJwt(req.cookies.get(PROOF_COOKIE)?.value) ?? "");
  return m ? { method: m[1] as Method, robloxId: Number(m[2]) } : null;
}
/** Prova aceita para resgatar ou emitir, conforme VERIFY_MODE. */
export function requireProof(req: NextRequest) {
  const mode = verifyMode();
  if (mode === "group_check_only") throw fail(403, "O sistema está em modo somente consulta.");
  const p = readProof(req);
  if (!p) throw fail(401, "Verifique sua conta Roblox primeiro.");
  if (mode === "oauth_strict" && p.method !== "oauth") throw fail(403, "É obrigatório verificar pelo login oficial do Roblox (OAuth).");
  return p;
}

export async function inWL(robloxId: number): Promise<boolean> {
  if (await q(db().from("up_wl").select("roblox_id").eq("roblox_id", robloxId).maybeSingle())) return true;
  const p = await q<{ special: string[] } | null>(db().from("profiles").select("special").eq("roblox_id", robloxId).eq("blocked", false).maybeSingle());
  return !!p?.special?.includes("WL");
}

export async function militar(robloxId: number) {
  const [user, role, avatar] = await Promise.all([getUser(robloxId), getGroupRole(robloxId, groupId()), getAvatar(robloxId).catch(() => "")]);
  const entry = matchRole(role);
  const free = !!role && ((!!entry && isFreeSigla(entry.sigla)) || (await inWL(robloxId)));
  return { id: robloxId, username: user.name, displayName: user.displayName, avatar, member: !!role, roleName: role?.name ?? "Fora do grupo", rank: role?.rank ?? 0, entry, free };
}
export type Militar = Awaited<ReturnType<typeof militar>>;

/** Cargo do grupo correspondente à sigla. */
export async function groupRole(sigla: string) {
  const entry = bySigla(sigla);
  if (!entry) throw fail(400, "Patente desconhecida.");
  const roles = await listRoles(groupId());
  const role = entry.roleId ? roles.find((r) => r.id === entry.roleId) : roles.find((r) => matchRole(r)?.sigla === entry.sigla);
  if (!role) throw fail(409, `O grupo não tem um cargo [${entry.sigla}].`);
  return { entry, role };
}

export interface Admin { full: boolean; free: boolean; name: string; robloxId: number | null; me: Militar | null }
/** Quem pode usar o painel: chave x-admin-key ou senha do Criador (tudo); ou militar verificado. */
export async function requireIssuer(req: NextRequest): Promise<Admin> {
  const key = req.headers.get("x-admin-key");
  if (key) {
    await rateLimit(`adminkey:${clientIp(req)}`, 30, 600);
    const real = process.env.ADMIN_PANEL_SECRET;
    if (!real || real.length < 16 || !sameSecret(key, real)) throw fail(401, "Chave de administrador incorreta.");
    return { full: true, free: true, name: "Painel (chave admin)", robloxId: null, me: null };
  }
  if (await isCreator()) return { full: true, free: true, name: "Criador", robloxId: null, me: null };
  const me = await militar(requireProof(req).robloxId);
  if (!me.member) throw fail(403, "Você não está no grupo.");
  if (!me.free && (!me.entry || me.entry.tierOrder < 4)) throw fail(403, "Somente Aspirante a Oficial ou acima, WL, Criadores e REB emitem códigos.");
  return { full: false, free: me.free, name: me.username, robloxId: me.id, me };
}
export const mayIssue = (a: Admin, sigla: string) => a.free || canTrain(a.me?.entry, bySigla(sigla));

/** Revalida no resgate quem emitiu um código comum. */
export async function canTrainCreator(robloxId: number | null, sigla: string) {
  if (!robloxId) return false;
  const role = await getGroupRole(Number(robloxId), groupId());
  return !!role && canTrain(matchRole(role), bySigla(sigla));
}

export const logAction = (action: string, metadata: Record<string, unknown>, target?: { id: number; username: string }) =>
  q(db().from("action_logs").insert({ action_type: action, target_roblox_id: target?.id, target_username: target?.username, metadata }));
