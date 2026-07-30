import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://retro-pressa.com";
  return {
    rules: { userAgent: "*", allow: ["/", "/create", "/examples"], disallow: ["/story/", "/admin/"] },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
