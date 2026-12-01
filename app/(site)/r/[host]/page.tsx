import { CopyButton } from "@/components/CopyButton";
import { FixTabs, type Fix } from "@/components/FixTabs";
import { ScoreRing } from "@/components/Grade";
import { ScanForm } from "@/components/ScanForm";
import { renderFix, STACK_INFO, STACKS } from "@/lib/fixes";
import { CHIP_HEADERS, HEADERS } from "@/lib/headers-info";
import { normalizeHost } from "@/lib/host";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { cookieRows, cspRows, headerResult, rawRows, STATE_LABEL, type HeaderResult } from "@/lib/report";
import { runScan } from "@/lib/scan";
import { siteOrigin } from "@/lib/site";
import type { Check, Hop, Status } from "httpaudit";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

export const maxDuration = 60;

type Props = { params: Promise<{ host: string }>; searchParams: Promise<{ fresh?: string }> };

const STATUS_ICON: Record<Status, string> = { pass: "✓", fail: "✕", warn: "!", info: "i" };
const STATUS_LABEL: Record<Status, string> = { pass: "Passed", fail: "Failed", warn: "Warning", info: "Info" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const host = normalizeHost((await params).host);
  if (!host) return { title: "Not a valid domain" };
  return {
    title: `${host} security headers`,
    description: `Security headers for ${host}: CSP, HSTS, X-Frame-Options, cookies and CORS, graded A+ to F, with config to fix what's missing.`,
    robots: { index: false },
  };
}

function CheckLine({ check }: { check: Check }) {
  return (
    <li className={`check-line s-${check.status}`}>
      <span className="icon" role="img" aria-label={STATUS_LABEL[check.status]} title={STATUS_LABEL[check.status]}>
        {STATUS_ICON[check.status]}
      </span>
      <span>
        {check.message}
        {check.score !== 0 && <span className={check.score > 0 ? "pts plus" : "pts minus"}>{check.score > 0 ? `+${check.score}` : check.score}</span>}
      </span>
    </li>
  );
}

function HeaderCard({ r }: { r: HeaderResult }) {
  const { info } = r;
  return (
    <article className={`hcard st-${r.state}`} id={info.slug}>
      <header>
        <h3>{info.name}</h3>
        <span className={`state st-${r.state}`}>{STATE_LABEL[r.state]}</span>
      </header>
      <p className="hcard-sum">{info.summary}</p>
      {r.value ? <pre className="value">{r.value}</pre> : <p className="value-missing">Not sent</p>}
      {r.checks.length > 0 && (
        <ul className="check-lines">
          {r.checks.map((c) => (
            <CheckLine key={c.id + c.message} check={c} />
          ))}
        </ul>
      )}
      {info.recommended && r.state !== "good" && (
        <p className="rec">
          <span>Recommended</span>
          <code>{info.recommended}</code>
        </p>
      )}
      <p className="hcard-more">
        <Link href={`/headers/${info.slug}`}>How {info.short} works →</Link>
      </p>
    </article>
  );
}

