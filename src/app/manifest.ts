import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Webapp Picks",
    short_name: "Webapp Picks",
    description: "A curated collection of web applications for FydeOS",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f6f8",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon.svg",
        sizes: "512x512",
        type: "image/svg+xml",
      },
    ],
    categories: ["utilities", "productivity"],
    lang: "zh-CN",
  };
}
