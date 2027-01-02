import { agentTools } from "@/lib/agents/tools";
import { findAgentPage, pageMarkdown, searchPages } from "@/lib/agents/pages";
import { getSettings } from "@/lib/settings";
import { siteConfig } from "@/lib/site-config";
import { sections } from "@/lib/site-data";

/** Newest first. The server is stateless, so both behave the same here. */
export const MCP_VERSIONS = ["2025-11-25", "2025-06-18"];
export const mcpServer = {
  name: "com.giftsgulfagency/website",
  title: siteConfig.name,
  version: "1.0.0",
  /** Server Card limit: 100 characters. */
  description: "Search and read Gifts Gulf Advertising's printing, signage, events and gifting pages.",
};
const capabilities = { tools: { listChanged: false } };

/** Server Card (SEP-2127), the format current MCP clients read. */
export function serverCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    ...mcpServer,
    websiteUrl: siteConfig.url,
    icons: [{ src: `${siteConfig.url}/icon.png`, mimeType: "image/png", sizes: ["512x512"] }],
    remotes: [{ type: "streamable-http", url: `${siteConfig.url}/mcp`, supportedProtocolVersions: MCP_VERSIONS }],
  };
}

/** The same card plus the fields of the earlier SEP-1649 draft, for tools still reading that. */
export function legacyServerCard() {
  const endpoint = `${siteConfig.url}/mcp`;
  return {
    ...serverCard(),
    protocolVersion: MCP_VERSIONS[0],
    serverInfo: { name: mcpServer.name, title: mcpServer.title, version: mcpServer.version },
    endpoint,
    transport: { type: "streamable-http", endpoint },
    capabilities,
    authentication: { required: false, schemes: [] },
  };
}

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };
const text = (t: string): ToolResult => ({ content: [{ type: "text", text: t }] });
const json = (v: unknown) => text(JSON.stringify(v, null, 2));
const toolError = (t: string): ToolResult => ({ ...text(t), isError: true });

/** Returns undefined for an unknown tool name. */
async function callTool(name: string, args: Record<string, unknown>): Promise<ToolResult | undefined> {
  switch (name) {
    case "search_site": {
      const query = typeof args.query === "string" ? args.query.slice(0, 200) : "";
      if (!query.trim()) return toolError("\"query\" is required.");
      const limit = Number.isInteger(args.limit) ? Math.min(Math.max(args.limit as number, 1), 20) : 8;
      const results = searchPages(query, limit);
      return results.length ? json(results) : text("No matching pages. Try fewer or broader words, or list_services.");
    }
    case "get_page": {
      if (typeof args.path !== "string") return toolError("\"path\" is required.");
      const page = findAgentPage(args.path.slice(0, 300));
      return page ? text(pageMarkdown(page)) : toolError("No such page. Use search_site to find the right path.");
    }
    case "list_services":
      return json(sections.map((s) => ({ name: s.name, url: `${siteConfig.url}/${s.slug}`, description: s.short })));
    case "get_contact_details": {
      const s = await getSettings();
      return json({
        name: siteConfig.name,
        email: s.contactEmail,
        phone: s.contactPhone,
        quoteForm: `${siteConfig.url}/contact`,
        citiesServed: siteConfig.cities,
      });
    }
  }
}

type Reply = { jsonrpc: "2.0"; id: string | number | null } & (
  | { result: unknown }
  | { error: { code: number; message: string } }
);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Handles one JSON-RPC message. Returns null for notifications, which get no reply. */
export async function handleMcp(message: unknown): Promise<Reply | null> {
  const fail = (id: Reply["id"], code: number, msg: string): Reply => ({ jsonrpc: "2.0", id, error: { code, message: msg } });
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return fail(null, -32600, "Invalid request");
  }
  const { id, method } = message;
  if (typeof id !== "string" && typeof id !== "number") return null;
  const params = isObject(message.params) ? message.params : {};
  const ok = (result: unknown): Reply => ({ jsonrpc: "2.0", id, result });

  switch (method) {
    case "initialize": {
      const asked = String(params.protocolVersion ?? "");
      return ok({
        protocolVersion: MCP_VERSIONS.includes(asked) ? asked : MCP_VERSIONS[0],
        capabilities,
        serverInfo: { name: mcpServer.name, title: mcpServer.title, version: mcpServer.version },
        instructions: `Read-only access to ${siteConfig.url}. Prices are quoted per project, so send people to ${siteConfig.url}/contact for a quote.`,
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: agentTools });
    case "tools/call": {
      const result = await callTool(String(params.name ?? ""), isObject(params.arguments) ? params.arguments : {});
      return result ? ok(result) : fail(id, -32602, `Unknown tool: ${String(params.name).slice(0, 80)}`);
    }
    default:
      return fail(id, -32601, "Method not found");
  }
}
