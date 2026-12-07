import React from "react";
import Link from "next/link";
import { PublicLayout } from "@/components/ui/PublicLayout";
import { TRIAL_DAYS } from "@/lib/billing/plans";

const FAQS = [
  {
    q: "What is BhashaBahi?",
    a: "BhashaBahi is a digital bookkeeping and customer udhaar (khata) web application built for Indian kirana and independent retail shops. It helps you record daily sales, cash and credit splits, customer repayments, and stock levels.",
  },
  {
    q: "Do I need a microphone or voice input to use it?",
    a: "No. Typing works everywhere, and you can edit any transcript before creating a bill. Voice input is an optional helper that uses your browser's speech recognition or OS dictation (or the Wispr Flow server proxy when configured).",
  },
  {
    q: "Can a voice misrecognition create a wrong entry in my khata?",
    a: "No. BhashaBahi never writes to your database directly from raw speech. It parses your editable transcript into a deterministic bill preview and asks you to clarify any ambiguity before you click Confirm Sale.",
  },
  {
    q: "How is my shop's data kept separate from other shops?",
    a: "BhashaBahi uses a database-per-shop architecture. Every shop has its own isolated PostgreSQL database and dedicated credentials, and every API request verifies your signed session and active shop membership on the server.",
  },
  {
    q: "How does the 30-day free trial work?",
    a: `When you sign up and create your shop, you get ${TRIAL_DAYS} days of free access without entering card or UPI details. You will never be charged automatically when the trial ends.`,
  },
  {
    q: "What happens if I cancel or my trial expires?",
    a: "You keep read and export access to your existing sales, customer balances, and stock history. We never lock you out of your own financial records.",
  },
  {
    q: "Does BhashaBahi support GST e-invoicing or barcode scanning?",
    a: "No. BhashaBahi is intentionally focused on fast daily counter sales, udhaar tracking, repayments, and stock management without barcode hardware or GST filing complexity.",
  },
] as const;

export default function FaqPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-10">
        <div className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="text-base text-[var(--text-secondary)]">
            Clear, honest answers about how BhashaBahi works, pricing, trial policy, and data
            safety.
          </p>
        </div>

        <div className="space-y-4">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2 shadow-[var(--shadow-card)]"
            >
              <h2 className="text-base font-bold text-[var(--foreground)]">{item.q}</h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.a}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold">Still have a question?</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Send us a note and our team will get back to you.
            </p>
          </div>
          <Link
            href="/contact"
            className="rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-5 py-2.5 text-sm font-semibold min-h-[44px] inline-flex items-center justify-center"
          >
            Contact support
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
