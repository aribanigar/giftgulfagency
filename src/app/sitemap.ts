import type { MetadataRoute } from "next";
import { sections } from "@/lib/site-data";
import { blogPosts } from "@/lib/blog-data";
import { locations } from "@/lib/locations";
import { products } from "@/lib/products";
import { topics } from "@/lib/topics";
import { topicCityPairs } from "@/lib/topic-city";
import { places } from "@/lib/places";
import { siteConfig } from "@/lib/site-config";

const staticRoutePriority: Record<string, { changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }> = {
  "": { changeFrequency: "weekly", priority: 1 },
  "/portfolio": { changeFrequency: "weekly", priority: 0.6 },
  "/about": { changeFrequency: "monthly", priority: 0.6 },
  "/contact": { changeFrequency: "monthly", priority: 0.5 },
  "/blog": { changeFrequency: "weekly", priority: 0.6 },
  "/directory": { changeFrequency: "weekly", priority: 0.8 },
  "/locations": { changeFrequency: "monthly", priority: 0.6 },
  "/privacy": { changeFrequency: "yearly", priority: 0.2 },
  "/terms": { changeFrequency: "yearly", priority: 0.2 },
};

/**
 * When the non-blog pages' content last changed. Bump this in the same commit
 * as a real content change. It used to be `new Date()`, which told Google that
 * all 340+ pages changed on every crawl; Google then learns to ignore lastmod
 * for the whole site, and new or updated pages wait longer to be recrawled.
 */
const CONTENT_UPDATED = new Date("2027-01-02");

export default function sitemap(): MetadataRoute.Sitemap {

  const staticRoutes = Object.entries(staticRoutePriority).map(
    ([path, meta]) => ({
      url: `${siteConfig.url}${path}`,
      lastModified: CONTENT_UPDATED,
      ...meta,
    }),
  );

  const sectionRoutes = sections.map((section) => ({
    url: `${siteConfig.url}/${section.slug}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const blogRoutes = blogPosts.map((post) => ({
    url: `${siteConfig.url}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt ?? post.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const locationRoutes = locations.map((location) => ({
    url: `${siteConfig.url}/locations/${location.slug}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const productRoutes = products.map((product) => ({
    url: `${siteConfig.url}/${product.slug}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }));

  const topicRoutes = topics.map((topic) => ({
    url: `${siteConfig.url}/${topic.slug}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const topicCityRoutes = topicCityPairs().map(({ topicSlug, citySlug }) => ({
    url: `${siteConfig.url}/${topicSlug}/${citySlug}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const placeRoutes = places.map((pl) => ({
    url: `${siteConfig.url}/locations/${pl.citySlug}/${pl.slug}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [
    ...staticRoutes,
    ...sectionRoutes,
    ...blogRoutes,
    ...locationRoutes,
    ...productRoutes,
    ...topicRoutes,
    ...topicCityRoutes,
    ...placeRoutes,
  ];
}
