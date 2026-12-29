import type { MetadataRoute } from "next";

/** Lets people install Buildpadi on their phone or computer like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Buildpadi",
    short_name: "Buildpadi",
    description: "Buy materials, rent equipment, hire verified professionals and track your build.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b2150",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
