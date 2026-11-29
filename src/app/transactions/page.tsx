"use client";

import React, { useEffect, useState } from "react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import type { SaleSummaryRecord } from "@/lib/db/types";
import { formatINR } from "@/lib/money/paise";

interface RepaymentRecord {
  id: string;
  customerId: string | null;
  customerName: string;
  amountPaise: number;
  createdAt: string;
}

function TransactionsContent() {
  const [sales, setSales] = useState<SaleSummaryRecord[]>([]);
  const [repayments, setRepayments] = useState<RepaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => {
      fetch("/api/transactions", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.error) setError(d.error);
          else {
            setSales(d.sales ?? []);
            setRepayments(d.repayments ?? []);
          }
        })
        .catch(() => setError("Failed to load transactions"))
        .finally(() => setLoading(false));
    };
    load();
    window.addEventListener("bhashabahi:data-updated", load);
    return () => window.removeEventListener("bhashabahi:data-updated", load);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Persisted sales, payment splits, and customer credit repayments (kept separate from sales).
        </p>
      </div>

      {loading && <div className="text-sm text-[var(--text-secondary)]">Loading transactions...</div>}
      {error && (
        <div role="alert" className="rounded-lg border border-[var(--danger)] p-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {!loading && !error && sales.length === 0 && repayments.length === 0 && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
          Abhi koi sale ya repayment record nahi hui hai.
        </div>
      )}

      {sales.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold">Sales</h2>
          {sales.map((sale) => (
            <article
              key={sale.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm">{sale.customerName ?? "Walk-in Customer"}</span>
                  <span className="font-mono text-xs text-[var(--text-secondary)]">
                    {sale.referenceCode}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      sale.status === "confirmed"
                        ? "bg-[var(--surface-muted)] text-[var(--success)]"
                        : "bg-[var(--surface-muted)] text-[var(--danger)]"
                    }`}
                  >
                    {sale.status}
                  </span>
                </div>
                <span className="text-xs text-[var(--text-secondary)]">
                  {new Date(sale.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                {sale.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span>
                      {item.productNameSnapshot} × {item.quantity} {item.unitSnapshot}
                    </span>
                    <span className="tabular-nums font-medium">{formatINR(item.lineTotalPaise)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-[var(--border)] pt-2 flex flex-wrap justify-between gap-2 text-xs">
                <span className="font-bold text-sm tabular-nums">
                  Total: {formatINR(sale.billTotalPaise)}
                </span>
                <span className="tabular-nums">
                  <span className="text-[var(--success)] font-medium">
                    Cash {formatINR(sale.cashReceivedPaise)}
                  </span>
                  {" · "}
                  <span className="text-[var(--warning)] font-medium">
                    Udhaar {formatINR(sale.creditCreatedPaise)}
                  </span>
                </span>
              </div>
            </article>
          ))}
        </section>
      )}

      {repayments.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold">Credit Repayments (Separate from Sales)</h2>
          {repayments.map((r) => (
            <article
              key={r.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <div className="font-semibold text-sm">{r.customerName}</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Repayment · {new Date(r.createdAt).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="text-sm font-bold tabular-nums text-[var(--success)]">
                {formatINR(r.amountPaise)}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <AuthenticatedPageShell>
      {() => <TransactionsContent />}
    </AuthenticatedPageShell>
  );
}
