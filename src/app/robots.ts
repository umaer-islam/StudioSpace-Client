import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://studiospace23.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/host-reservations", "/studios/edit/*"],
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "Applebot",
          "PerplexityBot",
          "ChatGPT-User",
          "GPTBot",
          "Claude-Web",
          "CCBot",
          "cohere-ai",
        ],
        allow: ["/", "/studios", "/studios/*", "/llms.txt"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
