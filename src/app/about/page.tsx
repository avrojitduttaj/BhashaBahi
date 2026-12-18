import React from "react";
import Link from "next/link";
import { PublicLayout } from "@/components/ui/PublicLayout";

export default function AboutPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
        <div className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">About BhashaBahi</h1>
          <p className="text-base text-[var(--text-secondary)]">
            Built to give independent Indian shopkeepers a calm, trustworthy digital register.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[var(--foreground)] shadow-[var(--shadow-card)]">
          <p>
            Most kirana and neighbourhood retail shops run on a mix of paper bahis, mental math,
            and long evenings reconciling cash against customer udhaar. Generic accounting tools
            are often built for accountants, not for someone serving three customers at a busy
            counter.
          </p>
          <p>
            BhashaBahi focuses on the essentials: recording sales (cash, udhaar, or split),
            keeping customer khata balances exact to the paisa, tracking stock movements, and
            letting you speak or type naturally in Hindi, Hinglish, or English—while always showing
            an explicit confirmation before any rupee is recorded.
          </p>
          <p>
            Under the hood, BhashaBahi uses integer-paise arithmetic, atomic PostgreSQL
            transactions, and strict database-per-shop isolation so your shop&apos;s financial
            records remain accurate and private.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/demo"
            className="rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-5 py-3 text-sm font-semibold min-h-[44px] inline-flex items-center"
          >
            Explore the demo
          </Link>
          <Link
            href="/contact"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-5 py-3 text-sm font-semibold min-h-[44px] inline-flex items-center"
          >
            Get in touch
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
