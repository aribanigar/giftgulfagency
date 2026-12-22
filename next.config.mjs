// Plain ESM config (not next.config.ts): the Hostinger build host has an old
// glibc, so Next falls back to the WASM SWC compiler, and transpiling a .ts
// config on that path fails with ERR_MODULE_NOT_FOUND. A .mjs config is
// imported directly and needs no transpile step.

// URLs the site has used before (old section slugs from the first build, the
// short-lived /services/* routes, and pages drafted on side branches) mapped
// permanently to the live page that now answers the same need. Search Console
// reports these as "Not found (404)"; a 308 hands their signals to the
// replacement instead of dropping them. Before reusing any of these slugs for
// a new page, remove its line here or the redirect will shadow the page.
/** @type {Record<string, string>} */
const legacyRedirects = {
  // Pre-restructure section slugs (Sept 2026 first build).
  "/acrylic-products": "/acrylic-signage",
  "/corporate-gifts": "/corporate-gifts-dubai",
  "/fit-outs": "/fit-out",
  "/fitout-kiosks": "/mall-kiosks",
  "/flags-banners": "/flag-banners",
  "/screen-printing": "/custom-t-shirt-printing",
  "/seo": "/blog/seo-services-guide",
  "/signage": "/signages",
  "/signboards": "/signages",
  "/stickers-decals": "/stickers-labels",
  "/uv-printing-gifts": "/gift-items",
  "/web-software": "/blog/website-software-development",
  "/website-development": "/blog/website-software-development",
  // Product pages drafted on side branches under other slugs.
  "/custom-caps-hats": "/custom-caps",
  "/illuminated-signage": "/light-box-signs",
  "/illuminated-signage-dubai": "/light-box-signs/dubai",
  "/monument-pylon-signs": "/pylon-totem-signs",
  "/office-fit-out-dubai": "/fit-out",
  // Blog posts drafted on side branches under other slugs.
  "/blog/clinic-fit-out-dubai-guide": "/clinic-fit-out-dubai",
  "/blog/corporate-gift-budget-tiers-uae": "/blog/corporate-gifts-budget-guide-uae",
  "/blog/corporate-gifts-for-banks-finance-uae": "/blog/corporate-gifts-banks-financial-institutions-uae",
  "/blog/custom-coasters-printing-guide": "/promo-accessories",
  "/blog/diwali-corporate-gifts-uae": "/blog/diwali-corporate-gifting-guide",
  "/blog/fit-out-handover-snagging-checklist": "/fit-out",
  "/blog/folding-carton-vs-rigid-box": "/custom-printed-boxes",
  "/blog/qatar-national-day-corporate-gifts": "/blog/national-day-gift-guide",
  "/blog/qatar-national-day-corporate-gifts-doha": "/blog/national-day-gift-guide",
  "/blog/vat-on-corporate-gifts-and-printing-uae": "/blog/vat-corporate-gifts-printing-uae",
  "/blog/vat-on-corporate-gifts-printing-uae": "/blog/vat-corporate-gifts-printing-uae",
  "/blog/vat-on-corporate-gifts-uae": "/blog/vat-corporate-gifts-printing-uae",
};

/** Common guesses and old entry points. */
const entryRedirects = {
  "/services": "/",
  "/index.html": "/",
  "/home": "/",
  "/sitemap": "/directory",
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    const mapped = Object.entries({ ...legacyRedirects, ...entryRedirects }).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
    return [
      ...mapped,
      // /services/<old slug> resolves through the same map; anything else
      // under /services/ goes to the section with that slug.
      ...Object.entries(legacyRedirects)
        .filter(([source]) => !source.startsWith("/blog/") && source.split("/").length === 2)
        .map(([source, destination]) => ({ source: `/services${source}`, destination, permanent: true })),
      { source: "/services/:slug", destination: "/:slug", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
    // Photos are served from Cloudinary (f_auto,q_auto), which already
    // returns optimized bytes, so skip Next's Image Optimization on top.
    unoptimized: true,
  },
};

export default nextConfig;
