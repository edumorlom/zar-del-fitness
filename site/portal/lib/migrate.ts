import { GYM_TIME_ZONE } from "../../lib/gym-time.ts";
import { SCOPES } from "./access.ts";
import { CONSENT_KINDS, CONSENT_SOURCES } from "./consent-policy.ts";
import { tx } from "./db.ts";
import { METHODS, PAYMENT_STATUSES } from "./payments.ts";
import { APPOINTMENT_STATUSES, RESERVES_SLOT } from "./appointment-status.ts";

const CHECKS = {
  "users.scopes": SCOPES,
  "consents.kind": CONSENT_KINDS,
  "consents.source": CONSENT_SOURCES,
  "appointments.status": APPOINTMENT_STATUSES,
  "payments.method": METHODS,
  "payments.status": PAYMENT_STATUSES,
};
type Checked = keyof typeof CHECKS;
const quoted = (col: Checked) => CHECKS[col].map((v) => `'${v}'`).join(", ");
const check = (col: Checked) => col === "users.scopes"
  ? `check (scopes <> '{}' and scopes <@ array[${quoted(col)}])`
  : `check (${col.split(".")[1]} in (${quoted(col)}))`;

const SCHEMA = `
create table if not exists users (
  id serial primary key,
  scopes text[] not null default '{user}' ${check("users.scopes")},
  email text unique,
  clerk_id text unique,
  name text not null,
  coach_id int references users(id) on delete set null,
  phone text,
  photo_url text,
  plan text,
  client_since date not null default (now() at time zone '${GYM_TIME_ZONE}')::date,
  pass_expires date,
  next_control_at timestamptz,
  goal text,
  external_id text unique,
  dni text,
  sex text check (sex in ('M', 'F')),
  birth_year int check (birth_year between 1900 and 2100),
  height_cm int check (height_cm between 80 and 250),
  body_type text,
  conditions text[] not null default '{}',
  medications text,
  notes text,
  active boolean not null default true,
  title text,
  certificate_url text,
  evaluation_reminder_on date,
  created_at timestamptz not null default now()
);

create table if not exists checkins (
  id serial primary key,
  client_id int not null references users(id) on delete cascade,
  date date not null,
  weight_kg numeric(5, 1) not null check (weight_kg between 20 and 400),
  body_fat_pct numeric(4, 1) not null check (body_fat_pct between 1 and 80),
  created_by int references users(id) on delete set null,
  chest_cm numeric(5, 1),
  abdomen_cm numeric(5, 1),
  biceps_r_cm numeric(5, 1),
  biceps_l_cm numeric(5, 1),
  leg_r_cm numeric(5, 1),
  leg_l_cm numeric(5, 1),
  biological_age int,
  visceral_fat numeric(4, 1),
  bmr_kcal int,
  waist_cm numeric(5, 1),
  hip_cm numeric(5, 1),
  bust_cm numeric(5, 1),
  created_at timestamptz not null default now()
);
create index if not exists checkins_recent on checkins(client_id, date desc, id desc) include (weight_kg, body_fat_pct);

-- El plan de alimentación que se le da en una evaluación. Lo ven el cliente y quien lo maneja.
create table if not exists diets (
  id serial primary key,
  checkin_id int not null unique references checkins(id) on delete cascade,
  goal text,
  breakfast text,
  morning_snack text,
  lunch text,
  afternoon_snack text,
  dinner text,
  supplements text
);

-- Los turnos de control, en el calendario de Google del Zar. El cliente pide (requested); el admin o su coach confirma,
-- mueve o rechaza. requested_at: lo que había pedido, si se lo movieron.
create table if not exists appointments (
  id serial primary key,
  client_id int not null references users(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'requested' ${check("appointments.status")},
  requested_at timestamptz,
  google_event_id text,
  created_by int references users(id) on delete set null,
  decided_by int references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists appointments_time on appointments(starts_at);
create index if not exists appointments_open_client on appointments(client_id, ends_at) where ${RESERVES_SLOT};
-- Un solo calendario: dos turnos vivos no pueden empezar a la misma hora.
create unique index if not exists appointments_slot on appointments(starts_at) where ${RESERVES_SLOT};

-- Las fotos de progreso del cliente, en el bucket (/portal/archivos/alumnos/<external_id>/progreso/<uuid>.jpg). Las suben su
-- coach o el admin; las ven él, su coach y el admin.
create table if not exists progress_photos (
  id serial primary key,
  client_id int not null references users(id) on delete cascade,
  key text not null unique,
  taken_on date not null default (now() at time zone '${GYM_TIME_ZONE}')::date,
  uploaded_by int references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists progress_photos_recent on progress_photos(client_id, taken_on desc, id desc);

-- Los pagos del pase (por ahora, sólo Premium: portal/lib/payments.ts). Con Mercado Pago lo paga el cliente desde el
-- portal: la fila queda 'pending' hasta que Mercado Pago lo aprueba (mp_status: lo último que dijo). En efectivo o con
-- tarjeta en el local lo carga el admin o recepción, ya aprobado. Cada pago aprobado extiende el pase un mes:
-- pass_before y pass_after son el vencimiento antes y después, para poder anularlo.
create table if not exists payments (
  id serial primary key,
  client_id int not null references users(id) on delete cascade,
  method text not null ${check("payments.method")},
  status text not null default 'pending' ${check("payments.status")},
  plan text not null,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'ARS',
  pass_before date,
  pass_after date,
  note text,
  mp_preference_id text,
  mp_payment_id text unique,
  mp_status text,
  created_by int references users(id) on delete set null,
  cancelled_by int references users(id) on delete set null,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
create index if not exists payments_client on payments(client_id, created_at);
create index if not exists payments_approved on payments(approved_at) where status = 'approved';

-- La plantilla del correo masivo (Broadcast, sólo el admin): una sola fila, la última que se mandó.
create table if not exists broadcast_template (
  id int primary key default 1 check (id = 1),
  subject text not null,
  body text not null,
  updated_at timestamptz not null default now()
);

-- Los consentimientos de cada cliente (portal/lib/consent.ts, Ley 25.326): qué aceptó o retiró, de qué versión de los
-- términos y la privacidad (db/legal/), y si lo marcó en el portal o lo cargó el equipo. Una fila por cambio, nunca se
-- cambia ni se borra (salvo con la cuenta): vale la última de cada tipo.
create table if not exists consents (
  id serial primary key,
  user_id int not null references users(id) on delete cascade,
  kind text not null ${check("consents.kind")},
  granted boolean not null,
  version text not null,
  source text not null default 'portal' ${check("consents.source")},
  recorded_by int references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists consents_user on consents(user_id, kind, created_at desc);

-- Conserva las claves del bucket y los parámetros de versión. El servidor saliente también admite estas rutas.
update users set photo_url = '/portal' || photo_url where photo_url like '/archivos/%';
update users set certificate_url = '/portal' || certificate_url where certificate_url like '/archivos/%';
drop index if exists checkins_client, progress_photos_client;
`;

