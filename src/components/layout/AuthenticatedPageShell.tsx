"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DemoSessionGate } from "@/components/auth/DemoSessionGate";
import { AppShell } from "./AppShell";

interface SessionInfo {
  authenticated: boolean;
  demoAuthAllowed?: boolean;
  user?: { id: string; displayName: string; email?: string };
  shop?: { id: string; name: string; role: string };
}

export function AuthenticatedPageShell({
  children,
}: {
  children: (session: {
    shopName: string;
    userName: string;
    shopId: string;
    role: string;
    demoAuthAllowed: boolean;
    refreshSession: () => void;
  }) => React.ReactNode;
}) {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      const data = (await res.json()) as SessionInfo;
      setSession(data);
    } catch {
      setSession({ authenticated: false, demoAuthAllowed: false });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-sm text-[var(--text-secondary)]">
        Loading BhashaBahi...
      </div>
    );
  }

  if (!session?.authenticated || !session.shop || !session.user) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--foreground)] py-8">
        <DemoSessionGate
          demoAuthAllowed={Boolean(session?.demoAuthAllowed)}
          onAuthenticated={() => void loadSession()}
        />
      </div>
    );
  }

  return (
    <AppShell shopName={session.shop.name} userName={session.user.displayName}>
      {children({
        shopName: session.shop.name,
        userName: session.user.displayName,
        shopId: session.shop.id,
        role: session.shop.role,
        demoAuthAllowed: Boolean(session.demoAuthAllowed),
        refreshSession: () => void loadSession(),
      })}
    </AppShell>
  );
}
