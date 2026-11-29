import "server-only";
import { cookies, headers } from "next/headers";
import { requestHost } from "@/lib/request-host";
import { getViewer } from "./auth";
import { hasClerkSession } from "./clerk-cookies";
import { signVisitor } from "./digui";
import { CHAT_HOST, DIGUI_RECEPTIONIST } from "./digui-config";

/** null fuera del dominio autorizado, {} para visitantes y una identidad firmada para socios. */
export async function chatIdentity() {
  if (requestHost(await headers()) !== CHAT_HOST) return null;
  const secret = process.env.DIGUI_SIGNING_SECRET;
  if (!secret || !hasClerkSession((await cookies()).getAll())) return {};
  const viewer = await getViewer().catch(() => null);
  if (!viewer || viewer === "unregistered") return {};
  const customerId = String(viewer.id);
  return { customerId, ...signVisitor(secret, DIGUI_RECEPTIONIST, { customer_id: customerId }) };
}
