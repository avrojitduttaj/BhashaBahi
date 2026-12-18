import React from "react";
import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandMark size="md" showTagline />
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Practical, ledger-first digital bookkeeping for Indian kirana and independent retail
              shopkeepers.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/features" className="hover:text-[var(--primary)] hover:underline">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-[var(--primary)] hover:underline">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-[var(--primary)] hover:underline">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/demo" className="hover:text-[var(--primary)] hover:underline">
                  Interactive Demo
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Support
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/about" className="hover:text-[var(--primary)] hover:underline">
                  About BhashaBahi
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[var(--primary)] hover:underline">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[var(--primary)] hover:underline">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[var(--primary)] hover:underline">
                  Shopkeeper Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Legal &amp; Policies
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/terms" className="hover:text-[var(--primary)] hover:underline">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[var(--primary)] hover:underline">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-[var(--primary)] hover:underline">
                  Cancellation &amp; Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} BhashaBahi. Built for Indian shopkeepers.</p>
          <p>Integer-paise ledger &middot; Isolated per-shop databases &middot; No hidden charges</p>
        </div>
      </div>
    </footer>
  );
}
