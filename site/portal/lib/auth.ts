import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db, tx } from "./db";
import type { Scope } from "./access";

export type Viewer = { id: number; scopes: Scope[]; name: string; email: string };
const COLS = "id, scopes, name, email";

/**
 * Quién entró: su cuenta de Clerk (Google o código por correo) con su fila en users. La primera vez se enlazan por
 * correo, sólo si Clerk lo verificó. "unregistered": entró, pero el admin no cargó su correo.
 */
export const getViewer = cache(async (): Promise<Viewer | "unregistered" | null> => {
  const { userId } = await auth();
  if (!userId) return null;
  const found = await db.query<Viewer>(`select ${COLS} from users where clerk_id = $1`, [userId]);
  if (found.rows[0]) return found.rows[0];

  const user = await currentUser();
  const emails = (user?.emailAddresses ?? [])
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
  if (!emails.length) return "unregistered";
  return tx(async (c) => {
    // Clerk puede pedir varias páginas a la vez al enlazar su primera sesión.
    await c.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [userId]);
    const existing = await c.query<Viewer>(`select ${COLS} from users where clerk_id = $1`, [userId]);
    if (existing.rows[0]) return existing.rows[0];
    const linked = await c.query<Viewer>(
      `update users set clerk_id = $1
       where clerk_id is null and id = (select id from users where clerk_id is null and email = any($2) order by id limit 1 for update)
       returning ${COLS}`,
      [userId, emails]
    );
    return linked.rows[0] ?? "unregistered";
  });
});

export async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer) redirect("/portal/ingresar");
  if (viewer === "unregistered") redirect("/portal/sin-acceso");
  return viewer;
}
