import React from "react";
import { PublicLayout } from "@/components/ui/PublicLayout";

export default function PrivacyPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="text-xs text-[var(--text-secondary)]">Last updated: December 2026</p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[var(--foreground)]">
          <section className="space-y-2">
            <h2 className="text-base font-bold">1. Data We Collect</h2>
            <p className="text-[var(--text-secondary)]">
              We collect your account details (name, email, hashed password), shop name, and the
              bookkeeping records you choose to enter (products, sales, customer names, phone
              numbers if added, and credit ledger entries).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold">2. Payment Information</h2>
            <p className="text-[var(--text-secondary)]">
              Subscription payments are processed via Razorpay. BhashaBahi never collects or stores
              raw card numbers, CVVs, UPI PINs, or netbanking passwords.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold">3. Voice Input Handling</h2>
            <p className="text-[var(--text-secondary)]">
              When using browser speech recognition, audio is handled by your browser. When the
              optional Wispr Flow server proxy is enabled, audio is forwarded solely for
              transcription and is not sold or used for advertising.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold">4. Data Isolation, Export &amp; Deletion</h2>
            <p className="text-[var(--text-secondary)]">
              Each shop&apos;s operational ledger is stored in an isolated PostgreSQL database. You
              may request a full export or deletion of your shop data via the Contact page or your
              shop settings.
            </p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
