"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Mic, RefreshCw } from "lucide-react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import type { DashboardSummary } from "@/lib/db/types";
import { formatINR } from "@/lib/money/paise";

function DashboardContent({ shopName }: { shopName: string }) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trialBanner, setTrialBanner] = useState<{
    status: string;
    daysRemaining: number;
    planName: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequestRef = useRef(0);

  const loadBilling = useCallback(async (reqId: number) => {
    try {
      const billRes = await fetch("/api/billing/subscription", { cache: "no-store" });
      if (!billRes.ok) return;
      const billJson = await billRes.json();
      if (latestRequestRef.current !== reqId) return;
      if (billJson?.entitlements) {
        setTrialBanner({
          status: billJson.entitlements.effectiveStatus,
          daysRemaining: billJson.entitlements.trialDaysRemaining,
          planName: billJson.entitlements.plan?.name ?? "Starter",
        });
      }
    } catch {
      // Billing banner is optional; failures must never block or error the dashboard
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    const reqId = ++latestRequestRef.current;
    setLoading(true);
    setError(null);
    void loadBilling(reqId);

    try {
      const dashRes = await fetch("/api/dashboard", { cache: "no-store" });
      const data = await dashRes.json();
      if (latestRequestRef.current !== reqId) return;
      if (!dashRes.ok) {
        setError(data.error ?? "Could not load Today's Hisaab.");
        return;
      }
      setSummary(data.summary as DashboardSummary);
    } catch {
      if (latestRequestRef.current !== reqId) return;
      setError("Network error while loading dashboard.");
    } finally {
      if (latestRequestRef.current === reqId) {
        setLoading(false);
      }
    }
  }, [loadBilling]);

  useEffect(() => {
    void loadDashboard();
    const onUpdated = () => void loadDashboard();
    window.addEventListener("bhashabahi:data-updated", onUpdated);
    return () => window.removeEventListener("bhashabahi:data-updated", onUpdated);
  }, [loadDashboard]);

  const todayStr = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Today&apos;s Hisaab</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {shopName} · {todayStr}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-3 py-2.5 text-sm font-medium min-h-[44px]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <Link
            href="/voice"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--cta)] hover:bg-[var(--cta-hover)] text-[var(--cta-foreground)] px-4 py-2.5 text-sm font-bold min-h-[44px]"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Tap to Speak</span>
          </Link>
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl border border-[var(--border)] bg-[var(--surface)] animate-pulse"
            />
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--surface)] p-4 text-sm text-[var(--danger)] flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="rounded-lg border border-[var(--danger)] px-3 py-1.5 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && trialBanner && (trialBanner.status === "trialing" || trialBanner.status === "expired" || trialBanner.status === "past_due") && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <span>
            {trialBanner.status === "trialing" && (
              <>
                <strong>{trialBanner.planName} Free Trial:</strong> {trialBanner.daysRemaining} days
                remaining. No automatic charges at trial end.
              </>
            )}
            {trialBanner.status === "expired" && (
              <>
                <strong>Trial Expired:</strong> Your existing records remain readable and
                exportable. Activate a plan to resume full access.
              </>
            )}
            {trialBanner.status === "past_due" && (
              <>
                <strong>Payment Attention Needed:</strong> Please update your subscription payment
                method in Billing.
              </>
            )}
          </span>
          <Link
            href="/settings/billing"
            className="font-semibold text-[var(--primary)] hover:underline shrink-0"
          >
            Manage Billing →
          </Link>
        </div>
      )}

      {!loading && !error && summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="text-xs font-medium text-[var(--text-secondary)]">Today&apos;s Sales</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {formatINR(summary.salesTotalPaise)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">Confirmed bills today</div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Cash Received (Jama)
                </span>
                <span className="rounded-full bg-[var(--jama-bg)] text-[var(--jama)] px-2 py-0.5 text-[10px] font-bold">
                  PAID
                </span>
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--jama)]">
                {formatINR(summary.cashFromSalesPaise)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">Allocated to today&apos;s bills</div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Credit Created (Udhaar)
                </span>
                <span className="rounded-full bg-[var(--udhaar-bg)] text-[var(--udhaar)] px-2 py-0.5 text-[10px] font-bold">
                  PENDING
                </span>
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--udhaar)]">
                {formatINR(summary.creditCreatedPaise)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">New udhaar added</div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Repayments Received
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {formatINR(summary.repaymentsReceivedPaise)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">Separate from sales</div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Total Outstanding Dues
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {formatINR(summary.totalOutstandingDuesPaise)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">All customer khata</div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="text-xs font-medium text-[var(--text-secondary)]">Low Stock Items</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {summary.lowStockCount}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                <Link href="/stock" className="text-[var(--primary)] hover:underline">
                  View inventory →
                </Link>
              </div>
            </div>
          </div>

          {summary.lowStockProducts.length > 0 && (
            <section className="rounded-xl border border-[var(--warning)] bg-[var(--warning-bg)]/50 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--warning)]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Low Stock Attention</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {summary.lowStockProducts.map((p) => (
                  <span
                    key={p.id}
                    className="rounded-md bg-[var(--warning-bg)] text-[var(--warning)] px-2.5 py-1 text-xs font-semibold tabular-nums"
                  >
                    {p.name}: {p.stockQuantity} {p.unit} left
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Recent Transactions</h2>
              <Link href="/transactions" className="text-xs font-semibold text-[var(--primary)] hover:underline">
                View all →
              </Link>
            </div>

            {summary.recentSales.length === 0 ? (
              <div className="rounded-lg bg-[var(--surface-muted)] p-6 text-center space-y-3">
                <p className="text-sm text-[var(--text-secondary)]">
                  Abhi koi sale record nahi hui hai.
                </p>
                <Link
                  href="/voice"
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>Record First Sale</span>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {summary.recentSales.map((sale) => (
                  <div key={sale.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <div>
                      <div className="text-sm font-semibold">
                        {sale.customerName ?? "Walk-in Customer"} ·{" "}
                        <span className="font-mono text-xs text-[var(--text-secondary)]">
                          {sale.referenceCode}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {sale.items.map((i) => `${i.productNameSnapshot} × ${i.quantity}`).join(", ")} ·{" "}
                        {new Date(sale.createdAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="text-sm font-bold tabular-nums">{formatINR(sale.billTotalPaise)}</div>
                      <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                        Cash {formatINR(sale.cashReceivedPaise)} · Udhaar {formatINR(sale.creditCreatedPaise)}
                      </div>
                    </div>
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

export default function DashboardPage() {
  return (
    <AuthenticatedPageShell>
      {({ shopName }) => <DashboardContent shopName={shopName} />}
    </AuthenticatedPageShell>
  );
}
