import { z } from "zod";
import { rateLimit, route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { notify } from "@/lib/notify";
import { can } from "@/lib/permissions";

export const GET = route(null, async () => {
  const { user, perms } = await requireUser();
  const forms = await q(db().from("forms").select("*").eq("active", true).order("title"));
  let subs = db().from("form_submissions").select("*,form:forms(title),user:profiles!form_submissions_user_id_fkey(username)").order("created_at", { ascending: false }).limit(60);
  const reviewer = can(user.rank_number, "logs.view", perms);
  if (!reviewer) subs = subs.eq("user_id", user.id);
  return { forms, submissions: await q(subs), reviewer };
});
export const POST = route(z.object({ formId: z.string().uuid(), answers: z.record(z.string().trim().max(2000)) }), async ({ body }) => {
  const { user } = await requireUser();
  await rateLimit(`form:${user.id}`, 5, 600);
  const form = await q<{ fields: { name: string; label: string; required: boolean }[] }>(db().from("forms").select("fields").eq("id", body.formId).eq("active", true).single());
  const answers: Record<string, string> = {};
  for (const f of form.fields) {
    const v = body.answers[f.name] ?? "";
    if (f.required && !v) throw new HttpError(400, `Preencha: ${f.label}`);
    answers[f.label] = v;
  }
  await q(db().from("form_submissions").insert({ form_id: body.formId, user_id: user.id, answers }));
});
export const PATCH = route(z.object({ id: z.string().uuid(), status: z.enum(["Resolvido", "Recusado"]) }), async ({ body }) => {
  const { user } = await requireUser("logs.view", true);
  const s = await q<{ user_id: string }>(db().from("form_submissions").update({ status: body.status }).eq("id", body.id).neq("user_id", user.id).select("user_id").single());
  await notify(s.user_id, "Formulário analisado", `Status: ${body.status}`, "/formularios");
});

/** Criar formulário (uma pergunta por linha) ou ativar/desativar. */
export const PUT = route(z.union([
  z.object({ title: z.string().trim().min(3).max(60), questions: z.string().trim().min(2).max(1500) }),
  z.object({ id: z.string().uuid(), active: z.literal(false) }),
]), async ({ body }) => {
  const { user } = await requireUser("docs.edit", true);
  if ("id" in body) await q(db().from("forms").update({ active: false }).eq("id", body.id));
  else {
    const lines = body.questions.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 10);
    const fields = lines.map((label, i) => ({ name: `p${i + 1}`, label, type: "textarea", required: true }));
    const slug = `f-${Date.now().toString(36)}`;
    await q(db().from("forms").insert({ slug, title: body.title, fields }));
  }
  await q(db().from("action_logs").insert({ actor_id: user.id, action_type: "formulario_editado", metadata: body }));
});
