import { HEADERS } from "@/lib/headers-info";
import { normalizeHost } from "@/lib/host";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { headerResult } from "@/lib/report";
import { CACHE_SECONDS, runScan } from "@/lib/scan";
import type { NextRequest } from "next/server";

export const maxDuration = 60;

const json = (body: unknown, status: number, extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Access-Control-Allow-Origin": "*", ...extra } });

/**
 * GET /api/check?url=example.com — grade, per-header verdicts, every check, recommendations and raw headers.
 * &fresh=1 skips the 10-minute cache (stricter limit).
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const host = normalizeHost(q.get("url") ?? q.get("host") ?? "");
  if (!host) return json({ error: "Pass ?url= with a public domain name, e.g. ?url=example.com" }, 400);

  const fresh = q.get("fresh") === "1";
  const ip = clientIp(request.headers);
  const limit = fresh ? rateLimit(`fresh:${ip}`, 3) : rateLimit(`api:${ip}`, 10);
  if (!limit.ok) return json({ error: `Too many checks. Try again in ${limit.retryAfter} seconds.` }, 429, { "Retry-After": String(limit.retryAfter) });

  const scan = await runScan(host, fresh);
  const body = scan.error
    ? { host, error: scan.error, checkedAt: scan.checkedAt }
    : {
        host,
        url: scan.url,
        finalUrl: scan.finalUrl,
        status: scan.status,
        grade: scan.grade,
        score: scan.score,
        checkedAt: scan.checkedAt,
        headers: Object.fromEntries(
          HEADERS.map((h) => {
            const r = headerResult(h, scan);
            return [h.slug, { state: r.state, value: r.value ?? null }];
          }),
        ),
        checks: scan.checks,
        recommendations: scan.recommendations,
        notes: scan.notes,
        redirects: scan.redirects,
        httpRedirects: scan.httpRedirects ?? [],
        responseHeaders: scan.headers,
        cookies: scan.cookies.length,
      };
  const cache = fresh ? "no-store" : scan.error ? "public, s-maxage=60" : `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=3600`;
  return json(body, 200, { "Cache-Control": cache });
}
