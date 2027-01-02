import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-static";

/**
 * A plain route, not Next's robots.ts, because that can't emit the
 * Content-Signal line (contentsignals.org): search engines may index the
 * site, AI assistants may quote it in answers, but not train models on it.
 */
export function GET() {
  const body = [
    "User-Agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/",
    "Disallow: /quote/",
    "",
    `Sitemap: ${siteConfig.url}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
