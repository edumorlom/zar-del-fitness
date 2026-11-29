import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { portalUrl } from "@/lib/site-address";

// La clave de la firma del link: UNSUBSCRIBE_SECRET, o la de Clerk si no está (con otro prefijo, para que una firma de
// acá no sirva para otra cosa). Sin ninguna de las dos (desarrollo), los links no se firman y la página no da de baja.
const secret = () => process.env.UNSUBSCRIBE_SECRET || process.env.CLERK_SECRET_KEY || "";

const sign = (userId: number) => createHmac("sha256", secret()).update(`baja-correos:${userId}`).digest("hex").slice(0, 32);

export const unsubscribeUrl = (userId: number) => `${portalUrl}/correos?c=${userId}&t=${sign(userId)}`;

export function verifyUnsubscribe(userId: number, token: string) {
  if (!secret() || !Number.isInteger(userId) || !/^[0-9a-f]{32}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(sign(userId)), Buffer.from(token));
}
