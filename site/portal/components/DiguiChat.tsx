import { cookies, headers } from "next/headers";
import Script from "next/script";
import { getViewer } from "~/lib/auth";
import { hasClerkSession } from "~/lib/digui-cookie";
import { CHAT_HOST, CHAT_PASS_PATH, DIGUI_RECEPTIONIST, signVisitor } from "~/lib/digui";
import { requestHost } from "~/lib/host";
import { DiguiIdentify } from "./DiguiIdentify";

/** Cada layout raíz instala el mismo chat. La cuenta siempre sale de la sesión verificada en el servidor. */
export async function DiguiChat() {
  if (requestHost(await headers()) !== CHAT_HOST) return null;
  const secret = process.env.DIGUI_SIGNING_SECRET;
  const session = hasClerkSession((await cookies()).getAll());
  const viewer = session && secret ? await getViewer().catch(() => null) : null;
  const params = viewer && viewer !== "unregistered" ? { customer_id: String(viewer.id) } : undefined;
  const signed = params && secret ? signVisitor(secret, DIGUI_RECEPTIONIST, params) : undefined;
  return (
    <>
      <Script
        src="https://digui.ai/chat.js"
        data-receptionist={DIGUI_RECEPTIONIST}
        data-params={params && JSON.stringify(params)}
        data-exp={signed && String(signed.exp)}
        data-signature={signed?.signature}
        data-pass-url={CHAT_PASS_PATH}
        async
        strategy={signed ? "afterInteractive" : "lazyOnload"}
      />
      <DiguiIdentify customerId={params?.customer_id} exp={signed?.exp} signature={signed?.signature} />
    </>
  );
}
