import "server-only";
import type { PoolClient } from "pg";
import { PHOTO_URL } from "./data.ts";
import { GYM_TIME_ZONE } from "../../lib/gym-time.ts";
import { db, isRowId, tx } from "./db.ts";
import { todayISO } from "./format.ts";
import { createPreference, getPayment } from "./mercadopago.ts";
import { extendPass, MP_IN_PROCESS, MP_REVERSED, mpMatches, PASS_PLAN, type InPersonMethod, type Method, type PaymentStatus } from "./payments.ts";

// Cada cambio bloquea la fila del pago y después la del cliente, siempre en ese orden: dos avisos de Mercado Pago al
// mismo tiempo, o un aviso y la vuelta del cliente al portal, no extienden el pase dos veces.

async function credit(c: PoolClient, paymentId: number, clientId: number, mp: { id: string; status: string } | null = null) {
  // La FK de cada pago ya retiene KEY SHARE. NO KEY UPDATE permite acreditar otros pagos del mismo cliente en serie.
  const { rows } = await c.query<{ pass_expires: string | null }>("select pass_expires from users where id = $1 for no key update", [clientId]);
  const before = rows[0]?.pass_expires ?? null;
  const after = extendPass(before, todayISO());
  await c.query("update users set pass_expires = $2 where id = $1", [clientId, after]);
  await c.query(
    `update payments set status = 'approved', approved_at = now(), pass_before = $2, pass_after = $3,
            mp_payment_id = coalesce($4, mp_payment_id), mp_status = coalesce($5, mp_status)
     where id = $1`,
    [paymentId, before, after, mp?.id ?? null, mp?.status ?? null]
  );
  return after;
}

type Locked = { id: number; client_id: number; status: PaymentStatus; amount: number; currency: string; plan: string; mp_payment_id: string | null; pass_before: string | null; pass_after: string | null };
const LOCKED = "id, client_id, status, amount, currency, plan, mp_payment_id, pass_before, pass_after";

/**
 * Anula un pago aprobado. Si el pase sigue en lo que dejó este pago, vuelve a como estaba; si después hubo otro pago,
 * no se toca (devuelve false) y el vencimiento se corrige a mano en la ficha.
 */
async function revert(c: PoolClient, p: Locked, by: number | null, mpStatus: string | null = null) {
  await c.query("update payments set status = 'cancelled', cancelled_by = $2, mp_status = coalesce($3, mp_status) where id = $1", [p.id, by, mpStatus]);
  const { rowCount } = await c.query("update users set pass_expires = $2 where id = $1 and pass_expires is not distinct from $3", [
    p.client_id,
    p.pass_before,
    p.pass_after,
  ]);
  return Boolean(rowCount);
}

export async function recordInPerson(r: { clientId: number; plan: string; method: InPersonMethod; amount: number; currency: string; note: string | null; by: number }) {
  return tx(async (c) => {
    const { rows } = await c.query<{ id: number }>(
      `insert into payments (client_id, method, plan, amount, currency, note, created_by) values ($1, $2, $3, $4, $5, $6, $7) returning id`,
      [r.clientId, r.method, r.plan, r.amount, r.currency, r.note, r.by]
    );
    return credit(c, rows[0].id, r.clientId);
  });
}

export async function cancelPayment(id: number, by: number) {
  return tx(async (c) => {
    const { rows } = await c.query<Locked & { method: Method }>(`select ${LOCKED}, method from payments where id = $1 for update`, [id]);
    const p = rows[0];
    if (!p || p.status !== "approved") return null;
    return { method: p.method, reverted: await revert(c, p, by) };
  });
}

type Settled =
  | { state: "error" | "unknown" }
  | { state: "approved"; clientId: number; passAfter: string | null }
  | { state: "pending" | "rejected" | "review" | "reversed"; clientId: number };

/**
 * Lo que dice Mercado Pago de un pago, aplicado a su fila (la de su external_reference). Lo llaman el aviso de Mercado
 * Pago y la vuelta del cliente al portal, en cualquier orden y cuantas veces sea: un pago aprobado se acredita una sola
 * vez; uno devuelto (refunded, charged_back) se anula. "error": no se pudo preguntar a Mercado Pago (que vuelva a avisar).
 */
