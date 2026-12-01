import { HeaderGenerator } from "@/components/HeaderGenerator";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security headers generator for Nginx, Apache, Next.js and more",
  description:
    "Choose your security headers and get config to paste for Nginx, Apache, Next.js, Vercel, Netlify, Cloudflare Pages, Caddy, IIS, Express or Laravel.",
  alternates: { canonical: "/generator" },
};

export default function GeneratorPage() {
  return (
    <>
      <section className="page-head">
        <p className="eyebrow">Tool</p>
        <h1>Security headers generator</h1>
        <p className="lead">Choose your headers, pick your platform, copy the config. The defaults are a safe starting point for most sites.</p>
      </section>
      <HeaderGenerator />
    </>
  );
}
