/**
 * Read-only tools offered to AI agents, both over MCP (/mcp) and to agents
 * inside the browser (WebMCP). Deliberately nothing here submits a quote: an
 * enquiry carries personal details, so it goes through the forms, which the
 * visitor sends themselves.
 */
export const agentTools = [
  {
    name: "search_site",
    title: "Search the site",
    description:
      "Search Gifts Gulf Advertising's services, products, buyer's guides, city pages and articles. Returns matching pages with URLs. Use get_page to read one.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What to look for, e.g. \"roll-up banners Dubai\"" },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Maximum results, default 8" },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_page",
    title: "Read a page",
    description: "Read one page of the site as Markdown, including options, sizes, approvals and FAQs.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string", description: "Page path or URL, e.g. \"/signages\"" } },
      required: ["path"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_services",
    title: "List services",
    description: "List the services offered, with a short description and URL for each.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_contact_details",
    title: "Get contact details",
    description: "Get the email, phone number, cities served and quote request page.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
  },
] as const;

export type AgentToolName = (typeof agentTools)[number]["name"];
