import { blogPosts } from "@/lib/blog-data";
import type { Block, GuideSection } from "@/lib/content-types";
import { locations } from "@/lib/locations";
import { places } from "@/lib/places";
import { products, productsForSection } from "@/lib/products";
import { serviceGuides } from "@/lib/service-guides";
import { siteConfig } from "@/lib/site-config";
import { markets, sections, siteFaqs, type Faq, type QuickFact } from "@/lib/site-data";
import { buildTopicCityPage, topicCityPairs } from "@/lib/topic-city";
import { topics, topicsByCategory, topicsForSection } from "@/lib/topics";

/**
 * Plain-text view of the site for AI agents. One list feeds /llms.txt, the
 * Markdown version of each page (/printing.md, or any page requested with
 * `Accept: text/markdown`) and the MCP tools, all built from the same typed
 * data as the HTML pages, so they can't say different things.
 */
export type AgentPage = {
  /** Site path, "/" for the homepage. */
  path: string;
  title: string;
  description: string;
  kind: "main" | "service" | "product" | "guide" | "city-guide" | "article" | "location";
  /** Markdown body, without the H1. */
  body: () => string;
};

const abs = (path: string) => `${siteConfig.url}${path === "/" ? "" : path}`;
const link = (title: string, path: string) => `[${title}](${abs(path)})`;
const bullets = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
const row = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;
const join = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join("\n\n");

function blockMd(b: Block): string {
  if (b.type === "p") return b.text;
  if (b.type === "ul") return bullets(b.items);
  return join(b.caption, [row(b.head), row(b.head.map(() => "---")), ...b.rows.map(row)].join("\n"));
}
const sectionsMd = (list: GuideSection[]) =>
  list.map((s) => join(`## ${s.heading}`, ...s.blocks.map(blockMd))).join("\n\n");
const faqsMd = (faqs: Faq[]) =>
  faqs.length ? join("## Questions and answers", ...faqs.map((f) => `### ${f.q}\n\n${f.a}`)) : "";
const factsMd = (facts: QuickFact[]) => bullets(facts.map((f) => `**${f.label}:** ${f.value}`));
const linksMd = (heading: string, items: { name: string; path: string }[]) =>
  items.length ? `## ${heading}\n\n${bullets(items.map((i) => link(i.name, i.path)))}` : "";

const servicesMd = () =>
  bullets(sections.map((s) => `${link(s.name, `/${s.slug}`)}: ${s.short}`));

const mainPages: AgentPage[] = [
  {
    path: "/",
    title: siteConfig.name,
    description: siteConfig.description,
    kind: "main",
    body: () =>
      join(
        "## Services",
        servicesMd(),
        "## Where we deliver",
        bullets(locations.map((l) => link(`${l.city}, ${l.country}`, `/locations/${l.slug}`))),
        `To request a quote, use the form at ${abs("/contact")}.`,
        faqsMd(siteFaqs),
      ),
  },
  {
    path: "/about",
    title: `About ${siteConfig.name}`,
    description: "Who we are, what we produce and the Gulf cities we deliver to.",
    kind: "main",
    body: () => join(siteConfig.description, "## Services", servicesMd(), "## Cities", bullets(markets)),
  },
  {
    path: "/contact",
    title: "Contact and quote requests",
    description: "How to request a quote: what to include and how to reach the team.",
    kind: "main",
    body: () =>
      join(
        `Request a quote with the form at ${abs("/contact")}. Pricing is per project; there is no fixed price list.`,
        "## What to include",
        bullets([
          "The service and the exact item, for example roll-up banners or a 3D shop sign",
          "Quantity, and size or specifications if known",
          "City or venue, and whether installation is needed",
          "The date it is needed",
          "Whether artwork is print-ready",
          "Name, email and phone number with country code",
        ]),
      ),
  },
  {
    path: "/portfolio",
    title: "Work",
    description: "The kinds of work we produce, by service.",
    kind: "main",
    body: () => servicesMd(),
  },
  {
    path: "/directory",
    title: "Directory of products and guides",
    description: "Every product and buyer's guide, grouped by category.",
    kind: "main",
    body: () =>
      join(
        ...topicsByCategory().map((g) =>
          linksMd(g.category, g.topics.map((t) => ({ name: t.name, path: `/${t.slug}` }))),
        ),
        linksMd("Catalogue products", products.map((p) => ({ name: p.name, path: `/${p.slug}` }))),
      ),
  },
  {
    path: "/locations",
    title: "Locations we deliver to",
    description: "Gulf cities, areas and venues we deliver to and install in.",
    kind: "main",
    body: () =>
      join(
        ...locations.map((l) =>
          join(
            `## ${link(l.city, `/locations/${l.slug}`)}`,
            l.blurb,
            bullets(places.filter((p) => p.citySlug === l.slug).map((p) => link(p.name, `/locations/${l.slug}/${p.slug}`))),
          ),
        ),
      ),
  },
  {
    path: "/blog",
    title: "Guides and articles",
    description: "Practical guides on printing, signage, exhibitions, packaging and gifting in the Gulf.",
    kind: "main",
    body: () => bullets(blogPosts.map((p) => `${link(p.title, `/blog/${p.slug}`)}: ${p.excerpt}`)),
  },
];

