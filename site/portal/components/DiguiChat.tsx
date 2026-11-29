import { cookies, headers } from "next/headers";
import { getViewer } from "~/lib/auth";
import { hasClerkSession } from "~/lib/clerk-cookies";
import { signVisitor } from "~/lib/digui";
import { requestHost } from "@/lib/request-host";
import { CHAT_HOST, DIGUI_RECEPTIONIST } from "~/lib/digui-config";
import { DiguiWidget } from "./DiguiWidget";

/** Cada layout raíz instala el mismo chat. La cuenta siempre sale de la sesión verificada en el servidor. */
export async function DiguiChat() {
  if (requestHost(await headers()) !== CHAT_HOST) return null;
  const secret = process.env.DIGUI_SIGNING_SECRET;
  const session = hasClerkSession((await cookies()).getAll());
  const viewer = session && secret ? await getViewer().catch(() => null) : null;
  const params = viewer && viewer !== "unregistered" ? { customer_id: String(viewer.id) } : undefined;
  const signed = params && secret ? signVisitor(secret, DIGUI_RECEPTIONIST, params) : undefined;
  return <DiguiWidget customerId={params?.customer_id} exp={signed?.exp} signature={signed?.signature} />;
}
