"use client";

import React, { useEffect, useState } from "react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import type { ProductRecord } from "@/lib/db/types";
import { formatINR } from "@/lib/money/paise";

function StockContent() {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/inventory", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setProducts(d.products ?? []);
      })
      .catch(() => setError("Failed to load inventory"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock &amp; Catalogue</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Persisted inventory quantities updated atomically on confirmed sales.
        </p>
      </div>

      {loading && <div className="text-sm text-[var(--text-secondary)]">Loading inventory...</div>}
      {error && (
        <div role="alert" className="rounded-lg border border-[var(--danger)] p-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {products.map((p) => {
          const isLow = p.stockQuantity <= p.lowStockThreshold;
          return (
            <div
              key={p.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="font-semibold text-sm">{p.name}</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {p.sellingPricePaise !== null
                    ? `${formatINR(p.sellingPricePaise)} / ${p.unit}`
                    : `Unit: ${p.unit}`}
                </div>
                {isLow && (
                  <span className="mt-1 inline-block rounded bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--warning)]">
                    Low stock (threshold {p.lowStockThreshold})
                  </span>
                )}
              </div>
              <div className="text-right">
                <div className="text-lg font-bold tabular-nums">{p.stockQuantity}</div>
                <div className="text-xs text-[var(--text-secondary)]">{p.unit}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function StockPage() {
  return (
    <AuthenticatedPageShell>
      {() => <StockContent />}
    </AuthenticatedPageShell>
  );
}
