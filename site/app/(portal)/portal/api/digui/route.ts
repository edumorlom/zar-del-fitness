import { mcpGuide } from "~/lib/mcp-tools";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return new Response(mcpGuide(request), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
