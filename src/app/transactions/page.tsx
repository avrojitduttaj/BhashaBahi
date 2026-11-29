"use client";

import React, { useEffect, useState } from "react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import type { SaleSummaryRecord } from "@/lib/db/types";
import { formatINR } from "@/lib/money/paise";

function TransactionsContent() {
  const [sales, setSales] = useState<SaleSummaryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/transactions", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setSales(d.sales ?? []);
      })
      .catch(() => setError("Failed to load transactions"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Persisted sales, payment splits, and line-item snapshots.
        </p>
      </div>

      {loading && <div className="text-sm text-[var(--text-secondary)]">Loading transactions...</div>}
      {error && (
        <div role="alert" className="rounded-lg border border-[var(--danger)] p-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {!loading && !error && sales.length === 0 && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
          Abhi koi sale record nahi hui hai.
        </div>
      )}

      <div className="space-y-3">
        {sales.map((sale) => (
          <article
            key={sale.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-sm">{sale.customerName ?? "Walk-in Customer"}</span>
                <span className="ml-2 font-mono text-xs text-[var(--text-secondary)]">
                  {sale.referenceCode}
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
      </div>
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
