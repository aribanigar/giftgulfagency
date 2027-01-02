import { serverCard } from "@/lib/agents/mcp";

export const dynamic = "force-static";

export function GET() {
  return Response.json(serverCard(), {
    headers: {
      "Content-Type": "application/mcp-server-card+json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
