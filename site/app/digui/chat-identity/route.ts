import { chatIdentity } from "~/lib/chat-identity";

export async function GET() {
  return Response.json(await chatIdentity(), { headers: { "Cache-Control": "private, no-store" } });
}