export const agentPages: AgentPage[] = [
  ...mainPages,
  ...sections.map((s): AgentPage => ({
    path: `/${s.slug}`,
    title: `${s.name} in the UAE and Qatar`,
    description: s.metaDescription,
    kind: "service",
    body: () =>
      join(
        s.definition,
        factsMd(s.quickFacts),
        "## What we do",
        bullets(s.capabilities),
        s.regionalNote,
        serviceGuides[s.slug] && sectionsMd(serviceGuides[s.slug].sections),
        faqsMd(s.faqs),
        linksMd("Related products and guides", [
          ...productsForSection(s.slug).map((p) => ({ name: p.name, path: `/${p.slug}` })),
          ...topicsForSection(s.slug).map((t) => ({ name: t.name, path: `/${t.slug}` })),
        ]),
      ),
  })),
  ...products.map((p): AgentPage => ({
    path: `/${p.slug}`,
    title: p.name,
    description: p.metaDescription,
    kind: "product",
    body: () => join(p.definition, factsMd(p.quickFacts), "## Options", bullets(p.options), faqsMd(p.faqs)),
  })),
  ...topics.map((t): AgentPage => ({
    path: `/${t.slug}`,
    title: t.name,
    description: t.metaDescription,
    kind: "guide",
    body: () => join(t.intro, sectionsMd(t.sections), faqsMd(t.faqs)),
  })),
  ...topicCityPairs().flatMap(({ topicSlug, citySlug }): AgentPage[] => {
    const page = buildTopicCityPage(topicSlug, citySlug);
    if (!page) return [];
    return [{
      path: page.path,
      title: page.h1,
      description: page.metaDescription,
      kind: "city-guide",
      body: () => join(page.intro, sectionsMd(page.sections), faqsMd(page.faqs)),
    }];
  }),
  ...locations.map((l): AgentPage => ({
    path: `/locations/${l.slug}`,
    title: `${siteConfig.name} in ${l.city}`,
    description: l.blurb,
    kind: "location",
    body: () => join(l.definition, "## Key areas", bullets(l.keyAreas), "## Approvals", l.approvalNote, faqsMd(l.faqs)),
  })),
  ...places.map((p): AgentPage => ({
    path: `/locations/${p.citySlug}/${p.slug}`,
    title: p.name,
    description: p.summary,
    kind: "location",
    body: () => join(...p.profile, "## Planning a job here", bullets(p.planning), faqsMd(p.faqs)),
  })),
  ...blogPosts.map((p): AgentPage => ({
    path: `/blog/${p.slug}`,
    title: p.title,
    description: p.metaDescription,
    kind: "article",
    body: () => join(`Published ${p.publishedAt}${p.updatedAt ? `, updated ${p.updatedAt}` : ""}`, p.intro, sectionsMd(p.sections), faqsMd(p.faqs)),
  })),
];

const byPath = new Map(agentPages.map((p) => [p.path, p]));

/** Accepts "/printing", "printing/", "/printing.md" or a full URL on this site. */
export function findAgentPage(input: string): AgentPage | undefined {
  let path = input.trim();
  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);
      if (url.hostname.replace(/^www\./, "") !== new URL(siteConfig.url).hostname.replace(/^www\./, "")) return undefined;
      path = url.pathname;
    } catch {
      return undefined;
    }
  }
  path = `/${path.replace(/^\/+|\/+$/g, "").replace(/\.md$/, "")}`;
  return byPath.get(path === "/index" ? "/" : path);
}

export function pageMarkdown(page: AgentPage): string {
  return `${join(`# ${page.title}`, `> ${page.description}`, `Source: ${abs(page.path)}`, page.body())}\n`;
}

const STOP = new Set(["the", "and", "for", "with", "you", "your", "are", "can", "what", "how", "does", "from"]);
const words = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** Keyword search: title matches count most, then description, then body. */
export function searchPages(query: string, limit = 8) {
  const terms = [...new Set(words(query))].filter((t) => t.length > 1 && !STOP.has(t));
  if (!terms.length) return [];
  return agentPages
    .map((page) => {
      const title = words(page.title).join(" ");
      const description = words(page.description).join(" ");
      const body = page.body().toLowerCase();
      let score = 0;
      for (const t of terms) {
        // Singular stem, so "banners" also finds "banner".
        const stem = t.length > 3 ? t.replace(/s$/, "") : t;
        if (title.includes(stem)) score += 10;
        if (description.includes(stem)) score += 4;
        if (body.includes(stem)) score += 1;
      }
      return { page, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.page.path.length - b.page.path.length)
    .slice(0, limit)
    .map(({ page }) => ({ title: page.title, url: abs(page.path), type: page.kind, description: page.description }));
}

export function llmsTxt(): string {
  const list = (kind: AgentPage["kind"]) =>
    bullets(
      agentPages.filter((p) => p.kind === kind).map((p) => `[${p.title}](${siteConfig.url}${p.path === "/" ? "/index" : p.path}.md): ${p.description}`),
    );
  return `${join(
    `# ${siteConfig.name}`,
    `> ${siteConfig.description}`,
    `Every page below is available as Markdown: add .md to its URL, or request it with "Accept: text/markdown". A read-only MCP server (search_site, get_page, list_services, get_contact_details) is at ${siteConfig.url}/mcp. Work is quoted per project; request a quote at ${abs("/contact")}.`,
    "## Main pages",
    list("main"),
    "## Services",
    list("service"),
    "## Products",
    list("product"),
    "## Buyer's guides",
    list("guide"),
    "## Locations",
    list("location"),
    "## Optional",
    list("article"),
    list("city-guide"),
  )}\n`;
}
