"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, ShieldCheck, Store } from "lucide-react";
import { PublicLayout } from "@/components/ui/PublicLayout";
import { PLAN_LIST, TRIAL_DAYS, formatPlanPrice, type PlanKey } from "@/lib/billing/plans";

function SignupForm() {
  const searchParams = useSearchParams();
  const initialPlan = searchParams.get("plan") === "plus" ? "plus" : "starter";

  const [ownerName, setOwnerName] = useState("");
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [planKey, setPlanKey] = useState<PlanKey>(initialPlan);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<{
    shopId: string;
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerName, shopName, email, password, planKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create shop account.");
        return;
      }
      setCreatedInfo({ shopId: data.shopId as string, message: data.message as string });
    } catch {
      setError("Network error while creating your account.");
    } finally {
      setSubmitting(false);
    }
  };

  if (createdInfo) {
    return (
      <div className="rounded-2xl border border-[var(--success)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-[var(--success)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h1 className="text-xl font-bold">30-Day Free Trial Activated</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Shop ID: <span className="font-mono font-semibold">{createdInfo.shopId}</span>
            </p>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-[var(--foreground)]">{createdInfo.message}</p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/demo"
            className="rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-5 py-2.5 text-sm font-semibold min-h-[44px] inline-flex items-center"
          >
            Explore Interactive Demo
          </Link>
          <Link
            href="/contact"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-semibold min-h-[44px] inline-flex items-center"
          >
            Contact Onboarding Support
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)]">
          <Store className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-xl font-bold">Start your {TRIAL_DAYS}-day free trial</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            No card or UPI mandate required today.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--bg)] p-3.5 text-sm text-[var(--danger)] flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <span className="block text-xs font-semibold mb-2">Choose Trial Plan</span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {PLAN_LIST.map((plan) => (
              <button
                key={plan.key}
                type="button"
                onClick={() => setPlanKey(plan.key)}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  planKey === plan.key
                    ? "border-[var(--primary)] bg-[var(--surface-muted)]"
                    : "border-[var(--border)] bg-[var(--bg)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{plan.name}</span>
                  <span className="text-xs font-bold tabular-nums">{formatPlanPrice(plan)}</span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{plan.tagline}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-owner" className="block text-xs font-semibold mb-1.5">
              Your Name *
            </label>
            <input
              id="signup-owner"
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Suresh Verma"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>
          <div>
            <label htmlFor="signup-shop" className="block text-xs font-semibold mb-1.5">
              Shop Name *
            </label>
            <input
              id="signup-shop"
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Verma Kirana Store"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-xs font-semibold mb-1.5">
            Email Address *
          </label>
          <input
            id="signup-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@yourshop.in"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm min-h-[44px]"
          />
        </div>

        <div>
          <label htmlFor="signup-password" className="block text-xs font-semibold mb-1.5">
            Password (minimum 8 characters) *
          </label>
          <input
            id="signup-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Choose a strong password"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm min-h-[44px]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] py-3 text-sm font-semibold min-h-[48px] disabled:opacity-60"
        >
          {submitting ? "Creating shop & trial..." : `Start ${TRIAL_DAYS}-day free trial`}
        </button>
      </form>

      <div className="flex items-center gap-2 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-secondary)]">
        <ShieldCheck className="h-4 w-4 text-[var(--success)] shrink-0" aria-hidden="true" />
        <span>
          Already have a shop?{" "}
          <Link href="/login" className="font-semibold text-[var(--primary)] hover:underline">
            Sign in here
          </Link>
        </span>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <Suspense
          fallback={
            <div className="py-16 text-center text-sm text-[var(--text-secondary)]">
              Loading signup...
            </div>
          }
        >
          <SignupForm />
        </Suspense>
      </div>
    </PublicLayout>
  );
}
