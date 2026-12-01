import { analyze } from "httpaudit";
import { describe, expect, it } from "vitest";
import { renderFix, STACKS } from "../lib/fixes";
import { displayName, HEADERS, HEADER_BY_SLUG } from "../lib/headers-info";
import { cookieRows, cspRows, headerResult, rawRows, sourceTone } from "../lib/report";
import { GRADED, toScan } from "../lib/scan";

const H = [
  { name: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { name: "Content-Security-Policy", value: `default-src 'self'; script-src 'self' "x"` },
];

describe("renderFix", () => {
  it("renders every stack with every header", () => {
    for (const stack of STACKS) {
      const code = renderFix(stack, H);
      expect(code, stack).toContain("Strict-Transport-Security");
      expect(code, stack).toContain("max-age=63072000");
    }
  });

  it("escapes quotes for each syntax", () => {
    expect(renderFix("nginx", H)).toContain(`"default-src 'self'; script-src 'self' \\"x\\""`);
    expect(renderFix("iis", H)).toContain("&quot;x&quot;");
    expect(renderFix("laravel", H)).toContain("\\'self\\'");
    expect(() => JSON.parse(renderFix("vercel", H))).not.toThrow();
  });

  it("hides versions only when asked", () => {
    expect(renderFix("nginx", H)).toContain("server_tokens off;");
    expect(renderFix("nginx", H, { hideVersions: false })).not.toContain("server_tokens");
    expect(renderFix("nextjs", H)).toContain("poweredByHeader: false");
    expect(renderFix("nginx", [], { hideVersions: false })).toBe("");
  });
});

describe("headers-info", () => {
  it("has unique slugs and complete entries", () => {
    expect(HEADER_BY_SLUG.size).toBe(HEADERS.length);
    for (const h of HEADERS) {
      expect(h.slug).toMatch(/^[a-z-]+$/);
      expect(h.summary.length).toBeGreaterThan(20);
      expect(h.values.length).toBeGreaterThan(0);
      expect(h.mdn).toMatch(/^https:\/\/developer\.mozilla\.org\//);
    }
  });

  it("writes header names the usual way", () => {
    expect(displayName("content-security-policy")).toBe("Content-Security-Policy");
    expect(displayName("x-xss-protection")).toBe("X-XSS-Protection");
    expect(displayName("etag")).toBe("ETag");
  });
});

function scanOf(headers: Record<string, string>, setCookies: string[] = []) {
  const url = "https://example.org/";
  const checks = analyze({ url, finalUrl: url, headers, setCookies, redirects: [{ url, status: 200 }] });
  return toScan({ url, finalUrl: url, status: 200, redirects: [], headers, cookies: setCookies, checks, score: 0, grade: "F", recommendations: [], notes: [] }, "2026-12-01T00:00:00Z");
}

describe("grading", () => {
  it("keeps only header-related checks", () => {
    const scan = scanOf({});
    expect(scan.checks.every((c) => GRADED.includes(c.category))).toBe(true);
  });

  it("fails a site with no security headers and recommends them", () => {
    const scan = scanOf({});
    expect(scan.grade).toMatch(/^[DF]/);
    const names = scan.recommendations.map((r) => r.name);
    expect(names).toContain("Strict-Transport-Security");
    expect(names).toContain("Content-Security-Policy-Report-Only");
  });

  it("gives a well-configured site an A", () => {
    const scan = scanOf({
      "strict-transport-security": "max-age=63072000; includeSubDomains; preload",
      "content-security-policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "permissions-policy": "camera=()",
      "cross-origin-opener-policy": "same-origin",
    });
    expect(scan.grade.startsWith("A")).toBe(true);
    expect(scan.recommendations).toEqual([]);
  });
});

describe("headerResult", () => {
  it("tells missing, weak and good apart", () => {
    const scan = scanOf({ "strict-transport-security": "max-age=600", "x-content-type-options": "nosniff" });
    const state = (slug: string) => headerResult(HEADER_BY_SLUG.get(slug)!, scan).state;
    expect(state("strict-transport-security")).toBe("weak");
    expect(state("x-content-type-options")).toBe("good");
    expect(state("content-security-policy")).toBe("missing");
  });

  it("flags an unsafe CSP as present but unsafe", () => {
    const scan = scanOf({ "content-security-policy": "default-src * 'unsafe-inline'" });
    const r = headerResult(HEADER_BY_SLUG.get("content-security-policy")!, scan);
    expect(r.state).toBe("bad");
    expect(r.value).toContain("unsafe-inline");
  });
});

describe("CSP breakdown", () => {
  it("splits directives, first occurrence wins", () => {
    const rows = cspRows("script-src 'self'; SCRIPT-SRC *; object-src 'none';");
    expect(rows.map((r) => r.name)).toEqual(["script-src", "object-src"]);
  });

  it("colours sources by risk", () => {
    expect(sourceTone("script-src", "'unsafe-inline'")).toBe("bad");
    expect(sourceTone("script-src", "https:")).toBe("bad");
    expect(sourceTone("script-src", "'nonce-abc'")).toBe("good");
    expect(sourceTone("img-src", "https:")).toBe("neutral");
    expect(sourceTone("style-src", "'unsafe-inline'")).toBe("warn");
  });
});

describe("cookies and raw headers", () => {
  it("reads cookie flags", () => {
    const [c] = cookieRows(["sid=1; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600"]);
    expect(c).toMatchObject({ name: "sid", secure: true, httpOnly: true, sameSite: "Lax", lifetime: "1 h" });
    expect(cookieRows(["a=b"])[0]).toMatchObject({ secure: false, httpOnly: false, lifetime: "session" });
  });

  it("lists security headers first and flags versioned Server only", () => {
    const rows = rawRows({ date: "x", "x-frame-options": "DENY", server: "nginx/1.18.0", "x-powered-by": "Express" });
    expect(rows[0]!.name).toBe("X-Frame-Options");
    expect(rows.find((r) => r.name === "Server")!.kind).toBe("leak");
    expect(rawRows({ server: "cloudflare" })[0]!.kind).toBeUndefined();
  });
});
