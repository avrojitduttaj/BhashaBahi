import React from "react";
import Link from "next/link";
import { Check, Info, ShieldCheck } from "lucide-react";
import { PublicLayout } from "@/components/ui/PublicLayout";
import { PLAN_LIST, TRIAL_DAYS, formatPlanPrice } from "@/lib/billing/plans";

const COMPARISON_ROWS = [
  { feature: "Free trial duration", starter: `${TRIAL_DAYS} days`, plus: `${TRIAL_DAYS} days` },
  { feature: "Shop team members", starter: "1 owner", plus: "Up to 3 (owner + staff)" },
  { feature: "Active products in stock", starter: "Up to 250", plus: "Unlimited" },
  { feature: "Daily sales & udhaar ledger", starter: "Unlimited", plus: "Unlimited" },
  { feature: "Editable transcript & browser voice", starter: "Included", plus: "Included" },
  { feature: "Universal Voice Assistant", starter: "—", plus: "Included" },
  { feature: "Isolated PostgreSQL shop database", starter: "Included", plus: "Included" },
  { feature: "Data export on cancellation/expiry", starter: "Always available", plus: "Always available" },
] as const;

export default function PricingPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-12">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--primary)]">
            <span>{TRIAL_DAYS}-day free trial &middot; No surprise charges</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Straightforward monthly plans for Indian shops
          </h1>
          <p className="text-base text-[var(--text-secondary)]">
            Try BhashaBahi free for {TRIAL_DAYS} days. Choose a plan only when you decide it fits
            your counter. Prices below are initial commercial plan hypotheses and are enforced
            server-side.
          </p>
        </div>

        {/* Plan Cards */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {PLAN_LIST.map((plan) => (
            <div
              key={plan.key}
              className={`rounded-2xl border p-7 space-y-6 ${
                plan.highlighted
                  ? "border-[var(--primary)] bg-[var(--surface)] shadow-[var(--shadow-elevated)]"
                  : "border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)]"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold">{plan.name}</h2>
                  <p className="text-sm text-[var(--text-secondary)]">{plan.tagline}</p>
                </div>
                {plan.highlighted && (
                  <span className="rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--accent-foreground)]">
                    Recommended for teams
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold tabular-nums">{formatPlanPrice(plan)}</span>
              </div>

              <ul className="space-y-2.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 mt-0.5 text-[var(--success)] shrink-0" aria-hidden="true" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={`/signup?plan=${plan.key}`}
                className={`block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold min-h-[48px] transition-colors ${
                  plan.highlighted
                    ? "bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)]"
                    : "border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-muted)] text-[var(--foreground)]"
                }`}
              >
                Start {TRIAL_DAYS}-day free trial ({plan.name})
              </Link>
            </div>
          ))}
        </div>

        {/* Comparison Table */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="border-b border-[var(--border)] px-6 py-4">
            <h2 className="text-lg font-bold">Plan comparison</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--surface-muted)]/60 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">Capability</th>
                  <th className="px-6 py-3.5 font-semibold">Starter (₹99/mo)</th>
                  <th className="px-6 py-3.5 font-semibold">Plus (₹199/mo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-6 py-3.5 font-medium">{row.feature}</td>
                    <td className="px-6 py-3.5 text-[var(--text-secondary)]">{row.starter}</td>
                    <td className="px-6 py-3.5 font-medium text-[var(--foreground)]">{row.plus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Explicit Trial & Data Policy */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 flex items-start gap-3">
            <Info className="h-5 w-5 text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <h3 className="font-bold">Clear trial policy</h3>
              <p className="text-[var(--text-secondary)]">
                Your {TRIAL_DAYS}-day trial starts when you create your shop. We do not collect
                card or UPI mandate details upfront, and you will never be charged automatically
                when the trial ends.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-[var(--success)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <h3 className="font-bold">Your khata is never held hostage</h3>
              <p className="text-[var(--text-secondary)]">
                Even if a trial expires or a subscription is cancelled, you retain read and export
                access to your existing sales, customer balances, and stock records.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
