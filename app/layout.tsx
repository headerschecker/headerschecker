import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://headerschecker.com"),
  title: { default: "Headers Checker: test your website's security headers", template: "%s · Headers Checker" },
  description:
    "Free security headers check for any website. CSP, HSTS, X-Frame-Options, cookies and CORS graded A+ to F, explained in plain English, with config to paste for Nginx, Apache, Next.js, Vercel, Cloudflare and more.",
  openGraph: { siteName: "Headers Checker", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d17" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Every page is rendered per request so it can carry the CSP nonce from proxy.ts.
  await connection();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
