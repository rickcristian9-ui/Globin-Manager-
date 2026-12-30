import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { serviceKey } from "./env";

export const SESSION_COOKIE = "gm_session";
export const VERIFY_COOKIE = "gm_verify";

const secret = () => {
  const own = process.env.SESSION_SIGNING_SECRET || process.env.SESSION_SECRET;
  if (own && own.length >= 32) return own;
  // sem SESSION_SECRET, deriva da chave secreta do banco (já é longa e só existe no servidor)
  const base = serviceKey();
  if (base && base.length >= 32) return createHmac("sha256", base).update("gm-session").digest("hex");
  throw new Error("Configure SUPABASE_SERVICE_ROLE_KEY ou SESSION_SECRET.");
};
const b64 = (v: string) => Buffer.from(v).toString("base64url");
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export function signJwt(sub: string, seconds: number): string {
  const body = `${b64('{"alg":"HS256","typ":"JWT"}')}.${b64(JSON.stringify({ sub, iat: Date.now(), exp: Math.floor(Date.now() / 1000) + seconds }))}`;
  return `${body}.${sign(body)}`;
}

export const verifyJwt = (token: string | undefined): string | null => readJwt(token)?.sub ?? null;

export function readJwt(token: string | undefined): { sub: string; iat: number } | null {
  const [h, p, s] = token?.split(".") ?? [];
  if (!h || !p || !s) return null;
  const a = Buffer.from(s), b = Buffer.from(sign(`${h}.${p}`));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(p, "base64url").toString()) as { sub: string; iat?: number; exp: number };
    return data.exp > Date.now() / 1000 ? { sub: data.sub, iat: data.iat ?? 0 } : null;
  } catch { return null; }
}

export function verificationCode(): string {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = randomBytes(7);
  const digits = String(1000 + (r.readUInt16BE(0) % 9000));
  return `GLOBIN-${digits}-${[...r.subarray(2)].map((x) => abc[x % abc.length]).join("")}`;
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge,
});
