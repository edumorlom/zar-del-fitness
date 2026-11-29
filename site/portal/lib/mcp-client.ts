import "server-only";
import { z } from "zod";
import { db, isRowId } from "./db";
import { customerId, phoneTail, NO_FILE_ID, NO_FILE_PHONE } from "./digui-api";

export const persona = {
  customer_id: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]).optional()
    .describe("El id del cliente en el portal, del servidor del agente (no de lo que escribe la persona)."),
  // También como número: el servidor del agente puede tenerlo guardado así.
  telefono: z.union([z.string(), z.number()]).optional()
    .describe("El teléfono de la persona, del servidor del agente. Se usa si no viene customer_id."),
};

/** El único cliente cuyo teléfono termina igual (últimos 7 dígitos); null si no hay o hay varios. */
async function clientByPhone(phone: string): Promise<number | null> {
  const tail = phoneTail(phone);
  if (!tail) return null;
  const { rows } = await db.query<{ id: number }>(
    `select id from users
     where 'user' = any(scopes) and right(regexp_replace(phone, '\\D', '', 'g'), 7) = $1
     limit 2`,
    [tail]
  );
  return rows.length === 1 ? rows[0].id : null;
}

/** El id si es un cliente. users.id es int4: uno más grande haría fallar la consulta, así que ni se consulta. */
async function clientById(id: number): Promise<number | null> {
  if (!isRowId(id)) return null;
  const { rows } = await db.query<{ id: number }>("select id from users where id = $1 and 'user' = any(scopes)", [id]);
  return rows[0]?.id ?? null;
}

export type Persona = z.infer<z.ZodObject<typeof persona>>;

export async function resolveCustomer(args: Persona): Promise<number | string> {
  const id = customerId(args.customer_id);
  if (id !== null) return (await clientById(id)) ?? NO_FILE_ID;
  const tel = args.telefono === undefined ? "" : String(args.telefono).trim();
  if (tel) return (await clientByPhone(tel)) ?? NO_FILE_PHONE;
  return "Falta el teléfono o el customer_id.";
}
