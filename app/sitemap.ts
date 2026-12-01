import { HEADERS } from "@/lib/headers-info";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://headerschecker.com";
  const pages = ["", "/headers", "/generator", "/csp", "/compare", "/developers", "/about", "/privacy"];
  return [...pages.map((p) => ({ url: `${base}${p}` })), ...HEADERS.map((h) => ({ url: `${base}/headers/${h.slug}` }))];
}
