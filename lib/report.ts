import type { Check, Status } from "httpaudit";
import { KNOWN_HEADERS, displayName, type HeaderInfo } from "./headers-info";

export type HeaderState = "good" | "weak" | "bad" | "missing" | "optional" | "set";

export const STATE_LABEL: Record<HeaderState, string> = {
  good: "Good",
  weak: "Weak",
  bad: "Unsafe",
  missing: "Missing",
  optional: "Not set",
  set: "Set",
};

const ORDER: Status[] = ["fail", "warn", "pass", "info"];

export function worstStatus(checks: Check[]): Status | undefined {
  return ORDER.find((s) => checks.some((c) => c.status === s));
}

/** The checks that grade a header: CSP and cookies span several. */
export function checksFor(info: HeaderInfo, checks: Check[]): Check[] {
  const id = info.checkId;
  if (!id) return [];
  if (id === "csp") return checks.filter((c) => c.category === "csp");
  if (id === "cookies") return checks.filter((c) => c.category === "cookies");
  return checks.filter((c) => c.id === id);
}

/** What the site actually sent for this header, if anything. */
export function sentValue(info: HeaderInfo, headers: Record<string, string>, cookies: string[]): string | undefined {
  if (info.slug === "set-cookie") return cookies.length ? `${cookies.length} cookie${cookies.length === 1 ? "" : "s"}` : undefined;
  if (info.slug === "server") {
    const parts = ["server", "x-powered-by", "x-aspnet-version", "x-aspnetmvc-version", "x-generator"].filter((k) => headers[k]).map((k) => `${displayName(k)}: ${headers[k]}`);
    return parts.length ? parts.join("\n") : undefined;
  }
  if (info.slug === "content-security-policy") return headers["content-security-policy"] ?? headers["content-security-policy-report-only"];
  return headers[info.name.toLowerCase()];
}

export interface HeaderResult {
  info: HeaderInfo;
  state: HeaderState;
  value?: string;
  checks: Check[];
}

export function headerResult(info: HeaderInfo, scan: { checks: Check[]; headers: Record<string, string>; cookies: string[] }): HeaderResult {
  const checks = checksFor(info, scan.checks);
  const value = sentValue(info, scan.headers, scan.cookies);
  const worst = worstStatus(checks);
  let state: HeaderState;
  if (worst === "fail") state = value ? "bad" : "missing";
  else if (worst === "warn") state = "weak";
  else if (worst === "pass") state = "good";
  else state = value ? "set" : "optional";
  return { info, state, value, checks };
}

// ---- CSP breakdown ----

export type Tone = "good" | "warn" | "bad" | "neutral";

/** Directives whose sources decide what code can run. */
const SCRIPTY = new Set(["script-src", "script-src-elem", "script-src-attr", "default-src", "object-src"]);

export function sourceTone(directive: string, source: string): Tone {
  const s = source.toLowerCase();
  if (s === "'none'" || s === "'self'" || s === "'strict-dynamic'" || /^'(nonce|sha256|sha384|sha512)-/.test(s)) return "good";
  if (SCRIPTY.has(directive)) {
    if (s === "'unsafe-inline'" || s === "*" || s === "http:" || s === "https:" || s === "data:" || s.startsWith("http://")) return "bad";
    if (s === "'unsafe-eval'" || s === "'unsafe-hashes'" || s === "blob:" || s.includes("*")) return "warn";
    return "neutral";
  }
  if (s.startsWith("http://") || s === "http:") return "warn";
  if (s === "'unsafe-inline'" || s === "'unsafe-eval'" || s === "*") return "warn";
  return "neutral";
}

export interface DirectiveRow {
  name: string;
  sources: Array<{ source: string; tone: Tone }>;
}

/** Splits a policy into directives, first occurrence winning as in browsers. */
export function cspRows(policy: string): DirectiveRow[] {
  const seen = new Set<string>();
  const rows: DirectiveRow[] = [];
  for (const part of policy.split(";")) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;
    const name = tokens[0]!.toLowerCase();
    if (seen.has(name)) continue;
    seen.add(name);
    rows.push({ name, sources: tokens.slice(1).map((source) => ({ source, tone: sourceTone(name, source) })) });
  }
  return rows;
}

// ---- Cookies ----

export interface CookieRow {
  name: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite?: string;
  lifetime: string;
}

export function cookieRows(setCookies: string[]): CookieRow[] {
  return setCookies.map((raw) => {
    const [pair = "", ...attrs] = raw.split(";");
    const map = new Map<string, string>();
    for (const a of attrs) {
      const [k = "", ...v] = a.split("=");
      if (k.trim()) map.set(k.trim().toLowerCase(), v.join("=").trim());
    }
    const maxAge = map.get("max-age");
    const expires = map.get("expires");
    const lifetime = maxAge !== undefined ? (Number(maxAge) <= 0 ? "deleted" : humanSeconds(Number(maxAge))) : expires ? "until " + expires.replace(/ GMT$/, "") : "session";
    return {
      name: pair.split("=")[0]!.trim(),
      secure: map.has("secure"),
      httpOnly: map.has("httponly"),
      sameSite: map.get("samesite"),
      lifetime,
    };
  });
}

function humanSeconds(s: number): string {
  if (!Number.isFinite(s)) return "?";
  if (s < 3600) return `${Math.round(s / 60)} min`;
  if (s < 86_400) return `${Math.round(s / 3600)} h`;
  if (s < 86_400 * 60) return `${Math.round(s / 86_400)} days`;
  return `${Math.round(s / (86_400 * 365) * 10) / 10} years`;
}

// ---- Raw headers ----

export interface RawRow {
  name: string;
  value: string;
  kind?: "security" | "leak" | "deprecated";
  slug?: string;
  note?: string;
}

const KIND_ORDER = { security: 0, deprecated: 1, leak: 2 } as const;

/** Every response header, security-relevant ones first. */
export function rawRows(headers: Record<string, string>): RawRow[] {
  return Object.entries(headers)
    .map(([k, value]) => {
      const known = KNOWN_HEADERS[k];
      // A bare "Server: cloudflare" isn't a leak worth flagging; versions are.
      const leakWithoutVersion = known?.kind === "leak" && k === "server" && !/\d/.test(value);
      return known && !leakWithoutVersion ? { name: displayName(k), value, kind: known.kind, slug: known.slug, note: known.note } : { name: displayName(k), value };
    })
    .sort((a, b) => (a.kind ? KIND_ORDER[a.kind] : 9) - (b.kind ? KIND_ORDER[b.kind] : 9) || a.name.localeCompare(b.name));
}
