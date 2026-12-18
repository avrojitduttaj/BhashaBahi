import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Mic, PenLine, Store } from "lucide-react";
import { PublicLayout } from "@/components/ui/PublicLayout";

const STEPS = [
  {
    number: "Step 1",
    icon: Store,
    title: "Create your shop & activate your counter",
    description:
      "Sign up in under a minute to start your 30-day free trial. Because each shop runs on an isolated database, new shops wait for operator activation before adding products—reach out via Contact if you need immediate activation help.",
  },
  {
    number: "Step 2",
    icon: Mic,
    title: "Speak or type a sale at the counter",
    description:
      "Use the Voice Counter mic or type directly in Hindi, Hinglish, or English (for example: 'Ravi ko 2 atta packet diye, 100 cash, baaki udhaar'). You can edit the transcript before interpreting.",
  },
  {
    number: "Step 3",
    icon: PenLine,
    title: "Review the bill preview & clarify if needed",
    description:
      "BhashaBahi shows exact line items, total bill, cash received, and credit created. If anything is ambiguous, it asks a focused question instead of guessing.",
  },
  {
    number: "Step 4",
    icon: CheckCircle2,
    title: "Confirm once to update cash, udhaar, and stock",
    description:
      "Clicking Confirm Sale records the bill, updates the customer's khata balance, and deducts stock together—so your numbers always stay in sync.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-10">
        <div className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            How BhashaBahi works at your shop
          </h1>
          <p className="text-base text-[var(--text-secondary)]">
            A calm, predictable four-step workflow designed for busy kirana counters.
          </p>
        </div>

        <div className="space-y-5">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.number}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 flex flex-col sm:flex-row gap-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--primary)]">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                    {s.number}
                  </div>
                  <h2 className="text-lg font-bold">{s.title}</h2>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {s.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/demo"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-6 py-3 text-sm font-semibold min-h-[44px]"
          >
            <span>Try it in the interactive demo</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-6 py-3 text-sm font-semibold min-h-[44px]"
          >
            Start 30-day free trial
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
