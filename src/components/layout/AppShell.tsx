"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  History,
  Home,
  Mic,
  Package,
  Settings,
  Users,
} from "lucide-react";
import { UniversalVoiceAssistant } from "@/components/voice/UniversalVoiceAssistant";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today's Hisaab", shortLabel: "Hisaab", icon: Home },
  { href: "/voice", label: "Voice Counter", shortLabel: "Voice", icon: Mic },
  { href: "/customers", label: "Customers / Khata", shortLabel: "Khata", icon: Users },
  { href: "/stock", label: "Stock", shortLabel: "Stock", icon: Package },
  { href: "/transactions", label: "Transactions", shortLabel: "History", icon: History },
  { href: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
] as const;

export function AppShell({
  shopName,
  userName,
  children,
}: {
  shopName: string;
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg)] text-[var(--foreground)]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:shrink-0 border-r border-[var(--border)] bg-[var(--surface)]">
        <div className="p-5 border-b border-[var(--border)]">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-base font-bold tracking-tight">BhashaBahi</div>
              <div className="text-xs text-[var(--text-secondary)]">Speak the sale. Know the hisaab.</div>
            </div>
          </Link>
        </div>

        <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-muted)]">
          <div className="text-xs font-medium text-[var(--text-secondary)]">Active Shop</div>
          <div className="text-sm font-semibold truncate">{shopName}</div>
          <div className="text-xs text-[var(--text-secondary)] truncate">{userName}</div>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px] ${
                  active
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border)] text-xs text-[var(--text-secondary)]">
          Speak naturally · Confirm before saving
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)]">
        <Link href="/dashboard" className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)]">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight">BhashaBahi</div>
            <div className="text-xs text-[var(--text-secondary)] truncate">{shopName}</div>
          </div>
        </Link>
        <Link
          href="/voice"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-3 py-2 text-xs font-semibold min-h-[40px]"
        >
          <Mic className="h-4 w-4" aria-hidden="true" />
          <span>Voice Sale</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-24 md:pb-8">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 md:py-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (always with text labels, never icon-only) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 border-t border-[var(--border)] bg-[var(--surface)] grid grid-cols-5"
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center py-2 px-1 text-[11px] font-medium min-h-[56px] ${
                active
                  ? "text-[var(--primary)] font-semibold"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Icon className="h-5 w-5 mb-0.5" aria-hidden="true" />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Global Universal Voice Assistant accessible from every screen */}
      <UniversalVoiceAssistant />
    </div>
  );
}
