import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Headers Checker stores: almost nothing.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <article className="doc">
      <p className="eyebrow">Privacy</p>
      <h1>Privacy</h1>
      <p className="lead">Short version: no accounts, no cookies, no analytics, no tracking.</p>

      <h2>When you check a site</h2>
      <ul>
        <li>The result is kept in server memory for 10 minutes so repeat views are fast, then discarded. There&apos;s no database and no public list of checked sites.</li>
        <li>Your IP address is held in memory for about a minute to enforce rate limits.</li>
        <li>Our host (Vercel) keeps standard request logs for a short time, as every web host does.</li>
      </ul>

      <h2>The sites we check</h2>
      <p>
        A check is a few ordinary requests to the site&apos;s home page, identified by the user agent{" "}
        <code>httpaudit (+https://github.com/httpaudit/httpaudit)</code>. We don&apos;t crawl, log in, submit forms or test for vulnerabilities.
      </p>

      <h2>Cookies</h2>
      <p>None. The site sets no cookies and loads nothing from third parties.</p>
    </article>
  );
}
