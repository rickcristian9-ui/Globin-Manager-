import assert from "node:assert/strict";
import { test } from "node:test";
import { resolvePermissions, roleTag, can } from "../src/lib/permissions";
import { signJwt, verifyJwt, verificationCode } from "../src/lib/session";
import { setGroupRank } from "../src/lib/roblox";

process.env.SESSION_SECRET = "x".repeat(40);

test("permissões", () => {
  assert.equal(resolvePermissions({ "settings.manage": 1 })["settings.manage"], 254);
  assert.equal(can(10, "logs.view"), false);
  assert.equal(roleTag("[CB] Cabo"), "CB");
});
test("JWT rejeita adulteração e expiração", () => {
  const t = signJwt("abc", 60);
  assert.equal(verifyJwt(t), "abc");
  assert.equal(verifyJwt(t.slice(0, -2) + "zz"), null);
  assert.equal(verifyJwt(signJwt("abc", -1)), null);
  assert.match(verificationCode(), /^GLOBIN-\d{4}-[A-Z2-9]{5}$/);
});
test("troca de patente preserva divisão e cargo base", async () => {
  process.env.ROBLOX_OPEN_CLOUD_API_KEY = "k";
  const calls: string[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (url.includes("/v1/groups/7/roles")) return Response.json({ roles: [1, 2, 3, 50].map((n) => ({ id: n * 10, name: "r" + n, rank: n })) });
    if (url.includes("memberships?filter")) return Response.json({ groupMemberships: [{ path: "groups/7/memberships/m1", roles: ["groups/7/roles/10", "groups/7/roles/20", "groups/7/roles/500"] }] });
    calls.push(url.split(":").pop() + " " + JSON.parse(String(init!.body)).role.split("/").pop());
    return Response.json({});
  }) as typeof fetch;
  await setGroupRank(7, 2, "30", ["500"]);
  assert.deepEqual(calls, ["assignRole 30", "unassignRole 20"]);
});

test("senha: hash com sal e comparação", async () => {
  const { hashPassword, checkPassword, sameSecret } = await import("../src/lib/password");
  const h = hashPassword("segredo123");
  assert.notEqual(h, hashPassword("segredo123"));
  assert.ok(checkPassword("segredo123", h));
  assert.equal(checkPassword("errada", h), false);
  assert.equal(sameSecret("a", "b"), false);
});

test("hierarquia oficial", async () => {
  const { DEFAULT_HIERARCHY: h } = await import("../src/lib/hierarchy");
  assert.equal(h.length, 45);
  assert.equal(new Set(h.map((r) => r.rank)).size, 45);
  assert.deepEqual(h.map((r) => r.rank), h.map((r) => r.rank).sort((a, b) => b - a));
  assert.ok(h.every((r) => r.rank >= 1 && r.rank <= 255 && roleTag(r.name).length <= 5));
});

test("treinamento: só acima de Aspirante, para baixo e um degrau", async () => {
  const { denyTraining } = await import("../src/lib/training");
  const b = { instructorId: "a", instructorRank: 13, traineeId: "b", current: 3, next: 4, ranks: [1, 2, 3, 4, 5, 10, 11, 13], maxSteps: 1 };
  assert.equal(denyTraining(b), null);
  assert.ok(denyTraining({ ...b, instructorRank: 10 }), "aspirante não instrui");
  assert.ok(denyTraining({ ...b, next: 5 }), "não pula patente");
  assert.ok(denyTraining({ ...b, current: 11, next: 13 }), "não iguala o instrutor");
  assert.ok(denyTraining({ ...b, traineeId: "a" }));
});
test("cargos especiais e divisões", async () => {
  const { grantSpecial } = await import("../src/lib/special");
  const { canManage, DIVISIONS } = await import("../src/lib/divisions");
  const map = grantSpecial(resolvePermissions(), ["CGEX"]);
  assert.ok(can(1, "logs.view", map));
  assert.equal(can(1, "settings.manage", map), false);
  assert.equal(DIVISIONS.length, 5);
  assert.ok(canManage(7, 0, 6));
  assert.equal(canManage(4, 0, 1), false);
  assert.equal(canManage(5, 5, 1), false);
});

test("token traz a hora de emissão para encerrar sessões", async () => {
  const { readJwt } = await import("../src/lib/session");
  const before = Date.now();
  assert.ok(readJwt(signJwt("u", 60))!.iat >= before);
});

test("UP: hierarquia, patente livre, treino e CDP", async () => {
  const h = await import("../src/config/ebHierarchy.js");
  assert.equal(h.matchRole({ name: "[3 SGT] Sargento", rank: 99 })?.sigla, "3 SGT");
  assert.equal(h.matchRole({ name: "[XYZ] Outro", rank: 72 }), undefined);
  assert.equal(h.bySigla("cr")?.rank, 72);
  assert.deepEqual(["CR", "SCR", "REB", "PRES", "CL"].map(h.isFreeSigla), [true, true, true, false, false]);
  const t = (a: string, b: string) => h.canTrain(h.bySigla(a), h.bySigla(b));
  assert.equal(t("AAO", "CB"), true);
  assert.equal(t("CD", "REC"), false);
  assert.equal(t("AAO", "3 SGT"), true);
  assert.equal(t("AAO", "CD"), false);
  assert.equal(t("CR", "VP"), false);
  assert.equal(h.cdpRemainingMs(new Date(0).toISOString(), 1, 0), 3_600_000);
  assert.equal(h.cdpRemainingMs(null, 24), 0);
});

test("chaves do Supabase são reconhecidas com qualquer nome", async () => {
  const env = await import("../src/lib/env");
  const saved = { ...process.env };
  Object.assign(process.env, { SUPABASE_URL: "https://supabase.com/dashboard/project/abc123", SUPABASE_KEY: ' "sb_secret_x" ', SUPABASE_KEY_PUBLISH: "sb_publishable_y" });
  assert.equal(env.supabaseUrl(), "https://abc123.supabase.co");
  assert.equal(env.serviceKey(), "sb_secret_x");
  assert.equal(env.anonKey(), "sb_publishable_y");
  process.env = saved;
});

test("só com as 2 chaves o endereço do projeto já vem pronto", async () => {
  const env = await import("../src/lib/env");
  const saved = { ...process.env };
  for (const n of Object.keys(process.env)) if (n.includes("SUPABASE")) delete process.env[n];
  Object.assign(process.env, { SUPABASE_KEY: "sb_secret_x", SUPABASE_KEY_PUBLISH: "sb_publishable_y" });
  assert.equal(env.supabaseUrl(), "https://ojovgpdgmyzdualpxsgz.supabase.co");
  assert.equal(env.configured(), true);
  process.env = saved;
});
