"use server";

import { refresh } from "next/cache";
import { canManage } from "~/lib/access";
import { requireViewer, type Viewer } from "~/lib/auth";
import { DIET_FIELDS, MEASURES, type DietFields } from "~/lib/clients";
import { db, tx } from "~/lib/db";
import { renderDietEmail } from "~/lib/diet-email";
import { renderEvaluationEmail } from "~/lib/evaluation-email";
import { parseDay } from "~/lib/calendar";
import { decimal, type FormState, isEmail, type Mail, text } from "~/lib/form";
import { todayISO } from "~/lib/format";
import { sendMail } from "~/lib/mail";
import { managedClient } from "~/lib/managed-client";

async function managedCheckin(viewer: Viewer, checkinId: number) {
  const { rows } = await db.query<{ client_id: number; coach_id: number | null }>(
    "select c.client_id, u.coach_id from checkins c join users u on u.id = c.client_id where c.id = $1",
    [checkinId]
  );
  return rows[0] && canManage(viewer, rows[0]) ? rows[0] : null;
}

function readCheckin(form: FormData) {
  const date = text(form, "date");
  const weight = decimal(form, "weight_kg");
  const fat = decimal(form, "body_fat_pct");
  if (!parseDay(date) || date > todayISO()) return { error: "Revisá la fecha: no puede ser futura." };
  if (!(weight >= 20 && weight <= 400)) return { error: "El peso va en kg, entre 20 y 400." };
  if (!(fat >= 1 && fat <= 80)) return { error: "El % graso va entre 1 y 80." };

  // Lo opcional: vacío queda sin medir; si viene, dentro de un rango creíble. Lo que el formulario no trae (busto,
  // cintura y cadera, a los hombres: measuresFor) no se toca: al editar, queda lo que tenía.
  const cols = ["date", "weight_kg", "body_fat_pct"];
  const extra: (number | null)[] = [];
  for (const m of MEASURES) {
    if (!form.has(m.key)) continue;
    cols.push(m.key);
    const raw = text(form, m.key);
    const v = raw ? decimal(form, m.key) : null;
    if (v !== null && !(v >= m.min && v <= m.max)) return { error: `${m.label}: entre ${m.min} y ${m.max}.` };
    extra.push(v === null ? null : m.int ? Math.round(v) : v);
  }
  const diet = readDiet(form);
  return { cols, values: [date, weight, fat, ...extra], diet, hasDiet: diet.some(Boolean) };
}

const readDiet = (form: FormData) => DIET_FIELDS.map((k) => text(form, `diet_${k}`) || null);
const DIET_UPSERT = `on conflict (checkin_id) do update set ${DIET_FIELDS.map((k) => `${k} = excluded.${k}`).join(", ")}`;
const params = (from: number, n: number) => Array.from({ length: n }, (_, i) => `$${from + i}`).join(", ");

export async function saveDiet(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const client = await managedClient(viewer, Number(form.get("client_id")));
  if (!client) return { error: "No podés cambiar el plan de este cliente." };
  const diet = readDiet(form);
  if (!diet.some(Boolean)) return { error: "Completá al menos un campo del plan." };

  const saved = await tx(async (connection) => {
    const { rows: [latest] } = await connection.query<{ id: number }>(
      "select id from checkins where client_id = $1 order by date desc, id desc limit 1 for update", [client.id]
    );
    if (!latest) return null;
    const { rows: [previous] } = await connection.query<DietFields>(
      `select ${DIET_FIELDS.join(", ")} from diets where checkin_id = $1`, [latest.id]
    );
    const normalized = (value: string | null | undefined) => value?.replace(/\r\n/g, "\n").trim() || null;
    const changed = DIET_FIELDS.some((key, i) => normalized(previous?.[key]) !== normalized(diet[i]));
    await connection.query(
      `insert into diets (checkin_id, ${DIET_FIELDS.join(", ")}) values ($1, ${params(2, diet.length)}) ${DIET_UPSERT}`,
      [latest.id, ...diet]
    );
    return { changed };
  });
  if (!saved) return { error: "Cargá primero una evaluación: el plan va con ella." };
  refresh();
  if (!saved.changed) return { ok: "Plan guardado. No cambió nada: no se le mandó otro correo." };
  if (!client.active || !isEmail(client.email)) return mailed("Plan guardado.", null);
  const message = renderDietEmail({ name: client.name, diet: Object.fromEntries(DIET_FIELDS.map((k, i) => [k, diet[i]])) as DietFields });
  const sent = await sendMail({ to: client.email, ...message });
  return mailed("Plan guardado.", { to: client.email, sent });
}

