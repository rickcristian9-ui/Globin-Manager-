import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { militar, oauth, PROOF_COOKIE, readProof, verifyMode } from "@/lib/eb/core";

export const dynamic = "force-dynamic";
export const GET = route(null, async ({ req }) => {
  const p = readProof(req);
  return { mode: verifyMode(), oauth: !!oauth(), proof: p && { method: p.method, ...(await militar(p.robloxId)) } };
});
export const DELETE = route(null, async () => {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(PROOF_COOKIE);
  return res;
});
