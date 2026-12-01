import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sentry registers Node module hooks using paths that must resolve at runtime.
  serverExternalPackages: ["@sentry/server-runtime-injection"],
  // The old per-app portfolio list now lives on the main site (permanent: Next answers 308).
  async redirects() {
    return [{ source: "/more-projects", destination: "https://bookchaowalit.com/", permanent: true }];
  },
};

export default nextConfig;
