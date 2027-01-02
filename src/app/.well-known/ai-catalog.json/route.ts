import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-static";

/** AI Catalog: where MCP clients look first to find this domain's server. */
export function GET() {
  return Response.json(
    {
      specVersion: "1.0",
      entries: [
        {
          identifier: "urn:air:giftsgulfagency.com:mcp:website",
          type: "application/mcp-server-card+json",
          url: `${siteConfig.url}/mcp/server-card`,
        },
      ],
    },
    {
      headers: {
        "Content-Type": "application/ai-catalog+json",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
