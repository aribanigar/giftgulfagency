import { agentPages, findAgentPage, pageMarkdown } from "@/lib/agents/pages";
import { siteConfig } from "@/lib/site-config";

/**
 * Markdown version of each page. Reached through src/proxy.ts, which rewrites
 * /printing.md and `Accept: text/markdown` requests here.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return agentPages.map((p) => ({ path: p.path === "/" ? ["index"] : p.path.slice(1).split("/") }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const page = findAgentPage((await params).path.join("/"));
  if (!page) return new Response("Not found\n", { status: 404 });
  return new Response(pageMarkdown(page), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // Same content as the HTML page: search engines should index that one.
      Link: `<${siteConfig.url}${page.path === "/" ? "" : page.path}>; rel="canonical", </llms.txt>; rel="describedby"; type="text/plain"`,
      Vary: "Accept",
    },
  });
}
