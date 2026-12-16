import "server-only";
import pg, { type PoolClient } from "pg";

// date como texto "AAAA-MM-DD" (pg lo da como Date a la medianoche del servidor, y en UTC corre el día) y numeric
// como número (pg lo da como texto).
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1700, parseFloat);

// Los identificadores serial del portal ocupan un entero de Postgres de 32 bits.
export const isRowId = (value: number) => Number.isInteger(value) && value > 0 && value <= 2_147_483_647;

// Un solo pool compartido, también con la recarga en caliente de `next dev`.
const g = globalThis as unknown as { pool?: pg.Pool };
function createPool() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10, connectionTimeoutMillis: 5000 });
  pool.on("error", (err) => console.error("Se perdió una conexión inactiva de Postgres", err.name));
  return pool;
}
export const db = (g.pool ??= createPool());

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await db.connect();
  let discard = false;
  try {
    await c.query("begin");
    const value = await fn(c);
    await c.query("commit");
    return value;
  } catch (e) {
    try {
      await c.query("rollback");
    } catch {
      discard = true;
    }
    throw e;
  } finally {
    c.release(discard);
  }
}
