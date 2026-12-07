import React from "react";
import Link from "next/link";
import { PublicLayout } from "@/components/ui/PublicLayout";
import { TRIAL_DAYS } from "@/lib/billing/plans";

export default function RefundPolicyPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Cancellation &amp; Refund Policy</h1>
          <p className="text-xs text-[var(--text-secondary)]">Last updated: December 2026</p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[var(--foreground)]">
          <section className="space-y-2">
            <h2 className="text-base font-bold">1. {TRIAL_DAYS}-Day Free Trial</h2>
            <p className="text-[var(--text-secondary)]">
              All new shops start on a {TRIAL_DAYS}-day free trial with no upfront payment method
              required. You are never billed automatically when the trial ends.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold">2. Cancelling a Subscription</h2>
            <p className="text-[var(--text-secondary)]">
              You can cancel your monthly subscription anytime from Settings &rarr; Billing. When
              you cancel, no future renewal charges will occur, and your paid features remain active
              until the end of your current billing period.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold">3. Refunds</h2>
            <p className="text-[var(--text-secondary)]">
              If you were charged in error, experienced a duplicate charge, or request a refund
              within 7 days of a monthly renewal without substantial usage, contact us via{" "}
              <Link href="/contact" className="text-[var(--primary)] font-semibold hover:underline">
                Support
              </Link>{" "}
              with your invoice reference ID. Approved refunds are processed back to the original
              payment method via Razorpay within 5–7 business days.
            </p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
