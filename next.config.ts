import type { NextConfig } from "next";

// File names in public/fonts hold a content hash (app/fonts.css).
const FONT_CACHE = {
  source: "/fonts/:file*",
  headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
};

const nextConfig: NextConfig = {
  async headers() {
    return [FONT_CACHE];
  },
  // Sentry registers Node module hooks using paths that must resolve at runtime.
  serverExternalPackages: ["@sentry/server-runtime-injection"],
  // The old per-app portfolio list now lives on the main site (permanent: Next answers 308).
  async redirects() {
    return [{ source: "/more-projects", destination: "https://bookchaowalit.com/", permanent: true }];
  },
};

export default nextConfig;
