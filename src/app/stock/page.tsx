"use client";

import React, { useCallback, useEffect, useState } from "react";
import { PackagePlus, Plus, Pencil, CheckCircle2 } from "lucide-react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import type { ProductRecord } from "@/lib/db/types";
import { formatINR, rupeesToPaise } from "@/lib/money/paise";

interface StockMovementRow {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  movementType: string;
  quantityDelta: number;
  sourceTransactionId: string;
  createdAt: string;
}

function StockContent({ role }: { role: string }) {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add Product form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState("packet");
  const [newPriceRupees, setNewPriceRupees] = useState("");
  const [newOpeningStock, setNewOpeningStock] = useState("0");
  const [newThreshold, setNewThreshold] = useState("5");
  const [submitting, setSubmitting] = useState(false);

  // Stock-In inline state
  const [stockInProductId, setStockInProductId] = useState<string | null>(null);
  const [stockInQty, setStockInQty] = useState("");
  const [stockInNote, setStockInNote] = useState("");
  const [stockInIdemKey, setStockInIdemKey] = useState("");

  // Edit inline state
  const [editProductId, setEditProductId] = useState<string | null>(null);
  const [editUnit, setEditUnit] = useState("");
  const [editPriceRupees, setEditPriceRupees] = useState("");
  const [editThreshold, setEditThreshold] = useState("");

  const canManage = role === "owner" || role === "manager";

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await fetch("/api/inventory", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) setError(d.error ?? "Failed to load inventory");
      else {
        setProducts(d.products ?? []);
        setMovements(d.movements ?? []);
      }
    } catch {
      setError("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const onUpdated = () => void load();
    window.addEventListener("bhashabahi:data-updated", onUpdated);
    return () => window.removeEventListener("bhashabahi:data-updated", onUpdated);
  }, [load]);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const pricePaise = newPriceRupees.trim() === "" ? null : rupeesToPaise(newPriceRupees.trim());
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          unit: newUnit.trim(),
          sellingPricePaise: pricePaise,
          openingStock: Number.parseInt(newOpeningStock || "0", 10),
          lowStockThreshold: Number.parseInt(newThreshold || "5", 10),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Could not create product");
        return;
      }
      setSuccessMsg(`Added "${d.product.name}" to catalogue.`);
      setNewName("");
      setNewPriceRupees("");
      setNewOpeningStock("0");
      setShowAddForm(false);
      await load();
      window.dispatchEvent(new Event("bhashabahi:data-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid product input");
    } finally {
      setSubmitting(false);
    }
  };

  const openStockIn = (p: ProductRecord) => {
    setEditProductId(null);
    setStockInProductId(p.id);
    setStockInQty("");
    setStockInNote("");
    setStockInIdemKey(`stockin_${p.id}_${crypto.randomUUID()}`);
  };

  const handleStockIn = async (e: React.FormEvent, productId: string) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const qty = Number.parseInt(stockInQty, 10);
      if (!Number.isInteger(qty) || qty <= 0) {
        setError("Enter a valid positive stock-in quantity.");
        return;
      }
      const res = await fetch("/api/inventory/stock-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: stockInIdemKey,
          productId,
          quantity: qty,
          note: stockInNote.trim() || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Stock-in failed");
        return;
      }
      setSuccessMsg(`Stock-in recorded: ${d.productName} (+${d.quantityAdded} ${d.unit}) → ${d.newStockQuantity} ${d.unit}.`);
      setStockInProductId(null);
      await load();
      window.dispatchEvent(new Event("bhashabahi:data-updated"));
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (p: ProductRecord) => {
    setStockInProductId(null);
    setEditProductId(p.id);
    setEditUnit(p.unit);
    setEditPriceRupees(p.sellingPricePaise !== null ? (p.sellingPricePaise / 100).toString() : "");
    setEditThreshold(String(p.lowStockThreshold));
  };

  const handleEditProduct = async (e: React.FormEvent, productId: string) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const pricePaise = editPriceRupees.trim() === "" ? null : rupeesToPaise(editPriceRupees.trim());
      const res = await fetch(`/api/inventory/${encodeURIComponent(productId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unit: editUnit.trim(),
          sellingPricePaise: pricePaise,
          lowStockThreshold: Number.parseInt(editThreshold || "5", 10),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Failed to update product");
        return;
      }
      setSuccessMsg(`Updated "${d.product.name}".`);
      setEditProductId(null);
      await load();
      window.dispatchEvent(new Event("bhashabahi:data-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid product values");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Stock &amp; Catalogue</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Persisted inventory quantities updated atomically on sales and stock-in.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{showAddForm ? "Close Form" : "Add Product"}</span>
          </button>
        )}
      </div>

      {!canManage && (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--text-secondary)]">
          Signed in as Staff: inventory is read-only. Owner or Manager role is required to add products or stock-in.
        </div>
      )}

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

      {showAddForm && canManage && (
        <form
          onSubmit={(e) => void handleCreateProduct(e)}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
        >
          <h2 className="text-base font-bold">New Product</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label htmlFor="prod-name" className="block text-xs font-semibold mb-1">Name</label>
              <input
                id="prod-name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Maggie Noodles"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm min-h-[40px]"
              />
            </div>
            <div>
              <label htmlFor="prod-unit" className="block text-xs font-semibold mb-1">Unit</label>
              <input
                id="prod-unit"
                required
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                placeholder="packet / kg / bottle"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm min-h-[40px]"
              />
            </div>
            <div>
              <label htmlFor="prod-price" className="block text-xs font-semibold mb-1">Price (₹)</label>
              <input
                id="prod-price"
                type="number"
                step="0.01"
                min="0"
                value={newPriceRupees}
                onChange={(e) => setNewPriceRupees(e.target.value)}
                placeholder="e.g. 14"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm min-h-[40px]"
              />
            </div>
            <div>
              <label htmlFor="prod-stock" className="block text-xs font-semibold mb-1">Opening Stock</label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                step="1"
                required
                value={newOpeningStock}
                onChange={(e) => setNewOpeningStock(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm min-h-[40px]"
              />
            </div>
            <div>
              <label htmlFor="prod-thresh" className="block text-xs font-semibold mb-1">Low Stock Alert</label>
              <input
                id="prod-thresh"
                type="number"
                min="0"
                step="1"
                required
                value={newThreshold}
                onChange={(e) => setNewThreshold(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm min-h-[40px]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2 text-sm font-semibold min-h-[40px] disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save Product"}
          </button>
        </form>
      )}

      {loading && <div className="text-sm text-[var(--text-secondary)]">Loading inventory...</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {products.map((p) => {
          const isLow = p.stockQuantity <= p.lowStockThreshold;
          return (
            <div
              key={p.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm">{p.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {p.sellingPricePaise !== null
                      ? `${formatINR(p.sellingPricePaise)} / ${p.unit}`
                      : `Unit: ${p.unit} (price not set)`}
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

              {canManage && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => openStockIn(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold min-h-[36px]"
                  >
                    <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stock-In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold min-h-[36px]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>
              )}

              {stockInProductId === p.id && canManage && (
                <form onSubmit={(e) => void handleStockIn(e, p.id)} className="space-y-2 pt-2 border-t border-[var(--border)]">
                  <div className="text-xs font-semibold">Record Stock-In ({p.unit})</div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={stockInQty}
                      onChange={(e) => setStockInQty(e.target.value)}
                      placeholder="Qty received"
                      className="w-28 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs min-h-[36px]"
                    />
                    <input
                      type="text"
                      value={stockInNote}
                      onChange={(e) => setStockInNote(e.target.value)}
                      placeholder="Supplier / note (optional)"
                      className="flex-1 min-w-[120px] rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs min-h-[36px]"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-3 py-1.5 text-xs font-semibold min-h-[36px] disabled:opacity-50"
                    >
                      {submitting ? "Saving..." : "Save Stock-In"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStockInProductId(null)}
                      className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {editProductId === p.id && canManage && (
                <form onSubmit={(e) => void handleEditProduct(e, p.id)} className="space-y-2 pt-2 border-t border-[var(--border)]">
                  <div className="text-xs font-semibold">Edit Product</div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={editUnit}
                      onChange={(e) => setEditUnit(e.target.value)}
                      placeholder="Unit"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs min-h-[36px]"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={editPriceRupees}
                      onChange={(e) => setEditPriceRupees(e.target.value)}
                      placeholder="Price ₹"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs min-h-[36px]"
                    />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={editThreshold}
                      onChange={(e) => setEditThreshold(e.target.value)}
                      placeholder="Threshold"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs min-h-[36px]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-3 py-1.5 text-xs font-semibold min-h-[36px] disabled:opacity-50"
                    >
                      {submitting ? "Saving..." : "Update"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditProductId(null)}
                      className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>

      {movements.length > 0 && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
          <h2 className="text-base font-bold">Recent Stock Movements</h2>
          <div className="divide-y divide-[var(--border)] text-xs">
            {movements.map((m) => (
              <div key={m.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold">{m.productName}</span>{" "}
                  <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] uppercase">
                    {m.movementType}
                  </span>
                </div>
                <div className="tabular-nums font-semibold">
                  {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta} {m.unit}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function StockPage() {
  return (
    <AuthenticatedPageShell>
      {({ role }) => <StockContent role={role} />}
    </AuthenticatedPageShell>
  );
}
