import { ScanForm } from "@/components/ScanForm";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap">
      <section className="result-empty">
        <p className="eyebrow">
          <Link href="/">Headers Checker</Link>
        </p>
        <h1>That page or domain isn&apos;t one we can check</h1>
        <p>Enter a public domain name like example.com. IP addresses, ports and internal names aren&apos;t supported.</p>
        <ScanForm />
      </section>
    </main>
  );
}
