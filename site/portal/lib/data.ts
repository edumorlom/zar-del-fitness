import "server-only";
import type { DashboardRow } from "./stats.ts";
import { DUE_DAYS, LATE_DAYS, type ControlStatus, DIET_FIELDS, MEASURES, type DietFields, type MeasureKey, type Measured } from "./clients.ts";
import { db } from "./db.ts";
import type { Scope } from "./access.ts";

export const LATEST_PHOTO_KEY = "(select pp.key from progress_photos pp where pp.client_id = u.id order by pp.taken_on desc, pp.id desc limit 1)";
export const PHOTO_URL = `coalesce('/portal/archivos/' || ${LATEST_PHOTO_KEY}, u.photo_url) as photo_url`;

export type Client = {
  revision: string;
  id: number;
  scopes: Scope[];
  email: string | null;
  name: string;
  coach_id: number | null;
  phone: string | null;
  photo_url: string | null;
  title: string | null;
  plan: string | null;
  client_since: string;
  pass_expires: string | null;
  next_control_at: Date | null;
  goal: string | null;
  dni: string | null;
  sex: "M" | "F" | null;
  birth_year: number | null;
  height_cm: number | null;
  body_type: string | null;
  conditions: string[];
  medications: string | null;
  notes: string | null;
  active: boolean;
  certificate_url: string | null;
  linked: boolean;
  coach_name: string | null;
  coach_phone: string | null;
  coach_photo: string | null;
  coach_title: string | null;
};

export type Checkin = Measured & { id: number; date: string } & Record<MeasureKey, number | null>;

