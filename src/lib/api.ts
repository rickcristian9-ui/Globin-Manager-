import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z, type ZodTypeAny } from "zod";
import { db, ping, q } from "./db";

export const clientIp = (req: NextRequest) =>
  req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

export async function rateLimit(key: string, max: number, seconds: number) {
  const ok = await q<boolean>(db().rpc("hit_rate", { p_key: key, p_max: max, p_seconds: seconds }));
  if (!ok) throw Object.assign(new Error("Muitas tentativas. Aguarde um pouco."), { status: 429 });
}

type Params = Record<string, string>;
/** Valida origem (CSRF) e corpo (Zod) e padroniza os erros. */
export function route<S extends ZodTypeAny = z.ZodUndefined>(
  schema: S | null,
  fn: (args: { req: NextRequest; body: z.infer<S>; params: Params }) => Promise<unknown>,
) {
  return async (req: NextRequest, ctx: { params: Promise<any> }) => {
    try {
      if (req.method !== "GET") {
        const origin = req.headers.get("origin");
        if (!origin || ![req.headers.get("host"), req.headers.get("x-forwarded-host")].includes(new URL(origin).host)) throw Object.assign(new Error("Origem não permitida."), { status: 403 });
      }
      let raw = "";
      if (req.method !== "GET") {
        // teto de tamanho (a maior carga é a foto do treino) e freio geral contra robôs
        if (Number(req.headers.get("content-length") ?? 0) > 2_500_000) throw Object.assign(new Error("Envio grande demais."), { status: 413 });
        await rateLimit(`write:${clientIp(req)}`, 120, 60);
        raw = await req.text();
        if (raw.length > 2_500_000) throw Object.assign(new Error("Envio grande demais."), { status: 413 });
      }
      let json: unknown = {};
      try { if (raw) json = JSON.parse(raw); } catch { throw Object.assign(new Error("Dados inválidos."), { status: 400 }); }
      const body = schema ? schema.parse(json) : undefined;
      const out = await fn({ req, body, params: await ctx.params });
      // avisa as telas abertas (o chat tem canal próprio; login não altera dados compartilhados)
      if (req.method !== "GET" && !/\/api\/(auth|chat|notifications)(\/|$)/.test(new URL(req.url).pathname) && !(body as { preview?: boolean })?.preview) await ping("sync");
      const res = out instanceof NextResponse ? out : NextResponse.json(out ?? { ok: true });
      res.headers.set("Cache-Control", "no-store");
      return res;
    } catch (e: any) {
      if (e instanceof z.ZodError) return NextResponse.json({ error: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }, { status: 400 });
      const status = typeof e?.status === "number" ? e.status : 500;
      if (status >= 500) console.error(e);
      return NextResponse.json({ error: status === 500 ? "Erro interno." : e.message }, { status });
    }
  };
}
