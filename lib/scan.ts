import { audit, recommend, score, type AuditResult, type Category, type Check } from "httpaudit";
import { safeFetch, safeTls } from "./safe-fetch";

/** The areas that make up the headers grade. TLS, page content and DNS are httpaudit's job, not ours. */
export const GRADED: Category[] = ["transport", "headers", "csp", "cookies", "cors", "disclosure"];

export interface Scan extends AuditResult {
  /** Only the checks in GRADED. */
  checks: Check[];
  checkedAt: string;
}

export const CACHE_SECONDS = 600;
const ERROR_CACHE_SECONDS = 60;
const MAX_ENTRIES = 500;

/** Keeps the header-related checks and re-grades them on their own. */
export function toScan(result: AuditResult, checkedAt = new Date().toISOString()): Scan {
  const checks = result.checks.filter((c) => GRADED.includes(c.category));
  const graded = result.error ? { score: 0, grade: "F" } : score(checks);
  return { ...result, checks, ...graded, ...recommend(checks, result.headers), checkedAt };
}

async function runFresh(host: string): Promise<Scan> {
  const result = await audit(`https://${host}/`, {
    fetch: safeFetch,
    tls: (h, p) => safeTls(h, p),
    dns: false,
    timeoutMs: 12_000,
  });
  return toScan(result);
}

const cache = new Map<string, { scan: Scan; expires: number }>();
const inflight = new Map<string, Promise<Scan>>();

/**
 * Checks https://{host}/ through the guarded fetch. Results are kept for 10 minutes on this instance;
 * `fresh` skips and replaces the cached one. Pass a normalized host.
 */
export async function runScan(host: string, fresh = false, now = Date.now()): Promise<Scan> {
  if (!fresh) {
    const hit = cache.get(host);
    if (hit && hit.expires > now) return hit.scan;
    const pending = inflight.get(host);
    if (pending) return pending;
  }
  const run = runFresh(host)
    .then((scan) => {
      if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
      cache.set(host, { scan, expires: Date.now() + (scan.error ? ERROR_CACHE_SECONDS : CACHE_SECONDS) * 1000 });
      return scan;
    })
    .finally(() => {
      if (inflight.get(host) === run) inflight.delete(host);
    });
  inflight.set(host, run);
  return run;
}
