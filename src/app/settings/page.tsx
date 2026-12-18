"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CreditCard, LogOut } from "lucide-react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import { useTheme, type ThemePreference } from "@/components/layout/ThemeProvider";

function SettingsContent({
  shopId,
  shopName,
  role,
  userName,
  demoAuthAllowed,
  refreshSession,
}: {
  shopId: string;
  shopName: string;
  role: string;
  userName: string;
  demoAuthAllowed: boolean;
  refreshSession: () => void;
}) {
  const { preference, setPreference } = useTheme();
  const [switching, setSwitching] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchShop = async (profile: "sharma_kirana" | "gupta_provision") => {
    setSwitching(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error ?? "Failed to switch shop.");
        return;
      }
      refreshSession();
    } finally {
      setSwitching(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    setError(null);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      refreshSession();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Appearance, active session, and shop counter settings.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[var(--danger)] p-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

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

      {/* Session Info & Sign Out */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-base font-bold">Subscription &amp; Billing</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          View your 30-day free trial countdown, choose Starter (₹99/mo) or Plus (₹199/mo), and
          download invoices.
        </p>
        <Link
          href="/settings/billing"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px]"
        >
          <CreditCard className="h-4 w-4" aria-hidden="true" />
          <span>Manage Subscription &amp; Billing</span>
        </Link>
      </section>

      {/* Session Info & Sign Out */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-base font-bold">Active Session</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Signed in as <strong>{userName}</strong> ({role}) at <strong>{shopName}</strong> ({shopId}).
        </p>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void handleLogout()}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--danger)] px-4 py-2.5 text-sm font-semibold text-[var(--danger)] hover:bg-[var(--surface-muted)] min-h-[44px] disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </section>

      {/* Multi-Tenant Shop Switcher (dev/demo only) */}
      {demoAuthAllowed && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h2 className="text-base font-bold">Active Shop Counter (Database-per-Shop Demo)</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Switching shops issues a new signed session and routes queries to that shop&apos;s isolated
            PostgreSQL database.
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
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AuthenticatedPageShell>
      {({ shopId, shopName, role, userName, demoAuthAllowed, refreshSession }) => (
        <SettingsContent
          shopId={shopId}
          shopName={shopName}
          role={role}
          userName={userName}
          demoAuthAllowed={demoAuthAllowed}
          refreshSession={refreshSession}
        />
      )}
    </AuthenticatedPageShell>
  );
}
