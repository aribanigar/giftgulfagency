import { siteConfig } from "@/lib/site-config";
import { blockText } from "@/lib/content-types";
import { sections, type Faq, type Section } from "@/lib/site-data";
import type { BlogPost, BlogSection } from "@/lib/blog-data";
import type { SiteSettings } from "@/lib/settings";
import type { Location } from "@/lib/locations";
import { sectionHeroGalleries, blogPhotoIds, heroPhoto, featurePhotos } from "@/lib/photos";
import { productsForSection } from "@/lib/products";

const ORG_ID = `${siteConfig.url}/#organization`;
const WEBSITE_ID = `${siteConfig.url}/#website`;

function areaServed() {
  return [
    ...siteConfig.areaServed.map((name) => ({ "@type": "Country", name })),
    ...siteConfig.cities.map((name) => ({ "@type": "City", name })),
  ];
}

/**
 * A short reference to the Organization node below, repeated (not just
 * linked by @id) on every page's `provider`/`brand`/`publisher` field so
 * the markup still resolves correctly for parsers that read one JSON-LD
 * block at a time rather than resolving @id references across pages.
 */
/** Raster logo for Organization/publisher markup (Google rejects .ico logos). */
const LOGO = {
  "@type": "ImageObject",
  url: `${siteConfig.url}/logo.png`,
  width: 1516,
  height: 358,
};

function organizationRef() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: siteConfig.name,
    url: siteConfig.url,
  };
}

/**
 * Site-wide identity markup, rendered once in the root layout. Uses
 * AdvertisingAgency (a LocalBusiness subtype) rather than bare
 * Organization so local/map-pack and AI-answer surfaces can identify this
 * as a physical, area-served business rather than a generic brand entity.
 * Only surfaces contact details already published on the site (footer) —
 * never fabricates an address, hours, price range, rating or review that
 * aren't real: fabricated trust signals are a spam pattern Google's own
 * quality-rater guidelines flag, and inventing rating data is misleading
 * to real visitors regardless of the SEO angle.
 */
export function organizationSchema(settings?: SiteSettings) {
  const socials = settings
    ? Object.values(settings.socialLinks).filter(Boolean)
    : [];
  return {
    "@context": "https://schema.org",
    // "Organization" is named as well because simpler parsers (AI-readiness
    // scanners among them) don't know AdvertisingAgency is a subtype of it.
    "@type": ["Organization", "AdvertisingAgency"],
    "@id": ORG_ID,
    name: siteConfig.name,
    legalName: siteConfig.legalName,
    url: siteConfig.url,
    logo: LOGO,
    image: `${siteConfig.url}/logo.png`,
    description: siteConfig.description,
    // Real service list, not a fabricated credential — reflects the
    // actual sections this site publishes.
    knowsAbout: sections.map((s) => s.name),
    areaServed: areaServed(),
    ...(settings?.contactEmail ? { email: settings.contactEmail } : {}),
    ...(settings?.contactPhone ? { telephone: settings.contactPhone } : {}),
    ...(settings?.contactEmail || settings?.contactPhone
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            ...(settings?.contactEmail ? { email: settings.contactEmail } : {}),
            ...(settings?.contactPhone ? { telephone: settings.contactPhone } : {}),
          },
        }
      : {}),
    ...(settings?.address ? { address: settings.address } : {}),
    ...(socials.length > 0 ? { sameAs: socials } : {}),
  };
}

/** Rendered once alongside organizationSchema — ties the site's pages to the same entity. */
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    publisher: organizationRef(),
    inLanguage: "en",
  };
}

export function faqPageSchema(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };
}

export function serviceSchema(section: Section) {
  const image = sectionHeroGalleries[section.slug]?.[0];
  const products = productsForSection(section.slug);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${siteConfig.url}/${section.slug}#service`,
    serviceType: section.name,
    name: section.name,
    description: section.description,
    provider: organizationRef(),
    areaServed: areaServed(),
    url: `${siteConfig.url}/${section.slug}`,
    ...(image ? { image } : {}),
    ...(products.length > 0
      ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: `${section.name} products`,
            itemListElement: products.map((product) => ({
              "@type": "Service",
              name: product.name,
              url: `${siteConfig.url}/${product.slug}`,
            })),
          },
        }
      : {}),
  };
}

