"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PublicLayout } from "@/components/ui/PublicLayout";
import { DemoSessionGate } from "@/components/auth/DemoSessionGate";

export default function LoginPage() {
  const router = useRouter();
  const [demoAuthAllowed, setDemoAuthAllowed] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data.authenticated) {
          router.replace("/dashboard");
          return;
        }
        setDemoAuthAllowed(Boolean(data.demoAuthAllowed));
        setChecking(false);
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        {checking ? (
          <div className="py-16 text-center text-sm text-[var(--text-secondary)]">
            Checking session...
          </div>
        ) : (
          <div className="space-y-4">
            <DemoSessionGate
              demoAuthAllowed={demoAuthAllowed}
              onAuthenticated={() => router.push("/dashboard")}
            />
            <p className="text-center text-sm text-[var(--text-secondary)]">
              New to BhashaBahi?{" "}
              <Link href="/signup" className="font-semibold text-[var(--primary)] hover:underline">
                Start your 30-day free trial
              </Link>
            </p>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
