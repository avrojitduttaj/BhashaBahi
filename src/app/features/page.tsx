import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  History,
  Mic,
  Package,
  Receipt,
  Users,
} from "lucide-react";
import { PublicLayout } from "@/components/ui/PublicLayout";

const FEATURE_SECTIONS = [
  {
    icon: Receipt,
    title: "Sales & Split Payments",
    summary: "Handle cash, full udhaar, or partial payments in one bill.",
    points: [
      "Server-calculated totals in integer paise (no floating-point rounding bugs).",
      "Automatic reference code and idempotent retry protection.",
      "Explicit customer selection whenever credit is created.",
    ],
  },
  {
    icon: Users,
    title: "Customer Khata & Repayments",
    summary: "Clear running balances for every regular customer.",
    points: [
      "Record repayments separately from daily sales so revenue never mixes with collections.",
      "Full chronological ledger per customer with notes and timestamps.",
      "Prevents invalid or duplicate repayments.",
    ],
  },
  {
    icon: Package,
    title: "Inventory & Low-Stock Warnings",
    summary: "Know what is on your shelf without manual counting every night.",
    points: [
      "Automatic stock deduction on every confirmed sale.",
      "Stock-in and adjustment tracking with movement history.",
      "Configurable low-stock thresholds surfaced on Today's Hisaab.",
    ],
  },
  {
    icon: Mic,
    title: "Voice Counter & Universal Assistant",
    summary: "Optional speech input with mandatory review before saving.",
    points: [
      "Supports Hindi, Hinglish, and English commands.",
      "Editable transcript box works with browser speech, desktop dictation, or typing.",
      "Read-only queries for daily hisaab, customer balances, and stock status.",
    ],
  },
  {
    icon: History,
    title: "Transaction History & Audit Trail",
    summary: "Every bill, payment, and stock change is traceable.",
    points: [
      "Filterable transaction history with itemised breakdowns.",
      "Shop-level audit logs recording actor, action, and outcome.",
    ],
  },
  {
    icon: Database,
    title: "Database-per-Shop Isolation",
    summary: "Your shop's ledger is never mixed with another shop's tables.",
    points: [
      "Each shop connects only to its own isolated PostgreSQL database.",
      "Fail-closed session and membership checks on every API call.",
    ],
  },
] as const;

export default function FeaturesPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-12">
        <div className="max-w-3xl space-y-4">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Practical features built for daily shopkeeping
          </h1>
          <p className="text-base text-[var(--text-secondary)]">
            Every feature listed here is implemented in BhashaBahi today—focused on accurate
            records, fast billing, and clear customer balances.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/demo"
              className="rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-5 py-3 text-sm font-semibold min-h-[44px] inline-flex items-center"
            >
              Try interactive demo
            </Link>
            <Link
              href="/signup"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-5 py-3 text-sm font-semibold min-h-[44px] inline-flex items-center"
            >
              Start 30-day free trial
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {FEATURE_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <section
                key={sec.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-[var(--primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">{sec.title}</h2>
                    <p className="text-xs text-[var(--text-secondary)]">{sec.summary}</p>
                  </div>
                </div>
                <ul className="space-y-2 text-sm text-[var(--foreground)]">
                  {sec.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2
                        className="h-4 w-4 mt-0.5 text-[var(--success)] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[var(--warning)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold">What BhashaBahi intentionally does not claim</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                BhashaBahi is a daily bookkeeping and udhaar ledger—not a GST e-invoicing portal or
                barcode POS. We focus on doing daily hisaab reliably first.
              </p>
            </div>
          </div>
          <Link
            href="/pricing"
            className="shrink-0 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px] inline-flex items-center"
          >
            View pricing
          </Link>
        </section>
      </div>
    </PublicLayout>
  );
}
