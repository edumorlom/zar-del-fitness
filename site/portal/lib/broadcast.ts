import "server-only";
import { PLANS } from "./clients";
import { db } from "./db";
import { isEmail } from "./form";

const DEFAULT_TEMPLATE = {
  subject: "Novedades de Zar del Fitness",
  body: "Hola, {nombre}.\n\nTe escribimos para contarte...\n\nUn abrazo,\nEl equipo de Zar del Fitness",
};

type Member = { id: number; name: string; email: string; plan: string | null; coach_id: number | null; coach_name: string | null; opted_out: boolean };

export const SUBJECT_LIMIT = 200;
export const BODY_LIMIT = 10_000;

export async function broadcastAudience() {
  const { rows } = await db.query<Omit<Member, "email"> & { email: string | null }>(
    `select u.id, u.name, u.email, u.plan, u.coach_id, coach.name as coach_name,
            (select c.granted from consents c where c.user_id = u.id and c.kind = 'marketing'
             order by c.created_at desc, c.id desc limit 1) is false as opted_out
     from users u left join users coach on coach.id = u.coach_id
     where 'user' = any(u.scopes) and u.active order by u.name, u.id`
  );
  const clients = rows.filter((r): r is Member => isEmail(r.email));
  return { clients, noEmail: rows.length - clients.length };
}

const planGroup = (id: string | null) => `plan:${id || "-"}`;
const coachGroup = (id: number) => `coach:${id}`;

function memberships(member: Member) {
  const groups = ["all", planGroup(member.plan)];
  if (member.coach_id) groups.push(coachGroup(member.coach_id));
  return groups;
}

export function broadcastGroups(clients: Member[]) {
  const coaches = new Map<number, string>();
  const counts = new Map<string, { n: number; out: number }>();
  for (const client of clients) {
    if (client.coach_id) coaches.set(client.coach_id, client.coach_name ?? "Coach");
    for (const key of memberships(client)) {
      const count = counts.get(key) ?? { n: 0, out: 0 };
      count.n++;
      if (client.opted_out) count.out++;
      counts.set(key, count);
    }
  }
  const group = (value: string, label: string) => ({ value, label, ...(counts.get(value) ?? { n: 0, out: 0 }) });
  return [
    group("all", "Todos los clientes"),
    ...PLANS.map((p) => group(planGroup(p.id), `Plan ${p.label}`)),
    group(planGroup(null), "Sin plan"),
    ...[...coaches].sort((a, b) => a[1].localeCompare(b[1])).map(([id, name]) => group(coachGroup(id), `Clientes de ${name}`)),
  ];
}

export function recipients(clients: Member[], form: FormData, promo: boolean) {
  const groups = new Set(form.getAll("group").map(String));
  const selected = new Set(form.getAll("client").map(Number));
  const seen = new Set<string>();
  return clients.filter((m) => (!promo || !m.opted_out) && (selected.has(m.id) || memberships(m).some((key) => groups.has(key))))
    .sort((a, b) => a.id - b.id)
    .filter(({ email }) => {
      const address = email.toLowerCase();
      if (seen.has(address)) return false;
      seen.add(address);
      return true;
    });
}

export async function getBroadcastTemplate() {
  const { rows } = await db.query<typeof DEFAULT_TEMPLATE>("select subject, body from broadcast_template where id = 1");
  return rows[0] ?? DEFAULT_TEMPLATE;
}

export async function saveBroadcastTemplate(subject: string, body: string) {
  await db.query(
    `insert into broadcast_template (id, subject, body) values (1, $1, $2)
     on conflict (id) do update set subject = excluded.subject, body = excluded.body, updated_at = now()`,
    [subject, body]
  );
}
