"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { extractHost } from "@/lib/extract-host";

/** Characters that mean the field holds more than a bare domain (a pasted URL, path, port or email). */
const NOT_BARE = /[\s/:@?#"'<>]/;

export function ScanForm({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const id = compact ? "url-c" : "url";

  return (
    <form
      className={compact ? "scan-form compact" : "scan-form"}
      onSubmit={(e) => {
        e.preventDefault();
        const host = extractHost(value);
        if (!host) {
          setError("Enter a domain like example.com");
          return;
        }
        setError("");
        startTransition(() => router.push(`/r/${encodeURIComponent(host)}`));
      }}
    >
      <div className="form-row">
        <label htmlFor={id} className="sr-only">
          Website to check
        </label>
        <span className="prefix" aria-hidden="true">
          https://
        </span>
        <input
          id={id}
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="yoursite.com"
          value={value}
          onPaste={(e) => {
            // Keep just the domain, whatever was pasted: a full URL, a link with a path, an email address…
            const host = extractHost(e.clipboardData.getData("text"));
            if (!host) return;
            e.preventDefault();
            setValue(host);
            setError("");
          }}
          onChange={(e) => {
            const next = e.target.value;
            // Dropped or autofilled text: keep only the domain. Typing is left alone until blur.
            const bulk = next.length - value.length > 1 && NOT_BARE.test(next.trim());
            setValue((bulk ? extractHost(next) : undefined) ?? next);
          }}
          onBlur={() => {
            const host = extractHost(value);
            if (host && host !== value) setValue(host);
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button type="submit" disabled={pending}>
          {pending ? "Checking…" : "Check headers"}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
