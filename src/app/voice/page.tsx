"use client";

import React, { useState } from "react";
import { ArrowUpRight, BookOpen, Boxes, Mic, RotateCcw, Sparkles } from "lucide-react";
import { AuthenticatedPageShell } from "@/components/layout/AuthenticatedPageShell";
import { SPEECH_LANGUAGES, type SpeechLanguageTag } from "@/lib/voice/speech-languages";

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
  const [voiceLanguage, setVoiceLanguage] = useState<SpeechLanguageTag>("hi-IN");
  const openAssistant = (transcript = "", startListening = false, language = voiceLanguage) => {
    window.dispatchEvent(new CustomEvent("bhashabahi:open-assistant", { detail: { transcript, startListening, language } }));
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
            Say what happened in your own language. BhashaBahi prepares the entry, shows the numbers, and waits for your confirmation before saving.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <label htmlFor="voice-entry-language" className="sr-only">Choose the language you will speak</label>
            <select id="voice-entry-language" value={voiceLanguage} onChange={(event) => setVoiceLanguage(event.target.value as SpeechLanguageTag)} className="min-h-14 rounded-xl border border-white/20 bg-white px-4 py-3 text-sm font-semibold text-[#153a2d]">
              {SPEECH_LANGUAGES.map(({ tag, label }) => <option key={tag} value={tag}>{label}</option>)}
            </select>
            <button type="button" onClick={() => openAssistant("", true)} className="inline-flex min-h-14 items-center gap-3 rounded-xl bg-[#c6f17e] px-6 py-3.5 text-base font-bold text-[#153a2d] shadow-sm transition hover:bg-[#d5f69a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <Mic className="h-5 w-5" aria-hidden="true" /> Tap to speak your entry <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-3 text-xs text-white/70">Choose your language, then speak · The entry is understood when you finish · Review before saving</p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Start with what happened</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Prefer a guided backup? Choose an example, edit it, and then process it.</p>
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
