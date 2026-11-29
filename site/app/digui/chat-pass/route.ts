import { CHAT_SESSION, validChatSession } from "~/lib/chat-session";
import { type NextRequest } from "next/server";
import { CHAT_HOST, CHAT_ORIGIN, DIGUI_RECEPTIONIST } from "~/lib/digui-config";
import { requestHost } from "@/lib/request-host";

const headers = { "Cache-Control": "no-store" };
const unavailable = (status: number) => new Response(null, { status, headers });

export async function POST(req: NextRequest) {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (requestHost(req.headers) !== CHAT_HOST || req.headers.get("origin") !== CHAT_ORIGIN ||
      (fetchSite !== null && fetchSite !== "same-origin")) return unavailable(403);
  const secret = process.env.DIGUI_SIGNING_SECRET;
  if (!secret) return unavailable(503);
  if (!validChatSession(secret, req.cookies.get(CHAT_SESSION)?.value)) return unavailable(403);

  try {
    const upstream = await fetch(`https://api.digui.ai/api/receptionists/${DIGUI_RECEPTIONIST}/embed-pass`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "site", audience: CHAT_HOST }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!upstream.ok) return unavailable(upstream.status === 429 ? 429 : 502);
    const { embed, expires_in } = await upstream.json();
    if (typeof embed !== "string" || !embed || !Number.isSafeInteger(expires_in) || expires_in <= 0) return unavailable(502);
    return Response.json({ embed, expires_in }, { headers });
  } catch {
    return unavailable(502);
  }
}
