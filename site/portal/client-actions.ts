"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { canCreate, canManage, isTeam, scopesToSave } from "~/lib/access";
import { requireViewer } from "~/lib/auth";
import { BODY_TYPES, CONDITIONS, PLANS } from "~/lib/clients";
import { deleteFiles, uploadPhoto } from "~/lib/client-photos";
import { managedProfileKey, newPhotoKey, readPhoto, storedKey } from "~/lib/photo-file";
import { db, isRowId, tx } from "~/lib/db";
import { parseDay } from "~/lib/calendar";
import { type FormState, isEmail, text } from "~/lib/form";
import { fromLocalInput, todayISO } from "~/lib/format";
import { managedClient } from "~/lib/managed-client";

export async function saveClient(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const id = form.get("id") ? Number(form.get("id")) : null;
  if (id === null && !canCreate(viewer)) return { error: "No podés crear clientes." };
  const current = id === null ? null : await managedClient(viewer, id);
  if (id !== null && !current) return { error: "No podés editar este cliente." };

  // Una ficha abierta no puede deshacer un pago, un turno ni la edición de otro integrante del equipo.
  const revision = text(form, "revision");
  const conflict = { error: "La ficha cambió. Actualizá la página y revisá los datos antes de guardar." };
  const goal = text(form, "goal") || null;
  const next = text(form, "next_control_at");
  const nextControl = fromLocalInput(next);
  if (next && !nextControl) return { error: "Revisá la fecha del próximo control." };

  if (id !== null && !viewer.scopes.includes("admin")) {
    const { rowCount } = await db.query(
      "update users set goal = $1, next_control_at = $2 where id = $3 and coach_id = $4 and xmin::text = $5",
      [goal, nextControl, id, viewer.id, revision]
    );
    if (!rowCount) return conflict;
    refresh();
    return { ok: "Guardado." };
  }

  const name = text(form, "name");
  const email = text(form, "email").toLowerCase() || null;
  const scopes = scopesToSave(viewer, form.getAll("scopes").map(String));
  const coachId = text(form, "coach_id") ? Number(text(form, "coach_id")) : null;
  const clientSince = text(form, "client_since") || todayISO();
  const passExpires = text(form, "pass_expires") || null;
  const plan = text(form, "plan") || null;
  const sex = text(form, "sex") || null;
  const ageYears = text(form, "age") ? Number(text(form, "age")) : null;
  const height = text(form, "height_cm") ? Number(text(form, "height_cm")) : null;
  const bodyType = text(form, "body_type") || null;
  const conditions = form.getAll("conditions").map(String);

  if (!name) return { error: "Falta el nombre." };
  if (email && !isEmail(email)) return { error: "Revisá el correo: con él entra al portal." };
  if (!scopes) return { error: "Elegí al menos un rol." };
  if (id === viewer.id && !scopes.includes("admin")) return { error: "No podés quitarte el rol de admin." };
  if (coachId !== null && (!isRowId(coachId) || coachId === id)) return { error: "Elegí otro coach." };
  if (coachId !== null) {
    const { rowCount } = await db.query("select 1 from users where id = $1 and scopes && array['coach', 'admin']", [coachId]);
    if (!rowCount) return { error: "Ese coach no existe." };
  }
  if (!parseDay(clientSince) || (passExpires && !parseDay(passExpires))) return { error: "Revisá las fechas." };
  if (plan && !PLANS.some((p) => p.id === plan)) return { error: "Elegí un plan de la lista." };
  if (sex && sex !== "M" && sex !== "F") return { error: "Elegí el sexo." };
  if (ageYears !== null && !(Number.isInteger(ageYears) && ageYears >= 5 && ageYears <= 110))
    return { error: "Revisá la edad." };
  if (height !== null && !(Number.isInteger(height) && height >= 80 && height <= 250))
    return { error: "La estatura va en centímetros, entre 80 y 250." };
  if (bodyType && !BODY_TYPES.includes(bodyType as (typeof BODY_TYPES)[number])) return { error: "Elegí el estado físico." };
  if (conditions.some((c) => !CONDITIONS.includes(c as (typeof CONDITIONS)[number])))
    return { error: "Revisá las patologías." };

  let profileKey: string | null = null;
  let progressKey: string | null = null;
  let externalId: string | null = null;
  const uploaded: string[] = [];
  const file = form.get("photo");
  if (file instanceof File && file.size > 0) {
    const photo = await readPhoto(file);
    if ("error" in photo) return photo;
    externalId = current?.external_id ?? randomUUID();
    const team = isTeam({ scopes });
    if (!team || scopes.includes("user")) progressKey = newPhotoKey(externalId, "progreso", photo);
    if (team) profileKey = newPhotoKey(externalId, "perfil", photo);
    for (const key of [progressKey, profileKey]) {
      if (!key) continue;
      const error = await uploadPhoto(key, photo);
      if (error) {
        await deleteFiles(uploaded);
        return { error };
      }
      uploaded.push(key);
    }
  }
  const photoUrl = profileKey ? `/portal/archivos/${profileKey}` : null;

  const fields = [name, email, scopes, coachId, text(form, "phone") || null, photoUrl, plan,
    clientSince, passExpires, nextControl, goal, text(form, "dni") || null, sex,
    ageYears === null ? null : Number(todayISO().slice(0, 4)) - ageYears, height, bodyType, conditions,
    text(form, "medications") || null, text(form, "notes") || null, form.get("active") === "on",
    text(form, "title") || null, externalId];
  let created: number | undefined;
  let previousProfileKey: string | null = null;
  let saved = false;
  try {
    await tx(async (connection) => {
      if (id === null) {
        const { rows } = await connection.query<{ id: number }>(
          `insert into users (name, email, scopes, coach_id, phone, photo_url, plan, client_since, pass_expires,
                              next_control_at, goal, dni, sex, birth_year, height_cm, body_type, conditions, medications,
                              notes, active, title, external_id)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
           returning id`,
          fields
        );
        created = rows[0].id;
      } else {
        if (profileKey) {
          const { rows: [old] } = await connection.query<{ photo_url: string | null }>(
            "select photo_url from users where id = $1 for update", [id]
          );
          previousProfileKey = managedProfileKey(old?.photo_url);
        }
        const { rowCount } = await connection.query(
          `update users set name = $1, email = $2, scopes = $3, coach_id = $4, phone = $5,
                  photo_url = coalesce($6, photo_url), plan = $7,
                  client_since = $8, pass_expires = $9, next_control_at = $10, goal = $11, dni = $12, sex = $13,
                  birth_year = $14, height_cm = $15, body_type = $16, conditions = $17, medications = $18, notes = $19,
                  active = $20, title = $21, external_id = coalesce(external_id, $22),
                  clerk_id = case when email is not distinct from $2 then clerk_id end
           where id = $23 and xmin::text = $24`,
          [...fields, id, revision]
        );
        if (!rowCount) return;
      }
      saved = true;
      if (progressKey) await connection.query(
        "insert into progress_photos (client_id, key, uploaded_by) values ($1, $2, $3)", [created ?? id, progressKey, viewer.id]
      );
    });
  } catch (e) {
    await deleteFiles(uploaded);
    if ((e as { code?: string }).code === "23505") return { error: "Ese correo ya lo tiene otra cuenta." };
    throw e;
  }
  if (!saved) {
    await deleteFiles(uploaded);
    return conflict;
  }
  if (previousProfileKey) await deleteFiles([previousProfileKey]);
  // Recepción no puede abrir la ficha que creó: vuelve al formulario, vacío para cargar otro.
  if (created !== undefined) {
    const redirectTo = canManage(viewer, { coach_id: coachId }) ? `/portal/clientes/${created}` : `/portal/clientes/nuevo?creado=${created}`;
    return { ok: "Guardado.", redirectTo };
  }
  refresh();
  return { ok: "Guardado." };
}

export async function deleteClient(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  if (!viewer.scopes.includes("admin")) return { error: "Sólo el admin puede borrar clientes." };
  const id = Number(form.get("id"));
  if (!isRowId(id)) return { error: "Ese cliente ya no existe." };
  if (id === viewer.id) return { error: "No podés borrar tu propia cuenta." };
  const keys = await tx(async (connection) => {
    const { rows: [client] } = await connection.query<{ photo_url: string | null; certificate_url: string | null }>(
      "select photo_url, certificate_url from users where id = $1 for update", [id]
    );
    if (!client) return null;
    const { rows } = await connection.query<{ key: string }>("select key from progress_photos where client_id = $1", [id]);
    const profile = managedProfileKey(client.photo_url);
    const certificate = storedKey(client.certificate_url);
    await connection.query("delete from users where id = $1", [id]);
    return [...rows.map((p) => p.key), ...(profile ? [profile] : []), ...(certificate ? [certificate] : [])];
  });
  if (!keys) return { error: "Ese cliente ya no existe." };
  await deleteFiles(keys);
  return { ok: "Cliente borrado.", redirectTo: "/portal/clientes" };
}
