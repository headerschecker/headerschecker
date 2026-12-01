import { CopyButton } from "@/components/CopyButton";
import { ScanForm } from "@/components/ScanForm";
import { renderFix, STACK_INFO } from "@/lib/fixes";
import { GROUP_LABEL, HEADER_BY_SLUG, HEADERS } from "@/lib/headers-info";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return HEADERS.map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const info = HEADER_BY_SLUG.get((await params).slug);
  if (!info) return {};
  return {
    title: `${info.name}: what it does and how to set it`,
    description: info.summary,
    alternates: { canonical: `/headers/${info.slug}` },
  };
}

/** Headers that are set in server config (not cookies, CORS or a header to remove) get example config. */
const CONFIGURABLE = new Set(["essential", "recommended", "cross-origin"]);

export default async function HeaderPage({ params }: Props) {
  const info = HEADER_BY_SLUG.get((await params).slug);
  if (!info) notFound();
  const example = info.recommended && CONFIGURABLE.has(info.group) ? [{ name: info.name, value: info.recommended }] : undefined;
  const related = HEADERS.filter((h) => h.group === info.group && h.slug !== info.slug);

  return (
    <article className="doc">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/headers">Security headers</Link> <span aria-hidden="true">/</span> {GROUP_LABEL[info.group]}
      </nav>
      <h1>{info.name}</h1>
      <p className="lead">{info.summary}</p>

      {info.recommended && (
        <div className="code-block">
          <div className="code-head">
            <span>{info.group === "remove" ? "If you send it at all" : "Recommended"}</span>
            <CopyButton text={info.slug === "set-cookie" ? info.recommended : `${info.name}: ${info.recommended}`} />
          </div>
          <pre>
            <code>{info.slug === "set-cookie" ? `Set-Cookie: ${info.recommended}` : `${info.name}: ${info.recommended}`}</code>
          </pre>
        </div>
      )}

      <h2>What it does</h2>
      <p>{info.what}</p>

      <h2>Why it matters</h2>
      <p>{info.why}</p>

      <h2>Values</h2>
      <div className="table-scroll">
        <table className="data-table values-table">
          <tbody>
            {info.values.map((v) => (
              <tr key={v.value}>
                <th scope="row">
                  <code>{v.value}</code>
                </th>
                <td>{v.meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Watch out for</h2>
      <ul className="pitfalls">
        {info.pitfalls.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>

      {example && (
        <>
          <h2>How to set it</h2>
          <div className="config-grid">
            {(["nginx", "apache", "nextjs", "netlify"] as const).map((s) => {
              const code = renderFix(s, example, { hideVersions: false });
              return (
                <div key={s} className="code-block">
                  <div className="code-head">
                    <span>
                      {STACK_INFO[s].label} · {STACK_INFO[s].file}
                    </span>
                    <CopyButton text={code} />
                  </div>
                  <pre>
                    <code>{code}</code>
                  </pre>
                </div>
              );
            })}
          </div>
          <p className="small">
            Need it for Vercel, Cloudflare, Caddy, IIS, Express or Laravel, or together with other headers? Use the{" "}
            <Link href="/generator">header generator</Link>.
          </p>
        </>
      )}

      <section className="panel try-panel">
        <h2>Does your site send {info.short}?</h2>
        <ScanForm compact />
      </section>

      <p className="small">
        Reference: <a href={info.mdn}>MDN Web Docs on {info.name.split(" ")[0]}</a>
      </p>

      {related.length > 0 && (
        <>
          <h2>Related headers</h2>
          <div className="header-grid">
            {related.map((h) => (
              <Link key={h.slug} href={`/headers/${h.slug}`} className="header-card">
                <strong>{h.name}</strong>
                <span>{h.summary}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </article>
  );
}
