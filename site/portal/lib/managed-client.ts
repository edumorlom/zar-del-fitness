import "server-only";
import { canManage } from "./access";
import type { Viewer } from "./auth";
import { db, isRowId } from "./db";

type Managed = { id: number; coach_id: number | null; external_id: string | null; name: string; email: string | null; active: boolean };

export async function managedClient(viewer: Viewer, clientId: number): Promise<Managed | null> {
  if (!isRowId(clientId)) return null;
  const { rows } = await db.query<Managed>("select id, coach_id, external_id, name, email, active from users where id = $1", [clientId]);
  return rows[0] && canManage(viewer, rows[0]) ? rows[0] : null;
}
