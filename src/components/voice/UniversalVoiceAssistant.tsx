"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import type { AssistantInterpretResponse } from "@/lib/assistant/router";
import { formatINR } from "@/lib/money/paise";
import { SPEECH_LANGUAGES, type SpeechLanguageTag } from "@/lib/voice/speech-languages";

type AssistantState =
  | "ready"
  | "listening"
  | "understanding"
  | "clarification"
  | "preview"
  | "executing"
  | "success"
  | "error";

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function UniversalVoiceAssistant() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<AssistantState>("ready");
  const [speechLanguage, setSpeechLanguage] = useState<SpeechLanguageTag>("hi-IN");
  const [transcript, setTranscript] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [response, setResponse] = useState<AssistantInterpretResponse | null>(null);
  const [clarifications, setClarifications] = useState<Record<string, unknown>>({});
  const [clarifyInput, setClarifyInput] = useState("");
  const [cashRupees, setCashRupees] = useState("0");
  const [saleIdempotencyKey, setSaleIdempotencyKey] = useState("");
  const [execResult, setExecResult] = useState<Record<string, unknown> | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const startCaptureRef = useRef<(language?: SpeechLanguageTag) => void>(() => {});
  const interpretRef = useRef<(spokenTranscript?: string) => void>(() => {});
  const capturedTranscriptRef = useRef("");
  const autoInterpretSpeechRef = useRef(false);

  useEffect(() => {
    const openAssistant = (event: Event) => {
      const detail = (event as CustomEvent<string | { transcript?: string; startListening?: boolean; language?: SpeechLanguageTag }>).detail;
      const initialTranscript = typeof detail === "string" ? detail : detail?.transcript ?? "";
      setTranscript(initialTranscript);
      setResponse(null);
      setClarifications({});
      setErrorMsg(null);
      setState("ready");
      if (typeof detail === "object" && detail?.language) setSpeechLanguage(detail.language);
      setOpen(true);
      if (typeof detail === "object" && detail?.startListening) startCaptureRef.current(detail.language);
    };
    window.addEventListener("bhashabahi:open-assistant", openAssistant);
    return () => window.removeEventListener("bhashabahi:open-assistant", openAssistant);
  }, []);

  const resetAssistant = () => {
    autoInterpretSpeechRef.current = false;
    recognitionRef.current?.stop();
    setState("ready");
    setTranscript("");
    setErrorMsg(null);
    setResponse(null);
    setClarifications({});
    setClarifyInput("");
    setExecResult(null);
  };

  const cancelProposal = () => {
    autoInterpretSpeechRef.current = false;
    setState("ready");
    setResponse(null);
    setClarifications({});
    setErrorMsg(null);
  };

  const startCapture = (languageOverride?: SpeechLanguageTag) => {
    setErrorMsg(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setState("error");
      setErrorMsg("Browser speech recognition unavailable. Use Wispr Flow desktop dictation or type below.");
      return;
    }

    const rec = new SpeechCtor();
    rec.lang = languageOverride ?? speechLanguage;
    rec.interimResults = true;
    rec.continuous = false;
    recognitionRef.current = rec;
    capturedTranscriptRef.current = "";
    autoInterpretSpeechRef.current = true;
    rec.onresult = (ev) => {
      let txt = "";
      for (let i = 0; i < ev.results.length; i++) {
        txt += ev.results[i]?.[0]?.transcript ?? "";
      }
      capturedTranscriptRef.current = txt.trim();
      setTranscript(txt.trim());
    };
    rec.onerror = (ev) => {
      autoInterpretSpeechRef.current = false;
      setState("error");
      setErrorMsg(`Speech error (${ev.error}). You can edit the transcript manually.`);
    };
    rec.onend = () => {
      const spoken = autoInterpretSpeechRef.current ? capturedTranscriptRef.current : "";
      autoInterpretSpeechRef.current = false;
      if (spoken) interpretRef.current(spoken);
      else setState((prev) => (prev === "listening" ? "ready" : prev));
    };
    setState("listening");
    try {
      rec.start();
    } catch {
      autoInterpretSpeechRef.current = false;
      setState("error");
      setErrorMsg("Could not start the microphone. Check browser permission, or use Wispr Flow or text.");
    }
  };
  startCaptureRef.current = startCapture;

  const stopCapture = () => {
    recognitionRef.current?.stop();
    setState("ready");
  };

  const interpret = async (
    overrideClarifications?: Record<string, unknown>,
    transcriptOverride?: string
  ) => {
    const clean = (transcriptOverride ?? transcript).trim();
    if (!clean) {
      setState("error");
      setErrorMsg("Transcript is empty. Please speak or type a command.");
      return;
    }

    setErrorMsg(null);
    setState("understanding");
    const nextClar = overrideClarifications ?? clarifications;

    try {
      const res = await fetch("/api/assistant/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: clean, clarifications: nextClar }),
      });
      const data = (await res.json()) as AssistantInterpretResponse & { error?: string };
      if (!res.ok) {
        setState("error");
        setErrorMsg(data.error ?? "Could not understand command.");
        return;
      }

      setResponse(data);

      if (data.kind === "clarification") {
        setClarifyInput("");
        setState("clarification");
      } else if (data.kind === "sale_proposal") {
        setCashRupees(String(data.proposal.cashReceivedPaise / 100));
        setSaleIdempotencyKey(crypto.randomUUID());
        if (data.proposal.status === "needs_clarification") {
          setState("clarification");
        } else {
          setState("preview");
        }
      } else if (data.kind === "confirmation") {
        setState("preview");
      } else {
        setState("success");
      }
    } catch {
      setState("error");
      setErrorMsg("Failed to connect to assistant API.");
    }
  };
  interpretRef.current = (spokenTranscript) => { void interpret(undefined, spokenTranscript); };

  const executeMutation = async () => {
    if (!response) return;
    setState("executing");
    setErrorMsg(null);

    try {
      let payload: unknown;
      if (response.kind === "confirmation") {
        payload = response.executePayload;
      } else if (response.kind === "sale_proposal") {
        const enteredCash = Number.parseFloat(cashRupees);
        const cashPaise = Math.round((Number.isFinite(enteredCash) ? enteredCash : 0) * 100);
        if (cashPaise < 0 || cashPaise > response.proposal.billTotalPaise) {
          setState("preview");
          setErrorMsg(`Cash must be between ₹0 and ${formatINR(response.proposal.billTotalPaise)}. Correct the amount before confirming.`);
          return;
        }
        payload = {
          type: "create_sale",
          idempotencyKey: saleIdempotencyKey,
          transcript: response.proposal.transcript,
          customerId: response.proposal.customer?.id ?? null,
          items: response.proposal.items.map((it) => ({
            productId: it.productId,
            quantity: it.quantity,
            pricingMode: it.pricingMode,
            unitPricePaise: it.unitPricePaise ?? undefined,
            lineTotalPaise: it.lineTotalPaise,
          })),
          cashReceivedPaise: cashPaise,
          creditCreatedPaise: response.proposal.billTotalPaise - cashPaise,
        };
      } else {
        return;
      }

      const res = await fetch("/api/assistant/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setState("preview");
        setErrorMsg(data.error ?? "Operation failed and was rolled back.");
        return;
      }

      setExecResult(data as Record<string, unknown>);
      setState("success");
      window.dispatchEvent(new CustomEvent("bhashabahi:data-updated"));
      router.refresh();
    } catch {
      setState("preview");
      setErrorMsg("Network error while saving. Retrying is safe (idempotency protected).");
    }
  };

  return (
    <>
      {/* Global Entry Point */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Universal Voice Assistant"
        className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-30 inline-flex items-center gap-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-3 text-sm font-semibold shadow-lg min-h-[48px]"
      >
        <Mic className="h-5 w-5" aria-hidden="true" />
        <span>Voice Assistant</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="BhashaBahi Universal Voice Assistant"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-lg font-bold">BhashaBahi Voice Assistant</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Sales · Khata · Repayments · Stock · Daily Hisaab · Bills
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Voice Assistant"
                className="rounded-lg p-2 hover:bg-[var(--surface-muted)] min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* State Pill */}
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--foreground)]">
                State:{" "}
                {state === "ready" && "Ready to listen"}
                {state === "listening" && "Sun raha hoon... (Listening)"}
                {state === "understanding" && "Understanding command..."}
                {state === "clarification" && "Clarification required"}
                {state === "preview" && "Waiting for confirmation"}
                {state === "executing" && "Executing operation..."}
                {state === "success" && "Completed"}
                {state === "error" && "Error"}
              </span>
              <span>Wispr Flow dictation or browser speech</span>
            </div>

            {/* Mic + Transcript */}
            {state !== "success" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={state === "listening" ? stopCapture : () => startCapture()}
                    disabled={state === "understanding" || state === "executing"}
                    aria-label={state === "listening" ? "Stop browser speech recognition" : "Start browser speech recognition"}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold min-h-[44px] ${
                      state === "listening"
                        ? "bg-[var(--danger)] text-white"
                        : "bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)]"
                    } disabled:opacity-50`}
                  >
                    {state === "listening" ? (
                      <>
                        <MicOff className="h-4 w-4" aria-hidden="true" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" aria-hidden="true" />
                        <span>Browser speech</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void interpret()}
                    disabled={!transcript.trim() || state === "understanding" || state === "executing"}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--border)] px-4 py-2.5 text-sm font-semibold min-h-[44px] disabled:opacity-50"
                  >
                    {state === "understanding" ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>Understand entry</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <label htmlFor="ua-speech-language" className="text-xs font-medium text-[var(--text-secondary)]">Speak in</label>
                  <select id="ua-speech-language" value={speechLanguage} onChange={(event) => setSpeechLanguage(event.target.value as SpeechLanguageTag)} className="min-h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold">
                    {SPEECH_LANGUAGES.map(({ tag, label }) => <option key={tag} value={tag}>{label}</option>)}
                  </select>
                </div>

                <textarea
                  rows={2}
                  aria-label="Voice transcript"
                  value={transcript}
                  onChange={(e) => {
                    setTranscript(e.target.value);
                    setClarifications({});
                    setResponse(null);
                  }}
                  placeholder='Try: "Aaj kitni bikri hui?", "Ravi ne ₹100 udhaar wapas kiya", "Toor dal ka stock kitna bacha hai?"'
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-sm"
                />
                <p className="text-xs leading-5 text-[var(--text-secondary)]">Browser speech is understood automatically when you finish. For Wispr Flow, choose your language in Flow, focus this field, dictate, review the text, then tap “Understand entry.” Speech-language availability and mixed-language accuracy depend on the speech engine.</p>
                <div className="flex flex-wrap gap-2" aria-label="Example commands">
                  {[
                    "Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.",
                    "Ravi ne pichhle udhar ke 100 rupaye cash diye.",
                    "Aaj 24 atta packet aaye, stock mein add karo.",
                    "Aaj kitni bikri hui?",
                  ].map((example, index) => (
                    <button key={example} type="button" onClick={() => { setTranscript(example); setResponse(null); setClarifications({}); setErrorMsg(null); setState("ready"); }} className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-left text-[11px] font-medium hover:border-[var(--primary)]">
                      {index === 0 ? "Sample sale" : index === 1 ? "Repayment" : index === 2 ? "Stock-in" : "Today’s hisaab"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[var(--danger)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--danger)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Clarification UI */}
            {state === "clarification" && response?.kind === "clarification" && (
              <div className="rounded-xl border border-[var(--warning)] bg-[var(--surface-muted)] p-4 space-y-3">
                <div className="text-xs font-bold uppercase text-[var(--warning)]">
                  {response.intentLabel}
                </div>
                <p className="text-sm font-medium">{response.prompt}</p>

                {response.inputType === "select" && response.options && (
                  <div className="flex flex-wrap gap-2">
                    {response.options.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          const next = { ...clarifications, [response.clarificationKey]: opt.value };
                          setClarifications(next);
                          void interpret(next);
                        }}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] px-3 py-2 text-xs font-medium min-h-[40px]"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {response.inputType !== "select" && (
                  <div className="flex gap-2">
                    <input
                      type={response.inputType}
                      value={clarifyInput}
                      onChange={(e) => setClarifyInput(e.target.value)}
                      className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const parsedNumber = Number.parseFloat(clarifyInput);
                        const val =
                          response.inputType === "number"
                            ? Number.isFinite(parsedNumber) ? parsedNumber : undefined
                            : clarifyInput.trim();
                        const next = { ...clarifications, [response.clarificationKey]: val };
                        setClarifications(next);
                        void interpret(next);
                      }}
                      className="rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2 text-xs font-semibold min-h-[40px]"
                    >
                      Continue
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Sale Proposal Clarification */}
            {state === "clarification" && response?.kind === "sale_proposal" && (
              <div className="rounded-xl border border-[var(--warning)] bg-[var(--surface-muted)] p-4 space-y-3">
                <div className="text-xs font-bold uppercase text-[var(--warning)]">Clarification</div>
                {response.proposal.clarifications.map((q) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-sm font-medium">{q.prompt}</p>
                    {q.options && (
                      <div className="flex flex-wrap gap-2">
                        {q.options.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              const next = {
                                ...clarifications,
                                ...(q.kind === "customer" ? { customerId: opt.value } : {}),
                                ...(q.kind === "product"
                                  ? {
                                      productSelections: {
                                        ...((clarifications.productSelections as Record<string, string>) ?? {}),
                                        [q.targetKey]: opt.value,
                                      },
                                    }
                                  : {}),
                                ...(q.kind === "price_meaning"
                                  ? {
                                      priceMeanings: {
                                        ...((clarifications.priceMeanings as Record<string, string>) ?? {}),
                                        [q.targetKey]: opt.value,
                                      },
                                    }
                                  : {}),
                              };
                              setClarifications(next);
                              void interpret(next);
                            }}
                            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium min-h-[40px]"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Confirmation Preview (Non-Sale Mutations) */}
            {(state === "preview" || state === "executing") && response?.kind === "confirmation" && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 space-y-3">
                <div className="text-xs font-bold text-[var(--primary)]">{response.intentLabel}</div>
                <h3 className="text-base font-bold">{response.title}</h3>
                <div className="space-y-1.5 text-sm">
                  {response.summaryRows.map((r, i) => (
                    <div key={i} className="flex justify-between gap-2">
                      <span className="text-[var(--text-secondary)]">{r.label}</span>
                      <span className="font-semibold tabular-nums">{r.value}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    disabled={state === "executing"}
                    onClick={() => void executeMutation()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{state === "executing" ? "Saving..." : "Confirm"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={state === "executing"}
                    onClick={cancelProposal}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium min-h-[44px]"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            )}

            {/* Confirmation Preview (Sale Proposal) */}
            {(state === "preview" || state === "executing") && response?.kind === "sale_proposal" && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[var(--primary)]">Sale Preview</span>
                  {response.proposal.customer && (
                    <span className="text-xs font-semibold">{response.proposal.customer.name}</span>
                  )}
                </div>
                <div className="space-y-1 text-sm">
                  {response.proposal.items.map((it) => (
                    <div key={it.itemKey} className="flex justify-between">
                      <span>
                        {it.productName} × {it.quantity} {it.unit}
                        {it.pricingMode === "line_total" && it.unitPricePaise !== null && (
                          <span className="block text-[11px] text-[var(--text-secondary)]">{formatINR(it.unitPricePaise)} each · combined price stated</span>
                        )}
                      </span>
                      <span className="font-semibold tabular-nums">{formatINR(it.lineTotalPaise)}</span>
                    </div>
                  ))}
                  <div className="border-t border-[var(--border)] pt-1.5 flex justify-between font-bold">
                    <span>Bill Total</span>
                    <span className="tabular-nums">{formatINR(response.proposal.billTotalPaise)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                    <span>Cash received</span><span>{formatINR(Math.max(0, Math.round((Number.parseFloat(cashRupees) || 0) * 100)))}</span>
                  </div>
                  <div className="flex justify-between text-xs text-[var(--warning)]">
                    <span>Customer credit</span><span>{formatINR(Math.max(0, response.proposal.billTotalPaise - Math.round((Number.parseFloat(cashRupees) || 0) * 100)))}</span>
                  </div>
                  <div className="border-t border-[var(--border)] pt-2 space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">Stock after sale</div>
                    {response.proposal.items.map((it) => (
                      <div key={`stock-${it.itemKey}`} className="flex justify-between text-xs">
                        <span>{it.productName}</span>
                        <span>{it.availableStock} → {it.availableStock - it.quantity} {it.unit}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <label htmlFor="ua-cash-input" className="text-xs font-medium text-[var(--success)]">
                      Cash Received (₹)
                    </label>
                    <input
                      id="ua-cash-input"
                      type="number"
                      min={0}
                      max={response.proposal.billTotalPaise / 100}
                      value={cashRupees}
                      onChange={(e) => setCashRupees(e.target.value)}
                      className="w-28 rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-right text-sm font-semibold tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={state === "executing"}
                    onClick={() => void executeMutation()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{state === "executing" ? "Saving..." : "Confirm Sale"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={state === "executing"}
                    onClick={cancelProposal}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm font-medium min-h-[44px]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Read-Only Answer OR Committed Mutation Success */}
            {state === "success" && (
              <div className="rounded-xl border border-[var(--success)] bg-[var(--surface-muted)] p-4 space-y-3">
                {response?.kind === "answer" ? (
                  <>
                    <div className="text-xs font-bold text-[var(--primary)]">{response.intentLabel}</div>
                    <h3 className="text-base font-bold">{response.title}</h3>
                    <p className="text-sm">{response.summary}</p>
                    {response.rows.length > 0 && (
                      <div className="space-y-1.5 border-t border-[var(--border)] pt-2 text-sm">
                        {response.rows.map((r, i) => (
                          <div key={i} className="flex justify-between gap-2">
                            <span className="text-[var(--text-secondary)]">{r.label}</span>
                            <span className="font-semibold tabular-nums">{r.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-[var(--success)] font-bold text-base">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      <span>Saved Successfully</span>
                    </div>
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm space-y-1.5">
                      {execResult?.type === "create_sale" && <>
                        <p><strong>Bill:</strong> {String(execResult.referenceCode ?? "Saved")}</p>
                        <p><strong>Total:</strong> {formatINR(Number(execResult.billTotalPaise ?? 0))}</p>
                        <p><strong>Cash:</strong> {formatINR(Number(execResult.cashReceivedPaise ?? 0))} <span className="px-1">·</span> <strong>Udhaar:</strong> {formatINR(Number(execResult.creditCreatedPaise ?? 0))}</p>
                        {typeof execResult.newCustomerBalancePaise === "number" && <p><strong>Customer balance:</strong> {formatINR(execResult.newCustomerBalancePaise)}</p>}
                      </>}
                      {execResult?.type === "record_repayment" && <>
                        <p><strong>Customer:</strong> {String(execResult.customerName ?? "Customer")}</p>
                        <p><strong>Received:</strong> {formatINR(Number(execResult.amountPaise ?? 0))}</p>
                        <p><strong>Remaining dues:</strong> {formatINR(Number(execResult.remainingBalancePaise ?? 0))}</p>
                      </>}
                      {execResult?.type === "add_stock" && <>
                        <p><strong>Product:</strong> {String(execResult.productName ?? "Product")}</p>
                        <p><strong>Added:</strong> +{String(execResult.quantityDelta ?? 0)} {String(execResult.unit ?? "")}</p>
                        <p><strong>New stock:</strong> {String(execResult.newStockQuantity ?? "—")} {String(execResult.unit ?? "")}</p>
                      </>}
                      {!(["create_sale", "record_repayment", "add_stock"].includes(String(execResult?.type))) && <p>{String(execResult?.type ?? "Your update")} has been saved.</p>}
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={resetAssistant}
                  className="rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2 text-sm font-semibold min-h-[44px]"
                >
                  Ask Another Command
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
