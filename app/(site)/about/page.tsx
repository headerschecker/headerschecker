import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "How Headers Checker grades security headers, and who builds it.",
  alternates: { canonical: "/about" },
};

const GRADES: Array<[string, string]> = [
  ["A+", "100 or more"],
  ["A", "90–99"],
  ["A-", "85–89"],
  ["B+ / B / B-", "65–84"],
  ["C+ / C / C-", "45–64"],
  ["D+ / D / D-", "25–44"],
  ["F", "under 25"],
];

export default function About() {
  return (
    <article className="doc">
      <p className="eyebrow">About</p>
      <h1>About Headers Checker</h1>
      <p className="lead">
        A free tool that checks a website&apos;s HTTP security headers and, more importantly, shows how to fix them. It&apos;s open source and runs on{" "}
        <a href="https://github.com/httpaudit/httpaudit">httpaudit</a>.
      </p>

      <h2>How the grade works</h2>
      <p>
        Every site starts at 100 points. Missing or weak headers take points away: a missing Content-Security-Policy costs 25, missing HSTS 20, a CSP that
        allows inline scripts 20, and so on. Strong configurations earn bonus points, but only once a site already scores 90, so bonuses can&apos;t hide a
        real gap. The scale follows the MDN HTTP Observatory, so grades are comparable.
      </p>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Grade</th>
              <th scope="col">Score</th>
            </tr>
          </thead>
          <tbody>
            {GRADES.map(([g, s]) => (
              <tr key={g}>
                <th scope="row">{g}</th>
                <td>{s}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>The grade covers:</p>
      <ul>
        <li>HTTPS, and the redirect from http:// to https://</li>
        <li>Strict-Transport-Security, Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy</li>
        <li>Cross-origin headers (COOP, COEP, CORP)</li>
        <li>Cookie flags and CORS</li>
        <li>Headers that reveal software versions, and deprecated headers</li>
      </ul>
      <p>
        TLS certificates, page content and DNS aren&apos;t part of this grade. For those, run <code>npx httpaudit yoursite.com</code>.
      </p>

      <h2>How a check works</h2>
      <p>
        We request your home page over https://, follow redirects (up to 10), and also request the http:// version to see where it goes. We send a second
        request with a made-up Origin to test CORS. We only connect to public addresses on ports 80 and 443.
      </p>

      <h2>Open source</h2>
      <p>
        Headers Checker is MIT-licensed. Found a wrong result or have an idea? <a href="https://github.com/ckgiri/headerschecker/issues">Open an issue on GitHub</a>. See also
        the <Link href="/privacy">privacy page</Link>.
      </p>
    </article>
  );
}
