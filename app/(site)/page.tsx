import { CopyButton } from "@/components/CopyButton";
import { ScanForm } from "@/components/ScanForm";
import { GROUP_LABEL, HEADERS } from "@/lib/headers-info";
import Link from "next/link";

const EXAMPLES = ["github.com", "mozilla.org", "cloudflare.com", "wikipedia.org"];

const FEATURES = [
  { title: "Explained in plain English", body: "Every header gets what it does, why it matters and what a good value looks like. No security background needed." },
  { title: "Fixes for your stack", body: "Copy-paste config for Nginx, Apache, Next.js, Vercel, Netlify, Cloudflare, Caddy, IIS, Express and Laravel." },
  { title: "CSP, directive by directive", body: "Your Content-Security-Policy split into directives, with every risky source highlighted and explained." },
  { title: "Cookies and CORS", body: "Secure, HttpOnly and SameSite on every cookie, and a live test for CORS that trusts any origin." },
  { title: "Everything the server sent", body: "The full response headers and the redirect chain from http:// to the final page, with leaks flagged." },
  { title: "Badge, API and CLI", body: "A README badge, a JSON API, and the same checks in CI with npx httpaudit, so the grade can't quietly slip." },
];

const COMPARE: Array<[string, string, string]> = [
  ["A+ to F grade", "✓", "✓"],
  ["Explains each header in plain English", "✓", "Brief"],
  ["Config to paste for your server", "10 stacks", "—"],
  ["CSP broken down by directive", "✓", "Rarely"],
  ["Cookie flags (Secure, HttpOnly, SameSite)", "✓", "—"],
  ["Live CORS misconfiguration test", "✓", "—"],
  ["HTTP → HTTPS redirect check", "✓", "Sometimes"],
  ["Same checks in your terminal and CI", "✓", "—"],
  ["Open source", "MIT", "—"],
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Free security headers test</p>
        <h1>
          Check your security headers.
          <br />
          <span className="accent">Then fix them.</span>
        </h1>
        <p className="lead">
          Enter a website to grade its HTTP security headers from A+ to F. See what each one does, what&apos;s missing, and get the exact config to paste for
          your server.
        </p>
        <ScanForm />
        <p className="examples">
          Try:{" "}
          {EXAMPLES.map((e, i) => (
            <span key={e}>
              <Link href={`/r/${e}`} prefetch={false}>
                {e}
              </Link>
              {i < EXAMPLES.length - 1 ? " · " : ""}
            </span>
          ))}
        </p>
      </section>

      <section className="features" aria-label="What you get">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature">
            <h2>{f.title}</h2>
            <p>{f.body}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="section-title">More than a grade</h2>
        <p className="lead-sm">A grade tells you something is wrong. Headers Checker also tells you why, and how to fix it on the platform you use.</p>
        <div className="table-scroll">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col"></th>
                <th scope="col">Headers Checker</th>
                <th scope="col">Typical header checker</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([what, us, them]) => (
                <tr key={what}>
                  <th scope="row">{what}</th>
                  <td className="yes">{us}</td>
                  <td className="muted">{them}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="section-title">What we check</h2>
        <div className="header-grid">
          {HEADERS.map((h) => (
            <Link key={h.slug} href={`/headers/${h.slug}`} className="header-card">
              <span className="tag">{GROUP_LABEL[h.group]}</span>
              <strong>{h.name}</strong>
              <span>{h.summary}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="split">
        <div>
          <h2 className="section-title">Don&apos;t have a config yet?</h2>
          <p>Pick your options and your platform, and the header generator writes the config for you.</p>
          <p>
            <Link href="/generator" className="btn">
              Open the generator
            </Link>
          </p>
        </div>
        <div>
          <h2 className="section-title">Check from your terminal</h2>
          <p>The same checks, open source, for local runs and CI:</p>
          <div className="code-block">
            <div className="code-head">
              <span>Terminal</span>
              <CopyButton text="npx httpaudit yoursite.com --fail-under B" />
            </div>
            <pre>
              <code>npx httpaudit yoursite.com --fail-under B</code>
            </pre>
          </div>
        </div>
      </section>
    </>
  );
}
