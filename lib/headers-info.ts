/**
 * What each security header does, in plain English. Powers the report cards and the /headers pages.
 * Browser-safe: no Node APIs.
 */

export type HeaderGroup = "essential" | "recommended" | "cross-origin" | "cookies-cors" | "remove";

export interface HeaderInfo {
  slug: string;
  /** Canonical header name, as it's usually written. */
  name: string;
  /** Short label for chips. */
  short: string;
  group: HeaderGroup;
  /** The httpaudit check that grades it. */
  checkId?: string;
  /** One line, for cards and meta descriptions. */
  summary: string;
  what: string;
  why: string;
  /** A good value to start from. */
  recommended?: string;
  values: Array<{ value: string; meaning: string }>;
  pitfalls: string[];
  mdn: string;
}

export const GROUP_LABEL: Record<HeaderGroup, string> = {
  essential: "Essential",
  recommended: "Recommended",
  "cross-origin": "Cross-origin isolation",
  "cookies-cors": "Cookies and CORS",
  remove: "Remove or neutralise",
};

export const HEADERS: HeaderInfo[] = [
  {
    slug: "strict-transport-security",
    name: "Strict-Transport-Security",
    short: "HSTS",
    group: "essential",
    checkId: "hsts",
    summary: "Makes browsers use HTTPS for your site, every time, so connections can't be downgraded to plain HTTP.",
    what: "Once a browser has seen this header over HTTPS, it remembers for max-age seconds that your site is HTTPS-only. Any http:// link or typed address is upgraded before a request leaves the browser.",
    why: "Without it, the first request to http://yoursite.com goes out unencrypted. On public Wi-Fi an attacker can intercept that request and keep the visitor on a fake HTTP version of your site (SSL stripping).",
    recommended: "max-age=63072000; includeSubDomains; preload",
    values: [
      { value: "max-age=63072000", meaning: "Remember for two years. Six months (15552000) is the minimum most checkers accept." },
      { value: "includeSubDomains", meaning: "Apply to every subdomain too. Only add it when all of them serve HTTPS." },
      { value: "preload", meaning: "Consent to being added to the browsers' built-in HTTPS-only list at hstspreload.org." },
    ],
    pitfalls: [
      "Browsers ignore it on plain HTTP responses. Send it over HTTPS only.",
      "includeSubDomains breaks any subdomain that has no valid certificate, including internal ones.",
      "Getting off the preload list takes months. Only add preload when you're sure.",
      "Rolling out for the first time? Start with max-age=300, check nothing breaks, then raise it.",
    ],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security",
  },
  {
    slug: "content-security-policy",
    name: "Content-Security-Policy",
    short: "CSP",
    group: "essential",
    checkId: "csp",
    summary: "Limits where scripts, styles, images and frames can load from: the strongest defence against cross-site scripting (XSS).",
    what: "A list of directives, each naming the sources a type of content may come from. Anything not allowed is blocked by the browser and, optionally, reported to you.",
    why: "If an attacker manages to inject a <script> into your page (through a comment, a URL parameter or a compromised library), a strict policy stops it running. Without one, injected code can steal sessions, read forms and act as the user.",
    recommended:
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
    values: [
      { value: "default-src 'self'", meaning: "The fallback for every type of content: only your own origin." },
      { value: "script-src 'nonce-…' 'strict-dynamic'", meaning: "The strongest form: only scripts carrying this response's random nonce run, plus scripts they load." },
      { value: "object-src 'none'", meaning: "Blocks plugins (<object>, <embed>), an old route for running code." },
      { value: "base-uri 'self'", meaning: "Stops an injected <base> tag from redirecting your relative script URLs." },
      { value: "frame-ancestors 'self'", meaning: "Who may put your page in a frame. Replaces X-Frame-Options." },
      { value: "upgrade-insecure-requests", meaning: "Loads any http:// subresource over https:// instead." },
    ],
    pitfalls: [
      "'unsafe-inline' in script-src lets injected inline scripts run, which defeats most of the point.",
      "Wide sources like https: or * in script-src allow scripts from anywhere.",
      "Allowing a whole CDN (cdnjs, jsdelivr, unpkg) can be bypassed through old libraries hosted there.",
      "A nonce must be random and new for every response. A cached page with a fixed nonce gives no protection.",
      "Roll out with Content-Security-Policy-Report-Only first, watch the console, then enforce.",
    ],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy",
  },
  {
    slug: "x-frame-options",
    name: "X-Frame-Options",
    short: "XFO",
    group: "essential",
    checkId: "xfo",
    summary: "Stops other sites from putting your pages in a frame, which blocks clickjacking.",
    what: "Tells the browser whether your page may be shown inside a <frame> or <iframe> on another site. CSP's frame-ancestors directive does the same job with more control; sending both covers older browsers.",
    why: "In a clickjacking attack, a malicious page loads yours in an invisible frame and tricks visitors into clicking buttons they can't see, like 'Delete account' or 'Confirm payment'.",
    recommended: "SAMEORIGIN",
    values: [
      { value: "DENY", meaning: "Never allow framing, even by your own site." },
      { value: "SAMEORIGIN", meaning: "Only your own origin may frame the page." },
      { value: "ALLOW-FROM uri", meaning: "Obsolete and ignored by modern browsers. Use CSP frame-ancestors instead." },
    ],
    pitfalls: [
      "If you have widgets meant to be embedded, exclude those paths instead of dropping the header site-wide.",
      "When CSP frame-ancestors is set, modern browsers use it and ignore X-Frame-Options.",
    ],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Frame-Options",
  },
  {
    slug: "x-content-type-options",
    name: "X-Content-Type-Options",
    short: "XCTO",
    group: "essential",
    checkId: "xcto",
    summary: "Stops browsers guessing file types, so an uploaded file can't be run as a script.",
    what: "With nosniff, browsers trust the Content-Type you send. A script or stylesheet served with the wrong type is refused instead of guessed at.",
    why: "Without it, a file that looks harmless (an uploaded image or text file) can be interpreted as HTML or JavaScript if its contents look like code. That turns file uploads into an XSS route.",
    recommended: "nosniff",
    values: [{ value: "nosniff", meaning: "The only valid value." }],
    pitfalls: ["Make sure your scripts are served as text/javascript and styles as text/css, or browsers will block them once nosniff is on."],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options",
  },
  {
    slug: "referrer-policy",
    name: "Referrer-Policy",
    short: "Referrer",
    group: "recommended",
    checkId: "referrer",
    summary: "Controls how much of your page's URL is sent to other sites when visitors click links or load resources.",
    what: "When a visitor leaves your page, the browser tells the next site where they came from in the Referer header. This header decides whether that's the full URL, just the origin, or nothing.",
    why: "URLs often contain private data: password-reset tokens, search terms, order or account IDs. A strict policy keeps those on your site.",
    recommended: "strict-origin-when-cross-origin",
    values: [
      { value: "no-referrer", meaning: "Never send a referrer. The most private, but breaks some analytics." },
      { value: "same-origin", meaning: "Full URL within your site, nothing to other sites." },
      { value: "strict-origin-when-cross-origin", meaning: "Full URL within your site, only the origin to others, nothing over HTTP. A good default." },
      { value: "unsafe-url", meaning: "Always send the full URL, even to HTTP sites. Avoid." },
    ],
    pitfalls: ["no-referrer-when-downgrade and unsafe-url leak full URLs, query strings included, to every other site."],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy",
  },
  {
    slug: "permissions-policy",
    name: "Permissions-Policy",
    short: "Permissions",
    group: "recommended",
    checkId: "permissions",
    summary: "Turns off browser features you don't use, like the camera, microphone and location, for your page and any frames in it.",
    what: "Each feature gets an allow-list: () for nobody, (self) for your origin, or specific origins. Features that aren't listed keep the browser's defaults.",
    why: "If a script on your page is compromised, or a third-party frame misbehaves, it can't ask for the camera, microphone, location or payment details when those features are switched off.",
    recommended: "camera=(), microphone=(), geolocation=(), payment=()",
    values: [
      { value: "camera=()", meaning: "No one may use the camera." },
      { value: "geolocation=(self)", meaning: "Only your own origin may ask for location." },
      { value: 'payment=(self "https://pay.example")', meaning: "Your origin and one named partner." },
    ],
    pitfalls: [
      "It replaced Feature-Policy, which uses a different syntax. Remove the old header.",
      "Don't disable features your site uses, such as geolocation on a store locator.",
    ],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy",
  },
  {
    slug: "cross-origin-opener-policy",
    name: "Cross-Origin-Opener-Policy",
    short: "COOP",
    group: "cross-origin",
    checkId: "coop",
    summary: "Separates your page from windows opened by, or opening, other sites, which blocks a class of cross-site leaks.",
    what: "With same-origin, a page from another site that opens yours (or that yours opens) gets no reference to your window. The two run in separate browsing context groups.",
    why: "A window reference lets other sites probe your page's state (XS-Leaks) and was a route for Spectre-style attacks. COOP is also half of what you need for cross-origin isolation.",
    recommended: "same-origin",
    values: [
      { value: "same-origin", meaning: "Full isolation from other origins." },
      { value: "same-origin-allow-popups", meaning: "Keeps references to popups you open: use it if you rely on OAuth or payment popups." },
      { value: "unsafe-none", meaning: "The default: no isolation." },
    ],
    pitfalls: ["same-origin can break sign-in or payment popups that talk back to your page with window.opener. Use same-origin-allow-popups for those."],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cross-Origin-Opener-Policy",
  },
  {
    slug: "cross-origin-embedder-policy",
    name: "Cross-Origin-Embedder-Policy",
    short: "COEP",
    group: "cross-origin",
    checkId: "coep",
    summary: "Only loads cross-origin resources that agree to be embedded. Together with COOP it unlocks cross-origin isolation.",
    what: "With require-corp, every cross-origin resource your page loads must opt in (with Cross-Origin-Resource-Policy or CORS). credentialless loads them without cookies instead.",
    why: "It's mostly needed for powerful features: SharedArrayBuffer and high-precision timers need COOP and COEP together. Most sites don't need it.",
    values: [
      { value: "require-corp", meaning: "Cross-origin resources must opt in." },
      { value: "credentialless", meaning: "Cross-origin requests without credentials are allowed; easier to adopt." },
      { value: "unsafe-none", meaning: "The default." },
    ],
    pitfalls: ["It can break third-party images, videos, ads and embeds that don't send CORP or CORS headers. Test before enabling."],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cross-Origin-Embedder-Policy",
  },
  {
    slug: "cross-origin-resource-policy",
    name: "Cross-Origin-Resource-Policy",
    short: "CORP",
    group: "cross-origin",
    checkId: "corp",
    summary: "Decides which sites may load your resources (images, scripts, files) into their pages.",
    what: "The browser blocks another site from embedding a response that says same-origin or same-site. cross-origin explicitly allows everyone.",
    why: "It protects private resources from being pulled into another site's page, where side channels (Spectre, timing) could leak their contents.",
    recommended: "same-origin",
    values: [
      { value: "same-origin", meaning: "Only your exact origin may load it." },
      { value: "same-site", meaning: "Any subdomain of your site may load it." },
      { value: "cross-origin", meaning: "Anyone may load it. Right for public CDNs and image hosts." },
    ],
    pitfalls: ["Set cross-origin on assets other sites are meant to use (a public CDN, an embeddable widget), or they'll break."],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cross-Origin-Resource-Policy",
  },
  {
    slug: "set-cookie",
    name: "Set-Cookie",
    short: "Cookies",
    group: "cookies-cors",
    checkId: "cookies",
    summary: "The flags on your cookies decide whether they can be stolen by scripts, sent over HTTP or sent with cross-site requests.",
    what: "Every cookie can carry attributes. Secure sends it over HTTPS only, HttpOnly hides it from JavaScript, and SameSite controls whether it goes along with requests started by other sites.",
    why: "A session cookie without these flags can be read by an XSS payload (no HttpOnly), sniffed on the network (no Secure) or used in cross-site request forgery (no SameSite).",
    recommended: "session=…; Path=/; Secure; HttpOnly; SameSite=Lax",
    values: [
      { value: "Secure", meaning: "Only sent over HTTPS." },
      { value: "HttpOnly", meaning: "Not readable by JavaScript (document.cookie)." },
      { value: "SameSite=Lax", meaning: "Not sent on cross-site subrequests or form posts; sent when following a link. A good default." },
      { value: "SameSite=Strict", meaning: "Never sent with any cross-site request." },
      { value: "__Host- prefix", meaning: "Browsers enforce Secure, Path=/ and no Domain, locking the cookie to one host." },
    ],
    pitfalls: [
      "SameSite=None requires Secure, or browsers reject the cookie.",
      "Cookies that JavaScript genuinely needs to read (like some CSRF tokens) can't be HttpOnly. Keep session cookies HttpOnly.",
    ],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie",
  },
  {
    slug: "access-control-allow-origin",
    name: "Access-Control-Allow-Origin",
    short: "CORS",
    group: "cookies-cors",
    checkId: "cors",
    summary: "Decides which other websites may read your responses with JavaScript. Getting it wrong exposes logged-in users' data.",
    what: "Part of CORS. By default a script on another site can send requests to yours but can't read the answers. This header relaxes that for the origins you name.",
    why: "If your server echoes back any Origin it receives and also allows credentials, any website can read your users' private data through their logged-in browsers.",
    values: [
      { value: "https://app.example.com", meaning: "Exactly one trusted origin." },
      { value: "*", meaning: "Any site may read it. Fine for truly public data; browsers refuse it when credentials are included." },
    ],
    pitfalls: [
      "Never reflect the request's Origin without checking it against an allow-list.",
      "Don't trust the null origin: sandboxed frames and local files can send it.",
    ],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Origin",
  },
  {
    slug: "x-xss-protection",
    name: "X-XSS-Protection",
    short: "X-XSS",
    group: "remove",
    checkId: "deprecated-headers",
    summary: "Obsolete. Browsers removed the XSS filter it controlled. Send 0 or remove the header.",
    what: "It once switched on a built-in XSS filter in Internet Explorer, old Edge and Chrome. Every current browser has removed that filter.",
    why: "The filter could itself be abused to leak data or switch off legitimate scripts. Where it still exists, '1; mode=block' is risky. Use a Content-Security-Policy instead.",
    recommended: "0",
    values: [
      { value: "0", meaning: "Turns the filter off. The safe value if you send the header at all." },
      { value: "1; mode=block", meaning: "Outdated. Don't use it." },
    ],
    pitfalls: ["Some old scanners still ask for 1; mode=block. Current guidance (OWASP, MDN) is 0 or no header."],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-XSS-Protection",
  },
  {
    slug: "server",
    name: "Server and X-Powered-By",
    short: "Server",
    group: "remove",
    checkId: "disclosure",
    summary: "These headers announce your software and its version, which tells attackers which known vulnerabilities to try.",
    what: "Web servers and frameworks add them by default: Server: nginx/1.18.0, X-Powered-By: Express or PHP/8.1.2, X-AspNet-Version and others.",
    why: "They don't help your visitors. A precise version makes it trivial to match your site against public vulnerability lists.",
    values: [
      { value: "server_tokens off;", meaning: "Nginx: keeps 'nginx' but hides the version." },
      { value: "poweredByHeader: false", meaning: "Next.js: removes X-Powered-By." },
      { value: 'app.disable("x-powered-by")', meaning: "Express: removes X-Powered-By." },
      { value: "expose_php = Off", meaning: "PHP (php.ini): removes X-Powered-By: PHP/…" },
    ],
    pitfalls: ["Hiding versions isn't a substitute for patching. Do both."],
    mdn: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Server",
  },
];

