"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Mic, RefreshCw } from "lucide-react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import type { DashboardSummary } from "@/lib/db/types";
import { formatINR } from "@/lib/money/paise";

function DashboardContent({ shopName }: { shopName: string }) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not load Today's Hisaab.");
        return;
      }
      setSummary(data.summary as DashboardSummary);
    } catch {
      setError("Network error while loading dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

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
      <section className="relative overflow-hidden rounded-[26px] bg-[#123b31] p-5 text-white sm:p-7">
        <div className="absolute -right-10 -top-24 h-64 w-64 rounded-full border-[34px] border-white/5" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#d9f5b8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b7e879]" /> Shop pulse · {todayStr}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Good business starts with a clear hisaab.</h1>
            <p className="mt-2 text-sm leading-6 text-white/70">Your sales, collections, dues, and stock at a glance. Record the next update by speaking naturally.</p>
          </div>
          <Link href="/voice" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#c6f17e] px-4 py-2.5 text-sm font-bold text-[#153a2d] transition hover:bg-[#d5f69a]">
            <Mic className="h-4 w-4" aria-hidden="true" /> Open the counter
          </Link>
        </div>
      </section>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Today&apos;s Hisaab</h2>
          <p className="text-sm text-[var(--text-secondary)]">{shopName}</p>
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
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px]"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Record a Sale</span>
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

      {!loading && !error && summary && (
        <>
          {/* Distinct financial metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="text-xs font-medium text-[var(--text-secondary)]">Today&apos;s Sales</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">
                {formatINR(summary.salesTotalPaise)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">Confirmed bills today</div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Cash Received from Sales
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--success)]">
                {formatINR(summary.cashFromSalesPaise)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">Allocated to today&apos;s bills</div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Credit Created Today
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--warning)]">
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

          {/* Low Stock Alert Strip */}
          {summary.lowStockProducts.length > 0 && (
            <section className="rounded-xl border border-[var(--warning)] bg-[var(--surface)] p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--warning)]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Low Stock Attention</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {summary.lowStockProducts.map((p) => (
                  <span
                    key={p.id}
                    className="rounded-md bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium"
                  >
                    {p.name}: {p.stockQuantity} {p.unit} left
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Recent Transactions */}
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

export default function HomePage() {
  return (
    <AuthenticatedPageShell>
      {({ shopName }) => <DashboardContent shopName={shopName} />}
    </AuthenticatedPageShell>
  );
}