/**
 * Individual product/directory-topic pages: custom, quote-based work with
 * no fixed catalogue price, so this deliberately uses Service rather than
 * Product. A bare Product entity with no offers/review/aggregateRating is
 * invalid for Google's Product rich results, and fabricating a price or
 * rating just to satisfy that would be exactly the kind of fake trust
 * signal organizationSchema() above already avoids.
 */
export function productSchema(product: {
  slug: string;
  name: string;
  metaDescription: string;
  parentSection?: string;
}) {
  const category = product.parentSection
    ? sections.find((s) => s.slug === product.parentSection)?.name
    : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${siteConfig.url}/${product.slug}#service`,
    serviceType: product.name,
    name: product.name,
    description: product.metaDescription,
    provider: organizationRef(),
    areaServed: areaServed(),
    ...(category ? { category } : {}),
    url: `${siteConfig.url}/${product.slug}`,
  };
}

export function locationSchema(location: Location) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${siteConfig.url}/locations/${location.slug}#service`,
    serviceType: "Printing, signage & advertising services",
    name: `Gifts Gulf Advertising in ${location.city}`,
    description: location.definition,
    provider: organizationRef(),
    areaServed: { "@type": "City", name: location.city },
    url: `${siteConfig.url}/locations/${location.slug}`,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Services",
      itemListElement: sections.map((section) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: section.name,
          url: `${siteConfig.url}/${section.slug}`,
        },
      })),
    },
  };
}

function wordsIn(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Honest word count — summed from the post's own real content, not estimated. */
function articleWordCount(post: BlogPost) {
  const blockWords = (blocks: BlogSection["blocks"]) =>
    blocks.reduce(
      (sum, block) =>
        sum + wordsIn(blockText(block)),
      0,
    );
  const sectionWords = post.sections.reduce(
    (sum, section) => sum + wordsIn(section.heading) + blockWords(section.blocks),
    0,
  );
  const faqWords = post.faqs.reduce((sum, faq) => sum + wordsIn(faq.q) + wordsIn(faq.a), 0);
  return wordsIn(post.intro) + sectionWords + faqWords;
}

export function articleSchema(post: BlogPost) {
  const photoId = post.photoId ? blogPhotoIds[post.photoId] : undefined;
  const pageUrl = `${siteConfig.url}/blog/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${pageUrl}#article`,
    headline: post.title,
    description: post.metaDescription,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    articleSection: post.category,
    keywords: [post.category, ...(post.tags ?? [])].join(", "),
    wordCount: articleWordCount(post),
    inLanguage: "en",
    // Posts without an exact-subject photo use the site's share image, since
    // Article markup without any image loses rich-result eligibility.
    image: photoId ? heroPhoto(photoId) : featurePhotos.heroSkyline,
    // Corporate authorship: this is company-published guidance, not an
    // individually bylined article, so Organization is the accurate
    // author — inventing a named "expert" author with fabricated
    // credentials would be a false E-E-A-T signal, not a real one.
    author: organizationRef(),
    publisher: {
      ...organizationRef(),
      logo: LOGO,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** Service node for a topic x city page (e.g. /roll-up-banners/dubai). */
export function topicCitySchema(page: {
  url: string;
  name: string;
  serviceType: string;
  description: string;
  city: string;
  country: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${page.url}#service`,
    name: page.name,
    serviceType: page.serviceType,
    description: page.description,
    provider: organizationRef(),
    areaServed: {
      "@type": "City",
      name: page.city,
      containedInPlace: { "@type": "Country", name: page.country },
    },
    url: page.url,
  };
}

export type WebPageType = "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage";

/** Page-level node for static pages, tied to the site and organization. */
export function webPageSchema(page: {
  type: WebPageType;
  name: string;
  description: string;
  path: string;
}) {
  const url = `${siteConfig.url}${page.path}`;
  return {
    "@context": "https://schema.org",
    "@type": page.type,
    "@id": `${url}#webpage`,
    url,
    name: page.name,
    description: page.description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    ...(page.type === "AboutPage" || page.type === "ContactPage" ? { about: organizationRef() } : {}),
  };
}
