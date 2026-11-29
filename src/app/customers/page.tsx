"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, IndianRupee, Plus, BookOpen } from "lucide-react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import type { CustomerRecord } from "@/lib/db/types";
import { formatINR, rupeesToPaise } from "@/lib/money/paise";

interface LedgerEntry {
  id: string;
  saleId: string | null;
  entryType: "credit_sale" | "repayment";
  amountPaise: number;
  note: string | null;
  createdAt: string;
}

function CustomersContent() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add customer state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Selected customer ledger & repayment
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [repayRupees, setRepayRupees] = useState("");
  const [repayNote, setRepayNote] = useState("");
  const [repayIdemKey, setRepayIdemKey] = useState("");

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await fetch("/api/customers", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) setError(d.error ?? "Failed to load customers");
      else setCustomers(d.customers ?? []);
    } catch {
      setError("Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLedger = useCallback(async (customerId: string) => {
    setLedgerLoading(true);
    try {
      const r = await fetch(`/api/customers/${encodeURIComponent(customerId)}`, { cache: "no-store" });
      const d = await r.json();
      if (r.ok) {
        setLedgerEntries(d.entries ?? []);
      }
    } finally {
      setLedgerLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const onUpdated = () => {
      void load();
      if (selectedId) void loadLedger(selectedId);
    };
    window.addEventListener("bhashabahi:data-updated", onUpdated);
    return () => window.removeEventListener("bhashabahi:data-updated", onUpdated);
  }, [load, loadLedger, selectedId]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          phone: newPhone.trim() || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Failed to create customer");
        return;
      }
      setSuccessMsg(`Added customer "${d.customer.name}".`);
      setNewName("");
      setNewPhone("");
      setShowAddForm(false);
      await load();
      window.dispatchEvent(new Event("bhashabahi:data-updated"));
    } finally {
      setSubmitting(false);
    }
  };

  const openCustomerKhata = (c: CustomerRecord) => {
    if (selectedId === c.id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(c.id);
    setRepayRupees("");
    setRepayNote("");
    setRepayIdemKey(`repay_${c.id}_${crypto.randomUUID()}`);
    void loadLedger(c.id);
  };

  const handleRepayment = async (e: React.FormEvent, c: CustomerRecord) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const amountPaise = rupeesToPaise(repayRupees.trim());
      const res = await fetch(`/api/customers/${encodeURIComponent(c.id)}/repayments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: repayIdemKey,
          amountPaise,
          note: repayNote.trim() || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Failed to record repayment");
        return;
      }
      setSuccessMsg(
        `Repayment of ${formatINR(d.amountPaise)} recorded for ${d.customerName}. Remaining balance: ${formatINR(d.remainingBalancePaise)}.`
      );
      setRepayRupees("");
      setRepayNote("");
      setRepayIdemKey(`repay_${c.id}_${crypto.randomUUID()}`);
      await load();
      await loadLedger(c.id);
      window.dispatchEvent(new Event("bhashabahi:data-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid repayment amount");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers / Khata</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Outstanding customer credit balances and repayments derived from persisted ledger entries.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{showAddForm ? "Close Form" : "Add Customer"}</span>
        </button>
      </div>

      {successMsg && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-[var(--success)] bg-[var(--surface)] p-3 text-sm text-[var(--success)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-[var(--danger)] p-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={(e) => void handleCreateCustomer(e)}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
        >
          <h2 className="text-base font-bold">New Customer</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cust-name" className="block text-xs font-semibold mb-1">Name</label>
              <input
                id="cust-name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Vikram"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm min-h-[40px]"
              />
            </div>
            <div>
              <label htmlFor="cust-phone" className="block text-xs font-semibold mb-1">Phone (optional)</label>
              <input
                id="cust-phone"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm min-h-[40px]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2 text-sm font-semibold min-h-[40px] disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save Customer"}
          </button>
        </form>
      )}

      {loading && <div className="text-sm text-[var(--text-secondary)]">Loading customers...</div>}

      <div className="space-y-3">
        {customers.map((c) => {
          const isOpen = selectedId === c.id;
          return (
            <div
              key={c.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm">{c.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {c.outstandingBalancePaise > 0 ? "Udhaar outstanding" : "No pending dues"}
                    {c.phone ? ` · ${c.phone}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div
                    className={`text-lg font-bold tabular-nums ${
                      c.outstandingBalancePaise > 0 ? "text-[var(--warning)]" : "text-[var(--success)]"
                    }`}
                  >
                    {formatINR(c.outstandingBalancePaise)}
                  </div>
                  <button
                    type="button"
                    onClick={() => openCustomerKhata(c)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-semibold min-h-[36px]"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isOpen ? "Hide Khata" : "Khata & Repay"}</span>
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="pt-3 border-t border-[var(--border)] space-y-4">
                  {c.outstandingBalancePaise > 0 && (
                    <form onSubmit={(e) => void handleRepayment(e, c)} className="space-y-2 rounded-lg bg-[var(--surface-muted)] p-3">
                      <div className="text-xs font-semibold flex items-center gap-1">
                        <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Record Repayment (reduces udhaar, does not alter stock or sales)</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={repayRupees}
                          onChange={(e) => setRepayRupees(e.target.value)}
                          placeholder="Amount (₹)"
                          aria-label={`Repayment amount for ${c.name}`}
                          className="w-32 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs min-h-[36px]"
                        />
                        <input
                          type="text"
                          value={repayNote}
                          onChange={(e) => setRepayNote(e.target.value)}
                          placeholder="Note (optional)"
                          className="flex-1 min-w-[140px] rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs min-h-[36px]"
                        />
                        <button
                          type="submit"
                          disabled={submitting}
                          className="rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-3 py-1.5 text-xs font-semibold min-h-[36px] disabled:opacity-50"
                        >
                          {submitting ? "Recording..." : "Record Repayment"}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--text-secondary)]">Ledger History</div>
                    {ledgerLoading ? (
                      <div className="text-xs text-[var(--text-secondary)]">Loading ledger...</div>
                    ) : ledgerEntries.length === 0 ? (
                      <div className="text-xs text-[var(--text-secondary)]">No ledger entries yet.</div>
                    ) : (
                      <div className="divide-y divide-[var(--border)] text-xs">
                        {ledgerEntries.map((entry) => (
                          <div key={entry.id} className="py-1.5 flex items-center justify-between gap-2">
                            <div>
                              <span className="font-medium">
                                {entry.entryType === "credit_sale" ? "Credit Sale" : "Repayment"}
                              </span>
                              {entry.note && (
                                <span className="text-[var(--text-secondary)]"> · {entry.note}</span>
                              )}
                            </div>
                            <span
                              className={`tabular-nums font-semibold ${
                                entry.amountPaise > 0 ? "text-[var(--warning)]" : "text-[var(--success)]"
                              }`}
                            >
                              {entry.amountPaise > 0
                                ? `+${formatINR(entry.amountPaise)}`
                                : formatINR(entry.amountPaise)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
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
