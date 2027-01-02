import { handleMcp } from "@/lib/agents/mcp";

/**
 * Public, read-only, stateless MCP server (Streamable HTTP, JSON replies).
 * It only returns content already published on the site, so it needs no
 * sign-in and accepts any origin.
 */
const MAX_BODY = 64 * 1024;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id",
};
const rpcError = (status: number, code: number, message: string) =>
  Response.json({ jsonrpc: "2.0", id: null, error: { code, message } }, { status, headers: cors });

export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > MAX_BODY) return rpcError(413, -32600, "Request too large");
  let message: unknown;
  try {
    message = JSON.parse(body);
  } catch {
    return rpcError(400, -32700, "Parse error");
  }
  const reply = await handleMcp(message);
  if (!reply) return new Response(null, { status: 202, headers: cors });
  return Response.json(reply, { headers: { ...cors, "Cache-Control": "no-store" } });
}

// No server-initiated stream and no sessions: the spec's answer is 405.
const notAllowed = () => new Response(null, { status: 405, headers: { ...cors, Allow: "POST, OPTIONS" } });
export const GET = notAllowed;
export const DELETE = notAllowed;

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}
