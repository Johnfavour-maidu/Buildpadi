import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only used when testing against a local Postgres.
  serverExternalPackages: ["pg"],
  experimental: {
    // Site photos are compressed in the browser, but allow some headroom.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

export default nextConfig;
