"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, CreditCard, ExternalLink, Receipt } from "lucide-react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import { PLAN_LIST, formatPlanPrice, type PlanKey } from "@/lib/billing/plans";
import type {
  BillingInvoiceRecord,
  SubscriptionEntitlements,
  SubscriptionRecord,
} from "@/lib/billing/subscriptions";
import { formatINR } from "@/lib/money/paise";

interface BillingApiResponse {
  shopId: string;
  shopName: string;
  role: string;
  subscription: SubscriptionRecord | null;
  entitlements: SubscriptionEntitlements | null;
  invoices: BillingInvoiceRecord[];
  providerConfigured: boolean;
}

function BillingContent() {
  const [data, setData] = useState<BillingApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingCheckoutUrl, setPendingCheckoutUrl] = useState<string | null>(null);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/subscription", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not load billing details.");
        return;
      }
      setData(json as BillingApiResponse);
    } catch {
      setError("Network error while loading billing details.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBilling();
  }, [loadBilling]);

  const startCheckout = async (planKey: PlanKey) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planKey }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not start checkout.");
        return;
      }
      if (json.shortUrl) {
        setPendingCheckoutUrl(json.shortUrl as string);
        setNotice(
          `Subscription checkout created (${json.subscriptionId}). Complete payment on Razorpay to activate.`
        );
        window.open(json.shortUrl as string, "_blank", "noopener,noreferrer");
      } else {
        setPendingCheckoutUrl(null);
        setNotice(`Subscription initiated (${json.subscriptionId}). Awaiting Razorpay confirmation.`);
      }
      await loadBilling();
    } catch {
      setError("Network error while initiating checkout.");
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/billing/cancel", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not cancel subscription.");
        return;
      }
      setNotice(json.message as string);
      await loadBilling();
    } catch {
      setError("Network error while cancelling subscription.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscription &amp; Billing</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage your shop&apos;s trial, monthly plan, payment method, and invoices.
          </p>
        </div>
        <Link
          href="/settings"
          className="text-sm font-semibold text-[var(--primary)] hover:underline"
        >
          ← Back to Settings
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--surface)] p-4 text-sm text-[var(--danger)] flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-[var(--success)] bg-[var(--surface-muted)] p-4 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--success)]" aria-hidden="true" />
            <span>{notice}</span>
          </div>
          {pendingCheckoutUrl && (
            <a
              href={pendingCheckoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cta)] hover:bg-[var(--cta-hover)] text-[var(--cta-foreground)] px-3.5 py-2 text-xs font-bold shrink-0"
            >
              <span>Open Razorpay Checkout</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      {loading && (
        <div className="h-36 rounded-xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
      )}

      {!loading && data && (
        <>
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Current Status
                </div>
                <div className="mt-1 flex items-center gap-2.5">
                  <span className="text-xl font-bold">
                    {data.entitlements?.plan.name ?? "Starter"} Plan
                  </span>
                  <span className="rounded-full bg-[var(--surface-muted)] px-3 py-0.5 text-xs font-bold capitalize text-[var(--primary)]">
                    {data.entitlements?.effectiveStatus ?? data.subscription?.status ?? "trialing"}
                  </span>
                </div>
              </div>
              {data.entitlements?.isTrialActive && (
                <div className="rounded-xl bg-[var(--surface-muted)] px-4 py-2.5 text-sm font-semibold text-[var(--primary)]">
                  {data.entitlements.trialDaysRemaining} days left in free trial
                </div>
              )}
            </div>

            {!data.providerConfigured && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs text-[var(--text-secondary)]">
                Razorpay live/test credentials are not configured on this server yet. Checkout
                remains disabled until <code>RAZORPAY_KEY_ID</code>,{" "}
                <code>RAZORPAY_KEY_SECRET</code>, and plan IDs are configured.
              </div>
            )}

            {data.subscription &&
              ["active", "past_due", "authenticated", "trialing"].includes(data.subscription.status) &&
              !data.subscription.cancelAtPeriodEnd && (
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={busy || data.role !== "owner"}
                    onClick={() => void handleCancel()}
                    className="rounded-lg border border-[var(--danger)] px-4 py-2 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--surface-muted)] min-h-[40px] disabled:opacity-50"
                  >
                    {data.subscription.status === "active"
                      ? "Cancel at end of billing cycle"
                      : "Cancel subscription"}
                  </button>
                </div>
              )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">Available Plans</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Note: If you authorize via UPI AutoPay and later switch plans, Razorpay requires
              cancelling the current mandate and starting a new subscription checkout.
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {PLAN_LIST.map((plan) => {
                const isCurrent = data.subscription?.planKey === plan.key;
                return (
                  <div
                    key={plan.key}
                    className={`rounded-2xl border p-5 space-y-4 ${
                      isCurrent
                        ? "border-[var(--primary)] bg-[var(--surface)]"
                        : "border-[var(--border)] bg-[var(--surface)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-bold">{plan.name}</h3>
                        <p className="text-xs text-[var(--text-secondary)]">{plan.tagline}</p>
                      </div>
                      <span className="text-lg font-bold tabular-nums">{formatPlanPrice(plan)}</span>
                    </div>
                    <button
                      type="button"
                      disabled={busy || data.role !== "owner"}
                      onClick={() => void startCheckout(plan.key)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] py-2.5 text-sm font-semibold min-h-[44px] disabled:opacity-50"
                    >
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isCurrent && data.subscription?.status === "active"
                          ? "Manage / Renew via Razorpay"
                          : `Subscribe to ${plan.name}`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="text-base font-bold">Payment &amp; Invoice History</h2>
            </div>

            {data.invoices.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No paid invoices recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {data.invoices.map((inv) => (
                  <div key={inv.id} className="py-3 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-semibold tabular-nums">{formatINR(inv.amountPaise)}</div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {new Date(inv.createdAt).toLocaleDateString("en-IN")} &middot;{" "}
                        <span className="uppercase">{inv.status}</span>
                      </div>
                    </div>
                    {inv.invoiceUrl && (
                      <a
                        href={inv.invoiceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline"
                      >
                        <span>Invoice</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default function BillingSettingsPage() {
  return (
    <AuthenticatedPageShell>
      {() => <BillingContent />}
    </AuthenticatedPageShell>
  );
}
