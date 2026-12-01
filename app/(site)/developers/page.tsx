import { CopyButton } from "@/components/CopyButton";
import { siteOrigin } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "API, badge and CLI",
  description: "Check security headers from your own code with the free JSON API, show a grade badge in your README, or run the same checks in CI.",
  alternates: { canonical: "/developers" },
};

function Code({ label, code }: { label: string; code: string }) {
  return (
    <div className="code-block">
      <div className="code-head">
        <span>{label}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default async function Developers() {
  const origin = await siteOrigin();
  return (
    <article className="doc">
      <p className="eyebrow">Developers</p>
      <h1>API, badge and CLI</h1>
      <p className="lead">Everything on the site is available to your own code. Free, no key needed, within fair-use limits.</p>

      <h2>JSON API</h2>
      <Code label="Request" code={`curl "${origin}/api/check?url=example.com"`} />
      <p>The response includes:</p>
      <ul>
        <li>
          <code>grade</code> and <code>score</code>: the headers grade, A+ to F.
        </li>
        <li>
          <code>headers</code>: a verdict per header (<code>good</code>, <code>weak</code>, <code>bad</code>, <code>missing</code>, <code>optional</code> or{" "}
          <code>set</code>) and the value sent.
        </li>
        <li>
          <code>checks</code>: every check with its status, points and explanation.
        </li>
        <li>
          <code>recommendations</code> and <code>notes</code>: the headers to add and other fixes.
        </li>
        <li>
          <code>responseHeaders</code>, <code>redirects</code> and <code>httpRedirects</code>: what the server actually sent.
        </li>
      </ul>
      <p>
        Results are cached for 10 minutes. Add <code>&amp;fresh=1</code> to force a new check (limited to 3 a minute). The general limit is 10 requests a
        minute per IP address. CORS is open, so you can call it from a browser.
      </p>

      <h2>README badge</h2>
      <p>A live grade for your README or docs. It updates about once a day.</p>
      <Code label="Markdown" code={`[![Security headers](${origin}/badge/example.com)](${origin}/r/example.com)`} />
      <Code label="HTML" code={`<a href="${origin}/r/example.com"><img src="${origin}/badge/example.com" alt="Security headers grade"></a>`} />

      <h2>Command line and CI</h2>
      <p>
        Headers Checker runs on <a href="https://github.com/httpaudit/httpaudit">httpaudit</a>, an open-source, zero-dependency checker. Use it locally, in
        scripts, or to fail a build when a deploy drops a header:
      </p>
      <Code label="Terminal" code="npx httpaudit example.com" />
      <Code label="Fail CI below a B" code="npx httpaudit example.com --fail-under B" />
      <p className="small">
        The CLI also checks TLS, page content and DNS, so its grade can be slightly lower than the headers-only grade here. A{" "}
        <a href="https://github.com/httpaudit/httpaudit#github-action">GitHub Action</a> is available too.
      </p>
    </article>
  );
}