export async function getClient(id: number) {
  const { rows } = await db.query<Client>(
    `select u.xmin::text as revision, u.id, u.scopes, u.email, u.name, u.coach_id, u.phone, ${PHOTO_URL}, u.title, u.plan, u.client_since,
            u.pass_expires, u.next_control_at, u.goal, u.dni, u.sex, u.birth_year, u.height_cm, u.body_type,
            u.conditions, u.medications, u.notes, u.active,
            u.certificate_url, u.clerk_id is not null as linked,
            c.name as coach_name, c.phone as coach_phone, c.photo_url as coach_photo, c.title as coach_title
     from users u left join users c on c.id = u.coach_id
     where u.id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

const CHECKIN_COLS = ["id", "date", "weight_kg", "body_fat_pct", ...MEASURES.map((m) => m.key)].map((key) => `c.${key}`).join(", ");
const DIET_COLS = DIET_FIELDS.map((key) => `d.${key}`).join(", ");

export async function getCheckins(clientId: number) {
  const { rows } = await db.query<Checkin>(`select ${CHECKIN_COLS} from checkins c where c.client_id = $1 order by c.date, c.id`, [
    clientId,
  ]);
  return rows;
}

export async function recentMeasurements(clientId: number, limit: number) {
  const { rows } = await db.query<{ evaluation: Omit<Checkin, "id">; total: number }>(
    `select to_jsonb(m) - 'id' as evaluation, (count(*) over())::int as total
     from (select ${CHECKIN_COLS} from checkins c where c.client_id = $1) m
     order by m.date desc, m.id desc limit $2`,
    [clientId, limit]
  );
  return { evaluations: rows.map((row) => row.evaluation), total: rows[0]?.total ?? 0 };
}

export type Diet = DietFields & { date: string };

export async function getDiet(clientId: number) {
  const { rows } = await db.query<Diet>(
    `select c.date, ${DIET_COLS}
     from diets d join checkins c on c.id = d.checkin_id
     where c.client_id = $1 order by c.date desc, c.id desc limit 1`,
    [clientId]
  );
  return rows[0] ?? null;
}

export async function getCheckin(id: number) {
  const { rows } = await db.query<Checkin & Omit<Diet, "date"> & { client_id: number; has_diet: boolean }>(
    `select ${CHECKIN_COLS}, c.client_id, d.id is not null as has_diet, ${DIET_COLS}
     from checkins c left join diets d on d.checkin_id = c.id where c.id = $1`,
    [id]
  );
  const r = rows[0];
  return r ? { checkin: r as Checkin, clientId: r.client_id, diet: r.has_diet ? (r as Diet) : null } : null;
}

export type ProgressPhoto = { id: number; url: string; taken_on: string };

export async function getProgressPhotos(clientId: number) {
  const { rows } = await db.query<ProgressPhoto>(
    `select id, '/portal/archivos/' || key as url, taken_on from progress_photos
     where client_id = $1 order by taken_on desc, id desc`,
    [clientId]
  );
  return rows;
}

type ClientRow = {
  id: number;
  name: string;
  email: string | null;
  photo_url: string | null;
  dni: string | null;
  plan: string | null;
  sex: "M" | "F" | null;
  birth_year: number | null;
  height_cm: number | null;
  body_type: string | null;
  conditions: string[];
  coach_name: string | null;
  coach_photo: string | null;
  last_date: string | null;
  last_weight: number | null;
};

export const CLIENT_PAGE_SIZE = 40;
type Viewer = { id: number; scopes: Scope[] };
type ClientFilters = {
  q?: string; coach?: number | null; plan?: string; active: boolean;
  status?: ControlStatus | null; today: string; order?: string; page: number;
};

const sortColumns = new Map([
  ["cliente", 'u.name collate "es-AR-x-icu"'],
  ["coach", 'c.name collate "es-AR-x-icu"'],
  ["control", "l.date"],
  ["medidas", "l.weight_kg"],
  ["perfil", `nullif(concat_ws(' ', u.sex, u.body_type), '') collate "es-AR-x-icu"`],
]);

// Sólo interpolar expresiones fijas. Desempatar por id para que nadie se repita al cambiar de página.
export async function listClients(viewer: Viewer, f: ClientFilters) {
  const coach = viewer.scopes.includes("admin") ? f.coach : viewer.id;
  const sort = sortColumns.get(f.order?.replace(/^-/, "") ?? "");
  const order = sort ? `${sort} ${f.order?.startsWith("-") ? "desc" : "asc"} nulls last,` : "";
  const { rows } = await db.query<ClientRow & { total: number }>(
    `select u.id, u.name, u.email, ${PHOTO_URL}, u.dni, u.plan, u.sex, u.birth_year, u.height_cm, u.body_type, u.conditions,
            c.name as coach_name, c.photo_url as coach_photo, l.date as last_date, l.weight_kg as last_weight,
            (count(*) over ())::int as total
     from users u
     left join users c on c.id = u.coach_id
     left join lateral (select date, weight_kg from checkins where client_id = u.id order by date desc, id desc limit 1) l on true
     where 'user' = any(u.scopes) and u.active = $4
       and ($1::int is null or u.coach_id = $1)
       and ($2::text = '' or u.name ilike '%' || $2 || '%' or u.dni ilike $2 || '%' or u.email ilike '%' || $2 || '%')
       and ($3::text = '' or ($3 = '-' and u.plan is null) or u.plan = $3)
       and ($5::text is null or $5 = case
         when l.date is null then 'sin-control'
         when $6::date - l.date <= ${DUE_DAYS} then 'al-dia'
         when $6::date - l.date <= ${LATE_DAYS} then 'por-vencer'
         else 'atrasado' end)
     order by ${order} u.name collate "es-AR-x-icu", u.id
     limit $7 offset $8`,
    [coach, (f.q ?? "").trim(), f.plan ?? "", f.active, f.status, f.today, CLIENT_PAGE_SIZE, (f.page - 1) * CLIENT_PAGE_SIZE]
  );
  return { rows, total: rows[0]?.total ?? 0 };
}

// El tablero no necesita fichas, fotos de clientes ni contar su historial completo.
export async function dashboardClients(viewer: Viewer, coach: number | null, plan: string) {
  const { rows } = await db.query<DashboardRow>(
    `select u.id, u.plan, u.active, u.client_since, u.coach_id, c.name as coach_name, c.photo_url as coach_photo,
            l.date as last_date, l.body_fat_pct as last_fat, l.prev_fat
     from users u left join users c on c.id = u.coach_id
     left join lateral (
       select date, body_fat_pct, lead(body_fat_pct) over (order by date desc, id desc) as prev_fat
       from (select id, date, body_fat_pct from checkins where client_id = u.id order by date desc, id desc limit 2) recent
       order by date desc, id desc limit 1
     ) l on true
     where 'user' = any(u.scopes) and ($1::int is null or u.coach_id = $1)
       and ($2::text = '' or ($2 = '-' and u.plan is null) or u.plan = $2)`,
    [viewer.scopes.includes("admin") ? coach : viewer.id, plan]
  );
  return rows;
}

export async function checkinDates(viewer: { id: number; scopes: Scope[] }, since: string, coach: number | null = null) {
  const { rows } = await db.query<{ date: string; client_id: number }>(
    `select ch.date, ch.client_id from checkins ch join users u on u.id = ch.client_id
     where ch.date >= $1 and 'user' = any(u.scopes) and ($2::int is null or u.coach_id = $2)`,
    [since, viewer.scopes.includes("admin") ? coach : viewer.id]
  );
  return rows;
}

export type Coach = { id: number; name: string; scopes: Scope[]; title: string | null; photo_url: string | null };

export async function getCoaches() {
  const { rows } = await db.query<Coach>(
    "select id, name, scopes, title, photo_url from users where scopes && array['coach', 'admin'] and active order by 'admin' = any(scopes) desc, name"
  );
  return rows;
}

type UserRow = {
  id: number;
  name: string;
  email: string | null;
  scopes: Scope[];
  photo_url: string | null;
  title: string | null;
  active: boolean;
  linked: boolean;
  coach_name: string | null;
};

export async function listUsers() {
  const { rows } = await db.query<UserRow>(
    `select u.id, u.name, u.email, u.scopes, ${PHOTO_URL}, u.title, u.active, u.clerk_id is not null as linked,
            c.name as coach_name
     from users u left join users c on c.id = u.coach_id
     order by case when 'admin' = any(u.scopes) then 0 when 'coach' = any(u.scopes) then 1 else 2 end, u.name`
  );
  return rows;
}
