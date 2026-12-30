import { randomUUID } from "node:crypto";
import { z } from "zod";
import { rateLimit, route } from "@/lib/api";
import { HttpError, requireUser } from "@/lib/auth";
import { db, q } from "@/lib/db";
import { can } from "@/lib/permissions";
import { notifyMany } from "@/lib/notify";
import { getMemberRole, getRoles } from "@/lib/ranks";
import { denyTraining, INSTRUCTOR_MIN_RANK } from "@/lib/training";

export const GET = route(null, async () => {
  const { user, settings, perms } = await requireUser();
  const instructor = user.rank_number >= INSTRUCTOR_MIN_RANK;
  const auditor = can(user.rank_number, "logs.view", perms);
  let query = db().from("training_reports").select("*,instructor:profiles!training_reports_instructor_id_fkey(username),trainee:profiles!training_reports_trainee_id_fkey(username)").order("created_at", { ascending: false }).limit(30);
  if (!auditor) query = query.or(`instructor_id.eq.${user.id},trainee_id.eq.${user.id}`);
  const reports = await q<any[]>(query);
  for (const r of reports) r.photo = (await db().storage.from("treinos").createSignedUrl(r.photo_path, 3600)).data?.signedUrl ?? "";
  const trainees = instructor ? await q(db().from("profiles").select("id,username,rank_number,role_name").lt("rank_number", user.rank_number).neq("id", user.id).order("username").limit(1000)) : [];
  return { instructor, reports, trainees, roles: await getRoles(settings), myRank: user.rank_number, maxSteps: settings.training_max_steps };
});

const schema = z.object({ traineeId: z.string().uuid(), rank: z.number().int().min(1).max(255), notes: z.string().trim().min(5).max(500), photo: z.string().max(2_100_000).startsWith("data:image/jpeg;base64,", "envie a foto do treinamento") });
export const POST = route(schema, async ({ body }) => {
  const { user, settings } = await requireUser("app.access", true);
  await rateLimit(`train:${user.id}`, 20, 3600);
  const t = await q<{ id: string; roblox_id: number; username: string }>(db().from("profiles").select("id,roblox_id,username").eq("id", body.traineeId).single());
  const current = await getMemberRole(settings, t.roblox_id);
  if (!current) throw new HttpError(409, "O militar não está no grupo.");
  const roles = await getRoles(settings);
  const denied = denyTraining({ instructorId: user.id, instructorRank: user.rank_number, traineeId: t.id, current: current.rank, next: body.rank, ranks: roles.map((r) => r.rank), maxSteps: settings.training_max_steps });
  if (denied) throw new HttpError(403, denied);
  const recent = await q(db().from("training_reports").select("id").eq("trainee_id", t.id).neq("status", "Recusado").gt("created_at", new Date(Date.now() - 86_400_000).toISOString()).limit(1).maybeSingle());
  if (recent) throw new HttpError(429, "Esse militar já tem um treinamento pendente ou aprovado nas últimas 24 horas.");
  const file = Buffer.from(body.photo.split(",")[1] ?? "", "base64");
  if (file.length > 1_500_000 || file[0] !== 0xff || file[1] !== 0xd8) throw new HttpError(400, "Foto inválida ou grande demais.");
  const path = `${t.id}/${randomUUID()}.jpg`;
  const up = await db().storage.from("treinos").upload(path, file, { contentType: "image/jpeg" });
  if (up.error) throw new Error(up.error.message);
  await q(db().from("training_reports").insert({ instructor_id: user.id, trainee_id: t.id, old_rank: current.rank, new_rank: body.rank, notes: body.notes, photo_path: path }));
  const staff = await q<{ id: string }[]>(db().from("profiles").select("id").overlaps("special", ["WL", "PAINEL"]).limit(100));
  await notifyMany(staff.map((s) => s.id), "Treinamento aguardando aprovação", `${user.username} treinou ${t.username}.`, "/criador");
});