const PROVIDERS = `
-- Una devolución puede llegar antes que la respuesta de aprobación del mismo cargo.
-- El enlace de checkout puede tener varios cargos, cada uno con su propio estado.
create table if not exists mp_reversals (
  charge text primary key,
  payment_id int not null references payments(id) on delete cascade,
  recorded_at timestamptz not null default now()
);

-- Una tarea por evento, sin datos personales. Sólo se guarda el último estado deseado.
-- Sobrevive a la eliminación del turno (incluido el borrado en cascada del cliente).
create table if not exists calendar_sync (
  event_id text primary key,
  appointment_id int,
  create_event boolean not null,
  revision bigint not null default 1,
  attempts int not null default 0,
  due_at timestamptz not null default now(),
  lease uuid,
  lease_until timestamptz
);
create or replace function enqueue_calendar_sync() returns trigger language plpgsql as $$
declare
  previous_id text;
  next_id text;
begin
  if tg_op <> 'INSERT' and old.status = 'confirmed' then previous_id := old.google_event_id; end if;
  if tg_op <> 'DELETE' and new.status = 'confirmed' then next_id := new.google_event_id; end if;
  if previous_id is not null and previous_id is distinct from next_id and old.ends_at > now() then
    insert into calendar_sync(event_id, appointment_id, create_event) values(previous_id, null, false)
    on conflict (event_id) do update set appointment_id = null, create_event = false,
      revision = calendar_sync.revision + 1, attempts = 0, due_at = now();
  end if;
  if next_id is not null then
    insert into calendar_sync(event_id, appointment_id, create_event) values(next_id, new.id, previous_id is distinct from next_id)
    on conflict (event_id) do update set appointment_id = excluded.appointment_id,
      create_event = calendar_sync.create_event or excluded.create_event,
      revision = calendar_sync.revision + 1, attempts = 0, due_at = now();
  end if;
  return null;
end $$;
create or replace trigger appointments_calendar_sync
after insert or update of starts_at, ends_at, status, google_event_id or delete on appointments
for each row execute function enqueue_calendar_sync();
`;

// La versión 1 parte de una base vacía o del esquema en producción del 16/12/2026.
// Cada cambio posterior se agrega al final. El bloqueo serializa el primer arranque de varias réplicas.
const migrations = [SCHEMA, PROVIDERS];

export async function migrate() {
  await tx(async (c) => {
    await c.query("set local lock_timeout = '5s'");
    await c.query("select pg_advisory_xact_lock(hashtextextended('zar:portal:migrate', 0))");
    await c.query("create table if not exists portal_migrations (version int primary key, applied_at timestamptz not null default now())");
    const { rows } = await c.query<{ version: number }>("select coalesce(max(version), 0) as version from portal_migrations");
    for (let i = rows[0].version; i < migrations.length; i++) {
      await c.query(migrations[i]);
      await c.query("insert into portal_migrations (version) values ($1)", [i + 1]);
    }
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (email) {
      await c.query(
        `insert into users (scopes, email, name)
         select '{admin}'::text[], $1, 'Admin' where not exists (select 1 from users where 'admin' = any(scopes))
         on conflict (email) do nothing`,
        [email]
      );
    }
  });
}
