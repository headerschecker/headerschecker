import { analyzeCsp, type Check, type Status } from "httpaudit";
import { cspRows } from "@/lib/report";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "CSP analyzer: check a Content-Security-Policy",
  description: "Paste a Content-Security-Policy to find what weakens it: unsafe-inline, wildcards, bypassable CDNs, missing object-src and base-uri, and more.",
  alternates: { canonical: "/csp" },
};

type Props = { searchParams: Promise<{ policy?: string }> };

const STATUS_ICON: Record<Status, string> = { pass: "✓", fail: "✕", warn: "!", info: "i" };
const ORDER: Status[] = ["fail", "warn", "info", "pass"];
const MAX = 8000;

/** Advice the grade doesn't cover: directives that don't fall back to default-src. */
function extraAdvice(directives: Set<string>): Check[] {
  const out: Check[] = [];
  const tip = (id: string, message: string): Check => ({ id, category: "csp", title: id, status: "warn", score: 0, message });
  if (!directives.has("frame-ancestors")) out.push(tip("frame-ancestors", "No frame-ancestors: add frame-ancestors 'self' (or 'none') to stop clickjacking. It doesn't fall back to default-src."));
  if (!directives.has("form-action")) out.push(tip("form-action", "No form-action: add form-action 'self' so injected forms can't post your users' data elsewhere. It doesn't fall back to default-src."));
  return out;
}

export default async function CspPage({ searchParams }: Props) {
  const raw = ((await searchParams).policy ?? "").slice(0, MAX).trim();
  const policy = raw.replace(/^content-security-policy(-report-only)?\s*:\s*/i, "");
  const rows = policy ? cspRows(policy) : [];
  const checks = policy ? [...analyzeCsp(policy, { https: true }), ...extraAdvice(new Set(rows.map((r) => r.name)))].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status)) : [];
  const penalty = checks.reduce((s, c) => s + Math.min(0, c.score), 0);

  return (
    <>
      <section className="page-head">
        <p className="eyebrow">Tool</p>
        <h1>CSP analyzer</h1>
        <p className="lead">
          Paste a Content-Security-Policy to see what weakens it, directive by directive. Nothing is fetched: only the policy you paste is analyzed.
        </p>
      </section>

      <form className="csp-form" method="get" action="/csp">
        <label htmlFor="policy" className="sr-only">
          Content-Security-Policy
        </label>
        <textarea
          id="policy"
          name="policy"
          rows={5}
          maxLength={MAX}
          spellCheck={false}
          defaultValue={raw}
          placeholder="default-src 'self'; script-src 'self' https://cdn.example.com; object-src 'none'"
        />
        <div className="actions">
          <button type="submit" className="btn">
            Analyze policy
          </button>
          {policy && (
            <Link href="/csp" className="btn btn-ghost">
              Clear
            </Link>
          )}
        </div>
      </form>

      {policy && (
        <>
          <section>
            <h2 className="section-title">
              {penalty === 0 ? "No serious weaknesses" : `${checks.filter((c) => c.score < 0).length} weakness${checks.filter((c) => c.score < 0).length === 1 ? "" : "es"} found`}
              <span className={`tag ${penalty === 0 ? "tag-good" : "tag-bad"}`}>{penalty === 0 ? "strong" : `${penalty} pts`}</span>
            </h2>
            <ul className="checks">
              {checks.map((c, i) => (
                <li key={c.id + i} className={`check s-${c.status}`}>
                  <span className="icon" aria-hidden="true">
                    {STATUS_ICON[c.status]}
                  </span>
                  <div>
                    <p>{c.message}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="section-title">Directives</h2>
            <div className="table-scroll">
              <table className="csp-table">
                <tbody>
                  {rows.map((d) => (
                    <tr key={d.name}>
                      <th scope="row">
                        <code>{d.name}</code>
                      </th>
                      <td>
                        {d.sources.length ? (
                          d.sources.map((s, i) => (
                            <span key={i} className={`src t-${s.tone}`}>
                              {s.source}
                            </span>
                          ))
                        ) : (
                          <span className="muted">no value</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <section className="panel">
        <h2>Writing a policy from scratch?</h2>
        <p>
          Start with the starter policy in the <Link href="/generator">header generator</Link>, send it as <code>Content-Security-Policy-Report-Only</code>,
          and tighten it while you watch the browser console. <Link href="/headers/content-security-policy">How CSP works →</Link>
        </p>
      </section>
    </>
  );
}
