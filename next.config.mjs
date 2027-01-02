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
  // Year-free slug, so the guide can be refreshed every year.
  "/blog/gitex-global-2026-exhibition-checklist": "/blog/gitex-global-exhibition-checklist",
  "/blog/qatar-national-day-corporate-gifts": "/blog/national-day-gift-guide",
  "/blog/qatar-national-day-corporate-gifts-doha": "/blog/national-day-gift-guide",
  "/blog/vat-on-corporate-gifts-and-printing-uae": "/blog/vat-corporate-gifts-printing-uae",
  "/blog/vat-on-corporate-gifts-printing-uae": "/blog/vat-corporate-gifts-printing-uae",
  "/blog/vat-on-corporate-gifts-uae": "/blog/vat-corporate-gifts-printing-uae",
};

// Hosts that src/proxy.ts folds onto the canonical one. Config redirects run
// before the proxy, so without the host-aware rules below an old URL on one of
// these hosts would hop twice (old path -> new path -> canonical host).
const canonicalOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.giftsgulfagency.com").origin;
const aliasHosts = ["giftsgulfagency.com", "giftsgulfagency.vercel.app"].filter(
  (host) => host !== new URL(canonicalOrigin).host,
);

/** Common guesses and old entry points. */
const entryRedirects = {
  "/services": "/",
  "/index.html": "/",
  "/home": "/",
  "/sitemap": "/directory",
};

// Content Security Policy. 'unsafe-inline' scripts are required because the
// pages are statically prerendered (nonces would force every page dynamic);
// the main protection here is limiting which hosts may load anything at all.
// Add a host here before embedding anything new (maps, chat widgets, pixels).
const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://analytics.ahrefs.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self' data:",
  "connect-src 'self' https://analytics.ahrefs.com",
  "media-src 'self' https:",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Puts the CSS in the page itself, so the first paint needs no second request.
  experimental: { inlineCss: true },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/hero/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      // Points AI agents at the machine-readable versions of the site (RFC 8288).
      {
        source: "/",
        headers: [
          {
            key: "Link",
            value: [
              '</llms.txt>; rel="describedby"; type="text/plain"',
              '</index.md>; rel="alternate"; type="text/markdown"',
              '</.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"',
            ].join(", "),
          },
        ],
      },
    ];
  },
  async redirects() {
    const mapped = Object.entries({ ...legacyRedirects, ...entryRedirects }).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
    const rules = [
      ...mapped,
      // /services/<old slug> resolves through the same map; anything else
      // under /services/ goes to the section with that slug.
      ...Object.entries(legacyRedirects)
        .filter(([source]) => !source.startsWith("/blog/") && source.split("/").length === 2)
        .map(([source, destination]) => ({ source: `/services${source}`, destination, permanent: true })),
      { source: "/services/:slug", destination: "/:slug", permanent: true },
    ];
    return [
      ...aliasHosts.flatMap((host) =>
        rules.map((rule) => ({
          ...rule,
          has: [{ type: "host", value: host.replaceAll(".", "\\.") }],
          destination: `${canonicalOrigin}${rule.destination}`,
        })),
      ),
      ...rules,
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
    // Cloudinary does the resizing: the loader asks it for the width each
    // screen needs, so phones don't download desktop-sized photos.
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: [480, 640, 750, 828, 1080, 1280, 1536, 1920],
    imageSizes: [160, 256, 384],
  },
};

export default nextConfig;