export const HEADER_BY_SLUG = new Map(HEADERS.map((h) => [h.slug, h]));

/** The headers shown as chips at the top of a report, in order. */
export const CHIP_HEADERS = HEADERS.filter((h) => h.group === "essential" || h.group === "recommended" || h.slug === "cross-origin-opener-policy");

/** Response headers worth calling out in the raw header table, by lowercase name. */
export const KNOWN_HEADERS: Record<string, { kind: "security" | "leak" | "deprecated"; slug?: string; note: string }> = {
  "strict-transport-security": { kind: "security", slug: "strict-transport-security", note: "HTTPS only" },
  "content-security-policy": { kind: "security", slug: "content-security-policy", note: "Script and content sources" },
  "content-security-policy-report-only": { kind: "security", slug: "content-security-policy", note: "CSP in report-only mode: reports, doesn't block" },
  "x-frame-options": { kind: "security", slug: "x-frame-options", note: "Framing / clickjacking" },
  "x-content-type-options": { kind: "security", slug: "x-content-type-options", note: "No MIME sniffing" },
  "referrer-policy": { kind: "security", slug: "referrer-policy", note: "Referrer privacy" },
  "permissions-policy": { kind: "security", slug: "permissions-policy", note: "Browser features" },
  "cross-origin-opener-policy": { kind: "security", slug: "cross-origin-opener-policy", note: "Window isolation" },
  "cross-origin-embedder-policy": { kind: "security", slug: "cross-origin-embedder-policy", note: "Embedding rules" },
  "cross-origin-resource-policy": { kind: "security", slug: "cross-origin-resource-policy", note: "Who may load this" },
  "access-control-allow-origin": { kind: "security", slug: "access-control-allow-origin", note: "CORS" },
  "access-control-allow-credentials": { kind: "security", slug: "access-control-allow-origin", note: "CORS with cookies" },
  server: { kind: "leak", slug: "server", note: "Names your server software" },
  "x-powered-by": { kind: "leak", slug: "server", note: "Names your framework" },
  "x-aspnet-version": { kind: "leak", slug: "server", note: "Exact ASP.NET version" },
  "x-aspnetmvc-version": { kind: "leak", slug: "server", note: "Exact ASP.NET MVC version" },
  "x-generator": { kind: "leak", slug: "server", note: "Names your CMS" },
  "x-xss-protection": { kind: "deprecated", slug: "x-xss-protection", note: "Obsolete: send 0 or remove" },
  "expect-ct": { kind: "deprecated", note: "Obsolete since Certificate Transparency became mandatory" },
  "public-key-pins": { kind: "deprecated", note: "Removed from browsers" },
  "feature-policy": { kind: "deprecated", slug: "permissions-policy", note: "Replaced by Permissions-Policy" },
  p3p: { kind: "deprecated", note: "Ignored by every modern browser" },
};

const CANONICAL: Record<string, string> = {
  "x-xss-protection": "X-XSS-Protection",
  "x-aspnet-version": "X-AspNet-Version",
  "x-aspnetmvc-version": "X-AspNetMvc-Version",
  p3p: "P3P",
  etag: "ETag",
  "www-authenticate": "WWW-Authenticate",
  "x-ua-compatible": "X-UA-Compatible",
  "x-dns-prefetch-control": "X-DNS-Prefetch-Control",
  "nel": "NEL",
};

/** "content-security-policy" → "Content-Security-Policy". */
export function displayName(lower: string): string {
  return CANONICAL[lower] ?? lower.replace(/(^|-)([a-z])/g, (_, d: string, l: string) => d + l.toUpperCase());
}
