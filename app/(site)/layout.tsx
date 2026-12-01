import { LogoMark } from "@/components/Logo";
import Link from "next/link";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header className="top">
        <div className="wrap top-inner">
          <Link href="/" className="logo">
            <LogoMark />
            <span>
              Headers<b>Checker</b>
            </span>
          </Link>
          <nav aria-label="Main">
            <Link href="/headers">Headers</Link>
            <Link href="/generator">Generator</Link>
            <Link href="/csp" className="hide-xs">
              CSP
            </Link>
            <Link href="/compare" className="hide-sm">
              Compare
            </Link>
            <Link href="/developers" className="hide-sm">
              API
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" className="wrap">
        {children}
      </main>
      <footer className="foot">
        <div className="wrap foot-inner">
          <div className="foot-brand">
            <Link href="/" className="logo">
              <LogoMark size={20} />
              <span>
                Headers<b>Checker</b>
              </span>
            </Link>
            <p>
              Free and open source (MIT). Powered by <a href="https://github.com/httpaudit/httpaudit">httpaudit</a>: run the same checks with{" "}
              <code>npx httpaudit yoursite.com</code>.
            </p>
          </div>
          <nav className="foot-cols" aria-label="Footer">
            <div>
              <h2>Tools</h2>
              <Link href="/">Headers check</Link>
              <Link href="/generator">Header generator</Link>
              <Link href="/csp">CSP analyzer</Link>
              <Link href="/compare">Compare two sites</Link>
            </div>
            <div>
              <h2>Learn</h2>
              <Link href="/headers">All security headers</Link>
              <Link href="/headers/content-security-policy">Content-Security-Policy</Link>
              <Link href="/headers/strict-transport-security">Strict-Transport-Security</Link>
              <Link href="/headers/x-frame-options">X-Frame-Options</Link>
            </div>
            <div>
              <h2>Project</h2>
              <Link href="/developers">API and badge</Link>
              <Link href="/about">About</Link>
              <Link href="/privacy">Privacy</Link>
              <a href="https://github.com/ckgiri/headerschecker">GitHub</a>
            </div>
          </nav>
        </div>
      </footer>
    </>
  );
}
