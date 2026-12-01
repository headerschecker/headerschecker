import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  // Report pages and badges start live checks of other sites, so keep crawlers off them.
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/r/", "/badge/", "/api/", "/compare?"] }],
    sitemap: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://headerschecker.com"}/sitemap.xml`,
  };
}
