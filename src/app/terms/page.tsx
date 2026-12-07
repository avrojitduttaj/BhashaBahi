import React from "react";
import { PublicLayout } from "@/components/ui/PublicLayout";
import { TRIAL_DAYS } from "@/lib/billing/plans";

export default function TermsPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
          <p className="text-xs text-[var(--text-secondary)]">Last updated: December 2026</p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[var(--foreground)]">
          <section className="space-y-2">
            <h2 className="text-base font-bold">1. Service Scope</h2>
            <p className="text-[var(--text-secondary)]">
              BhashaBahi provides digital bookkeeping, customer credit (udhaar) tracking, and
              inventory management tools for retail shops. BhashaBahi is not a bank, payment
              aggregator, chartered accountant, or GST filing portal. You remain responsible for
              verifying your shop&apos;s financial entries and statutory compliance.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold">2. Accounts &amp; Shop Ownership</h2>
            <p className="text-[var(--text-secondary)]">
              You are responsible for safeguarding your login credentials and restricting staff
              access appropriately. Each shop&apos;s operational data is isolated in a dedicated
              database.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold">3. Free Trial &amp; Subscriptions</h2>
            <p className="text-[var(--text-secondary)]">
              New shops receive a {TRIAL_DAYS}-day free trial without upfront payment details.
              Paid subscriptions (Starter at ₹99/month or Plus at ₹199/month) begin only when
              you explicitly complete checkout.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold">4. Data Access &amp; Export</h2>
            <p className="text-[var(--text-secondary)]">
              You retain ownership of your shop&apos;s financial records. If your trial expires or
              you cancel a subscription, you retain read and export access to your existing records.
            </p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
