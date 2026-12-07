import React from "react";
import { CheckCircle2, Mic, ShieldCheck, Users } from "lucide-react";

/**
 * Honest UI preview of the actual BhashaBahi counter & ledger workflow.
 * Uses the exact same layout and integer-paise formatting as the live app.
 */
export function ProductPreview() {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-elevated)] overflow-hidden">
      {/* Window Chrome */}
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--primary)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--foreground)]">
            BhashaBahi Counter Preview · Sample Shop
          </span>
        </div>
        <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-foreground)]">
          Explicit Confirmation
        </span>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        {/* Step 1: Editable Transcript */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary)]">
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              Editable Transcript (Hinglish / Hindi / English)
            </span>
            <span>Edit anytime before billing</span>
          </div>
          <p className="text-sm font-medium text-[var(--foreground)]">
            &ldquo;Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya.
            Ravi ne 100 cash diya, baaki udhaar.&rdquo;
          </p>
        </div>

        {/* Step 2: Deterministic Bill Preview */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Bill Preview (Before Saving)
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--success)]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Customer: Ravi
            </span>
          </div>

          <div className="divide-y divide-[var(--border)] text-sm">
            <div className="py-1.5 flex justify-between">
              <span>Atta (5kg Packet) &times; 2</span>
              <span className="font-semibold tabular-nums">₹120</span>
            </div>
            <div className="py-1.5 flex justify-between">
              <span>Cooking Oil (1L) &times; 1</span>
              <span className="font-semibold tabular-nums">₹180</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-lg bg-[var(--surface-muted)] p-3 text-center">
            <div>
              <div className="text-[11px] text-[var(--text-secondary)]">Bill Total</div>
              <div className="text-base font-bold tabular-nums">₹300</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--text-secondary)]">Cash Paid</div>
              <div className="text-base font-bold tabular-nums text-[var(--success)]">₹100</div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--text-secondary)]">New Udhaar</div>
              <div className="text-base font-bold tabular-nums text-[var(--warning)]">₹200</div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <ShieldCheck className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
              Nothing saves until you confirm
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-foreground)]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Confirm Sale
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
