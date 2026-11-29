"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { ClarificationQuestion, SaleProposalResult } from "@/lib/business/sale-calculator";
import type { InterpretCommandResponse } from "@/lib/commands/interpreter";
import type { ConfirmedSaleResult } from "@/lib/db/types";
import { formatINR } from "@/lib/money/paise";
import type { VoiceInputStatus, VoiceProviderStatus, VoiceSource } from "@/lib/voice/types";
import { encodePcm16WavBase64, resampleTo16kHz } from "@/lib/voice/wav-encoder";

const SAMPLE_COMMAND =
  "Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.";

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceCounterClient() {
  const [providerStatus, setProviderStatus] = useState<VoiceProviderStatus | null>(null);
  const [browserSpeechSupported, setBrowserSpeechSupported] = useState(false);

  const [status, setStatus] = useState<VoiceInputStatus>("idle");
  const [activeSource, setActiveSource] = useState<VoiceSource>("manual");
  const [transcript, setTranscript] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const [proposal, setProposal] = useState<SaleProposalResult | null>(null);
  const [clarificationsState, setClarificationsState] = useState<{
    customerId?: string;
    productSelections: Record<string, string>;
    priceMeanings: Record<string, "line_total" | "unit_price">;
  }>({ productSelections: {}, priceMeanings: {} });

  const [cashRupeesInput, setCashRupeesInput] = useState<string>("0");
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const [confirmedResult, setConfirmedResult] = useState<ConfirmedSaleResult | null>(null);

  // Refs for audio capture
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pcmChunksRef = useRef<Float32Array[]>([]);

  useEffect(() => {
    fetch("/api/voice/status")
      .then((r) => r.json())
      .then((d: VoiceProviderStatus) => setProviderStatus(d))
      .catch(() => {});

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setBrowserSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  const stopMediaStreams = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  // Start Wispr Flow PCM WAV recording
  const startWisprRecording = async () => {
    setErrorMessage(null);
    setInfoNotice(null);
    setStatus("permission_request");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      pcmChunksRef.current = [];

      processor.onaudioprocess = (e) => {
        const channel = e.inputBuffer.getChannelData(0);
        pcmChunksRef.current.push(new Float32Array(channel));
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);
      setActiveSource("wispr-flow");
      setStatus("listening");
    } catch {
      stopMediaStreams();
      setStatus("error");
      setErrorMessage(
        "Microphone access denied or unavailable. You can use Wispr Flow desktop dictation or type/edit the transcript below."
      );
    }
  };

  const stopWisprRecording = async () => {
    const sampleRate = audioCtxRef.current?.sampleRate ?? 48000;
    const chunks = pcmChunksRef.current;
    stopMediaStreams();

    if (chunks.length === 0) {
      setStatus("error");
      setErrorMessage("No audio captured. Please try speaking again.");
      return;
    }

    setStatus("processing");
    const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }

    const resampled = resampleTo16kHz(merged, sampleRate);
    const audioBase64 = encodePcm16WavBase64(resampled, 16000);

    try {
      const res = await fetch("/api/voice/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64, language: ["hi", "en"] }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMessage(data.error ?? "Wispr Flow transcription failed.");
        return;
      }
      setTranscript(data.text);
      setActiveSource("wispr-flow");
      setStatus("transcript_ready");
    } catch {
      setStatus("error");
      setErrorMessage("Network error calling Wispr Flow transcription.");
    }
  };

  // Start Browser Web Speech Recognition fallback
  const startBrowserSpeech = () => {
    setErrorMessage(null);
    setInfoNotice(null);

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setStatus("unavailable");
      setErrorMessage(
        "Voice input abhi is browser mein available nahi hai. Aap Wispr Flow desktop dictation ya text likh sakte hain."
      );
      return;
    }

    const rec = new SpeechCtor();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    recognitionRef.current = rec;

    rec.onresult = (ev) => {
      let text = "";
      for (let i = 0; i < ev.results.length; i++) {
        text += ev.results[i]?.[0]?.transcript ?? "";
      }
      setTranscript(text.trim());
    };

    rec.onerror = (ev) => {
      setStatus("error");
      if (ev.error === "not-allowed") {
        setErrorMessage("Microphone permission denied. Please allow mic access or edit text manually.");
      } else {
        setErrorMessage(`Speech recognition error (${ev.error}). Please retry or edit text.`);
      }
    };

    rec.onend = () => {
      setStatus((prev) => (prev === "listening" ? "transcript_ready" : prev));
    };

    setActiveSource("browser-speech");
    setStatus("listening");
    rec.start();
  };

  const stopBrowserSpeech = () => {
    recognitionRef.current?.stop();
    setStatus("transcript_ready");
  };

  const handleMicToggle = () => {
    if (status === "listening") {
      if (activeSource === "wispr-flow") {
        void stopWisprRecording();
      } else {
        stopBrowserSpeech();
      }
      return;
    }

    if (providerStatus?.wisprFlowApiConfigured) {
      void startWisprRecording();
    } else {
      startBrowserSpeech();
    }
  };

  const interpretCommand = async (overrideClarifications?: typeof clarificationsState) => {
    const clean = transcript.trim();
    if (!clean) {
      setErrorMessage("Transcript khali hai. Kripya kuch bolein ya likhein.");
      return;
    }

    setErrorMessage(null);
    setInfoNotice(null);
    setStatus("processing");

    const usedClarifications = overrideClarifications ?? clarificationsState;

    try {
      const res = await fetch("/api/commands/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: clean,
          clarifications: usedClarifications,
        }),
      });
      const data = (await res.json()) as InterpretCommandResponse & { error?: string };

      if (!res.ok) {
        setStatus("error");
        setErrorMessage(data.error ?? "Command interpret nahi ho paaya.");
        return;
      }

      if (data.kind === "inventory_answer" || data.kind === "repayment_notice" || data.kind === "unsupported") {
        setProposal(null);
        setStatus("transcript_ready");
        setInfoNotice(
          "answer" in data ? data.answer : data.message
        );
        return;
      }

      if (data.kind === "sale_proposal") {
        setProposal(data.proposal);
        setCashRupeesInput(String(data.proposal.cashReceivedPaise / 100));
        setIdempotencyKey(crypto.randomUUID());

        if (data.proposal.status === "needs_clarification") {
          setStatus("clarification_required");
        } else {
          setStatus("ready_for_review");
        }
      }
    } catch {
      setStatus("error");
      setErrorMessage("Server se connect nahi ho paaya. Dobara try karein.");
    }
  };

  const handleClarificationSelect = (q: ClarificationQuestion, value: string) => {
    const next = {
      customerId: q.kind === "customer" ? value : clarificationsState.customerId,
      productSelections:
        q.kind === "product"
          ? { ...clarificationsState.productSelections, [q.targetKey]: value }
          : clarificationsState.productSelections,
      priceMeanings:
        q.kind === "price_meaning"
          ? {
              ...clarificationsState.priceMeanings,
              [q.targetKey]: value as "line_total" | "unit_price",
            }
          : clarificationsState.priceMeanings,
    };
    setClarificationsState(next);
    void interpretCommand(next);
  };

  const parsedCashPaise = (() => {
    const n = Number.parseFloat(cashRupeesInput);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.round(n * 100);
  })();

  const effectiveCreditPaise = proposal
    ? Math.max(0, proposal.billTotalPaise - Math.min(parsedCashPaise, proposal.billTotalPaise))
    : 0;

  const handleConfirmSale = async () => {
    if (!proposal || status === "confirming") return;
    setStatus("confirming");
    setErrorMessage(null);

    const cashPaise = Math.min(parsedCashPaise, proposal.billTotalPaise);
    const creditPaise = proposal.billTotalPaise - cashPaise;

    try {
      const res = await fetch("/api/sales/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          transcript: proposal.transcript,
          customerId: proposal.customer?.id ?? null,
          items: proposal.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            pricingMode: item.pricingMode,
            unitPricePaise: item.unitPricePaise ?? undefined,
            lineTotalPaise: item.lineTotalPaise,
          })),
          cashReceivedPaise: cashPaise,
          creditCreatedPaise: creditPaise,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatus("ready_for_review");
        setErrorMessage(data.error ?? "Sale save nahi ho paayi. Kripya retry karein.");
        return;
      }

      setConfirmedResult(data as ConfirmedSaleResult);
      setStatus("success");
    } catch {
      setStatus("ready_for_review");
      setErrorMessage(
        "Network timeout. Dobara Confirm dabane par duplicate bill nahi banega (idempotency protected)."
      );
    }
  };

  const resetAll = () => {
    setTranscript("");
    setProposal(null);
    setConfirmedResult(null);
    setClarificationsState({ productSelections: {}, priceMeanings: {} });
    setErrorMessage(null);
    setInfoNotice(null);
    setStatus("idle");
  };

  const cancelPreview = () => {
    setProposal(null);
    setClarificationsState({ productSelections: {}, priceMeanings: {} });
    setErrorMessage(null);
    setStatus("transcript_ready");
  };

  return (
    <div className="space-y-6">
      {/* Header & Honest Voice Provider Status */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Voice Counter</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Boliye, aaj ki sale record karein. Review aur confirm ke bina kuch save nahi hoga.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
          <ShieldCheck className="h-4 w-4 text-[var(--primary)] shrink-0" aria-hidden="true" />
          <span>
            {providerStatus?.wisprFlowApiConfigured
              ? "Active voice: Wispr Flow API (Server)"
              : browserSpeechSupported
                ? "Fallback: Browser Speech + Wispr Desktop Dictation"
                : "Fallback: Wispr Desktop Dictation / Editable Text"}
          </span>
        </div>
      </div>

      {/* Success Receipt (Only after verified DB commit) */}
      {status === "success" && confirmedResult && (
        <section
          aria-live="polite"
          className="rounded-xl border-2 border-[var(--success)] bg-[var(--surface)] p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-6 w-6 text-[var(--success)] shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-bold text-[var(--success)]">Sale record ho gayi</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Ref: <span className="font-mono font-semibold">{confirmedResult.referenceCode}</span> ·{" "}
                  {new Date(confirmedResult.createdAt).toLocaleString("en-IN")}
                  {confirmedResult.idempotentReplay ? " (Idempotent replay — duplicate prevented)" : ""}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[var(--surface-muted)] p-4 space-y-2 text-sm">
            {confirmedResult.customerName && (
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Customer</span>
                <span className="font-semibold">{confirmedResult.customerName}</span>
              </div>
            )}
            {confirmedResult.items.map((it, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {it.productNameSnapshot} × {it.quantity} {it.unitSnapshot}
                </span>
                <span className="font-semibold tabular-nums">{formatINR(it.lineTotalPaise)}</span>
              </div>
            ))}
            <div className="border-t border-[var(--border)] pt-2 flex justify-between font-bold text-base">
              <span>Bill Total</span>
              <span className="tabular-nums">{formatINR(confirmedResult.billTotalPaise)}</span>
            </div>
            <div className="flex justify-between text-[var(--success)]">
              <span>Cash Received</span>
              <span className="font-semibold tabular-nums">{formatINR(confirmedResult.cashReceivedPaise)}</span>
            </div>
            <div className="flex justify-between text-[var(--warning)]">
              <span>Credit Created (Udhaar)</span>
              <span className="font-semibold tabular-nums">{formatINR(confirmedResult.creditCreatedPaise)}</span>
            </div>
            {confirmedResult.customerNewBalancePaise !== null && (
              <div className="flex justify-between border-t border-[var(--border)] pt-2 text-xs text-[var(--text-secondary)]">
                <span>Updated Customer Outstanding Balance</span>
                <span className="font-semibold tabular-nums">
                  {formatINR(confirmedResult.customerNewBalancePaise)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px]"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Record Another Sale</span>
            </button>
            <Link
              href="/transactions"
              className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-4 py-2.5 text-sm font-medium min-h-[44px]"
            >
              View Transactions
            </Link>
            <Link
              href="/"
              className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-4 py-2.5 text-sm font-medium min-h-[44px]"
            >
              Today&apos;s Hisaab
            </Link>
          </div>
        </section>
      )}

      {/* Voice Capture + Editable Transcript */}
      {status !== "success" && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={handleMicToggle}
              disabled={status === "processing" || status === "confirming"}
              aria-label={status === "listening" ? "Stop voice input" : "Start voice input"}
              className={`inline-flex items-center justify-center gap-2.5 rounded-xl px-5 py-3.5 text-sm font-semibold transition-colors min-h-[52px] ${
                status === "listening"
                  ? "bg-[var(--danger)] text-white"
                  : "bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)]"
              } disabled:opacity-60`}
            >
              {status === "listening" ? (
                <>
                  <MicOff className="h-5 w-5" aria-hidden="true" />
                  <span>Stop Listening</span>
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {providerStatus?.wisprFlowApiConfigured
                      ? "Speak with Wispr Flow"
                      : "Speak Sale (Mic)"}
                  </span>
                </>
              )}
            </button>

            <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
              <div className="font-medium text-[var(--foreground)]">
                Status:{" "}
                {status === "idle" && "Ready"}
                {status === "permission_request" && "Requesting microphone access..."}
                {status === "listening" && "Sun raha hoon... (Listening)"}
                {status === "processing" && "Processing..."}
                {status === "transcript_ready" && "Suniye aur zarurat ho toh badal dijiye"}
                {status === "clarification_required" && "Clarification required"}
                {status === "ready_for_review" && "Sale confirm karne se pehle hisaab check karein"}
                {status === "confirming" && "Saving sale atomically..."}
                {status === "error" && "Attention needed"}
                {status === "unavailable" && "Browser mic unavailable"}
              </div>
              <div>
                Wispr Flow desktop users can also click the text box below and dictate directly.
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="transcript-input" className="text-sm font-medium">
                Editable Transcript ({activeSource})
              </label>
              <button
                type="button"
                onClick={() => {
                  setTranscript(SAMPLE_COMMAND);
                  setActiveSource("manual");
                  setStatus("transcript_ready");
                  setErrorMessage(null);
                }}
                className="text-xs font-medium text-[var(--primary)] hover:underline"
              >
                Load sample command
              </button>
            </div>
            <textarea
              id="transcript-input"
              rows={3}
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                if (activeSource !== "wispr-flow" && activeSource !== "browser-speech") {
                  setActiveSource("manual");
                }
              }}
              placeholder='Example: "Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar."'
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--foreground)] placeholder:text-[var(--text-secondary)]"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[var(--danger)] bg-[var(--surface-muted)] p-3 text-sm text-[var(--danger)]"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {infoNotice && (
            <div
              role="status"
              className="rounded-lg border border-[var(--primary)] bg-[var(--surface-muted)] p-3 text-sm text-[var(--foreground)]"
            >
              {infoNotice}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void interpretCommand()}
              disabled={!transcript.trim() || status === "processing" || status === "confirming"}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-4 py-2.5 text-sm font-semibold min-h-[44px] disabled:opacity-50"
            >
              {status === "processing" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Interpret Sale</span>
            </button>

            {transcript && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm font-medium min-h-[44px]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Clarification Prompts */}
      {proposal && proposal.clarifications.length > 0 && status !== "success" && (
        <section
          aria-live="polite"
          className="rounded-xl border border-[var(--warning)] bg-[var(--surface)] p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-[var(--warning)]">
            Clarification Required
          </h2>
          {proposal.clarifications.map((q) => (
            <div key={q.id} className="space-y-2.5">
              <p className="text-sm font-medium">{q.prompt}</p>
              {q.options && q.options.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleClarificationSelect(q, opt.value)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] px-3.5 py-2 text-sm font-medium transition-colors min-h-[44px]"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Editable Sale Review & Explicit Confirmation */}
      {proposal && proposal.status === "ready" && status !== "success" && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Sale Review &amp; Confirmation</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Confirm karne se pehle items, cash aur udhaar check karein.
              </p>
            </div>
            {proposal.customer && (
              <div className="text-right">
                <div className="text-xs text-[var(--text-secondary)]">Customer</div>
                <div className="text-sm font-bold">{proposal.customer.name}</div>
              </div>
            )}
          </div>

          <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
            {proposal.items.map((item) => (
              <div
                key={item.itemKey}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-3.5 text-sm"
              >
                <div>
                  <div className="font-semibold">{item.productName}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {item.quantity} {item.unit}
                    {item.unitPricePaise !== null
                      ? ` · ${formatINR(item.unitPricePaise)} / ${item.unit}`
                      : " · combined total"}{" "}
                    · Stock: {item.availableStock} {item.unit}
                  </div>
                </div>
                <div className="font-bold tabular-nums text-base">
                  {formatINR(item.lineTotalPaise)}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-[var(--surface-muted)] p-4 space-y-3">
            <div className="flex items-center justify-between text-base font-bold">
              <span>Bill Total</span>
              <span className="tabular-nums text-lg">{formatINR(proposal.billTotalPaise)}</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label htmlFor="cash-received-input" className="text-sm font-medium text-[var(--success)]">
                Cash Received (₹)
              </label>
              <input
                id="cash-received-input"
                type="number"
                min={0}
                max={proposal.billTotalPaise / 100}
                step="1"
                value={cashRupeesInput}
                onChange={(e) => setCashRupeesInput(e.target.value)}
                className="w-full sm:w-36 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-right font-semibold tabular-nums text-sm"
              />
            </div>

            <div className="flex items-center justify-between text-sm font-semibold text-[var(--warning)]">
              <span>Credit Created (Udhaar)</span>
              <span className="tabular-nums">{formatINR(effectiveCreditPaise)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void handleConfirmSale()}
              disabled={status === "confirming" || (effectiveCreditPaise > 0 && !proposal.customer)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-5 py-3 text-sm font-semibold min-h-[48px] disabled:opacity-50"
            >
              {status === "confirming" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{status === "confirming" ? "Saving..." : "Confirm Sale"}</span>
            </button>

            <button
              type="button"
              onClick={cancelPreview}
              disabled={status === "confirming"}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-4 py-3 text-sm font-medium min-h-[48px]"
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={resetAll}
              disabled={status === "confirming"}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--danger)] text-[var(--danger)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-4 py-3 text-sm font-medium min-h-[48px]"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>Cancel</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
