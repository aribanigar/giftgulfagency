import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { siteConfig } from "@/lib/site-config";

// Collapses every other hostname this app is reachable on (the bare
// Vercel domain, the apex domain) onto the one canonical host from
// siteConfig.url, with a permanent redirect. Without this, Google (and
// browsers) see the same page as three separate URLs — the actual cause
// of the recurring www/non-www/vercel.app duplication, not something
// that clears on its own or that a cache-clear on Google's side fixes.
//
// Preview/branch deployment URLs (e.g. *-git-*.vercel.app) are
// deliberately NOT in this list, so they keep working unredirected.
const CANONICAL_HOST = new URL(siteConfig.url).host;
const REDIRECT_HOSTS = new Set(["giftsgulfagency.com", "giftsgulfagency.vercel.app"]);

// Paths with no Markdown version: private areas, endpoints and legal pages.
// Anything with a file extension (images, sitemap.xml) is skipped too.
const HTML_ONLY = /^\/(admin|api|quote|mcp|md|privacy|terms|_next|\.well-known)(\/|$)|\.[a-z0-9]+$/i;

/** True when the client lists text/markdown and doesn't prefer HTML over it. */
function prefersMarkdown(accept: string | null) {
  if (!accept?.includes("text/markdown")) return false;
  const q = (type: string) => {
    const entry = accept.split(",").map((s) => s.trim()).find((s) => s.split(";")[0].trim() === type);
    return entry ? Number(/;\s*q=([\d.]+)/.exec(entry)?.[1] ?? 1) : 0;
  };
  return q("text/markdown") > 0 && q("text/markdown") >= q("text/html");
}

export function proxy(request: NextRequest) {
  // request.nextUrl.hostname reflects Next.js's internal request URL, not
  // necessarily the inbound Host header (confirmed to diverge under
  // `next start`) — the Host header itself is the reliable signal for
  // which domain a request actually arrived on.
  const host = request.headers.get("host");
  if (host && REDIRECT_HOSTS.has(host) && host !== CANONICAL_HOST) {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.host = CANONICAL_HOST;
    url.port = "";
    return NextResponse.redirect(url, 308);
  }

  // Markdown for AI agents: /printing.md, or any page asked for as Markdown.
  const { pathname } = request.nextUrl;
  const mdFile = pathname.endsWith(".md") && !pathname.startsWith("/md/");
  const page = !HTML_ONLY.test(pathname);
  if (mdFile || (page && prefersMarkdown(request.headers.get("accept")))) {
    const url = request.nextUrl.clone();
    url.pathname = `/md${mdFile ? pathname.slice(0, -3) : pathname === "/" ? "/index" : pathname}`;
    return NextResponse.rewrite(url);
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
