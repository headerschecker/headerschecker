/**
 * Paste-ready config that sets headers on each common server or platform.
 * Browser-safe (the header generator runs it on the client).
 */

export interface HeaderPair {
  name: string;
  value: string;
}

export const STACKS = ["nginx", "apache", "nextjs", "vercel", "netlify", "cloudflare", "caddy", "iis", "express", "laravel"] as const;
export type Stack = (typeof STACKS)[number];

export const STACK_INFO: Record<Stack, { label: string; file: string }> = {
  nginx: { label: "Nginx", file: "server { … } block" },
  apache: { label: "Apache", file: ".htaccess or <VirtualHost>" },
  nextjs: { label: "Next.js", file: "next.config.js" },
  vercel: { label: "Vercel", file: "vercel.json" },
  netlify: { label: "Netlify", file: "public/_headers" },
  cloudflare: { label: "Cloudflare Pages", file: "public/_headers" },
  caddy: { label: "Caddy", file: "Caddyfile site block" },
  iis: { label: "IIS / ASP.NET", file: "web.config" },
  express: { label: "Express", file: "app.js / server.js" },
  laravel: { label: "Laravel", file: "app/Http/Middleware/SecurityHeaders.php" },
};

const js = (s: string) => JSON.stringify(s);
const dq = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
const xml = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);
const php = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

export interface FixOptions {
  /** Also remove headers that reveal software versions (Server, X-Powered-By). Default true. */
  hideVersions?: boolean;
}

/** Config for one stack. Empty when there's nothing to set or remove. */
export function renderFix(stack: Stack, headers: HeaderPair[], options: FixOptions = {}): string {
  const hide = options.hideVersions ?? true;
  if (!headers.length && !hide) return "";
  switch (stack) {
    case "nginx":
      return [
        ...(hide ? ["server_tokens off;"] : []),
        ...headers.map((h) => `add_header ${h.name} ${dq(h.value)} always;`),
        ...(headers.length ? ["", "# add_header in a location block replaces these: repeat them there if you use any."] : []),
      ].join("\n");
    case "apache":
      return [
        "<IfModule mod_headers.c>",
        ...headers.map((h) => `  Header always set ${h.name} ${dq(h.value)}`),
        ...(hide ? ["  Header always unset X-Powered-By", "  Header unset X-Powered-By"] : []),
        "</IfModule>",
        ...(hide ? ["", "# In the main server config (not .htaccess):", "# ServerTokens Prod", "# ServerSignature Off"] : []),
      ].join("\n");
    case "nextjs":
      return [
        "const securityHeaders = [",
        ...headers.map((h) => `  { key: ${js(h.name)}, value: ${js(h.value)} },`),
        "];",
        "",
        "module.exports = {",
        ...(hide ? ["  poweredByHeader: false,"] : []),
        "  async headers() {",
        '    return [{ source: "/(.*)", headers: securityHeaders }];',
        "  },",
        "};",
      ].join("\n");
    case "vercel":
      return JSON.stringify({ headers: [{ source: "/(.*)", headers: headers.map((h) => ({ key: h.name, value: h.value })) }] }, null, 2);
    case "netlify":
    case "cloudflare":
      return ["/*", ...headers.map((h) => `  ${h.name}: ${h.value}`)].join("\n");
    case "caddy":
      return ["header {", ...headers.map((h) => `\t${h.name} ${dq(h.value)}`), ...(hide ? ["\t-Server", "\t-X-Powered-By"] : []), "}"].join("\n");
    case "iis":
      return [
        "<configuration>",
        "  <system.webServer>",
        "    <httpProtocol>",
        "      <customHeaders>",
        ...(hide ? ['        <remove name="X-Powered-By" />'] : []),
        ...headers.map((h) => `        <add name="${xml(h.name)}" value="${xml(h.value)}" />`),
        "      </customHeaders>",
        "    </httpProtocol>",
        ...(hide ? ['    <security>', '      <requestFiltering removeServerHeader="true" />', "    </security>"] : []),
        "  </system.webServer>",
        "</configuration>",
      ].join("\n");
    case "express":
      return [
        ...(hide ? ['app.disable("x-powered-by");', ""] : []),
        "app.use((req, res, next) => {",
        ...headers.map((h) => `  res.setHeader(${js(h.name)}, ${js(h.value)});`),
        "  next();",
        "});",
      ].join("\n");
    case "laravel":
      return [
        "<?php",
        "",
        "namespace App\\Http\\Middleware;",
        "",
        "use Closure;",
        "use Illuminate\\Http\\Request;",
        "",
        "class SecurityHeaders",
        "{",
        "    public function handle(Request $request, Closure $next)",
        "    {",
        "        $response = $next($request);",
        ...headers.map((h) => `        $response->headers->set(${php(h.name)}, ${php(h.value)});`),
        ...(hide ? ["        $response->headers->remove('X-Powered-By');"] : []),
        "        return $response;",
        "    }",
        "}",
        "",
        "// Register it in bootstrap/app.php: ->withMiddleware(fn ($m) => $m->append(SecurityHeaders::class))",
      ].join("\n");
  }
}
