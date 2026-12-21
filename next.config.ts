import type { NextConfig } from "next";

import projectPaths from "./lib/projectPaths.json";

const nextConfig: NextConfig = {
  async redirects() {
    // Exact page paths only. Nested workbench routes and media keep their original IDs.
    return Object.entries(projectPaths)
      .filter(([id, path]) => id !== path)
      .map(([id, path]) => ({
        source: `/creative/${id}`, destination: `/creative/${path}`, permanent: true,
      }));
  },
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    if (process.env.NODE_ENV === "development") return [];
    return [
      { source: "/display/:name", headers: [{key: "Cache-Control", value: "public, max-age=86400"}] },
      ...["hero-media", "creative", "more-work", "icon"].map((dir) => ({
        source: "/" + dir + "/:name*.:ext(webp|gif|mp4|svg)",
        headers: [{key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400"}],
      })),
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [75, 85, 88, 90],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
};

export default nextConfig;
