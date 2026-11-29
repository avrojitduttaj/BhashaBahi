"use client";

import React, { useEffect, useState } from "react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import type { CustomerRecord } from "@/lib/db/types";
import { formatINR } from "@/lib/money/paise";

function CustomersContent() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/customers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setCustomers(d.customers ?? []);
      })
      .catch(() => setError("Failed to load customers"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Customers / Khata</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Outstanding customer credit balances derived from persisted ledger entries.
        </p>
      </div>

      {loading && <div className="text-sm text-[var(--text-secondary)]">Loading customers...</div>}
      {error && (
        <div role="alert" className="rounded-lg border border-[var(--danger)] p-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {customers.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center justify-between gap-3"
          >
            <div>
              <div className="font-semibold text-sm">{c.name}</div>
              <div className="text-xs text-[var(--text-secondary)]">
                {c.outstandingBalancePaise > 0 ? "Udhaar outstanding" : "No pending dues"}
              </div>
            </div>
            <div
              className={`text-lg font-bold tabular-nums ${
                c.outstandingBalancePaise > 0 ? "text-[var(--warning)]" : "text-[var(--success)]"
              }`}
            >
              {formatINR(c.outstandingBalancePaise)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CustomersPage() {
  return (
    <AuthenticatedPageShell>
      {() => <CustomersContent />}
    </AuthenticatedPageShell>
  );
}
