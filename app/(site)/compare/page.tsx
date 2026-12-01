import { ScoreRing } from "@/components/Grade";
import { HEADERS } from "@/lib/headers-info";
import { normalizeHost } from "@/lib/host";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { headerResult, STATE_LABEL } from "@/lib/report";
import { runScan, type Scan } from "@/lib/scan";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";

export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Compare the security headers of two websites",
  description: "Check two sites side by side: grade, CSP, HSTS, X-Frame-Options, cookies and CORS.",
  alternates: { canonical: "/compare" },
};

type Props = { searchParams: Promise<{ a?: string; b?: string }> };

function Column({ host, scan }: { host: string; scan: Scan }) {
  return (
    <div className="cmp-col">
      {scan.error ? <div className="big-icon s-fail">✕</div> : <ScoreRing grade={scan.grade} score={scan.score} />}
      <h2>
        <Link href={`/r/${host}`}>{host}</Link>
      </h2>
      {scan.error && <p className="small">Couldn&apos;t be checked.</p>}
    </div>
  );
}

export default async function ComparePage({ searchParams }: Props) {
  const q = await searchParams;
  const a = normalizeHost(q.a ?? "");
  const b = normalizeHost(q.b ?? "");
  const both = a && b && a !== b;

  const limit = both ? rateLimit(`page:${clientIp(await headers())}`, 20) : undefined;
  const limited = limit && !limit.ok ? limit.retryAfter : 0;
  const scans: [Scan, Scan] | undefined = both && limit?.ok ? await Promise.all([runScan(a), runScan(b)]) : undefined;

  return (
    <>
      <section className="page-head">
        <p className="eyebrow">Tool</p>
        <h1>Compare two sites</h1>
        <p className="lead">Your site against a competitor, staging against production, or before against after.</p>
      </section>

      <form className="compare-form" method="get" action="/compare">
        <label>
          <span>First site</span>
          <input name="a" defaultValue={q.a ?? ""} placeholder="yoursite.com" autoCapitalize="none" spellCheck={false} required />
        </label>
        <span className="vs" aria-hidden="true">
          vs
        </span>
        <label>
          <span>Second site</span>
          <input name="b" defaultValue={q.b ?? ""} placeholder="competitor.com" autoCapitalize="none" spellCheck={false} required />
        </label>
        <button type="submit" className="btn">
          Compare
        </button>
      </form>

      {(q.a || q.b) && !both && !scans && (
        <p className="form-error" role="alert">
          {a && b ? "Enter two different sites." : "Enter two public domain names, like example.com."}
        </p>
      )}
      {limited > 0 && <p className="form-error">Too many checks in the last minute. Try again in {limited} seconds.</p>}

      {scans && a && b && (
        <section className="panel">
          <div className="cmp-head">
            <Column host={a} scan={scans[0]} />
            <span className="vs big" aria-hidden="true">
              vs
            </span>
            <Column host={b} scan={scans[1]} />
          </div>
          {!scans[0].error && !scans[1].error && (
            <div className="table-scroll">
              <table className="data-table cmp-table">
                <thead>
                  <tr>
                    <th scope="col">Header</th>
                    <th scope="col">{a}</th>
                    <th scope="col">{b}</th>
                  </tr>
                </thead>
                <tbody>
                  {HEADERS.filter((h) => h.group !== "remove").map((h) => {
                    const ra = headerResult(h, scans[0]);
                    const rb = headerResult(h, scans[1]);
                    return (
                      <tr key={h.slug}>
                        <th scope="row">
                          <Link href={`/headers/${h.slug}`}>{h.name}</Link>
                        </th>
                        <td>
                          <span className={`state st-${ra.state}`}>{STATE_LABEL[ra.state]}</span>
                        </td>
                        <td>
                          <span className={`state st-${rb.state}`}>{STATE_LABEL[rb.state]}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}
