import { GROUP_LABEL, HEADERS, type HeaderGroup } from "@/lib/headers-info";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "HTTP security headers explained",
  description: "Every HTTP security header in plain English: what it does, why it matters, the value to use and the mistakes to avoid.",
  alternates: { canonical: "/headers" },
};

const GROUPS: HeaderGroup[] = ["essential", "recommended", "cross-origin", "cookies-cors", "remove"];

export default function HeadersIndex() {
  return (
    <>
      <section className="page-head">
        <p className="eyebrow">Learn</p>
        <h1>HTTP security headers, explained</h1>
        <p className="lead">
          Security headers are instructions your server sends to the browser: use HTTPS, don&apos;t run scripts from just anywhere, don&apos;t let other sites
          frame this page. Each takes one line of config, and together they block whole classes of attacks.
        </p>
      </section>
      {GROUPS.map((g) => (
        <section key={g}>
          <h2 className="section-title">{GROUP_LABEL[g]}</h2>
          <div className="header-grid">
            {HEADERS.filter((h) => h.group === g).map((h) => (
              <Link key={h.slug} href={`/headers/${h.slug}`} className="header-card">
                <strong>{h.name}</strong>
                <span>{h.summary}</span>
                {h.recommended && <code className="mini">{h.recommended.length > 60 ? `${h.recommended.slice(0, 57)}…` : h.recommended}</code>}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
