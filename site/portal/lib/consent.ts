import "server-only";
import { redirect } from "next/navigation";
import type { PoolClient } from "pg";
import { CONSENT_KINDS, consentChanges, needsConsent, type Consent, type ConsentEdit, type ConsentKind, type Consents } from "./consent-policy";
import { legalVersion } from "@/lib/legal";
import { db, tx } from "./db";
import type { Viewer } from "./auth";

// Los consentimientos de cada cliente (Ley 25.326): qué aceptó, cuándo, de qué versión de los términos y la privacidad
// (db/legal/) y si lo marcó él en el portal o lo cargó el equipo (firmado en papel en el gimnasio). Nunca se borra ni se
// cambia una fila: cada cambio es una fila nueva, y vale la última de cada tipo. Así queda la prueba de cuándo dio o
// retiró cada uno.

export async function getConsents(userId: number, connection: Pick<PoolClient, "query"> = db): Promise<Consents> {
  const { rows } = await connection.query<Consent & { kind: ConsentKind }>(
    `select distinct on (c.kind) c.kind, c.granted, c.version, c.source, c.created_at::text as at, u.name as recorded_by_name
     from consents c left join users u on u.id = c.recorded_by
     where c.user_id = $1
     order by c.kind, c.created_at desc, c.id desc`,
    [userId]
  );
  const state = Object.fromEntries(CONSENT_KINDS.map((k) => [k, null])) as Consents;
  for (const { kind, ...rest } of rows) state[kind] = rest;
  return state;
}

export async function requireConsent(viewer: Viewer) {
  if (!viewer.scopes.includes("user")) return;
  if (needsConsent(await getConsents(viewer.id), legalVersion)) redirect("/portal/mis-datos");
}

export async function recordConsents(userId: number, edit: ConsentEdit) {
  return tx(async (connection) => {
    const account = await connection.query("select id from users where id = $1 for no key update", [userId]);
    if (!account.rowCount && edit.kind === "unsubscribe") return { changed: 0, missing: null, completed: false };
    const current = await getConsents(userId, connection);
    const { changes, missing, completed } = consentChanges(current, legalVersion, edit);
    if (changes.length) {
      const staff = edit.kind === "staff";
      await connection.query(
        `insert into consents (user_id, kind, granted, version, source, recorded_by, created_at)
         select $1, k, g, $4, $5, $6, statement_timestamp() from unnest($2::text[], $3::boolean[]) as t(k, g)`,
        [userId, changes.map((c) => c.kind), changes.map((c) => c.granted), legalVersion, staff ? "equipo" : "portal", staff ? edit.by : userId]
      );
    }
    return { changed: changes.length, missing, completed };
  });
}
