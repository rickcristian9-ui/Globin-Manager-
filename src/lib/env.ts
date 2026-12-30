/**
 * Variáveis lidas em tempo de execução (somente servidor).
 * Aceita qualquer nome com "SUPABASE" e reconhece cada chave pelo FORMATO do valor,
 * então SUPABASE_KEY, SUPABASE_KEY_PUBLISH, SUPABASE_SERVICE_ROLE_KEY etc. funcionam, mesmo trocadas.
 */
const clean = (v?: string) => (v ?? "").trim().replace(/^["'`]+|["'`]+$/g, "").trim();
const values = () => Object.entries(process.env).filter(([n]) => n.toUpperCase().includes("SUPABASE")).map(([, v]) => clean(v)).filter(Boolean);

export function keyKind(key: string): "secret" | "public" | null {
  if (key.startsWith("sb_secret_")) return "secret";
  if (key.startsWith("sb_publishable_")) return "public";
  try {
    const { role } = JSON.parse(Buffer.from(key.split(".")[1] ?? "", "base64url").toString());
    return role === "service_role" ? "secret" : role === "anon" ? "public" : null;
  } catch { return null; }
}

function projectUrl(v: string): string {
  const dash = /supabase\.com\/dashboard\/project\/([a-z0-9]+)/i.exec(v);
  if (dash) return `https://${dash[1]}.supabase.co`;
  const host = /([a-z0-9-]+\.supabase\.co)/i.exec(v);
  return host ? `https://${host[1]}` : "";
}

/** Projeto do Exército (endereço público, não é segredo). A variável SUPABASE_URL, se existir, vale mais. */
const DEFAULT_URL = "https://ojovgpdgmyzdualpxsgz.supabase.co";

export const supabaseUrl = () => {
  const own = clean(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
  return projectUrl(own) || own.replace(/\/+$/, "").replace(/\/rest\/v1$/, "") || values().map(projectUrl).find(Boolean) || DEFAULT_URL;
};
export const serviceKey = () => values().find((v) => keyKind(v) === "secret") ?? "";
export const anonKey = () => values().find((v) => keyKind(v) === "public") ?? "";
export const appUrl = () => clean(process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || process.env.URL).replace(/\/+$/, "");
export const configured = () => !!(supabaseUrl() && serviceKey());
export const supabaseNames = () => Object.keys(process.env).filter((n) => n.toUpperCase().includes("SUPABASE")).sort();
export const isSecretKey = (key: string) => keyKind(key) === "secret";