function mailed(ok: string, mail: Mail | null, next?: string): FormState {
  return mail ? { ok, mail, next } : { ok: `${ok} No se le mandó correo: no tiene correo cargado o está dado de baja.`, next };
}

export async function addCheckin(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const client = await managedClient(viewer, Number(form.get("client_id")));
  if (!client) return { error: "No podés cargar controles de este cliente." };
  const c = readCheckin(form);
  if ("error" in c) return c;

  const n = 3 + c.values.length;
  const created = await db.query<{ id: number }>(
    `with c as (
       insert into checkins (client_id, created_by, ${c.cols.join(", ")})
       values ($1, $2, ${params(3, c.values.length)}) returning id
     ),
     d as (
       insert into diets (checkin_id, ${DIET_FIELDS.join(", ")})
       select id, ${params(n, c.diet.length)} from c where $${n + c.diet.length}
     )
     select id from c`,
    [client.id, viewer.id, ...c.values, ...c.diet, c.hasDiet]
  );
  const mail = await mailEvaluation(created.rows[0].id);
  refresh();
  return mailed("Evaluación cargada.", mail);
}

async function mailEvaluation(checkinId: number): Promise<Mail | null> {
  const { rows } = await db.query(
    `select u.name, u.email, u.active, c.date, c.weight_kg, c.body_fat_pct,
            p.date as prev_date, p.weight_kg as prev_weight, p.body_fat_pct as prev_fat,
            d.id is not null as has_diet, ${DIET_FIELDS.map((k) => `d.${k}`).join(", ")}
     from checkins c join users u on u.id = c.client_id
     left join diets d on d.checkin_id = c.id
     left join lateral (
       select date, weight_kg, body_fat_pct from checkins p
       where p.client_id = c.client_id and (p.date, p.id) < (c.date, c.id) order by p.date desc, p.id desc limit 1
     ) p on true
     where c.id = $1`,
    [checkinId]
  );
  const r = rows[0];
  if (!r?.active || !isEmail(r.email)) return null;
  const message = renderEvaluationEmail({
    name: r.name,
    date: r.date,
    weight: r.weight_kg,
    fat: r.body_fat_pct,
    prev: r.prev_date ? { date: r.prev_date, weight: r.prev_weight, fat: r.prev_fat } : null,
    diet: r.has_diet ? (Object.fromEntries(DIET_FIELDS.map((k) => [k, r[k]])) as DietFields) : null,
  });
  return { to: r.email, sent: await sendMail({ to: r.email, ...message }) };
}

export async function updateCheckin(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const id = Number(form.get("id"));
  const checkin = await managedCheckin(viewer, id);
  if (!checkin) return { error: "No podés editar esta evaluación." };
  const c = readCheckin(form);
  if ("error" in c) return c;

  const saved = await tx(async (connection) => {
    const { rowCount } = await connection.query(
      `update checkins set ${c.cols.map((key, i) => `${key} = $${i + 2}`).join(", ")} where id = $1`,
      [id, ...c.values]
    );
    if (!rowCount) return false;
    if (c.hasDiet) {
      await connection.query(
        `insert into diets (checkin_id, ${DIET_FIELDS.join(", ")}) values ($1, ${params(2, c.diet.length)}) ${DIET_UPSERT}`,
        [id, ...c.diet]
      );
    } else {
      await connection.query("delete from diets where checkin_id = $1", [id]);
    }
    return true;
  });
  if (!saved) return { error: "No podés editar esta evaluación." };
  const back = `/portal/clientes/${checkin.client_id}#historico`;
  if (form.get("notify") !== "1") return { ok: "Cambios guardados.", redirectTo: back };
  refresh();
  return mailed("Cambios guardados.", await mailEvaluation(id), back);
}

export async function deleteCheckin(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const id = Number(form.get("id"));
  if (!(await managedCheckin(viewer, id))) return { error: "No podés borrar este control." };
  const { rowCount } = await db.query("delete from checkins where id = $1", [id]);
  if (!rowCount) return { error: "No podés borrar este control." };
  refresh();
  return { ok: "Control borrado." };
}