function Hops({ title, hops }: { title: string; hops: Hop[] }) {
  return (
    <div className="panel">
      <h3>{title}</h3>
      <ol className="hops">
        {hops.map((h, i) => (
          <li key={i}>
            <span className={`hop-status c${String(h.status)[0]}`}>{h.status}</span>
            <code>{h.url}</code>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default async function ReportPage({ params, searchParams }: Props) {
  const host = normalizeHost((await params).host);
  if (!host) notFound();
  const fresh = (await searchParams).fresh === "1";

  const ip = clientIp(await headers());
  const limit = fresh ? rateLimit(`fresh:${ip}`, 3) : rateLimit(`page:${ip}`, 20);
  if (!limit.ok) {
    return (
      <section className="result-empty">
        <h1>Slow down a little</h1>
        <p>
          You&apos;ve run a lot of checks in the last minute. Try again in {limit.retryAfter} seconds, or run them locally with <code>npx httpaudit {host}</code>.
        </p>
      </section>
    );
  }

  const scan = await runScan(host, fresh);
  const origin = await siteOrigin();

  if (scan.error) {
    return (
      <>
        <ScanForm initial={host} compact />
        <section className="result-empty">
          <div className="big-icon s-fail" aria-hidden="true">
            ✕
          </div>
          <h1>Couldn&apos;t check {host}</h1>
          <p>{scan.error.replace(/^Couldn't load [^:]+:\/\/[^:]+: ?/, "")}</p>
          <p>
            The site has to be reachable over the public internet on port 80 or 443.{" "}
            <Link href={`/r/${host}?fresh=1`} prefetch={false}>
              Try again
            </Link>
          </p>
        </section>
      </>
    );
  }

  const results = HEADERS.map((info) => headerResult(info, scan));
  const byslug = new Map(results.map((r) => [r.info.slug, r]));
  const chips = CHIP_HEADERS.map((h) => byslug.get(h.slug)!);
  // Headers worth a card: the main ones always; the rest only when they were sent or something is wrong.
  const cards = results.filter((r) => r.info.group === "essential" || r.info.group === "recommended" || r.value || r.checks.some((c) => c.status === "fail" || c.status === "warn"));
  const counts = { pass: 0, fail: 0, warn: 0, info: 0 } as Record<Status, number>;
  for (const c of scan.checks) counts[c.status]++;

  const fixes: Fix[] = STACKS.map((stack) => ({
    stack,
    label: STACK_INFO[stack].label,
    file: STACK_INFO[stack].file,
    code: renderFix(stack, scan.recommendations, { hideVersions: scan.checks.some((c) => c.id === "disclosure" && c.status === "warn") }),
  })).filter((f) => f.code);

  const policy = scan.headers["content-security-policy"] ?? scan.headers["content-security-policy-report-only"];
  const reportOnly = !scan.headers["content-security-policy"] && Boolean(policy);
  const directives = policy ? cspRows(policy.split(",")[0]!) : [];
  const cookies = cookieRows(scan.cookies);
  const raw = rawRows(scan.headers);
  const reportUrl = `${origin}/r/${host}`;
  const badgeMd = `[![Security headers](${origin}/badge/${host})](${reportUrl})`;

  return (
    <>
      <ScanForm initial={host} compact />

      <section className="summary">
        <ScoreRing grade={scan.grade} score={scan.score} />
        <div className="summary-text">
          <p className="eyebrow">Security headers report</p>
          <h1>{host}</h1>
          <div className="stat-pills">
            <span className="sp s-pass">{counts.pass} passed</span>
            <span className="sp s-fail">{counts.fail} failed</span>
            <span className="sp s-warn">{counts.warn} warnings</span>
          </div>
          <dl className="meta-list">
            <div>
              <dt>Final URL</dt>
              <dd>
                <code>{scan.finalUrl}</code>
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{scan.status}</dd>
            </div>
            <div>
              <dt>Checked</dt>
              <dd>
                <time dateTime={scan.checkedAt}>{new Date(scan.checkedAt).toUTCString().replace(" GMT", " UTC")}</time>
              </dd>
            </div>
          </dl>
          <div className="actions">
            <Link href={`/r/${host}?fresh=1`} prefetch={false} className="btn">
              Check again
            </Link>
            <CopyButton text={reportUrl} label="Copy link" />
            <Link href={`/compare?a=${host}`} className="btn btn-ghost">
              Compare
            </Link>
          </div>
        </div>
      </section>

      <nav className="chips" aria-label="Headers at a glance">
        {chips.map((r) => (
          <a key={r.info.slug} href={`#${r.info.slug}`} className={`hchip st-${r.state}`}>
            {r.info.name}
            <span className="sr-only">: {STATE_LABEL[r.state]}</span>
          </a>
        ))}
      </nav>
      <p className="legend">
        <span className="dot st-good" /> good <span className="dot st-weak" /> weak <span className="dot st-bad" /> missing or unsafe{" "}
        <span className="dot st-optional" /> optional, not set
      </p>

      {fixes.length > 0 && (scan.recommendations.length > 0 || scan.notes.length > 0) && (
        <section className="panel fix-panel" id="fix">
          <h2>Fix it</h2>
          <p>
            {scan.recommendations.length
              ? `Add ${scan.recommendations.length === 1 ? "this header" : `these ${scan.recommendations.length} headers`} to your config. Pick your platform:`
              : "Your headers are in place. A few other things to tidy up:"}
          </p>
          {scan.recommendations.length > 0 && <FixTabs fixes={fixes} />}
          {scan.recommendations.some((r) => r.name === "Content-Security-Policy-Report-Only") && (
            <p className="small">
              The suggested CSP is report-only, so it logs what it would block without breaking anything. Once the browser console is clean, rename it to{" "}
              <code>Content-Security-Policy</code>.
            </p>
          )}
          {scan.notes.length > 0 && (
            <>
              <h3>Also fix</h3>
              <ul className="notes">
                {scan.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <section>
        <h2 className="section-title">Header by header</h2>
        <div className="hcards">
          {cards.map((r) => (
            <HeaderCard key={r.info.slug} r={r} />
          ))}
        </div>
      </section>

      {directives.length > 0 && (
        <section id="csp-breakdown">
          <h2 className="section-title">
            Your Content-Security-Policy{reportOnly && <span className="tag tag-warn">report-only</span>}
          </h2>
          <p className="lead-sm">
            Each directive and its sources. <span className="src t-bad">Red</span> sources let injected code run, <span className="src t-warn">amber</span> ones
            weaken the policy. <Link href={`/csp?policy=${encodeURIComponent(policy!.split(",")[0]!)}`}>Open in the CSP analyzer →</Link>
          </p>
          <div className="table-scroll">
            <table className="csp-table">
              <tbody>
                {directives.map((d) => (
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
      )}

      {cookies.length > 0 && (
        <section id="cookies">
          <h2 className="section-title">Cookies</h2>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Secure</th>
                  <th scope="col">HttpOnly</th>
                  <th scope="col">SameSite</th>
                  <th scope="col">Lifetime</th>
                </tr>
              </thead>
              <tbody>
                {cookies.map((c, i) => (
                  <tr key={c.name + i}>
                    <th scope="row">
                      <code>{c.name}</code>
                    </th>
                    <td className={c.secure ? "yes" : "no"}>{c.secure ? "Yes" : "No"}</td>
                    <td className={c.httpOnly ? "yes" : "no"}>{c.httpOnly ? "Yes" : "No"}</td>
                    <td className={c.sameSite ? "yes" : "no"}>{c.sameSite ?? "Not set"}</td>
                    <td>{c.lifetime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section id="raw">
        <div className="section-head">
          <h2 className="section-title">Raw response headers</h2>
          <CopyButton text={raw.map((r) => `${r.name}: ${r.value}`).join("\n")} label="Copy all" />
        </div>
        <div className="table-scroll">
          <table className="raw-table">
            <tbody>
              {raw.map((r) => (
                <tr key={r.name} className={r.kind ? `k-${r.kind}` : undefined}>
                  <th scope="row">
                    {r.slug ? <Link href={`/headers/${r.slug}`}>{r.name}</Link> : r.name}
                    {r.note && <span className="raw-note">{r.note}</span>}
                  </th>
                  <td>
                    <code>{r.value}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {(scan.redirects.length > 1 || (scan.httpRedirects?.length ?? 0) > 0) && (
        <section id="redirects">
          <h2 className="section-title">Redirects</h2>
          <div className="split">
            {scan.httpRedirects && scan.httpRedirects.length > 0 && <Hops title="Starting from http://" hops={scan.httpRedirects} />}
            {scan.redirects.length > 1 && <Hops title="Starting from https://" hops={scan.redirects} />}
          </div>
        </section>
      )}

      <section className="split">
        <div>
          <h2 className="section-title">Add a badge</h2>
          <p>Show the grade in your README. It links to this report and updates daily.</p>
          <p className="badge-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/badge/${host}`} alt={`Security headers grade for ${host}`} height={20} />
          </p>
          <div className="code-block">
            <div className="code-head">
              <span>Markdown</span>
              <CopyButton text={badgeMd} />
            </div>
            <pre>
              <code>{badgeMd}</code>
            </pre>
          </div>
        </div>
        <div>
          <h2 className="section-title">Keep it this way</h2>
          <p>Fail your CI build when a deploy drops a header:</p>
          <div className="code-block">
            <div className="code-head">
              <span>Terminal</span>
              <CopyButton text={`npx httpaudit ${host} --fail-under B`} />
            </div>
            <pre>
              <code>npx httpaudit {host} --fail-under B</code>
            </pre>
          </div>
          <p className="small">
            Or use the <a href="https://github.com/httpaudit/httpaudit#github-action">GitHub Action</a>. Its grade covers TLS and page content too, so it can
            differ slightly from this headers-only grade.
          </p>
        </div>
      </section>
    </>
  );
}
