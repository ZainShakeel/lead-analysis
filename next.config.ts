import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // cacheComponents (Next 16's experimental PPR-successor) is disabled:
  // every page here reads live DB data per-request, so we want standard
  // dynamic rendering rather than Next's new cache-by-default model.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
