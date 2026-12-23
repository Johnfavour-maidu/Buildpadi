import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Site photos are compressed in the browser, but allow some headroom.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

export default nextConfig;
