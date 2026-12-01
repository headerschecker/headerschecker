"use client";

import { useMemo, useState } from "react";
import { renderFix, STACK_INFO, STACKS, type HeaderPair, type Stack } from "@/lib/fixes";
import { CopyButton } from "./CopyButton";

const CSP_PRESETS = {
  starter:
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
  strict: "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
} as const;

const FEATURES = ["camera", "microphone", "geolocation", "payment", "usb", "browsing-topics"] as const;

export function HeaderGenerator() {
  const [stack, setStack] = useState<Stack>("nginx");
  const [hsts, setHsts] = useState(true);
  const [maxAge, setMaxAge] = useState("63072000");
  const [subdomains, setSubdomains] = useState(true);
  const [preload, setPreload] = useState(false);
  const [csp, setCsp] = useState<"off" | "starter" | "strict" | "custom">("starter");
  const [customCsp, setCustomCsp] = useState<string>(CSP_PRESETS.starter);
  const [reportOnly, setReportOnly] = useState(true);
  const [frame, setFrame] = useState("SAMEORIGIN");
  const [nosniff, setNosniff] = useState(true);
  const [referrer, setReferrer] = useState("strict-origin-when-cross-origin");
  const [features, setFeatures] = useState<string[]>(["camera", "microphone", "geolocation", "payment"]);
  const [coop, setCoop] = useState("same-origin");
  const [corp, setCorp] = useState("off");
  const [hide, setHide] = useState(true);

  const headers = useMemo(() => {
    const out: HeaderPair[] = [];
    if (hsts) out.push({ name: "Strict-Transport-Security", value: [`max-age=${maxAge}`, subdomains && "includeSubDomains", preload && "preload"].filter(Boolean).join("; ") });
    const policy = csp === "custom" ? customCsp.trim().replace(/\s*\n\s*/g, " ") : csp === "off" ? "" : CSP_PRESETS[csp];
    if (policy) out.push({ name: reportOnly ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", value: policy });
    if (frame !== "off") out.push({ name: "X-Frame-Options", value: frame });
    if (nosniff) out.push({ name: "X-Content-Type-Options", value: "nosniff" });
    if (referrer !== "off") out.push({ name: "Referrer-Policy", value: referrer });
    if (features.length) out.push({ name: "Permissions-Policy", value: features.map((f) => `${f}=()`).join(", ") });
    if (coop !== "off") out.push({ name: "Cross-Origin-Opener-Policy", value: coop });
    if (corp !== "off") out.push({ name: "Cross-Origin-Resource-Policy", value: corp });
    return out;
  }, [hsts, maxAge, subdomains, preload, csp, customCsp, reportOnly, frame, nosniff, referrer, features, coop, corp]);

  const code = renderFix(stack, headers, { hideVersions: hide });

  return (
    <div className="generator">
      <form className="gen-options" onSubmit={(e) => e.preventDefault()}>
        <fieldset>
          <legend>Strict-Transport-Security</legend>
          <label className="check-label">
            <input type="checkbox" checked={hsts} onChange={(e) => setHsts(e.target.checked)} /> Send HSTS
          </label>
          {hsts && (
            <>
              <label className="field">
                <span>max-age</span>
                <select value={maxAge} onChange={(e) => setMaxAge(e.target.value)}>
                  <option value="300">5 minutes (testing)</option>
                  <option value="15552000">6 months</option>
                  <option value="31536000">1 year</option>
                  <option value="63072000">2 years (recommended)</option>
                </select>
              </label>
              <label className="check-label">
                <input type="checkbox" checked={subdomains} onChange={(e) => setSubdomains(e.target.checked)} /> includeSubDomains
              </label>
              <label className="check-label">
                <input type="checkbox" checked={preload} onChange={(e) => setPreload(e.target.checked)} /> preload
              </label>
            </>
          )}
        </fieldset>

        <fieldset>
          <legend>Content-Security-Policy</legend>
          <label className="field">
            <span>Policy</span>
            <select value={csp} onChange={(e) => setCsp(e.target.value as typeof csp)}>
              <option value="starter">Starter (works for most sites)</option>
              <option value="strict">Strict (self only, no inline styles)</option>
              <option value="custom">Custom</option>
              <option value="off">Don&apos;t send</option>
            </select>
          </label>
          {csp === "custom" && (
            <label className="field">
              <span>Your policy</span>
              <textarea rows={4} value={customCsp} onChange={(e) => setCustomCsp(e.target.value)} spellCheck={false} />
            </label>
          )}
          {csp !== "off" && (
            <label className="check-label">
              <input type="checkbox" checked={reportOnly} onChange={(e) => setReportOnly(e.target.checked)} /> Report-only first (recommended)
            </label>
          )}
        </fieldset>

        <fieldset>
          <legend>Framing, MIME and referrer</legend>
          <label className="field">
            <span>X-Frame-Options</span>
            <select value={frame} onChange={(e) => setFrame(e.target.value)}>
              <option value="SAMEORIGIN">SAMEORIGIN</option>
              <option value="DENY">DENY</option>
              <option value="off">Don&apos;t send</option>
            </select>
          </label>
          <label className="check-label">
            <input type="checkbox" checked={nosniff} onChange={(e) => setNosniff(e.target.checked)} /> X-Content-Type-Options: nosniff
          </label>
          <label className="field">
            <span>Referrer-Policy</span>
            <select value={referrer} onChange={(e) => setReferrer(e.target.value)}>
              <option value="strict-origin-when-cross-origin">strict-origin-when-cross-origin</option>
              <option value="same-origin">same-origin</option>
              <option value="no-referrer">no-referrer</option>
              <option value="strict-origin">strict-origin</option>
              <option value="off">Don&apos;t send</option>
            </select>
          </label>
        </fieldset>

        <fieldset>
          <legend>Permissions-Policy: turn off</legend>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <label key={f} className="check-label">
                <input
                  type="checkbox"
                  checked={features.includes(f)}
                  onChange={(e) => setFeatures((list) => (e.target.checked ? [...list, f] : list.filter((x) => x !== f)))}
                />{" "}
                {f}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Cross-origin</legend>
          <label className="field">
            <span>Cross-Origin-Opener-Policy</span>
            <select value={coop} onChange={(e) => setCoop(e.target.value)}>
              <option value="same-origin">same-origin</option>
              <option value="same-origin-allow-popups">same-origin-allow-popups (OAuth, payments)</option>
              <option value="off">Don&apos;t send</option>
            </select>
          </label>
          <label className="field">
            <span>Cross-Origin-Resource-Policy</span>
            <select value={corp} onChange={(e) => setCorp(e.target.value)}>
              <option value="off">Don&apos;t send</option>
              <option value="same-origin">same-origin</option>
              <option value="same-site">same-site</option>
              <option value="cross-origin">cross-origin (public assets)</option>
            </select>
          </label>
          <label className="check-label">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> Hide Server and X-Powered-By versions
          </label>
        </fieldset>
      </form>

      <div className="gen-output">
        <div className="tabs">
          <div role="tablist" aria-label="Your server or platform" className="tablist">
            {STACKS.map((s) => (
              <button key={s} type="button" role="tab" aria-selected={s === stack} aria-controls="gen-panel" onClick={() => setStack(s)}>
                {STACK_INFO[s].label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="gen-panel" className="code-block">
            <div className="code-head">
              <span>{STACK_INFO[stack].file}</span>
              <CopyButton text={code} />
            </div>
            <pre>
              <code>{code || "Nothing selected."}</code>
            </pre>
          </div>
        </div>
        <p className="small">
          After deploying, <a href="/">check your site</a> to confirm every header arrives. Keep the CSP in report-only until the browser console is quiet,
          then switch it to <code>Content-Security-Policy</code>.
        </p>
      </div>
    </div>
  );
}
