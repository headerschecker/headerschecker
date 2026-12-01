# Headers Checker

**Check any website's HTTP security headers, then fix them.** Graded A+ to F, explained in plain English, with config to paste for your server or platform.

**[headerschecker.com](https://headerschecker.com)**

- **A grade you can trust.** The same scoring scale as the MDN HTTP Observatory: HSTS, Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP, COEP and CORP, plus cookie flags, CORS and the http:// to https:// redirect.
- **Fixes for 10 stacks.** Config to paste for Nginx, Apache, Next.js, Vercel, Netlify, Cloudflare Pages, Caddy, IIS, Express and Laravel.
- **Every header explained.** What it does, why it matters, a good value, and the mistakes to avoid.
- **CSP, directive by directive.** Risky sources (`'unsafe-inline'`, wildcards, `http:`) highlighted, and a standalone [CSP analyzer](https://headerschecker.com/csp).
- **Everything the server sent.** Raw response headers with leaks flagged, cookies with their flags, and the full redirect chain.
- **Tools.** A [header generator](https://headerschecker.com/generator), a [side-by-side comparison](https://headerschecker.com/compare) of two sites, a JSON API and a README badge.

Powered by [httpaudit](https://github.com/httpaudit/httpaudit), so the same checks run in your terminal and CI:

```sh
npx httpaudit yoursite.com --fail-under B
```

## Badge

```md
[![Security headers](https://headerschecker.com/badge/yoursite.com)](https://headerschecker.com/r/yoursite.com)
```

## API

```sh
curl "https://headerschecker.com/api/check?url=example.com"
```

Returns the grade, a verdict per header, every check, recommended headers and the raw response headers. Free, no key, 10 requests a minute per IP. See [/developers](https://headerschecker.com/developers).

## Run it yourself

```sh
npm install
npm run dev      # http://localhost:3000
npm test
npm run build
```

Node 20.9 or later. Set `NEXT_PUBLIC_SITE_URL` to your public URL in production (it's used for badge links, the sitemap and canonical URLs).

## Security

The site fetches arbitrary URLs, so every request goes through a guarded fetch: only public IP addresses on ports 80 and 443, checked at connect time so DNS rebinding can't reach internal addresses, on every redirect hop. Requests are rate-limited per IP. The site itself sends a strict nonce-based CSP and the full set of security headers.

Found a security issue? Please email ckgdev@gmail.com instead of opening a public issue.

## License

MIT
