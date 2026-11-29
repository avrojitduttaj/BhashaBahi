"use client";

import React, { useState } from "react";
import { Store, ShieldCheck, AlertCircle } from "lucide-react";

export function DemoSessionGate({
  onAuthenticated,
}: {
  onAuthenticated: () => void;
}) {
  const [loadingProfile, setLoadingProfile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openShop = async (profile: "sharma_kirana" | "gupta_provision") => {
    setLoadingProfile(profile);
    setError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not open shop session.");
        return;
      }
      onAuthenticated();
    } catch {
      setError("Network error while connecting to server.");
    } finally {
      setLoadingProfile(null);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="w-full max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold">BhashaBahi</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Speak the sale. Know the hisaab.
            </p>
          </div>
        </div>

        <p className="text-sm text-[var(--text-secondary)]">
          Choose a demo kirana shop counter to open. Each shop uses its own isolated PostgreSQL
          database and dedicated credentials.
        </p>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[var(--danger)] bg-[var(--surface-muted)] p-3 text-sm text-[var(--danger)]"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={loadingProfile !== null}
            onClick={() => openShop("sharma_kirana")}
            className="w-full flex items-center justify-between rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-3.5 text-left transition-colors min-h-[56px] disabled:opacity-60"
          >
            <div>
              <div className="text-sm font-semibold">Sharma Kirana Store (Shop A)</div>
              <div className="text-xs opacity-90">
                Ramesh Sharma · Seeded with Atta, Oil, Biscuit, Ravi
              </div>
            </div>
            <span className="text-xs font-semibold shrink-0 ml-2">
              {loadingProfile === "sharma_kirana" ? "Opening..." : "Open →"}
            </span>
          </button>

          <button
            type="button"
            disabled={loadingProfile !== null}
            onClick={() => openShop("gupta_provision")}
            className="w-full flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--border)] text-[var(--foreground)] px-4 py-3.5 text-left transition-colors min-h-[56px] disabled:opacity-60"
          >
            <div>
              <div className="text-sm font-semibold">Gupta Provision Store (Shop B)</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Anita Gupta · Isolated Shop B DB (Rice, Chai, Amit)
              </div>
            </div>
            <span className="text-xs font-semibold shrink-0 ml-2">
              {loadingProfile === "gupta_provision" ? "Opening..." : "Open →"}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)] text-xs text-[var(--text-secondary)]">
          <ShieldCheck className="h-4 w-4 text-[var(--success)] shrink-0" aria-hidden="true" />
          <span>Signed HTTP-only session · Database-per-shop tenant isolation</span>
        </div>
      </div>
    </div>
  );
}