export async function settleMercadoPago(mpId: string): Promise<Settled> {
  // El proveedor puede tardar segundos. La conexión se toma sólo para aplicar el resultado.
  const id = mpId.replace(/^0+(?=\d)/, "");
  const p = await getPayment(id);
  if (!p || String(p.id) !== id) return { state: "error" };
  const ref = Number(p.external_reference);
  if (!isRowId(ref)) return { state: "unknown" };

  return tx(async (c): Promise<Settled> => {
    const { rows } = await c.query<Locked & { method: string }>(`select ${LOCKED}, method from payments where id = $1 for update`, [ref]);
    const row = rows[0];
    if (!row || row.method !== "mercadopago") return { state: "unknown" };
    const clientId = row.client_id;

    // La referencia bloqueada serializa los avisos de todos los cargos de este checkout.
    // Registrar también la devolución que se observa antes de acreditar evita resucitar el cargo.
    if (MP_REVERSED.includes(p.status)) {
      await c.query("insert into mp_reversals(charge, payment_id) values ($1, $2) on conflict do nothing", [id, ref]);
    } else if ((await c.query("select 1 from mp_reversals where charge = $1", [id])).rowCount) {
      return { state: "reversed", clientId };
    }

    // ¿Este pago de Mercado Pago ya se acreditó? En su fila o, si pagó dos veces con el mismo link, en otra.
    const credited =
      row.mp_payment_id === id ? row : (await c.query<Locked>(`select ${LOCKED} from payments where mp_payment_id = $1 for update`, [id])).rows[0];
    if (credited) {
      if (credited.status === "approved" && MP_REVERSED.includes(p.status)) {
        await revert(c, credited, null, p.status);
        return { state: "reversed", clientId };
      }
      return credited.status === "approved" ? { state: "approved", clientId, passAfter: credited.pass_after } : { state: "reversed", clientId };
    }

    if (p.status !== "approved") {
      await c.query("update payments set mp_status = $2 where id = $1 and status = 'pending'", [row.id, p.status]);
      if (MP_REVERSED.includes(p.status)) return { state: "reversed", clientId };
      return { state: MP_IN_PROCESS.includes(p.status) ? "pending" : "rejected", clientId };
    }
    if (!mpMatches(p, row)) {
      console.error(`Mercado Pago: el pago ${id} no coincide con la fila ${row.id} (${p.transaction_amount} ${p.currency_id}): no se acredita.`);
      await c.query("update payments set mp_status = 'approved' where id = $1 and status = 'pending'", [row.id]);
      return { state: "review", clientId };
    }
    // Un segundo pago aprobado con el mismo link (la fila ya se usó): se cobró, así que va en una fila nueva.
    let target = row.id;
    if (row.status !== "pending") {
      const { rows: added } = await c.query<{ id: number }>(
        `insert into payments (client_id, method, plan, amount, currency, created_by) values ($1, 'mercadopago', $2, $3, $4, $1) returning id`,
        [clientId, row.plan, p.transaction_amount, p.currency_id]
      );
      target = added[0].id;
    }
    return { state: "approved", clientId, passAfter: await credit(c, target, clientId, { id, status: p.status }) };
  });
}

export async function beginCheckout(client: { id: number; plan: string; email: string | null }, price: { name: string; amount: number; currency: string }, base: string) {
  const { rows } = await db.query<{ id: number }>(
    "insert into payments (client_id, method, plan, amount, currency, created_by) values ($1, 'mercadopago', $2, $3, $4, $1) returning id",
    [client.id, client.plan, price.amount, price.currency]
  );
  const reference = rows[0].id;
  const preference = await createPreference({
    reference, title: `${price.name} · 1 mes`, amount: price.amount, currency: price.currency, email: client.email, base,
  });
  if (!preference) {
    await db.query("delete from payments where id = $1 and status = 'pending'", [reference]);
    return null;
  }
  await db.query("update payments set mp_preference_id = $2 where id = $1", [reference, preference.id]);
  return preference.init_point;
}

export async function mpInProcess(clientId: number) {
  const { rowCount } = await db.query(
    "select 1 from payments where client_id = $1 and status = 'pending' and mp_status = any($2) and created_at > now() - interval '30 days'",
    [clientId, MP_IN_PROCESS]
  );
  return Boolean(rowCount);
}

type PaymentRow = {
  id: number;
  client_id: number;
  client_name: string;
  method: Method;
  status: PaymentStatus;
  amount: number;
  currency: string;
  pass_before: string | null;
  pass_after: string | null;
  note: string | null;
  mp_status: string | null;
  at: Date;
  created_by_name: string | null;
  by_client: boolean;
};

/**
 * Los pagos (todos, o los de un cliente), el último primero: los aprobados, los anulados y los de Mercado Pago que siguen en proceso o hay que
 * revisar. Los checkouts que el cliente abrió y no pagó no aparecen.
 */
export async function listPayments(limit = 100, clientId: number | null = null) {
  const { rows } = await db.query<PaymentRow>(
    `select p.id, p.client_id, u.name as client_name, p.method, p.status, p.amount, p.currency, p.pass_before, p.pass_after,
            p.note, p.mp_status, coalesce(p.approved_at, p.created_at) as at, b.name as created_by_name,
            p.created_by = p.client_id as by_client
     from payments p join users u on u.id = p.client_id left join users b on b.id = p.created_by
     where (p.status <> 'pending' or p.mp_status = any($2) or p.mp_status = 'approved') and ($3::int is null or p.client_id = $3)
     order by coalesce(p.approved_at, p.created_at) desc, p.id desc limit $1`,
    [limit, MP_IN_PROCESS, clientId]
  );
  return rows;
}

type PassRow = {
  id: number;
  name: string;
  email: string | null;
  photo_url: string | null;
  plan: string;
  pass_expires: string | null;
  last_paid_at: Date | null;
  last_method: Method | null;
};

/** Los clientes activos de los planes que se pagan desde el portal, con su último pago: los más urgentes primero. */
export async function payablePasses() {
  const { rows } = await db.query<PassRow>(
    `select u.id, u.name, u.email, ${PHOTO_URL}, u.plan, u.pass_expires, lp.approved_at as last_paid_at, lp.method as last_method
     from users u
     left join lateral (select approved_at, method from payments where client_id = u.id and status = 'approved'
                        order by approved_at desc limit 1) lp on true
     where 'user' = any(u.scopes) and u.active and u.plan = $1
     order by u.pass_expires nulls first, u.name`,
    [PASS_PLAN]
  );
  return rows;
}

/** Lo cobrado desde un día ("AAAA-MM-DD", en hora argentina), por medio de pago. */
export async function totalsSince(day: string) {
  const { rows } = await db.query<{ method: Method; currency: string; total: number; n: number }>(
    `select method, currency, sum(amount)::numeric as total, count(*)::int as n from payments
     where status = 'approved' and (approved_at at time zone $2)::date >= $1
     group by method, currency`,
    [day, GYM_TIME_ZONE]
  );
  return rows;
}
