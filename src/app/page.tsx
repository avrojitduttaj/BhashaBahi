import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Database,
  Mic,
  Package,
  Receipt,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PublicLayout } from "@/components/ui/PublicLayout";
import { ProductPreview } from "@/components/ui/ProductPreview";
import { PLAN_LIST, TRIAL_DAYS, formatPlanPrice } from "@/lib/billing/plans";

const CORE_PILLARS = [
  {
    icon: Receipt,
    title: "Daily sales & split payments",
    description:
      "Record cash sales, full udhaar, or split payments (part cash, part credit) in seconds with server-verified integer-paise totals.",
  },
  {
    icon: Users,
    title: "Customer khata & repayments",
    description:
      "Track every customer's running udhaar balance, view itemised history, and record repayments separately from daily sales.",
  },
  {
    icon: Package,
    title: "Stock & low-stock alerts",
    description:
      "Every confirmed sale deducts stock automatically. Add stock-in batches and spot items running low before they run out.",
  },
  {
    icon: Database,
    title: "Isolated per-shop ledger",
    description:
      "Each shop's records live in its own isolated PostgreSQL database with atomic transactions and idempotent write protection.",
  },
] as const;

const HOME_FAQS = [
  {
    q: "Do I have to use voice input to use BhashaBahi?",
    a: "No. Voice is completely optional. You can always type or edit every entry manually. When you use voice, you see an editable transcript and a bill preview before anything is saved.",
  },
  {
    q: "Will a voice mistake save the wrong amount?",
    a: "Never silently. BhashaBahi parses your command into a deterministic bill preview and asks you to resolve any unclear item, quantity, or customer before you click Confirm.",
  },
  {
    q: "What happens when the 30-day free trial ends?",
    a: "You are never charged automatically without confirming a subscription. If you choose not to subscribe, you can still view and export your existing shop records.",
  },
] as const;

export default function MarketingHomePage() {
  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--primary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
              <span>Built for Indian kirana &amp; retail counters</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl lg:text-5xl">
              Your shop&apos;s hisaab, without the headache.
            </h1>

            <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Keep track of daily sales, customer udhaar, cash and credit payments, and shop
              inventory in one calm, reliable register. Speak in Hindi, Hinglish, or English—or type
              it in—and confirm every bill before it hits your ledger.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-6 py-3.5 text-sm font-semibold min-h-[48px] transition-colors"
              >
                <span>Start free trial</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--foreground)] px-6 py-3.5 text-sm font-semibold min-h-[48px] transition-colors"
              >
                <span>Explore the demo</span>
              </Link>
            </div>

            <p className="text-xs text-[var(--text-secondary)]">
              {TRIAL_DAYS}-day free trial &middot; No card required to start &middot; Cancel anytime
            </p>
          </div>

          <div className="lg:col-span-6">
            <ProductPreview />
          </div>
        </div>
      </section>

      {/* Core Benefits */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Everything your daily counter actually needs
          </h2>
          <p className="text-sm text-[var(--text-secondary)] sm:text-base">
            No bloated accounting jargon. Just the four numbers and workflows every shopkeeper checks
            at the end of the day.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] space-y-3"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-[var(--primary)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Simple 3-Step Explanation */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              How a sale is recorded in 3 steps
            </h2>
            <p className="text-sm text-[var(--text-secondary)] sm:text-base">
              Designed so busy counters stay fast without sacrificing accuracy.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: "1",
                title: "Speak or type the sale",
                body: "Dictate naturally in Hindi, Hinglish, or English, or type directly into the counter box. Edit the transcript anytime.",
              },
              {
                step: "2",
                title: "Check the bill preview",
                body: "BhashaBahi matches your shop's products and customers, calculates exact totals in paise, and highlights any ambiguity.",
              },
              {
                step: "3",
                title: "Confirm to update everything",
                body: "One click commits the sale, cash received, customer udhaar balance, and stock deduction together in a single transaction.",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-6 space-y-3"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-[var(--primary-foreground)]">
                  {s.step}
                </span>
                <h3 className="text-lg font-bold">{s.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Honest Voice Explanation */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-6 sm:p-10 grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--primary)] border border-[var(--border)]">
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Honest voice-assisted workflow</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Voice is a helper, not a black box.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Shop counters are noisy, and speech recognition is never 100% perfect. That is why
              BhashaBahi never writes to your khata directly from raw audio. Every spoken command
              becomes an editable transcript first, followed by a clear bill preview you must
              explicitly confirm.
            </p>
            <ul className="space-y-2 text-sm text-[var(--foreground)]">
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 mt-0.5 text-[var(--success)] shrink-0" aria-hidden="true" />
                <span>Works with browser speech recognition, OS dictation, or manual typing.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 mt-0.5 text-[var(--success)] shrink-0" aria-hidden="true" />
                <span>Asks for clarification if a product name, quantity, or customer is unclear.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 mt-0.5 text-[var(--success)] shrink-0" aria-hidden="true" />
                <span>Every confirmed transaction gets a unique reference ID and audit log.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--primary)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span>What we guarantee</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Reliable bookkeeping is the core product. Whether you speak in Hinglish or type with
              two thumbs on a busy evening, your numbers reconcile to the exact paisa.
            </p>
            <div className="pt-2">
              <Link
                href="/demo"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:underline"
              >
                <span>Try the interactive demo</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Simple, transparent pricing
              </h2>
              <p className="text-sm text-[var(--text-secondary)] sm:text-base">
                Start with a {TRIAL_DAYS}-day free trial. Pick a plan only when you are ready.
              </p>
            </div>
            <Link
              href="/pricing"
              className="text-sm font-semibold text-[var(--primary)] hover:underline"
            >
              Compare full plans →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {PLAN_LIST.map((plan) => (
              <div
                key={plan.key}
                className={`rounded-2xl border p-6 space-y-5 ${
                  plan.highlighted
                    ? "border-[var(--primary)] bg-[var(--bg)] shadow-[var(--shadow-elevated)]"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">{plan.tagline}</p>
                  </div>
                  {plan.highlighted && (
                    <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-foreground)]">
                      Most Flexible
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold tabular-nums">{formatPlanPrice(plan)}</span>
                </div>

                <ul className="space-y-2 text-sm">
                  {plan.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="h-4 w-4 mt-0.5 text-[var(--success)] shrink-0" aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={`/signup?plan=${plan.key}`}
                  className={`block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold min-h-[44px] transition-colors ${
                    plan.highlighted
                      ? "bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)]"
                      : "border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--foreground)]"
                  }`}
                >
                  Start {TRIAL_DAYS}-day free trial
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Common questions</h2>
          <Link href="/faq" className="text-sm font-semibold text-[var(--primary)] hover:underline">
            All FAQs →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {HOME_FAQS.map((faq) => (
            <div
              key={faq.q}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2"
            >
              <h3 className="text-sm font-bold">{faq.q}</h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
