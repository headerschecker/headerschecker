import { badgeSvg } from "@/lib/badge";
import { gradeColor } from "@/lib/grade";
import { normalizeHost } from "@/lib/host";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { runScan } from "@/lib/scan";
import type { NextRequest } from "next/server";

export const maxDuration = 60;

const LABEL = "security headers";

const svg = (body: string, maxAge: number) =>
  new Response(body, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      // Long CDN cache: README images are fetched constantly, and the grade rarely changes.
      "Cache-Control": `public, max-age=3600, s-maxage=${maxAge}, stale-while-revalidate=86400`,
    },
  });

/** GET /badge/example.com (or /badge/example.com.svg): a shields-style "security headers | A+" badge. */
export async function GET(request: NextRequest, ctx: { params: Promise<{ host: string }> }) {
  const host = normalizeHost((await ctx.params).host.replace(/\.svg$/i, ""));
  if (!host) return svg(badgeSvg(LABEL, "invalid domain", gradeColor(undefined)), 86400);
  // Generous, because image proxies such as GitHub's camo fetch badges for many readers from few IPs.
  if (!rateLimit(`badge:${clientIp(request.headers)}`, 60).ok) return new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
  const scan = await runScan(host);
  if (scan.error) return svg(badgeSvg(LABEL, "unreachable", gradeColor(undefined)), 600);
  return svg(badgeSvg(LABEL, scan.grade, gradeColor(scan.grade)), 86400);
}
