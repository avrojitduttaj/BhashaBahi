"use client";

import React, { useState } from "react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import { useTheme, type ThemePreference } from "@/components/layout/ThemeProvider";

function SettingsContent({
  shopId,
  shopName,
  refreshSession,
}: {
  shopId: string;
  shopName: string;
  refreshSession: () => void;
}) {
  const { preference, setPreference } = useTheme();
  const [switching, setSwitching] = useState(false);

  const switchShop = async (profile: "sharma_kirana" | "gupta_provision") => {
    setSwitching(true);
    try {
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      refreshSession();
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Theme preference and multi-tenant demo shop switcher.
        </p>
      </div>

      {/* Theme Selector */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-base font-bold">Appearance</h2>
        <div className="flex flex-wrap gap-2">
          {(["light", "dark", "system"] as ThemePreference[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setPreference(opt)}
              aria-pressed={preference === opt}
              className={`rounded-lg px-4 py-2.5 text-sm font-medium capitalize min-h-[44px] border ${
                preference === opt
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]"
                  : "bg-[var(--surface-muted)] text-[var(--foreground)] border-[var(--border)]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </section>

      {/* Multi-Tenant Shop Switcher */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-base font-bold">Active Shop Counter (Database-per-Shop Demo)</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Currently connected to: <strong>{shopName}</strong> ({shopId}). Switching shops issues a new
          signed session and routes queries to that shop&apos;s isolated PostgreSQL database.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={switching || shopId === "shop_a"}
            onClick={() => void switchShop("sharma_kirana")}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm font-medium min-h-[44px] disabled:opacity-50"
          >
            Sharma Kirana Store (Shop A)
          </button>
          <button
            type="button"
            disabled={switching || shopId === "shop_b"}
            onClick={() => void switchShop("gupta_provision")}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm font-medium min-h-[44px] disabled:opacity-50"
          >
            Gupta Provision Store (Shop B)
          </button>
        </div>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AuthenticatedPageShell>
      {({ shopId, shopName, refreshSession }) => (
        <SettingsContent shopId={shopId} shopName={shopName} refreshSession={refreshSession} />
      )}
    </AuthenticatedPageShell>
  );
}
