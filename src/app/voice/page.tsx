"use client";

import React from "react";
import { ArrowUpRight, BookOpen, Boxes, Mic, RotateCcw, Sparkles } from "lucide-react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";

const COMMANDS = [
  {
    label: "Record a sale",
    detail: "Bill, cash and udhaar",
    icon: BookOpen,
    transcript: "Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.",
  },
  {
    label: "Record a repayment",
    detail: "Update a customer’s khata",
    icon: RotateCcw,
    transcript: "Ravi ne pichhle udhar ke 100 rupaye cash diye.",
  },
  {
    label: "Receive stock",
    detail: "Add a stock movement",
    icon: Boxes,
    transcript: "Aaj 24 atta packet aaye, stock mein add karo.",
  },
  {
    label: "Ask the shop",
    detail: "Daily hisaab or stock check",
    icon: Sparkles,
    transcript: "Aaj kitni bikri hui?",
  },
];

function CommandDesk() {
  const openAssistant = (transcript = "") => {
    window.dispatchEvent(new CustomEvent("bhashabahi:open-assistant", { detail: transcript }));
  };

  return (
    <main className="space-y-6">
      <section className="relative overflow-hidden rounded-[28px] bg-[#123b31] p-6 text-white sm:p-9">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[36px] border-white/5" aria-hidden="true" />
        <div className="relative max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d9f5b8]">
            <span className="h-2 w-2 rounded-full bg-[#b7e879]" /> THE SHOP COUNTER
          </div>
          <h1 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.08]">
            Your shop runs on conversation.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-white/75 sm:text-base">
            Speak or type what happened. BhashaBahi prepares the entry, shows the numbers, and waits for your confirmation before saving.
          </p>
          <button type="button" onClick={() => openAssistant()} className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#c6f17e] px-5 py-3 text-sm font-bold text-[#153a2d] shadow-sm transition hover:bg-[#d5f69a]">
            <Mic className="h-4 w-4" aria-hidden="true" /> Open voice counter <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="mt-3 text-xs text-white/55">Hindi, English, or Hinglish · Review before every save</p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Start with what happened</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Choose an example to open it in the command desk. Edit it before processing.</p>
          </div>
          <span className="hidden rounded-full bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] sm:inline">No changes until you confirm</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {COMMANDS.map(({ label, detail, icon: Icon, transcript }) => (
            <button key={label} type="button" onClick={() => openAssistant(transcript)} className="group flex min-h-24 items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[#7cae64] hover:shadow-md">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf5e5] text-[#315d3c]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="mt-1 block text-sm text-[var(--text-secondary)]">{detail}</span></span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition group-hover:text-[#315d3c]" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-3 sm:p-5">
        <div><div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">01 · Say it</div><p className="mt-1 text-sm">Use browser speech, Wispr Flow dictation, or type.</p></div>
        <div><div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">02 · Check it</div><p className="mt-1 text-sm">Resolve unclear names, quantities, and amounts.</p></div>
        <div><div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">03 · Save it</div><p className="mt-1 text-sm">Confirm once; see the persisted result.</p></div>
      </section>
    </main>
  );
}

export default function VoicePage() {
  return <AuthenticatedPageShell>{() => <CommandDesk />}</AuthenticatedPageShell>;
}
