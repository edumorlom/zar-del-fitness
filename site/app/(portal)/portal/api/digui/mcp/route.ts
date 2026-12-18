import { createMcpHandler } from "@modelcontextprotocol/server";
import { keyOk } from "~/lib/digui-api";
import { portalMcp } from "~/lib/mcp";

// El servidor MCP del portal (portal/lib/mcp.ts), por Streamable HTTP (2026-07-28, con fallback 2025 sin estado):
// <portalUrl>/api/digui/mcp, con la clave de Digui (Authorization: Bearer <DIGUI_API_KEY>). Sin estado: cada pedido
// arma su servidor y responde JSON, así no hay sesiones que guardar entre réplicas de Railway.
export const dynamic = "force-dynamic";

const mcpHandler = createMcpHandler(() => portalMcp(), { responseMode: "json" });

async function handle(req: Request) {
  if (!keyOk(req.headers.get("authorization"), process.env.DIGUI_API_KEY))
    return Response.json({ jsonrpc: "2.0", error: { code: -32001, message: "Clave equivocada." }, id: null }, { status: 401 });
  return mcpHandler.fetch(req);
}

export { handle as GET, handle as POST, handle as DELETE };
