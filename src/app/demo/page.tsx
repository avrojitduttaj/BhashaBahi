"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  RotateCcw,
} from "lucide-react";
import { PublicLayout } from "@/components/ui/PublicLayout";
import {
  applyDemoRepayment,
  applyDemoSale,
  createInitialDemoState,
} from "@/lib/demo/fictional-shop";
import { formatINR, rupeesToPaise } from "@/lib/money/paise";

export default function InteractiveDemoPage() {
  const [state, setState] = useState(() => createInitialDemoState());
  const [mode, setMode] = useState<"sale" | "repayment">("sale");

  // Sale form state
  const [productId, setProductId] = useState("demo_atta");
  const [quantity, setQuantity] = useState("2");
  const [customerId, setCustomerId] = useState("demo_rajesh");
  const [cashRupees, setCashRupees] = useState("50");

  // Repayment form state
  const [repayCustomerId, setRepayCustomerId] = useState("demo_rajesh");
  const [repayRupees, setRepayRupees] = useState("100");

  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(
    null
  );

  const selectedProduct = useMemo(
    () => state.products.find((p) => p.id === productId) ?? state.products[0],
    [state.products, productId]
  );

  const totalOutstandingPaise = useMemo(
    () => state.customers.reduce((acc, c) => acc + c.balancePaise, 0),
    [state.customers]
  );

  const trimmedQty = quantity.trim();
  const qtyNum = trimmedQty === "" ? Number.NaN : Number(trimmedQty);
  const isValidQty = Number.isInteger(qtyNum) && qtyNum > 0;
  const previewTotalPaise =
    selectedProduct && isValidQty ? selectedProduct.pricePaise * qtyNum : 0;

  const handleReset = () => {
    setState(createInitialDemoState());
    setFeedback({ kind: "success", text: "Demo data reset to initial fictional state." });
  };

  const handleSaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!isValidQty) {
      setFeedback({ kind: "error", text: "Quantity must be a positive whole number." });
      return;
    }
    let cashPaise: number;
    try {
      cashPaise = rupeesToPaise(cashRupees || "0");
    } catch {
      setFeedback({ kind: "error", text: "Enter a valid cash amount (e.g. 50 or 120.50)." });
      return;
    }

    const res = applyDemoSale(state, {
      productId,
      quantity: qtyNum,
      customerId: customerId || null,
      cashPaidPaise: cashPaise,
    });

    if (!res.ok) {
      setFeedback({ kind: "error", text: res.error });
      return;
    }

    setState(res.next);
    setFeedback({
      kind: "success",
      text: `Recorded demo sale: ${res.entry.summary} (${formatINR(res.entry.totalPaise)}).`,
    });
  };

  const handleRepaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    let amountPaise: number;
    try {
      amountPaise = rupeesToPaise(repayRupees);
    } catch {
      setFeedback({ kind: "error", text: "Enter a valid repayment amount." });
      return;
    }

    const res = applyDemoRepayment(state, {
      customerId: repayCustomerId,
      amountPaise,
    });
    if (!res.ok) {
      setFeedback({ kind: "error", text: res.error });
      return;
    }

    setState(res.next);
    setFeedback({
      kind: "success",
      text: `Recorded demo repayment of ${formatINR(res.entry.totalPaise)} from ${res.entry.customerName}.`,
    });
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        {/* Visible Demo Banner */}
        <div className="rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shadow-[var(--shadow-card)]">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)]">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold">Interactive Sandbox Demo</h1>
                <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                  Fictional Data Only
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Try recording a sale or customer repayment below. Changes stay only in this browser
                tab and never touch any real shop&apos;s database.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs font-semibold min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset demo</span>
            </button>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-xs font-semibold min-h-[44px]"
            >
              <span>Start 30-day free trial</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs font-medium text-[var(--text-secondary)]">Today&apos;s Sales</div>
            <div className="mt-1 text-2xl font-bold tabular-nums">
              {formatINR(state.todaySalesPaise)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs font-medium text-[var(--text-secondary)]">Cash from Sales (Jama)</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--jama)]">
              {formatINR(state.cashFromSalesPaise)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs font-medium text-[var(--text-secondary)]">Repayments Received</div>
            <div className="mt-1 text-2xl font-bold tabular-nums">
              {formatINR(state.repaymentsPaise)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs font-medium text-[var(--text-secondary)]">Total Udhaar Dues</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--udhaar)]">
              {formatINR(totalOutstandingPaise)}
            </div>
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.kind === "error" ? "alert" : "status"}
            className={`rounded-xl border p-3.5 text-sm flex items-center gap-2.5 ${
              feedback.kind === "error"
                ? "border-[var(--danger)] bg-[var(--surface)] text-[var(--danger)]"
                : "border-[var(--success)] bg-[var(--surface-muted)] text-[var(--foreground)]"
            }`}
          >
            {feedback.kind === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Action Panel */}
          <section className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-5 shadow-[var(--shadow-card)]">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg)] p-1 border border-[var(--border)]">
              <button
                type="button"
                aria-pressed={mode === "sale"}
                onClick={() => setMode("sale")}
                className={`rounded-lg py-2 text-xs font-semibold min-h-[40px] ${
                  mode === "sale"
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                Record a Sale
              </button>
              <button
                type="button"
                aria-pressed={mode === "repayment"}
                onClick={() => setMode("repayment")}
                className={`rounded-lg py-2 text-xs font-semibold min-h-[40px] ${
                  mode === "repayment"
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                Record Repayment
              </button>
            </div>

            {mode === "sale" ? (
              <form onSubmit={handleSaleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="demo-product" className="block text-xs font-semibold mb-1">
                    Product
                  </label>
                  <select
                    id="demo-product"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm min-h-[44px]"
                  >
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatINR(p.pricePaise)}/{p.unit}) · {p.stock} left
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="demo-qty" className="block text-xs font-semibold mb-1">
                      Quantity
                    </label>
                    <input
                      id="demo-qty"
                      type="number"
                      min={1}
                      max={50}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="demo-cash" className="block text-xs font-semibold mb-1">
                      Cash Paid (₹)
                    </label>
                    <input
                      id="demo-cash"
                      type="text"
                      value={cashRupees}
                      onChange={(e) => setCashRupees(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="demo-customer" className="block text-xs font-semibold mb-1">
                    Customer (required if udhaar &gt; ₹0)
                  </label>
                  <select
                    id="demo-customer"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm min-h-[44px]"
                  >
                    <option value="">Walk-in Customer (Cash only)</option>
                    {state.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Dues: {formatINR(c.balancePaise)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl bg-[var(--surface-muted)] p-3 flex items-center justify-between text-sm">
                  <span className="font-medium">Calculated Bill Total</span>
                  <span className="font-bold tabular-nums">{formatINR(previewTotalPaise)}</span>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] py-3 text-sm font-semibold min-h-[48px]"
                >
                  Confirm Demo Sale
                </button>
              </form>
            ) : (
              <form onSubmit={handleRepaySubmit} className="space-y-4">
                <div>
                  <label htmlFor="demo-repay-cust" className="block text-xs font-semibold mb-1">
                    Customer
                  </label>
                  <select
                    id="demo-repay-cust"
                    value={repayCustomerId}
                    onChange={(e) => setRepayCustomerId(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm min-h-[44px]"
                  >
                    {state.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — Current dues: {formatINR(c.balancePaise)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="demo-repay-amt" className="block text-xs font-semibold mb-1">
                    Repayment Amount (₹)
                  </label>
                  <input
                    id="demo-repay-amt"
                    type="text"
                    value={repayRupees}
                    onChange={(e) => setRepayRupees(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm min-h-[44px]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] py-3 text-sm font-semibold min-h-[48px]"
                >
                  Confirm Demo Repayment
                </button>
              </form>
            )}
          </section>

          {/* Live Demo Ledger & Khata */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-bold">Customer Khata Balances (Fictional)</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {state.customers.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5"
                  >
                    <div className="text-sm font-semibold">{c.name}</div>
                    <div className="mt-1 text-lg font-bold tabular-nums text-[var(--warning)]">
                      {formatINR(c.balancePaise)}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Outstanding udhaar</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-bold">Demo Ledger Activity</h2>
              <div className="divide-y divide-[var(--border)]">
                {state.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                  >
                    <div>
                      <div className="text-sm font-semibold">
                        {entry.customerName} &middot;{" "}
                        <span className="text-xs font-normal text-[var(--text-secondary)]">
                          {entry.timestampLabel}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">{entry.summary}</div>
                    </div>
                    <div className="sm:text-right">
                      <div className="text-sm font-bold tabular-nums">
                        {formatINR(entry.totalPaise)}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {entry.kind === "sale"
                          ? `Cash ${formatINR(entry.cashPaise)} · Udhaar +${formatINR(entry.creditDeltaPaise)}`
                          : `Repayment · Udhaar -${formatINR(Math.abs(entry.creditDeltaPaise))}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
