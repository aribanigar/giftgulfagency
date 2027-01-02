import { legacyServerCard } from "@/lib/agents/mcp";

export const dynamic = "force-static";

export function GET() {
  return Response.json(legacyServerCard(), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
