// Plain ESM config (not next.config.ts): the Hostinger build host has an old
// glibc, so Next falls back to the WASM SWC compiler, and transpiling a .ts
// config on that path fails with ERR_MODULE_NOT_FOUND. A .mjs config is
// imported directly and needs no transpile step.

/** @type {import('next').NextConfig} */
const nextConfig = {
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
